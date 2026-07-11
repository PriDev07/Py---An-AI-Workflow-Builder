import { create } from "zustand";
import {
  Node,
  Edge,
  Connection,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  NodeChange,
  EdgeChange,
} from "@xyflow/react";

// Cycle checking (DAG validation)
export function wouldCreateCycle(sourceId: string, targetId: string, edges: Edge[]): boolean {
  const visited = new Set<string>();
  const queue = [targetId];

  while (queue.length > 0) {
    const node = queue.shift()!;
    if (node === sourceId) return true;

    if (!visited.has(node)) {
      visited.add(node);
      const neighbors = edges
        .filter((e) => e.source === node)
        .map((e) => e.target);
      queue.push(...neighbors);
    }
  }

  return false;
}

// Type safety checks
export function isConnectionValid(
  connection: Connection,
  nodes: Node[],
  edges: Edge[]
): boolean {
  if (connection.source === connection.target) return false;

  const sourceNode = nodes.find((n) => n.id === connection.source);
  const targetNode = nodes.find((n) => n.id === connection.target);
  if (!sourceNode || !targetNode) return false;

  // 1. Determine source output type
  let sourceType = "any";
  if (sourceNode.type === "requestInputs") {
    const fields = sourceNode.data["fields"] as any[] | undefined;
    const field = fields?.find((f) => f.id === connection.sourceHandle);
    sourceType = field?.type === "image_field" ? "image" : "text";
  } else if (sourceNode.type === "cropImage") {
    sourceType = "image";
  } else if (sourceNode.type === "gemini") {
    sourceType = "text";
  }

  // 2. Determine target input type
  let targetType = "any";
  if (targetNode.type === "cropImage") {
    targetType = "image"; // Crop accepts only image input
  } else if (targetNode.type === "gemini") {
    if (connection.targetHandle === "image_vision") {
      targetType = "image";
    } else {
      targetType = "text"; // Prompt, System Prompt
    }
  } else if (targetNode.type === "response") {
    targetType = "any"; // Result accepts anything
  }

  // 3. Type compatibility check
  if (sourceType !== "any" && targetType !== "any" && sourceType !== targetType) {
    return false;
  }

  // 4. DAG Cycle check
  if (wouldCreateCycle(connection.source, connection.target, edges)) {
    return false;
  }

  return true;
}

interface WorkflowState {
  nodes: Node[];
  edges: Edge[];
  selectedNodeId: string | null;
  undoStack: string[];
  redoStack: string[];

  // Execution state (live status mapping)
  isRunning: boolean;
  activeRunId: string | null;
  nodeStatuses: Record<string, "IDLE" | "RUNNING" | "SUCCESS" | "FAILED">;
  nodeResults: Record<string, any>;

  // History panel trigger
  historyRuns: any[];

  // Single-node run callback
  runSingleNodeCallback: ((nodeId: string) => Promise<void>) | null;
  setRunSingleNodeCallback: (cb: ((nodeId: string) => Promise<void>) | null) => void;

  setNodes: (nodes: Node[]) => void;
  setEdges: (edges: Edge[]) => void;
  leftSidebarOpen: boolean;
  setLeftSidebarOpen: (open: boolean) => void;
  theme: "dark" | "light";
  setTheme: (theme: "dark" | "light") => void;
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  
  addNode: (type: "cropImage" | "gemini") => void;
  deleteNode: (nodeId: string) => void;
  duplicateNode: (nodeId: string, withEdges: boolean) => void;
  toggleLockNode: (nodeId: string) => void;
  resetNodeState: (nodeId: string) => void;
  updateNodeData: (nodeId: string, data: any) => void;
  selectNode: (nodeId: string | null) => void;
  
  // Undo/Redo
  takeSnapshot: () => void;
  undo: () => void;
  redo: () => void;

  // Run execution
  startRun: (runId: string, scope: "FULL" | "PARTIAL" | "SINGLE") => void;
  updateRunStatus: (status: string, nodeResults: Record<string, any>) => void;
  clearRunState: () => void;
  setHistoryRuns: (runs: any[]) => void;
}

const initialNodes: Node[] = [
  {
    id: "request-inputs",
    type: "requestInputs",
    position: { x: 50, y: 150 },
    data: {
      label: "Request Inputs",
      fields: [
        {
          id: "field-text-1",
          name: "text_field",
          type: "text_field",
          value: "",
        },
        {
          id: "field-image-1",
          name: "image_field",
          type: "image_field",
          value: "",
        },
      ],
    },
    deletable: false,
  },
  {
    id: "response",
    type: "response",
    position: { x: 1250, y: 250 },
    data: {
      label: "Response",
      results: {},
    },
    deletable: false,
  },
];

