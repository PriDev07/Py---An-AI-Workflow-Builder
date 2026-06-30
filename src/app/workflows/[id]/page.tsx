"use client";

import React, { useEffect, useState, useTransition, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  BackgroundVariant,
  Panel,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { useWorkflowStore } from "@/store/workflowStore";
import { PropertySidebar } from "@/components/PropertySidebar";
import { HistoryPanel } from "@/components/HistoryPanel";
import { NodePicker } from "@/components/NodePicker";
import { RequestInputsNode } from "@/components/nodes/RequestInputsNode";
import { CropImageNode } from "@/components/nodes/CropImageNode";
import { GeminiNode } from "@/components/nodes/GeminiNode";
import { ResponseNode } from "@/components/nodes/ResponseNode";
import CustomEdge from "@/components/CustomEdge";

import { useRealtimeRun } from "@trigger.dev/react-hooks";
import { UserButton } from "@clerk/nextjs";
import {
  ArrowLeft,
  ChevronRight,
  Play,
  RotateCcw,
  RotateCw,
  Download,
  Upload,
  Sparkles,
  Loader2,
  Trash2,
  Plus,
  Check,
  History,
  PanelLeftOpen,
} from "lucide-react";

// Register Custom Nodes
const nodeTypes = {
  requestInputs: RequestInputsNode,
  cropImage: CropImageNode,
  gemini: GeminiNode,
  response: ResponseNode,
};

// Register Custom Edges
const edgeTypes = {
  default: CustomEdge,
};

// -------------------------------------------------------------
// Realtime Subscription Helper Component
// -------------------------------------------------------------
interface RealtimeSyncProps {
  triggerRunId: string;
  publicAccessToken: string;
  runId: string;
  onFinished: () => void;
}

function RealtimeSync({ triggerRunId, publicAccessToken, runId, onFinished }: RealtimeSyncProps) {
  const updateRunStatus = useWorkflowStore((state) => state.updateRunStatus);

  const { run, error } = useRealtimeRun(triggerRunId, {
    accessToken: publicAccessToken,
  });

  useEffect(() => {
    if (run) {
      console.log("Trigger.dev Realtime Update:", run.status, run.metadata);
      
      const statusMap: Record<string, string> = {
        COMPLETED: "SUCCESS",
        FAILED: "FAILED",
        RUNNING: "RUNNING",
      };

      const mappedStatus = statusMap[run.status] || run.status;
      const nodeResults = run.metadata?.nodeResults || {};

      updateRunStatus(mappedStatus, nodeResults as Record<string, any>);

      if (run.status === "COMPLETED" || run.status === "FAILED") {
        onFinished();
      }
    }
    if (error) {
      console.error("Realtime subscription error:", error);
    }
  }, [run, error, updateRunStatus, onFinished]);

  return null;
}

// -------------------------------------------------------------
// Main Workflow Page Component
// -------------------------------------------------------------
export default function WorkflowBuilderPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Zustand state
  const nodes = useWorkflowStore((state) => state.nodes);
  const edges = useWorkflowStore((state) => state.edges);
  const isRunning = useWorkflowStore((state) => state.isRunning);
  const undoStack = useWorkflowStore((state) => state.undoStack);
  const redoStack = useWorkflowStore((state) => state.redoStack);
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);
  const leftSidebarOpen = useWorkflowStore((state) => state.leftSidebarOpen);
  const setLeftSidebarOpen = useWorkflowStore((state) => state.setLeftSidebarOpen);

  const setNodes = useWorkflowStore((state) => state.setNodes);
  const setEdges = useWorkflowStore((state) => state.setEdges);
  const onNodesChange = useWorkflowStore((state) => state.onNodesChange);
  const onEdgesChange = useWorkflowStore((state) => state.onEdgesChange);
  const onConnect = useWorkflowStore((state) => state.onConnect);
  const undo = useWorkflowStore((state) => state.undo);
  const redo = useWorkflowStore((state) => state.redo);
  const deleteNode = useWorkflowStore((state) => state.deleteNode);
  const startRun = useWorkflowStore((state) => state.startRun);
  const updateRunStatus = useWorkflowStore((state) => state.updateRunStatus);
  const clearRunState = useWorkflowStore((state) => state.clearRunState);
  const setHistoryRuns = useWorkflowStore((state) => state.setHistoryRuns);
  const setRunSingleNodeCallback = useWorkflowStore((state) => state.setRunSingleNodeCallback);

  // Local Page State
  const [workflowName, setWorkflowName] = useState("Loading...");
  const [isEditingName, setIsEditingName] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "idle">("idle");
  const [historyOpen, setHistoryOpen] = useState(true);

  // Trigger.dev Realtime credentials
  const [runCredentials, setRunCredentials] = useState<{
    runId: string;
    triggerRunId: string;
    publicAccessToken: string;
  } | null>(null);

  // Load Workflow Layout on mount
  useEffect(() => {
    async function loadWorkflow() {
      try {
        const res = await fetch(`/api/workflows/${id}`);
        if (!res.ok) throw new Error("Workflow not found");
        const data = await res.json();
        setWorkflowName(data.name);
        
        if (data.nodes && data.nodes.length > 0) {
          setNodes(data.nodes);
        }
        if (data.edges) {
          setEdges(data.edges);
        }

        // Fetch most recent run to populate canvas statuses
        const runRes = await fetch(`/api/runs?workflowId=${id}`);
        if (runRes.ok) {
          const runs = await runRes.json();
          if (runs && runs.length > 0) {
            const lastRun = runs[0]; // ordered by startedAt desc
            console.log("Loading node results from most recent run:", lastRun);
            updateRunStatus(lastRun.status, lastRun.nodeResults || {});
            
            // If the last run is still running, restore credentials to hook realtime sync or fallback polling
            if (lastRun.status === "RUNNING") {
              setRunCredentials({
                runId: lastRun.id,
                triggerRunId: lastRun.triggerRunId || "",
                publicAccessToken: "", // forces fallback database polling safely
              });
            }
          }
        }

        setHasLoaded(true);
        setSaveStatus("saved");
      } catch (e) {
        console.error("Load error:", e);
        router.push("/");
      }
    }
    
    loadWorkflow();
  }, [id, setNodes, setEdges, router, updateRunStatus]);

  // Debounced Autosave Effect
  useEffect(() => {
    if (!hasLoaded) return;

    setSaveStatus("saving");

    const delayDebounce = setTimeout(async () => {
      try {
        await fetch(`/api/workflows/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: workflowName,
            nodes,
            edges,
          }),
        });
        setSaveStatus("saved");
      } catch (e) {
        console.error("Auto-save error:", e);
      }
    }, 1000);

    return () => clearTimeout(delayDebounce);
  }, [nodes, edges, workflowName, id, hasLoaded]);

  // Hide Saved status pill after a short delay
  useEffect(() => {
    if (saveStatus === "saved") {
      const timeout = setTimeout(() => {
        setSaveStatus("idle");
      }, 2000); // Hide after 2 seconds
      return () => clearTimeout(timeout);
    }
  }, [saveStatus]);

  // Load Workflow Runs History
  const fetchRunsHistory = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/runs?workflowId=${id}`);
      if (res.ok) {
        const data = await res.json();
        setHistoryRuns(data);
      }
    } catch (e) {
      console.error("Load runs history error:", e);
    }
  }, [id, setHistoryRuns]);

  useEffect(() => {
    fetchRunsHistory();
  }, [fetchRunsHistory]);

  // Save changes to database (autosave on node/edge operations)
  const saveWorkflowState = async (nextNodes = nodes, nextEdges = edges, nextName = workflowName) => {
    try {
      await fetch(`/api/workflows/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nextName,
          nodes: nextNodes,
          edges: nextEdges,
        }),
      });
    } catch (e) {
      console.error("Auto-save error:", e);
    }
  };

  // Keyboard Delete support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedNodeId && (e.key === "Delete" || e.key === "Backspace")) {
        // Prevent deleting inputs inside fields
        if (document.activeElement?.tagName === "INPUT" || document.activeElement?.tagName === "TEXTAREA") {
          return;
        }
        deleteNode(selectedNodeId);
        saveWorkflowState(
          nodes.filter((n) => n.id !== selectedNodeId),
          edges.filter((edge) => edge.source !== selectedNodeId && edge.target !== selectedNodeId)
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedNodeId, deleteNode, nodes, edges]);

  // Rename action
  const handleRename = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsEditingName(false);
    await saveWorkflowState(nodes, edges, workflowName);
  };

  // Pre-built sample workflow loader
  const handleLoadSampleWorkflow = () => {
    // Exact nodes layout for the wireless headphone banner prompt flow
    const sampleNodes = [
      {
        id: "request-inputs",
        type: "requestInputs",
        position: { x: 40, y: 800 },
        data: {
          label: "Request Inputs",
          fields: [
            {
              id: "field-text-1",
              name: "text_field",
              type: "text_field",
              value: "Product: Wireless Bluetooth Headphones. Features: Noise cancellation, 30-hour battery, foldable design.",
            },
            {
              id: "field-image-1",
              name: "image_field",
              type: "image_field",
              value: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800", // High res unsplash headphone img
            },
          ],
        },
        deletable: false,
      },
      {
        id: "crop-image-1",
        type: "cropImage",
        position: { x: 520, y: 800 },
        data: {
          label: "Crop Image #1 (Tight Product)",
          x: 20,
          y: 20,
          width: 60,
          height: 60,
        },
      },
      {
        id: "crop-image-2",
        type: "cropImage",
        position: { x: 520, y: 1520 },
        data: {
          label: "Crop Image #2 (Wide Banner)",
          x: 0,
          y: 0,
          width: 100,
          height: 50,
        },
      },
      {
        id: "gemini-1",
        type: "gemini",
        position: { x: 520, y: 80 },
        data: {
          label: "Gemini #1 (Marketing Copy)",
          model: "gemini-2.5-flash",
          prompt: "",
          systemPrompt: "You are a marketing copywriter. Write a one-paragraph product description.",
        },
      },
      {
        id: "gemini-2",
        type: "gemini",
        position: { x: 1000, y: 360 },
        data: {
          label: "Gemini #2 (Tweet Hook)",
          model: "gemini-2.5-flash",
          prompt: "",
          systemPrompt: "Condense the following product description into a tweet-length hook (under 240 characters).",
        },
      },
      {
        id: "gemini-3-final",
        type: "gemini",
        position: { x: 1480, y: 750 },
        data: {
          label: "Gemini #3 (Final Post)",
          model: "gemini-2.5-flash",
          prompt: "",
          systemPrompt: "You are a social media manager. Combine the tweet hook and the two product crops into a final marketing post.",
        },
      },
      {
        id: "response",
        type: "response",
        position: { x: 1960, y: 1100 },
        data: {
          label: "Response",
          results: {},
        },
        deletable: false,
      },
    ];

    const sampleEdges = [
      // Request Inputs image splits into Crops
      {
        id: "e-ri-c1",
        source: "request-inputs",
        target: "crop-image-1",
        sourceHandle: "field-image-1",
        targetHandle: "input_image",
        animated: true,
        style: { stroke: "#a855f7", strokeWidth: 2 },
      },
      {
        id: "e-ri-c2",
        source: "request-inputs",
        target: "crop-image-2",
        sourceHandle: "field-image-1",
        targetHandle: "input_image",
        animated: true,
        style: { stroke: "#a855f7", strokeWidth: 2 },
      },
      // Request Inputs text goes to Gemini 1
      {
        id: "e-ri-g1",
        source: "request-inputs",
        target: "gemini-1",
        sourceHandle: "field-text-1",
        targetHandle: "prompt_text",
        animated: true,
        style: { stroke: "#a855f7", strokeWidth: 2 },
      },
      // Gemini 1 Response goes to Gemini 2 Prompt
      {
        id: "e-g1-g2",
        source: "gemini-1",
        target: "gemini-2",
        sourceHandle: "output_response",
        targetHandle: "prompt_text",
        animated: true,
        style: { stroke: "#a855f7", strokeWidth: 2 },
      },
      // Gemini 2 tweet hook goes to Final Gemini Prompt
      {
        id: "e-g2-g3",
        source: "gemini-2",
        target: "gemini-3-final",
        sourceHandle: "output_response",
        targetHandle: "prompt_text",
        animated: true,
        style: { stroke: "#a855f7", strokeWidth: 2 },
      },
      // Crop 1 and Crop 2 go to Final Gemini Vision input (multimodal convergence!)
      {
        id: "e-c1-g3",
        source: "crop-image-1",
        target: "gemini-3-final",
        sourceHandle: "output_image",
        targetHandle: "image_vision",
        animated: true,
        style: { stroke: "#a855f7", strokeWidth: 2 },
      },
      {
        id: "e-c2-g3",
        source: "crop-image-2",
        target: "gemini-3-final",
        sourceHandle: "output_image",
        targetHandle: "image_vision",
        animated: true,
        style: { stroke: "#a855f7", strokeWidth: 2 },
      },
      // Final post goes to Response collector
      {
        id: "e-g3-res",
        source: "gemini-3-final",
        target: "response",
        sourceHandle: "output_response",
        targetHandle: "result",
        animated: true,
        style: { stroke: "#a855f7", strokeWidth: 2 },
      },
      // Crop 2 wide banner goes to Response collector as well
      {
        id: "e-c2-res",
        source: "crop-image-2",
        target: "response",
        sourceHandle: "output_image",
        targetHandle: "result",
        animated: true,
        style: { stroke: "#a855f7", strokeWidth: 2 },
      },
    ];

    setNodes(sampleNodes);
    setEdges(sampleEdges);
    saveWorkflowState(sampleNodes, sampleEdges);
  };

  // Export JSON file
  const handleExportJSON = () => {
    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(JSON.stringify({ name: workflowName, nodes, edges }));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${workflowName.replace(/\s+/g, "_")}_schema.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import JSON file
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.nodes && Array.isArray(parsed.nodes)) {
          // Auto-convert older model values to the confirmed available gemini-3.1-pro-preview
          const sanitizedNodes = parsed.nodes.map((node: any) => {
            if (node.type === "gemini" && node.data) {
              const currentModel = node.data.model;
              if (
                !currentModel ||
                currentModel.includes("gemini-1.5") ||
                currentModel.includes("gemini-2.0") ||
                currentModel.includes("gemini-2.5")
              ) {
                node.data = {
                  ...node.data,
                  model: "gemini-3.1-pro-preview",
                };
              }
            }
            return node;
          });

          setNodes(sanitizedNodes);
          setEdges(parsed.edges || []);
          if (parsed.name) {
            setWorkflowName(parsed.name);
          }
          await saveWorkflowState(sanitizedNodes, parsed.edges || [], parsed.name || workflowName);
          alert("Workflow configuration loaded successfully!");
        } else {
          alert("Invalid schema file: missing nodes.");
        }
      } catch (err) {
        alert("Failed to parse JSON file.");
      }
    };
    reader.readAsText(file);
  };

  // Run Selected Node(s) execution (Single or Multi-select execution)
  const handleRunSelectedNodes = async () => {
    if (isRunning) return;

    const selectedNodes = nodes.filter((n) => n.selected);
    if (selectedNodes.length === 0) return;

    const targetNodeIds = selectedNodes.map((n) => n.id);
    const scope = selectedNodes.length === 1 ? "SINGLE" : "PARTIAL";

    // 1. Save current state first
    await saveWorkflowState(nodes, edges);

    // 2. Fetch inputs from the requestInputs node
    const inputNode = nodes.find((n) => n.id === "request-inputs");
    const fields = (inputNode?.data?.fields as any[]) || [];
    const payloadInputs: Record<string, string> = {};
    fields.forEach((field: any) => {
      payloadInputs[field.id] = field.value || "";
    });

    // 3. Mark state as executing in store
    startRun("", scope);

    try {
      console.log(`Triggering ${scope} run execution API for nodes:`, targetNodeIds);
      const res = await fetch("/api/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workflowId: id,
          scope,
          inputs: payloadInputs,
          targetNodeIds,
        }),
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      const data = await res.json();
      console.log(`Trigger.dev ${scope} run spawned:`, data);

      // Save credentials for realtime subscription component
      setRunCredentials({
        runId: data.runId,
        triggerRunId: data.triggerRunId,
        publicAccessToken: data.publicAccessToken,
      });

      // Update store run details
      startRun(data.runId, scope);
      fetchRunsHistory();
    } catch (e: any) {
      console.error(`Failed to trigger ${scope} run:`, e);
      clearRunState();
      alert("Failed to start selected node execution: " + (e.message || String(e)));
    }
  };

  // Start workflow run for a single node (SINGLE execution)
  const runSingleNode = async (nodeId: string) => {
    if (isRunning) return;
    const targetNodeIds = [nodeId];
    const scope = "SINGLE";

    // 1. Save current state first
    await saveWorkflowState(nodes, edges);

    // 2. Fetch inputs from the requestInputs node
    const inputNode = nodes.find((n) => n.id === "request-inputs");
    const fields = (inputNode?.data?.fields as any[]) || [];
    const payloadInputs: Record<string, string> = {};
    fields.forEach((field: any) => {
      payloadInputs[field.id] = field.value || "";
    });

    // 3. Mark state as executing in store
    startRun("", scope);

    try {
      console.log(`Triggering SINGLE run execution API for node:`, nodeId);
      const res = await fetch("/api/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workflowId: id,
          scope,
          inputs: payloadInputs,
          targetNodeIds,
        }),
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      const data = await res.json();
      console.log(`Trigger.dev SINGLE run spawned:`, data);

      // Save credentials for realtime subscription component
      setRunCredentials({
        runId: data.runId,
        triggerRunId: data.triggerRunId,
        publicAccessToken: data.publicAccessToken,
      });

      // Update store run details
      startRun(data.runId, scope);
      fetchRunsHistory();
    } catch (e: any) {
      console.error(`Failed to trigger SINGLE run:`, e);
      clearRunState();
      alert("Failed to start node execution: " + (e.message || String(e)));
    }
  };

  useEffect(() => {
    setRunSingleNodeCallback(runSingleNode);
    return () => {
      setRunSingleNodeCallback(null);
    };
  }, [nodes, edges, id, isRunning, setRunSingleNodeCallback]);

  // Start workflow run (Full Workflow execution)
  const handleRunWorkflow = async () => {
    if (isRunning) return;

    // 1. Save current state first
    await saveWorkflowState(nodes, edges);

    // 2. Fetch inputs from the requestInputs node
    const inputNode = nodes.find((n) => n.id === "request-inputs");
    const fields = (inputNode?.data?.fields as any[]) || [];
    const payloadInputs: Record<string, string> = {};
    fields.forEach((field: any) => {
      payloadInputs[field.id] = field.value || "";
    });

    // 3. Mark state as executing in store
    startRun("", "FULL");

    try {
      console.log("Triggering run execution API...");
      const res = await fetch("/api/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workflowId: id,
          scope: "FULL",
          inputs: payloadInputs,
        }),
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      const data = await res.json();
      console.log("Trigger.dev workflow run spawned:", data);

      // Save credentials for realtime subscription component
      setRunCredentials({
        runId: data.runId,
        triggerRunId: data.triggerRunId,
        publicAccessToken: data.publicAccessToken,
      });

      // Update store run details
      startRun(data.runId, "FULL");
      fetchRunsHistory();
    } catch (e: any) {
      console.error("Trigger run failed:", e);
      alert(`Execution failed: ${e.message || String(e)}`);
      useWorkflowStore.getState().clearRunState();
    }
  };

  // Fallback Polling interval if Realtime WebSocket drops or token generation is omitted in local dev
  useEffect(() => {
    let pollInterval: NodeJS.Timeout | null = null;
    
    if (isRunning && runCredentials?.runId && !runCredentials.publicAccessToken) {
      console.log("Realtime token missing: Falling back to database status polling...");
      pollInterval = setInterval(async () => {
        try {
          const res = await fetch(`/api/runs/${runCredentials.runId}`);
          if (res.ok) {
            const data = await res.json();
            
            const statusMap: Record<string, string> = {
              COMPLETED: "SUCCESS",
              SUCCESS: "SUCCESS",
              FAILED: "FAILED",
              PARTIAL: "PARTIAL",
              RUNNING: "RUNNING",
            };
            
            const mappedStatus = statusMap[data.status] || data.status;
            
            updateRunStatus(mappedStatus, data.nodeResults || {});
            
            const isFinished = ["SUCCESS", "COMPLETED", "FAILED", "CANCELLED", "CRASHED"].includes(data.status);
            
            if (isFinished) {
              if (pollInterval) clearInterval(pollInterval);
              fetchRunsHistory();
              setRunCredentials(null);
            }
          }
        } catch (err) {
          console.error("Polling error:", err);
        }
      }, 2500);
    }

    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [isRunning, runCredentials, updateRunStatus, fetchRunsHistory]);

  const handleRunFinished = async () => {
    console.log("Run execution completed successfully.");
    // Fetch final run results from DB to ensure completed node outputs are captured
    if (runCredentials?.runId) {
      try {
        const res = await fetch(`/api/runs/${runCredentials.runId}`);
        if (res.ok) {
          const data = await res.json();
          updateRunStatus("SUCCESS", data.nodeResults || {});
        }
      } catch (err) {
        console.error("Failed to fetch final run results:", err);
      }
    }
    fetchRunsHistory();
    setRunCredentials(null);
  };

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-100 overflow-hidden font-sans">
      {/* Realtime Subscription Hook component wrapper */}
      {runCredentials?.triggerRunId && runCredentials?.publicAccessToken && (
        <RealtimeSync
          triggerRunId={runCredentials.triggerRunId}
          publicAccessToken={runCredentials.publicAccessToken}
          runId={runCredentials.runId}
          onFinished={handleRunFinished}
        />
      )}

      {/* Editor Header Bar */}
      <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md px-6 py-3.5 select-none z-10">
        {/* Left Info */}
        <div className="flex items-center gap-4">
          <Link
            href="/"
            onClick={() => useWorkflowStore.getState().clearRunState()}
            className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Dashboard</span>
          </Link>

          <span className="text-zinc-700 font-light">|</span>

          {isEditingName ? (
            <form onSubmit={handleRename} className="flex items-center">
              <input
                type="text"
                value={workflowName}
                onChange={(e) => setWorkflowName(e.target.value)}
                onBlur={() => setIsEditingName(false)}
                className="bg-zinc-950 border border-zinc-700 text-xs px-2.5 py-1 rounded text-zinc-200 focus:outline-none w-48 font-semibold"
                autoFocus
              />
            </form>
          ) : (
            <h1
              onDoubleClick={() => setIsEditingName(true)}
              className="text-xs font-semibold text-zinc-200 hover:bg-zinc-800/40 px-2 py-1 rounded cursor-pointer transition-colors max-w-[200px] truncate"
              title="Double click to rename"
            >
              {workflowName}
            </h1>
          )}

          <button
            onClick={handleLoadSampleWorkflow}
            className="flex items-center gap-1 text-[10px] bg-purple-900/40 border border-purple-500/30 text-purple-300 font-semibold px-2.5 py-1 rounded hover:bg-purple-900/60 transition-colors"
            title="Pre-populate Galaxy.ai sample workflow"
          >
            <Sparkles className="h-3 w-3" />
            <span>Load Sample</span>
          </button>
        </div>

        {/* Center Operations (Undo, Redo, Import, Export) */}
        <div className="flex items-center gap-1.5">
          {/* Undo */}
          <button
            onClick={undo}
            disabled={undoStack.length === 0}
            className={`rounded-lg p-1.5 border border-zinc-800 bg-zinc-950/40 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-colors
              ${undoStack.length === 0 ? "opacity-30 cursor-not-allowed" : ""}
            `}
            title="Undo (Ctrl+Z)"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          {/* Redo */}
          <button
            onClick={redo}
            disabled={redoStack.length === 0}
            className={`rounded-lg p-1.5 border border-zinc-800 bg-zinc-950/40 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-colors
              ${redoStack.length === 0 ? "opacity-30 cursor-not-allowed" : ""}
            `}
            title="Redo (Ctrl+Y)"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>

          <span className="text-zinc-800 font-light mx-1">|</span>

          {/* Export Schema */}
          <button
            onClick={handleExportJSON}
            className="rounded-lg px-2.5 py-1.5 border border-zinc-800 bg-zinc-950/40 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-all flex items-center gap-1.5 text-[10px] font-semibold"
            title="Export workflow schema"
          >
            <Download className="h-3.5 w-3.5 text-zinc-500" />
            <span>Export</span>
          </button>

          {/* Import Schema */}
          <label
            className="rounded-lg px-2.5 py-1.5 border border-zinc-800 bg-zinc-950/40 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-all flex items-center gap-1.5 text-[10px] font-semibold cursor-pointer"
            title="Import workflow schema"
          >
            <Upload className="h-3.5 w-3.5 text-zinc-500" />
            <span>Import</span>
            <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
          </label>
        </div>

        {/* Right Operations */}
        <div className="flex items-center gap-4">
          {nodes.filter((n) => n.selected).length > 0 && (
            <button
              onClick={handleRunSelectedNodes}
              disabled={isRunning}
              className={`flex items-center gap-2 px-3 py-1.5 font-semibold text-xs rounded-lg transition-all shadow-lg border border-purple-500/30
                ${
                  isRunning
                    ? "bg-purple-900/20 text-purple-400/50 cursor-not-allowed"
                    : "bg-zinc-800 hover:bg-zinc-700 hover:border-purple-400 text-zinc-100 shadow-zinc-950/20"
                }
              `}
            >
              <Play className="h-3.5 w-3.5 fill-current text-purple-400" />
              <span>
                {nodes.filter((n) => n.selected).length === 1
                  ? "Run Selected Node"
                  : `Run Selected Nodes (${nodes.filter((n) => n.selected).length})`}
              </span>
            </button>
          )}

          <button
            onClick={handleRunWorkflow}
            disabled={isRunning}
            className={`flex items-center gap-2 px-4 py-1.5 font-semibold text-xs rounded-lg transition-all shadow-lg
              ${
                isRunning
                  ? "bg-purple-900/60 border border-purple-500/20 text-purple-400 cursor-not-allowed"
                  : "bg-purple-600 hover:bg-purple-500 border border-purple-500/50 hover:border-purple-400 text-white shadow-purple-600/10"
              }
            `}
          >
            {isRunning ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Running Workflow...</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Run Workflow</span>
              </>
            )}
          </button>


          <button
            onClick={() => setHistoryOpen(!historyOpen)}
            className={`p-1.5 rounded-lg border transition-all cursor-pointer hover:scale-105 active:scale-95
              ${
                historyOpen
                  ? "bg-zinc-850 border-zinc-700 text-purple-400"
                  : "bg-zinc-950/40 border-zinc-800 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              }
            `}
            title="Toggle execution history"
          >
            <History className="h-4 w-4" />
          </button>

          <span className="text-zinc-850">|</span>

          <UserButton />
        </div>
      </header>

      {/* Workspace Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Inspector */}
        <PropertySidebar />

        {/* React Flow Canvas Container */}
        <div className="flex-1 h-full relative bg-zinc-950">
          {/* Floating properties sidebar open toggle */}
          {!leftSidebarOpen && (
            <button
              onClick={() => setLeftSidebarOpen(true)}
              className="absolute left-4 top-4 z-40 flex items-center justify-center p-2 bg-zinc-900/90 border border-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 shadow-2xl transition-all duration-150 active:scale-95 cursor-pointer"
              title="Open properties panel"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          {/* Save Status Indicator Pill */}
          {saveStatus !== "idle" && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 px-4 py-1.5 bg-zinc-900/90 border border-zinc-800 rounded-full shadow-2xl backdrop-blur-sm animate-in fade-in slide-in-from-top-2 duration-200">
              {saveStatus === "saving" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-purple-400" />
                  <span className="text-xs font-semibold text-zinc-400">Saving...</span>
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500 font-bold animate-in zoom-in-50 duration-200" />
                  <span className="text-xs font-semibold text-emerald-500">Saved</span>
                </>
              )}
            </div>
          )}

          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            minZoom={0.05}
            maxZoom={4}
            fitView
            proOptions={{ hideAttribution: true }}
            className="w-full h-full"
          >
            <Background color="#52525b" gap={20} size={1.2} variant={BackgroundVariant.Dots} />
            <Controls className="bg-zinc-900 border border-zinc-800 rounded-lg shadow-xl text-zinc-400 fill-zinc-400 [&_button]:border-zinc-800 [&_button]:bg-zinc-900 [&_button:hover]:bg-zinc-800 [&_path]:fill-zinc-300" />
            <MiniMap
              className="bg-zinc-900/90 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl [&_.react-flow__minimap-mask]:fill-zinc-950/60"
              nodeColor={(node) => {
                if (node.type === "requestInputs") return "#a855f7";
                if (node.type === "cropImage") return "#3b82f6";
                if (node.type === "gemini") return "#06b6d4";
                if (node.type === "response") return "#10b981";
                return "#27272a";
              }}
              maskColor="rgba(9, 9, 11, 0.7)"
            />

            {/* Bottom Toolbar Selector Trigger */}
            <Panel position="bottom-center">
              <button
                type="button"
                onClick={() => setPickerOpen(!pickerOpen)}
                className="flex items-center gap-2 px-4 py-2 border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-900 text-purple-400 font-semibold text-xs rounded-full shadow-2xl transition-all hover:scale-105"
              >
                <Plus className="h-4 w-4 text-purple-400" />
                <span>Add Node</span>
              </button>
            </Panel>
          </ReactFlow>

          {/* Node Floating Picker Modal */}
          {pickerOpen && <NodePicker onClose={() => setPickerOpen(false)} />}
        </div>

        {/* Right History Panel */}
        {historyOpen && (
          <HistoryPanel workflowId={id} onClose={() => setHistoryOpen(false)} />
        )}
      </div>
    </div>
  );
}
