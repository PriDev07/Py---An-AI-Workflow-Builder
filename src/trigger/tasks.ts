import { task, metadata, tasks, runs } from "@trigger.dev/sdk/v3";
import { prisma } from "../lib/prisma";
import { GoogleGenerativeAI } from "@google/generative-ai";
import ffmpeg from "fluent-ffmpeg";
import sizeOf from "image-size";
import fs from "fs";
import path from "path";
import crypto from "crypto";

// Configure FFmpeg static paths, fallback to system PATH if installer path resolves fail
try {
  const ffmpegInstaller = require("@ffmpeg-installer/ffmpeg");
  ffmpeg.setFfmpegPath(ffmpegInstaller.path);
} catch (e) {
  console.warn("Failed to set FFmpeg installer path, falling back to system ffmpeg binary:", e);
}

try {
  const ffprobeInstaller = require("@ffprobe-installer/ffprobe");
  ffmpeg.setFfprobePath(ffprobeInstaller.path);
} catch (e) {
  console.warn("Failed to set FFprobe installer path, falling back to system ffprobe binary:", e);
}

interface Node {
  id: string;
  type: string;
  data: Record<string, any>;
}

interface Edge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

interface RunPayload {
  runId: string;
  workflowId: string;
  nodes: Node[];
  edges: Edge[];
  inputs: Record<string, string>; // Request-Inputs values mapped by field name/id
  scope: "FULL" | "PARTIAL" | "SINGLE";
  targetNodeIds?: string[]; // For partial or single executions
}