const initialEdges: Edge[] = [];

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  nodes: initialNodes,
  edges: initialEdges,
  selectedNodeId: null,
  leftSidebarOpen: true,
  theme: "light",
  undoStack: [],
  redoStack: [],

  isRunning: false,
  activeRunId: null,
  nodeStatuses: {},
  nodeResults: {},
  historyRuns: [],

  runSingleNodeCallback: null,
  setRunSingleNodeCallback: (cb) => set({ runSingleNodeCallback: cb }),

  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),

  onNodesChange: (changes) => {
    // If changes involve position or selectable state, we apply.
    // To prevent storing snapshots on intermediate node moves, we only snapshot on meaningful actions.
    const beforeNodes = get().nodes;
    const nextNodes = applyNodeChanges(changes, beforeNodes);
    
    // Check if node selection changed with multiple concurrent changes support
    const selectTrueChange = changes.find((c) => c.type === "select" && (c as any).selected);
    const selectFalseChange = changes.find((c) => c.type === "select" && !(c as any).selected);
    
    let selectedNodeId = get().selectedNodeId;
    let leftSidebarOpen = get().leftSidebarOpen;

    if (selectTrueChange) {
      selectedNodeId = (selectTrueChange as any).id;
      leftSidebarOpen = true; // Auto-open when selecting a node
    } else if (selectFalseChange) {
      if ((selectFalseChange as any).id === selectedNodeId) {
        selectedNodeId = null;
      }
    }

    set({ nodes: nextNodes, selectedNodeId, leftSidebarOpen });
  },

  onEdgesChange: (changes) => {
    const beforeEdges = get().edges;
    set({ edges: applyEdgeChanges(changes, beforeEdges) });
  },

  onConnect: (connection) => {
    const { nodes, edges } = get();
    if (!isConnectionValid(connection, nodes, edges)) {
      return;
    }

    get().takeSnapshot();
    
    const animatedPurpleEdge: Edge = {
      ...connection,
      id: `e-${connection.source}-${connection.target}-${connection.sourceHandle}-${connection.targetHandle}`,
      animated: true,
    } as Edge;

    set({
      edges: addEdge(animatedPurpleEdge, edges),
      redoStack: [],
    });
  },

  addNode: (type) => {
    get().takeSnapshot();
    const { nodes } = get();
    
    // Find nice coordinates
    const x = 400 + Math.random() * 200;
    const y = 150 + Math.random() * 200;
    const id = `${type}-${Date.now()}`;

    const newNode: Node = {
      id,
      type,
      position: { x, y },
      data:
        type === "cropImage"
          ? {
              label: "Crop Image",
              x: 0,
              y: 0,
              width: 100,
              height: 100,
            }
          : {
              label: "Gemini 3.1 Pro",
              model: "gemini-2.5-flash",
              prompt: "",
              systemPrompt: "",
              temperature: 0.7,
              topP: 0.9,
            },
    };

    set({
      nodes: [...nodes, newNode],
      redoStack: [],
    });
  },

  deleteNode: (nodeId) => {
    // Request Inputs and Response nodes cannot be deleted
    if (nodeId === "request-inputs" || nodeId === "response") return;

    get().takeSnapshot();
    const { nodes, edges } = get();

    set({
      nodes: nodes.filter((n) => n.id !== nodeId),
      edges: edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
      selectedNodeId: get().selectedNodeId === nodeId ? null : get().selectedNodeId,
      redoStack: [],
    });
  },

  updateNodeData: (nodeId, data) => {
    get().takeSnapshot();
    const { nodes } = get();
    
    set({
      nodes: nodes.map((node) => {
        if (node.id === nodeId) {
          return {
            ...node,
            data: { ...node.data, ...data },
          };
        }
        return node;
      }),
      redoStack: [],
    });
  },

  setLeftSidebarOpen: (open) => set({ leftSidebarOpen: open }),
  setTheme: (theme) => set({ theme }),
  selectNode: (nodeId) => set((state) => ({
    selectedNodeId: nodeId,
    leftSidebarOpen: nodeId ? true : state.leftSidebarOpen,
  })),

  takeSnapshot: () => {
    const { nodes, edges, undoStack } = get();
    const snapshot = JSON.stringify({ nodes, edges });
    
    // Prevent consecutive identical snapshots
    if (undoStack.length > 0 && undoStack[undoStack.length - 1] === snapshot) {
      return;
    }

    set({
      undoStack: [...undoStack, snapshot].slice(-50),
    });
  },

  undo: () => {
    const { undoStack, redoStack, nodes, edges } = get();
    if (undoStack.length === 0) return;

    const currentSnapshot = JSON.stringify({ nodes, edges });
    const previousSnapshotStr = undoStack[undoStack.length - 1];
    const previousSnapshot = JSON.parse(previousSnapshotStr);

    set({
      nodes: previousSnapshot.nodes,
      edges: previousSnapshot.edges,
      undoStack: undoStack.slice(0, -1),
      redoStack: [...redoStack, currentSnapshot],
    });
  },

  redo: () => {
    const { undoStack, redoStack, nodes, edges } = get();
    if (redoStack.length === 0) return;

    const currentSnapshot = JSON.stringify({ nodes, edges });
    const nextSnapshotStr = redoStack[redoStack.length - 1];
    const nextSnapshot = JSON.parse(nextSnapshotStr);

    set({
      nodes: nextSnapshot.nodes,
      edges: nextSnapshot.edges,
      undoStack: [...undoStack, currentSnapshot],
      redoStack: redoStack.slice(0, -1),
    });
  },

  startRun: (runId, scope) => {
    const { nodes } = get();
    const initialStatuses: Record<string, "IDLE" | "RUNNING"> = {};
    
    nodes.forEach((n) => {
      initialStatuses[n.id] = "IDLE";
    });

    set({
      isRunning: true,
      activeRunId: runId,
      nodeStatuses: initialStatuses,
      nodeResults: {},
    });
  },

  updateRunStatus: (status, nodeResults) => {
    const statuses: Record<string, any> = {};
    const results: Record<string, any> = {};

    Object.entries(nodeResults).forEach(([nodeId, res]: [string, any]) => {
      statuses[nodeId] = res.status;
      results[nodeId] = res;
    });

    // Update matching active run in historyRuns list in real time
    const { activeRunId, historyRuns } = get();
    const updatedHistoryRuns = historyRuns.map((run) => {
      if (run.id === activeRunId) {
        return {
          ...run,
          status,
          nodeResults: { ...run.nodeResults, ...results },
        };
      }
      return run;
    });

    const isFinished = ["SUCCESS", "COMPLETED", "FAILED", "CANCELLED", "CRASHED"].includes(status);

    set({
      nodeStatuses: { ...get().nodeStatuses, ...statuses },
      nodeResults: { ...get().nodeResults, ...results },
      isRunning: !isFinished,
      historyRuns: updatedHistoryRuns,
    });
  },

  clearRunState: () => {
    set({
      isRunning: false,
      activeRunId: null,
      nodeStatuses: {},
      nodeResults: {},
    });
  },

  duplicateNode: (nodeId, withEdges) => {
    get().takeSnapshot();
    const { nodes, edges } = get();
    const nodeToDuplicate = nodes.find((n) => n.id === nodeId);
    if (!nodeToDuplicate) return;

    const newId = `${nodeToDuplicate.type}-${Date.now()}`;
    const duplicatedNode: Node = {
      ...nodeToDuplicate,
      id: newId,
      position: {
        x: nodeToDuplicate.position.x + 40,
        y: nodeToDuplicate.position.y + 40,
      },
      selected: false,
      // reset dragging & deleting to default true on new duplication
      draggable: true,
      deletable: true,
    };

    let newEdges = [...edges];
    if (withEdges) {
      const edgesToDuplicate = edges.filter(
        (e) => e.source === nodeId || e.target === nodeId
      );

      const duplicatedEdges = edgesToDuplicate.map((edge) => {
        const isSource = edge.source === nodeId;
        const sourceId = isSource ? newId : edge.source;
        const targetId = isSource ? edge.target : newId;
        const edgeId = `e-${sourceId}-${targetId}-${edge.sourceHandle}-${edge.targetHandle}-${Date.now()}`;
        return {
          ...edge,
          id: edgeId,
          source: sourceId,
          target: targetId,
        };
      });
      newEdges = [...newEdges, ...duplicatedEdges];
    }

    set({
      nodes: [...nodes, duplicatedNode],
      edges: newEdges,
      redoStack: [],
    });
  },

  toggleLockNode: (nodeId) => {
    get().takeSnapshot();
    const { nodes } = get();
    set({
      nodes: nodes.map((n) => {
        if (n.id === nodeId) {
          const isLocked = n.draggable === false;
          return {
            ...n,
            draggable: isLocked ? true : false,
            deletable: isLocked ? true : false,
          };
        }
        return n;
      }),
      redoStack: [],
    });
  },
 
  resetNodeState: (nodeId) => {
    get().takeSnapshot();
    const { nodeStatuses, nodeResults } = get();
    const nextStatuses = { ...nodeStatuses };
    const nextResults = { ...nodeResults };
    delete nextStatuses[nodeId];
    delete nextResults[nodeId];
    set({
      nodeStatuses: nextStatuses,
      nodeResults: nextResults,
      redoStack: [],
    });
  },

  setHistoryRuns: (runs) => set({ historyRuns: runs }),
}));
