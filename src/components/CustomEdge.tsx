import React, { useState } from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  useReactFlow,
  type EdgeProps,
} from "@xyflow/react";
import { X } from "lucide-react";
import { useWorkflowStore } from "@/store/workflowStore";

export default function CustomEdge(props: EdgeProps) {
  const {
    id,
    source,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    style = {},
    markerEnd,
    selected,
    sourceHandleId,
  } = props;

  const { setEdges } = useReactFlow();
  const [isHovered, setIsHovered] = useState(false);

  // Look up source node from store
  const sourceNode = useWorkflowStore((state) =>
    state.nodes.find((n) => n.id === source)
  );

  // Safely resolve handle ID to handle either React Flow version format
  const handleId = sourceHandleId || (props as any).sourceHandle;

  // Determine connection data type
  let connectionType = "text";
  if (sourceNode) {
    if (sourceNode.type === "requestInputs") {
      const fields = (sourceNode.data?.fields as any[]) || [];
      const field = fields.find((f) => f.id === handleId);
      connectionType = field?.type === "image_field" ? "image" : "text";
    } else if (sourceNode.type === "cropImage") {
      connectionType = "image";
    } else if (sourceNode.type === "gemini") {
      connectionType = "text";
    }
  }

  // Determine edge color based on connection type
  let baseColor = "#a855f7"; // purple (default fallback)
  let activeColor = "#c084fc"; // light purple

  if (connectionType === "image") {
    baseColor = "#3b82f6"; // Blue for image
    activeColor = "#60a5fa"; // Light Blue
  } else if (connectionType === "text") {
    baseColor = "#f97316"; // Orange for text
    activeColor = "#fb923c"; // Light Orange
  } else if (connectionType === "number") {
    baseColor = "#10b981"; // Green for number
    activeColor = "#34d399"; // Light Green
  }

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const onEdgeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEdges((edges) => edges.filter((edge) => edge.id !== id));
  };

  return (
    <g
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Invisible thicker path to make hovering/interaction easier */}
      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={15}
        className="react-flow__edge-interaction"
        style={{ cursor: "pointer" }}
      />
      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          stroke: isHovered || selected ? activeColor : baseColor,
          strokeWidth: isHovered || selected ? 3 : 2,
          transition: "stroke 0.2s, stroke-width 0.2s",
        }}
      />
      
      {(isHovered || selected) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: "all",
            }}
            className="nodrag nopan"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            <button
              onClick={onEdgeClick}
              className="flex items-center justify-center w-5 h-5 bg-zinc-900 border border-zinc-700 hover:border-red-500/50 hover:bg-red-950/80 text-zinc-400 hover:text-red-400 rounded-full shadow-lg cursor-pointer transition-all hover:scale-110 active:scale-95"
              title="Delete connection"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </EdgeLabelRenderer>
      )}
    </g>
  );
}
