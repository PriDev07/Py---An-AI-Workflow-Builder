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
  useStore,
  useReactFlow,
  ReactFlowProvider,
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
  Map,
  X,
  Minimize2,
  Clock,
  Folder,
  File,
  ChevronLeft,
  Command,
  ZoomIn,
  ZoomOut,
  Maximize,
  LayoutGrid,
  Move,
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
function WorkflowBuilderInner() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // React Flow hooks
  const reactFlowInstance = useReactFlow();
  const zoom = useStore((store) => store.transform[2]);
  const zoomPercentage = Math.round(zoom * 100);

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
  const [showMiniMap, setShowMiniMap] = useState(true);
  const [isCloseHovered, setIsCloseHovered] = useState(false);
  const [isMinimapHovered, setIsMinimapHovered] = useState(false);
  const [folderMenuOpen, setFolderMenuOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [isPanMode, setIsPanMode] = useState(true);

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
          // Only fall back if the model is not in our list of supported options
          const supportedModels = [
            "gemini-2.5-flash",
            "gemini-3.1-pro-preview",
            "gemini-2.5-pro",
            "gemini-2.0-flash",
          ];
          const sanitizedNodes = parsed.nodes.map((node: any) => {
            if (node.type === "gemini" && node.data) {
              const currentModel = node.data.model;
              if (!supportedModels.includes(currentModel)) {
                node.data = {
                  ...node.data,
                  model: "gemini-2.5-flash",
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
    <div style={{ display: "flex", flexDirection: "row", height: "100vh", width: "100vw", overflow: "hidden", background: "#fbfbfb", position: "relative" }}>
      {/* Realtime Subscription Hook component wrapper */}
      {runCredentials?.triggerRunId && runCredentials?.publicAccessToken && (
        <RealtimeSync
          triggerRunId={runCredentials.triggerRunId}
          publicAccessToken={runCredentials.publicAccessToken}
          runId={runCredentials.runId}
          onFinished={handleRunFinished}
        />
      )}

      {/* Workspace Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Inspector */}
        <PropertySidebar />

        {/* React Flow Canvas Container */}
        <div className="flex-1 h-full relative" style={{ background: "#ffffff" }}>
        {/* Floating properties sidebar open toggle */}
        {!leftSidebarOpen && (
          <button
            onClick={() => setLeftSidebarOpen(true)}
            className="lm-btn-icon"
            style={{ position: "absolute", left: 12, top: 12, zIndex: 40, padding: 7, boxShadow: "0 2px 8px rgba(0,0,0,0.1)", background: "#fff", border: "1px solid #e8e8e8" }}
            title="Open properties panel"
          >
            <PanelLeftOpen style={{ width: 15, height: 15 }} />
          </button>
        )}
          {/* Save Status Indicator Pill */}
          {saveStatus !== "idle" && (
            <div style={{ position: "absolute", top: 12, left: "50%", transform: "translateX(-50%)", zIndex: 50, display: "flex", alignItems: "center", gap: 7, padding: "5px 14px", background: "#fff", border: "1px solid #e8e8e8", borderRadius: 99, boxShadow: "0 4px 16px rgba(0,0,0,0.12)" }}>
              {saveStatus === "saving" ? (
                <>
                  <Loader2 style={{ width: 13, height: 13, color: "#a855f7" }} className="animate-spin" />
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: "#888" }}>Saving...</span>
                </>
              ) : (
                <>
                  <Check style={{ width: 13, height: 13, color: "#10b981" }} />
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: "#10b981" }}>Saved</span>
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
            panOnDrag={isPanMode ? true : [1, 2]}
            selectionOnDrag={!isPanMode}
            className="w-full h-full"
          >
            {showGrid && <Background color="#a1a1aa" gap={20} size={1.5} variant={BackgroundVariant.Dots} />}

            {/* Collapsible Canvas controls (Bottom-Left) */}
            <Panel position="bottom-left" style={{ margin: 0, padding: 12, overflow: "visible" }}>
              {!controlsOpen ? (
                /* Closed Control Square Button */
                <button
                  onClick={() => setControlsOpen(true)}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e4e4e7",
                    borderRadius: 16,
                    width: 44,
                    height: 44,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
                    color: "#374151",
                    transition: "background 0.15s, color 0.15s"
                  }}
                  title="Expand controls"
                >
                  <ChevronRight style={{ width: 18, height: 18 }} />
                </button>
              ) : (
                /* Open Controls Pill Bar */
                <div
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e4e4e7",
                    borderRadius: 16,
                    height: 44,
                    display: "flex",
                    alignItems: "center",
                    padding: "0 14px",
                    gap: 12,
                    boxShadow: "0 4px 16px rgba(0, 0, 0, 0.08)",
                  }}
                >
                  {/* Collapse button */}
                  <button
                    onClick={() => setControlsOpen(false)}
                    style={{
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#71717a",
                      padding: 0
                    }}
                    title="Collapse controls"
                  >
                    <ChevronLeft style={{ width: 16, height: 16 }} />
                  </button>

                  {/* Divider */}
                  <div style={{ width: 1, height: 16, background: "#e4e4e7" }} />

                  {/* Group 1: Undo & Redo & Command */}
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button
                      onClick={undo}
                      disabled={undoStack.length === 0}
                      style={{
                        background: "transparent",
                        border: "none",
                        cursor: undoStack.length === 0 ? "not-allowed" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: undoStack.length === 0 ? "#d4d4d8" : "#374151",
                        padding: 0
                      }}
                      title="Undo (Ctrl+Z)"
                    >
                      <RotateCcw style={{ width: 16, height: 16 }} />
                    </button>

                    <button
                      onClick={redo}
                      disabled={redoStack.length === 0}
                      style={{
                        background: "transparent",
                        border: "none",
                        cursor: redoStack.length === 0 ? "not-allowed" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: redoStack.length === 0 ? "#d4d4d8" : "#374151",
                        padding: 0
                      }}
                      title="Redo (Ctrl+Y)"
                    >
                      <RotateCw style={{ width: 16, height: 16 }} />
                    </button>

                    <button
                      style={{
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#374151",
                        padding: 0
                      }}
                      title="Command shortcuts"
                    >
                      <Command style={{ width: 15, height: 15 }} />
                    </button>
                  </div>

                  {/* Divider */}
                  <div style={{ width: 1, height: 16, background: "#e4e4e7" }} />

                  {/* Group 2: Zoom Out, Percentage, Zoom In */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <button
                      onClick={() => reactFlowInstance.zoomOut()}
                      style={{
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#374151",
                        padding: 0
                      }}
                      title="Zoom Out"
                    >
                      <ZoomOut style={{ width: 16, height: 16 }} />
                    </button>

                    <span style={{ fontSize: 11.5, fontWeight: 600, color: "#52525b", minWidth: 32, textAlign: "center" }}>
                      {zoomPercentage}%
                    </span>

                    <button
                      onClick={() => reactFlowInstance.zoomIn()}
                      style={{
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#374151",
                        padding: 0
                      }}
                      title="Zoom In"
                    >
                      <ZoomIn style={{ width: 16, height: 16 }} />
                    </button>
                  </div>

                  {/* Divider */}
                  <div style={{ width: 1, height: 16, background: "#e4e4e7" }} />

                  {/* Group 3: Fit View, Toggle Grid, Toggle Pan */}
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button
                      onClick={() => reactFlowInstance.fitView()}
                      style={{
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#374151",
                        padding: 0
                      }}
                      title="Fit to Screen"
                    >
                      <Maximize style={{ width: 15, height: 15 }} />
                    </button>

                    <button
                      onClick={() => setShowGrid(!showGrid)}
                      style={{
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: showGrid ? "#3b82f6" : "#71717a",
                        padding: 0
                      }}
                      title="Toggle grid background"
                    >
                      <LayoutGrid style={{ width: 16, height: 16 }} />
                    </button>

                    <button
                      onClick={() => setIsPanMode(!isPanMode)}
                      style={{
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: isPanMode ? "#3b82f6" : "#71717a",
                        padding: 0
                      }}
                      title="Toggle Pan Mode"
                    >
                      <Move style={{ width: 16, height: 16 }} />
                    </button>
                  </div>
                </div>
              )}
            </Panel>

            {/* Floating Top-Left Panel (Workflow Name + Undo/Redo/Sample) */}
            <Panel position="top-left" style={{ margin: 0, padding: 12, display: "flex", alignItems: "center", gap: 10, transition: "margin-left 0.2s", marginLeft: leftSidebarOpen ? 0 : 44 }}>
              <div
                style={{
                  background: "#ffffff",
                  border: "1px solid #e4e4e7",
                  borderRadius: 9999,
                  height: 42,
                  display: "flex",
                  alignItems: "center",
                  padding: "0 16px 0 12px",
                  gap: 12,
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
                }}
              >
                {/* Back button */}
                <Link
                  href="/"
                  onClick={() => useWorkflowStore.getState().clearRunState()}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    color: "#52525b",
                    textDecoration: "none",
                    transition: "background 0.1s"
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = "#f4f4f5"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                >
                  <ArrowLeft style={{ width: 16, height: 16 }} />
                </Link>

                {/* Vertical Divider */}
                <div style={{ width: 1, height: 16, background: "#e4e4e7" }} />

                {/* Workflow Name */}
                {isEditingName ? (
                  <form onSubmit={handleRename} style={{ display: "flex", alignItems: "center" }}>
                    <input
                      type="text"
                      value={workflowName}
                      onChange={(e) => setWorkflowName(e.target.value)}
                      onBlur={() => setIsEditingName(false)}
                      style={{
                        background: "transparent",
                        border: "none",
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#18181b",
                        outline: "none",
                        width: 160,
                        padding: 0
                      }}
                      autoFocus
                    />
                  </form>
                ) : (
                  <h1
                    onDoubleClick={() => setIsEditingName(true)}
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#18181b",
                      cursor: "pointer",
                      maxWidth: 180,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      margin: 0
                    }}
                    title="Double-click to rename"
                  >
                    {workflowName}
                  </h1>
                )}
              </div>

              {/* Sample loading card */}
              <div
                style={{
                  background: "#ffffff",
                  border: "1px solid #e4e4e7",
                  borderRadius: 9999,
                  height: 42,
                  display: "flex",
                  alignItems: "center",
                  padding: "0 10px",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
                }}
              >
                <button
                  onClick={handleLoadSampleWorkflow}
                  style={{
                    background: "transparent",
                    border: "none",
                    borderRadius: 9999,
                    padding: "4px 10px",
                    fontSize: 11,
                    fontWeight: 600,
                    color: "#52525b",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    transition: "background 0.1s"
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = "#f4f4f5"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                  title="Load sample workflow"
                >
                  <Sparkles style={{ width: 12, height: 12, color: "#a855f7" }} />
                  <span>Sample</span>
                </button>
              </div>
            </Panel>

            {/* Floating Top-Right Panel (Run Workflow + Run Selected + History Clock + User avatar) */}
            <Panel position="top-right" style={{ margin: 0, padding: 12, display: "flex", alignItems: "center", gap: 10 }}>
              {nodes.filter((n) => n.selected).length > 0 && (
                <button
                  onClick={handleRunSelectedNodes}
                  disabled={isRunning}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e4e4e7",
                    borderRadius: 9999,
                    padding: "0 14px",
                    height: 40,
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#a855f7",
                    cursor: isRunning ? "not-allowed" : "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    opacity: isRunning ? 0.6 : 1,
                    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
                  }}
                >
                  <Play style={{ width: 13, height: 13, fill: "#a855f7", color: "#a855f7" }} />
                  <span>Run Selected</span>
                </button>
              )}

              <button
                onClick={handleRunWorkflow}
                disabled={isRunning}
                style={{
                  background: isRunning ? "#e4e4e7" : "#3b82f6",
                  color: isRunning ? "#71717a" : "#ffffff",
                  border: "none",
                  borderRadius: 12,
                  padding: "0 18px",
                  height: 40,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: isRunning ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  boxShadow: "0 4px 12px rgba(59,130,246,0.25)",
                  transition: "background 0.15s, transform 0.1s"
                }}
              >
                {isRunning ? (
                  <>
                    <Loader2 style={{ width: 14, height: 14 }} className="animate-spin" />
                    <span>Running...</span>
                  </>
                ) : (
                  <>
                    <Play style={{ width: 14, height: 14, fill: "currentColor" }} />
                    <span>Run</span>
                  </>
                )}
              </button>

              {/* History open/toggle button */}
              <button
                onClick={() => setHistoryOpen(!historyOpen)}
                style={{
                  background: "#ffffff",
                  color: "#18181b",
                  border: "1px solid #e4e4e7",
                  borderRadius: 12,
                  width: 40,
                  height: 40,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
                  flexShrink: 0,
                  transition: "transform 0.1s"
                }}
                title="Execution history"
              >
                <Clock style={{ width: 18, height: 18 }} />
              </button>

              {/* User Avatar button */}
              <div style={{ flexShrink: 0, display: "flex", alignItems: "center" }}>
                <UserButton />
              </div>
            </Panel>

            <Panel position="bottom-right" style={{ margin: 0, padding: 12, display: "flex", flexDirection: "column", alignItems: "flex-end", overflow: "visible" }}>
              {showMiniMap ? (
                <div
                  onMouseEnter={() => setIsMinimapHovered(true)}
                  onMouseLeave={() => { setIsMinimapHovered(false); setIsCloseHovered(false); }}
                  style={{ position: "relative", overflow: "visible", display: "block", borderRadius: 12, background: "#000000", border: "1px solid #27272a", boxShadow: "0 8px 32px rgba(0,0,0,0.24)", width: 200, height: 135 }}
                >
                  
                  {/* Tooltip 'Hide minimap' */}
                  {isMinimapHovered && isCloseHovered && (
                    <div style={{
                      position: "absolute",
                      top: -46,
                      right: -8,
                      zIndex: 110,
                      background: "#09090b",
                      color: "#ffffff",
                      padding: "6px 12px",
                      borderRadius: 9999,
                      fontSize: 11,
                      fontWeight: 600,
                      boxShadow: "0 4px 14px rgba(0,0,0,0.18)",
                      whiteSpace: "nowrap",
                      pointerEvents: "none",
                      fontFamily: "Inter, sans-serif"
                    }}>
                      Hide minimap
                    </div>
                  )}

                  {/* Collapse button floating outside the top-right corner of the minimap - only visible on hover */}
                  {isMinimapHovered && (
                    <button
                      onClick={() => { setShowMiniMap(false); setIsCloseHovered(false); setIsMinimapHovered(false); }}
                      onMouseEnter={() => setIsCloseHovered(true)}
                      onMouseLeave={() => setIsCloseHovered(false)}
                      style={{
                        position: "absolute",
                        top: -12,
                        right: -12,
                        zIndex: 100,
                        background: "#ffffff",
                        border: "1px solid #e4e4e7",
                        borderRadius: 8,
                        width: 30,
                        height: 30,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                        color: "#71717a",
                        transition: "transform 0.1s, color 0.1s"
                      }}
                      title="Hide minimap"
                    >
                      <Minimize2 style={{ width: 14, height: 14 }} />
                    </button>
                  )}

                  <MiniMap
                    nodeColor={(node) => {
                      if (node.type === "requestInputs") return "#3f3f46"; // zinc-700 / grey
                      if (node.type === "cropImage")    return "#22c55e"; // green-500
                      if (node.type === "gemini")       return "#3b82f6"; // blue-500
                      if (node.type === "response")     return "#3f3f46"; // zinc-700 / grey
                      return "#27272a";
                    }}
                    maskColor="rgba(255, 255, 255, 0.08)"
                    style={{
                      background: "#000000",
                      margin: 0,
                      border: "none",
                      borderRadius: 12,
                      width: 200,
                      height: 135
                    }}
                  />
                </div>
              ) : (
                <button
                  onClick={() => setShowMiniMap(true)}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e4e4e7",
                    borderRadius: 12,
                    width: 42,
                    height: 42,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                    color: "#71717a",
                    transition: "transform 0.1s, color 0.1s"
                  }}
                  title="Show MiniMap"
                >
                  <Map style={{ width: 18, height: 18 }} />
                </button>
              )}
            </Panel>

            {/* Bottom Toolbar Selector (Single Card for Folder/File menu + Add Node) */}
            <Panel position="bottom-center" style={{ margin: 0, padding: 12, overflow: "visible" }}>
              <div
                style={{
                  background: "#ffffff",
                  border: "1px solid #e4e4e7",
                  borderRadius: 16,
                  height: 52,
                  display: "flex",
                  alignItems: "center",
                  padding: "0 22px",
                  gap: 24,
                  boxShadow: "0 4px 16px rgba(0, 0, 0, 0.08)",
                  position: "relative"
                }}
              >
                {/* File/Folder Menu Button */}
                <div style={{ position: "relative", display: "inline-block" }}>
                  <button
                    type="button"
                    onClick={() => setFolderMenuOpen(!folderMenuOpen)}
                    style={{
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#374151",
                      padding: 0,
                      transition: "transform 0.1s, color 0.15s"
                    }}
                    onMouseEnter={e => e.currentTarget.style.color = "#18181b"}
                    onMouseLeave={e => e.currentTarget.style.color = "#374151"}
                    title="Workflow utilities"
                  >
                    <File style={{ width: 20, height: 20 }} />
                  </button>

                  {/* Dropdown Menu */}
                  {folderMenuOpen && (
                    <div
                      style={{
                        position: "absolute",
                        bottom: 60,
                        left: -50,
                        zIndex: 1000,
                        background: "#ffffff",
                        border: "1px solid #e4e4e7",
                        borderRadius: 12,
                        width: 140,
                        boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
                        padding: 6,
                        display: "flex",
                        flexDirection: "column",
                        gap: 4
                      }}
                    >
                      <button
                        onClick={() => { handleExportJSON(); setFolderMenuOpen(false); }}
                        style={{
                          background: "transparent",
                          border: "none",
                          borderRadius: 8,
                          padding: "8px 12px",
                          fontSize: 12,
                          fontWeight: 600,
                          color: "#52525b",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          textAlign: "left",
                          width: "100%",
                          transition: "background 0.1s"
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = "#f4f4f5"}
                        onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                      >
                        <Download style={{ width: 13, height: 13 }} />
                        <span>Export JSON</span>
                      </button>

                      <label
                        style={{
                          background: "transparent",
                          border: "none",
                          borderRadius: 8,
                          padding: "8px 12px",
                          fontSize: 12,
                          fontWeight: 600,
                          color: "#52525b",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          width: "100%",
                          transition: "background 0.1s"
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = "#f4f4f5"}
                        onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                      >
                        <Upload style={{ width: 13, height: 13 }} />
                        <span>Import JSON</span>
                        <input
                          type="file"
                          accept=".json"
                          onChange={(e) => { handleImportJSON(e); setFolderMenuOpen(false); }}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}
                </div>

                {/* Plus/Add Node Button */}
                <button
                  type="button"
                  onClick={() => setPickerOpen(!pickerOpen)}
                  style={{
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#374151",
                    padding: 0,
                    transition: "transform 0.1s, color 0.15s"
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = "#18181b"}
                  onMouseLeave={e => e.currentTarget.style.color = "#374151"}
                  title="Add node"
                >
                  <Plus style={{ width: 22, height: 22 }} />
                </button>
              </div>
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

export default function WorkflowBuilderPage() {
  return (
    <ReactFlowProvider>
      <WorkflowBuilderInner />
    </ReactFlowProvider>
  );
}