// -------------------------------------------------------------
// Crop Image Subtask
// -------------------------------------------------------------
export const executeCropImage = task({
  id: "execute-crop-image",
  run: async (payload: {
    imageUrl: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }) => {
    const { imageUrl, x, y, width, height } = payload;
    console.log(`Starting crop for image ${imageUrl} (x:${x}, y:${y}, w:${width}, h:${height})`);

    // 1. Download image to a temp location
    const tempDir = "/tmp";
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir);
    }
    let inputExt = ".jpg";
    try {
      inputExt = path.extname(new URL(imageUrl).pathname) || ".jpg";
    } catch (e) {
      throw new Error(`Invalid image URL: "${imageUrl}". Please verify the parent image source contains a valid URL.`);
    }
    const inputPath = path.join(tempDir, `input_${Date.now()}${inputExt}`);
    const outputPath = path.join(tempDir, `output_${Date.now()}${inputExt}`);

    const res = await fetch(imageUrl);
    if (!res.ok) throw new Error(`Failed to download image from ${imageUrl}`);
    const buffer = await res.arrayBuffer();
    fs.writeFileSync(inputPath, Buffer.from(buffer));

    // 2. Get image dimensions
    let originalWidth = 800;
    let originalHeight = 600;
    try {
      const dimensions = sizeOf(Buffer.from(buffer));
      originalWidth = dimensions.width || 800;
      originalHeight = dimensions.height || 600;
    } catch (e) {
      console.warn("Failed to get dimensions using image-size, using default 800x600", e);
    }

    // 3. Compute crop pixels from percentages
    const cropX = Math.max(0, Math.min(Math.round(originalWidth * (x / 100)), originalWidth - 1));
    const cropY = Math.max(0, Math.min(Math.round(originalHeight * (y / 100)), originalHeight - 1));
    const cropW = Math.max(1, Math.min(Math.round(originalWidth * (width / 100)), originalWidth - cropX));
    const cropH = Math.max(1, Math.min(Math.round(originalHeight * (height / 100)), originalHeight - cropY));

    console.log(`Crop dimensions (px): X=${cropX}, Y=${cropY}, W=${cropW}, H=${cropH}`);

    // 4. Run FFmpeg crop
    await new Promise<void>((resolve, reject) => {
      ffmpeg(inputPath)
        .videoFilters(`crop=${cropW}:${cropH}:${cropX}:${cropY}`)
        .save(outputPath)
        .on("end", () => {
          console.log("FFmpeg crop completed successfully.");
          resolve();
        })
        .on("error", (err) => {
          console.error("FFmpeg crop error:", err);
          reject(err);
        });
    });

    // 5. MANDATORY artificial delay: Await 30 seconds
    console.log("Starting mandatory 30-second artificial delay...");
    await new Promise((resolve) => setTimeout(resolve, 30000));
    console.log("30-second artificial delay complete.");

    // 6. Upload cropped image back to Transloadit
    const transloaditKey = process.env.NEXT_PUBLIC_TRANSLOADIT_KEY;
    const transloaditSecret = process.env.TRANSLOADIT_SECRET;

    if (!transloaditKey || !transloaditSecret) {
      throw new Error("Transloadit credentials are not set in the environment.");
    }

    const expiryDate = new Date();
    expiryDate.setMinutes(expiryDate.getMinutes() + 30);
    const pad = (n: number) => String(n).padStart(2, "0");
    const expires = `${expiryDate.getUTCFullYear()}/${pad(expiryDate.getUTCMonth() + 1)}/${pad(expiryDate.getUTCDate())} ${pad(expiryDate.getUTCHours())}:${pad(expiryDate.getUTCMinutes())}:${pad(expiryDate.getUTCSeconds())}+00:00`;

    const uploadParams = {
      auth: {
        key: transloaditKey,
        expires,
      },
      steps: {
        store: {
          robot: "/image/resize",
          use: ":original",
        },
      },
    };
    const paramsStr = JSON.stringify(uploadParams);
    const signature = crypto
      .createHmac("sha1", transloaditSecret)
      .update(Buffer.from(paramsStr, "utf-8"))
      .digest("hex");

    const formData = new FormData();
    formData.append("params", paramsStr);
    formData.append("signature", signature);

    const croppedBuffer = fs.readFileSync(outputPath);
    const blob = new Blob([croppedBuffer], { type: "image/jpeg" });
    formData.append("file", blob, `cropped_${Date.now()}.jpg`);

    console.log("Uploading cropped output image to Transloadit...");
    const uploadRes = await fetch("https://api2.transloadit.com/assemblies", {
      method: "POST",
      body: formData,
    });

    if (!uploadRes.ok) {
      const errorText = await uploadRes.text();
      throw new Error(`Transloadit upload failed: ${errorText}`);
    }

    const assemblyResult = (await uploadRes.json()) as any;
    const uploadedUrl =
      assemblyResult.results?.store?.[0]?.ssl_url ||
      assemblyResult.uploads?.[0]?.ssl_url ||
      assemblyResult.uploads?.[0]?.url;

    if (!uploadedUrl) {
      throw new Error("Transloadit upload completed but did not return a public URL.");
    }

    console.log(`Successfully uploaded cropped image: ${uploadedUrl}`);

    // Clean up temp files
    try {
      fs.unlinkSync(inputPath);
      fs.unlinkSync(outputPath);
    } catch (e) {
      // ignore cleanup errors
    }

    return { url: uploadedUrl };
  },
});

// -------------------------------------------------------------
// Gemini Subtask
// -------------------------------------------------------------
export const executeGemini = task({
  id: "execute-gemini",
  run: async (payload: {
    prompt: string;
    systemPrompt?: string;
    imageUrls?: string[];
    model?: string;
  }) => {
    const { prompt, systemPrompt, imageUrls, model = "gemini-2.5-flash" } = payload;
    console.log(`Starting Gemini task (model: ${model})`);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not set in the environment.");
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const geminiModel = genAI.getGenerativeModel({
      model,
      systemInstruction: systemPrompt || undefined,
    });

    const parts: any[] = [prompt];

    // Handle multimodal images if provided
    if (imageUrls && imageUrls.length > 0) {
      for (const url of imageUrls) {
        if (url) {
          console.log(`Downloading image for Gemini input: ${url}`);
          const imgRes = await fetch(url);
          if (imgRes.ok) {
            const arrayBuffer = await imgRes.arrayBuffer();
            const mimeType = url.includes(".png") ? "image/png" : "image/jpeg";
            parts.push({
              inlineData: {
                data: Buffer.from(arrayBuffer).toString("base64"),
                mimeType,
              },
            });
          } else {
            console.warn(`Failed to download image at ${url} for Gemini`);
          }
        }
      }
    }

    const result = await geminiModel.generateContent(parts);
    const text = result.response.text();
    console.log("Gemini response text generated successfully.");
    return { text };
  },
});

async function localTriggerAndPoll(taskId: string, payload: any): Promise<{ status: string; output?: any; error?: any }> {
  console.log(`[LocalHelper] Triggering task ${taskId}...`);
  const handle = await tasks.trigger(taskId, payload);
  console.log(`[LocalHelper] Task ${taskId} triggered. Run ID: ${handle.id}. Waiting for completion...`);

  let run = await runs.retrieve(handle.id);
  const terminalStatuses = ["COMPLETED", "FAILED", "CANCELED", "CRASHED"];

  while (!terminalStatuses.includes(run.status)) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    run = await runs.retrieve(handle.id);
  }

  console.log(`[LocalHelper] Task ${taskId} finished. Status: ${run.status}`);
  if (run.status === "COMPLETED") {
    return { status: "COMPLETED", output: run.output };
  } else {
    return { status: "FAILED", error: run.error || { message: `Task finished with status ${run.status}` } };
  }
}

// -------------------------------------------------------------
// Main Workflow Orchestrator
// -------------------------------------------------------------
export const runWorkflow = task({
  id: "run-workflow",
  run: async (payload: RunPayload) => {
    const { runId, workflowId, nodes, edges, inputs, scope, targetNodeIds } = payload;
    console.log(`Starting workflow run ${runId} (scope: ${scope})`);

    const nodeResults: Record<string, any> = {};
    const nodeStatuses: Record<string, "IDLE" | "RUNNING" | "SUCCESS" | "FAILED"> = {};
    const nodePromises: Record<string, Promise<any> | undefined> = {};

    // Initialize all statuses as IDLE
    nodes.forEach((n) => {
      nodeStatuses[n.id] = "IDLE";
    });

    // Helper: update statuses and results in DB and Trigger.dev run metadata
    const syncState = async () => {
      // 1. Update Trigger.dev metadata
      metadata.set("nodeStatuses", nodeStatuses);
      metadata.set("nodeResults", nodeResults);

      // 2. Update Database
      await prisma.workflowRun.update({
        where: { id: runId },
        data: {
          nodeResults: JSON.parse(JSON.stringify(nodeResults)),
        },
      });
    };

    // Helper to check if a node is selected in target scope
    const isNodeInScope = (nodeId: string): boolean => {
      if (scope === "FULL") return true;
      const node = nodes.find((n) => n.id === nodeId);
      if (node?.type === "requestInputs") return true; // Request Inputs always runs to resolve execution parameters
      if (!targetNodeIds) return false;
      return targetNodeIds.includes(nodeId);
    };

    // Recursive DAG execution builder
    const executeNode = (nodeId: string): Promise<any> => {
      if (nodePromises[nodeId]) {
        return nodePromises[nodeId];
      }

      nodePromises[nodeId] = (async () => {
        const node = nodes.find((n) => n.id === nodeId);
        if (!node) throw new Error(`Node not found: ${nodeId}`);

        // Find direct upstream edges
        const upstreamEdges = edges.filter((e) => e.target === nodeId);
        const parentIds = Array.from(new Set(upstreamEdges.map((e) => e.source)));

        // Await parent nodes first
        console.log(`Node ${nodeId} waiting for parents: ${parentIds.join(", ")}`);
        const parentOutputs = await Promise.all(parentIds.map((pId) => executeNode(pId)));
        console.log(`Node ${nodeId} parents finished.`);

        // Gather resolved inputs from connections
        const resolvedInputs: Record<string, any> = {};

        upstreamEdges.forEach((edge) => {
          const sourceOutput = nodeResults[edge.source]?.outputs;
          if (!sourceOutput) return;

          const value = sourceOutput[edge.sourceHandle || "default"] || sourceOutput.url || sourceOutput.text;
          const targetHandle = edge.targetHandle || "default";

          if (targetHandle === "image_vision" || targetHandle === "result") {
            // Multimodal inputs or final results converge (array)
            if (!resolvedInputs[targetHandle]) {
              resolvedInputs[targetHandle] = [];
            }
            resolvedInputs[targetHandle].push(value);
          } else {
            resolvedInputs[targetHandle] = value;
          }
        });

        // Check if this node is in the targeted run scope
        const shouldRun = isNodeInScope(nodeId);

        const startTime = Date.now();

        if (!shouldRun) {
          // If node is skipped, we preserve it as IDLE to avoid rendering a success checkmark on the canvas
          console.log(`Node ${nodeId} is out of execution scope. Skipping execution.`);
          nodeStatuses[nodeId] = "IDLE";
          nodeResults[nodeId] = {
            status: "IDLE",
            inputs: resolvedInputs,
            outputs: node.type === "cropImage" ? { url: "" } : { text: "Skipped" },
            duration: 0,
            skipped: true,
          };
          await syncState();
          return nodeResults[nodeId].outputs;
        }

        // Mark node as RUNNING
        nodeStatuses[nodeId] = "RUNNING";
        nodeResults[nodeId] = {
          status: "RUNNING",
          inputs: resolvedInputs,
          startedAt: new Date(),
        };
        await syncState();

        try {
          let outputs: any = {};

          if (node.type === "requestInputs") {
            // Local node: requestInputs
            // Gather values configured in payload or manually
            const fields = node.data.fields || [];
            fields.forEach((field: any) => {
              outputs[field.id] = inputs[field.id] !== undefined ? inputs[field.id] : field.value;
            });
            console.log(`Request Inputs resolved:`, outputs);
          } else if (node.type === "cropImage") {
            // Crop Image Trigger task execution
            // Input image priority: 1. connected edge, 2. manual (if any, though crop image has no manual text input)
            const inputUrl = resolvedInputs["input_image"] || "";
            const cropX = resolvedInputs["x"] !== undefined ? resolvedInputs["x"] : node.data.x;
            const cropY = resolvedInputs["y"] !== undefined ? resolvedInputs["y"] : node.data.y;
            const cropW = resolvedInputs["width"] !== undefined ? resolvedInputs["width"] : node.data.width;
            const cropH = resolvedInputs["height"] !== undefined ? resolvedInputs["height"] : node.data.height;

            if (!inputUrl) {
              throw new Error("Crop Image node requires an input image connection.");
            }

            console.log(`Triggering Crop Image task for node ${nodeId}`);
            const cropRun = await localTriggerAndPoll("execute-crop-image", {
              imageUrl: inputUrl,
              x: Number(cropX),
              y: Number(cropY),
              width: Number(cropW),
              height: Number(cropH),
            });

            if (cropRun.status !== "COMPLETED") {
              throw new Error(`Crop subtask failed: ${cropRun.error?.message || "Unknown error"}`);
            }
            outputs = cropRun.output;
          } else if (node.type === "gemini") {
            // Gemini Trigger task execution
            const prompt = resolvedInputs["prompt_text"] || node.data.prompt || "";
            const systemPrompt = resolvedInputs["system_prompt"] || node.data.systemPrompt || "";
            
            // Collect images from vision connections (can be single URL or array of URLs)
            let imageUrls: string[] = [];
            const visionVal = resolvedInputs["image_vision"];
            if (Array.isArray(visionVal)) {
              imageUrls = visionVal.flat().filter(Boolean);
            } else if (visionVal) {
              imageUrls = [visionVal];
            }

            if (!prompt) {
              throw new Error("Gemini node requires a prompt.");
            }

            console.log(`Triggering Gemini task for node ${nodeId}`);
            const geminiRun = await localTriggerAndPoll("execute-gemini", {
              prompt,
              systemPrompt,
              imageUrls,
              model: node.data.model || "gemini-2.5-flash",
            });

            if (geminiRun.status !== "COMPLETED") {
              throw new Error(`Gemini subtask failed: ${geminiRun.error?.message || "Unknown error"}`);
            }
            outputs = geminiRun.output;
          } else if (node.type === "response") {
            // Response node: captures final convergence outputs
            outputs = {
              result: resolvedInputs["result"] || [],
            };
            console.log(`Response node resolved:`, outputs);
          }

          const duration = (Date.now() - startTime) / 1000;
          nodeStatuses[nodeId] = "SUCCESS";
          nodeResults[nodeId] = {
            status: "SUCCESS",
            inputs: resolvedInputs,
            outputs,
            duration,
          };
          await syncState();
          return outputs;
        } catch (err: any) {
          console.error(`Error executing node ${nodeId}:`, err);
          const duration = (Date.now() - startTime) / 1000;
          nodeStatuses[nodeId] = "FAILED";
          nodeResults[nodeId] = {
            status: "FAILED",
            inputs: resolvedInputs,
            error: err?.message || String(err),
            duration,
          };
          await syncState();
          throw err;
        }
      })();

      return nodePromises[nodeId];
    };

    const startTime = Date.now();
    try {
      // Execute all terminal/output nodes, which recursively triggers upstream nodes.
      // A node is terminal if it has no outgoing connections.
      const terminalNodes = nodes.filter((n) => {
        return !edges.some((e) => e.source === n.id);
      });

      console.log(`Terminal nodes to trigger: ${terminalNodes.map((t) => t.id).join(", ")}`);
      await Promise.all(terminalNodes.map((n) => executeNode(n.id)));

      // Final status checking: if any node failed, the run is failed. If only some failed and some succeeded in partial scope, it's partial.
      const succeededCount = Object.values(nodeStatuses).filter((s) => s === "SUCCESS").length;
      const failedCount = Object.values(nodeStatuses).filter((s) => s === "FAILED").length;

      let finalStatus = "SUCCESS";
      if (failedCount > 0) {
        finalStatus = succeededCount > 0 ? "PARTIAL" : "FAILED";
      }

      const duration = (Date.now() - startTime) / 1000;

      await prisma.workflowRun.update({
        where: { id: runId },
        data: {
          status: finalStatus,
          duration,
          nodeResults: JSON.parse(JSON.stringify(nodeResults)),
        },
      });

      console.log(`Workflow run completed. Status: ${finalStatus}, Duration: ${duration}s`);
      return { status: finalStatus, duration };
    } catch (err: any) {
      console.error(`Workflow run crashed:`, err);
      const duration = (Date.now() - startTime) / 1000;

      // Clean up any remaining running nodes by resetting them to IDLE so they don't show loaders or red failure icons on the frontend
      Object.keys(nodeStatuses).forEach((nodeId) => {
        if (nodeStatuses[nodeId] === "RUNNING") {
          nodeStatuses[nodeId] = "IDLE";
          nodeResults[nodeId] = {
            ...nodeResults[nodeId],
            status: "IDLE",
            error: { message: "Execution cancelled due to upstream node failure." },
          };
        }
      });

      await prisma.workflowRun.update({
        where: { id: runId },
        data: {
          status: "FAILED",
          duration,
          nodeResults: JSON.parse(JSON.stringify(nodeResults)),
        },
      });

      return { status: "FAILED", duration };
    }
  },
});
