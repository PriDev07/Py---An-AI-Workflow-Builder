"use client";

import React from "react";
import { Handle, Position, useEdges } from "@xyflow/react";
import { NodeWrapper } from "./NodeWrapper";
import { useWorkflowStore } from "@/store/workflowStore";
import { Crop, Image as ImageIcon } from "lucide-react";

export function CropImageNode({ id, selected }: { id: string; selected?: boolean }) {
  const node = useWorkflowStore((state) => state.nodes.find((n) => n.id === id));
  const updateNodeData = useWorkflowStore((state) => state.updateNodeData);
  const nodeResult = useWorkflowStore((state) => state.nodeResults[id]);
  const edges = useEdges();

  if (!node) return null;

  const data = node.data;
  const xVal = typeof data.x === "number" ? data.x : 0;
  const yVal = typeof data.y === "number" ? data.y : 0;
  const wVal = typeof data.width === "number" ? data.width : 100;
  const hVal = typeof data.height === "number" ? data.height : 100;

  // Check if target handles are connected
  const isImageConnected = edges.some((e) => e.target === id && e.targetHandle === "input_image");
  const isXConnected = edges.some((e) => e.target === id && e.targetHandle === "x");
  const isYConnected = edges.some((e) => e.target === id && e.targetHandle === "y");
  const isWConnected = edges.some((e) => e.target === id && e.targetHandle === "width");
  const isHConnected = edges.some((e) => e.target === id && e.targetHandle === "height");

  const handleSliderChange = (param: string, value: number) => {
    updateNodeData(id, { [param]: value });
  };

  return (
    <NodeWrapper id={id} selected={selected} title="Crop Image" icon={<Crop className="h-4 w-4 text-purple-400" />}>
      <div className="space-y-3.5 text-xs">
        {/* Input Image Connection Handle */}
        <div className="relative flex items-center justify-between py-1 border-b border-zinc-800/40">
          <span className="text-zinc-400 font-medium flex items-center gap-1.5">
            <ImageIcon className="h-3 w-3 text-purple-400" />
            Input Image
          </span>
          <span className={`text-[10px] ${isImageConnected ? "text-purple-400 font-semibold" : "text-zinc-600"}`}>
            {isImageConnected ? "Wired" : "Connect handle"}
          </span>
          <Handle
            type="target"
            position={Position.Left}
            id="input_image"
            style={{
              left: "-8px",
              width: 12,
              height: 12,
              background: "#3b82f6",
              border: "3px solid #ffffff",
              boxShadow: "0 0 0 1.5px rgba(0,0,0,0.15)",
            }}
          />
        </div>

        {/* Sliders for manual settings */}
        {/* X Position */}
        <div className="relative space-y-1">
          <div className="flex justify-between text-zinc-400 font-medium">
            <span>X Position</span>
            <span className="font-mono text-zinc-500">{xVal}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={xVal}
            disabled={isXConnected}
            onChange={(e) => handleSliderChange("x", Number(e.target.value))}
            className={`w-full accent-purple-500 h-1 bg-zinc-800 rounded-lg cursor-pointer ${isXConnected ? "opacity-30 cursor-not-allowed" : ""}`}
          />
          <Handle
            type="target"
            position={Position.Left}
            id="x"
            style={{
              left: "-8px",
              width: 12,
              height: 12,
              background: "#10b981",
              border: "3px solid #ffffff",
              boxShadow: "0 0 0 1.5px rgba(0,0,0,0.15)",
            }}
          />
        </div>

        {/* Y Position */}
        <div className="relative space-y-1">
          <div className="flex justify-between text-zinc-400 font-medium">
            <span>Y Position</span>
            <span className="font-mono text-zinc-500">{yVal}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={yVal}
            disabled={isYConnected}
            onChange={(e) => handleSliderChange("y", Number(e.target.value))}
            className={`w-full accent-purple-500 h-1 bg-zinc-800 rounded-lg cursor-pointer ${isYConnected ? "opacity-30 cursor-not-allowed" : ""}`}
          />
          <Handle
            type="target"
            position={Position.Left}
            id="y"
            style={{
              left: "-8px",
              width: 12,
              height: 12,
              background: "#10b981",
              border: "3px solid #ffffff",
              boxShadow: "0 0 0 1.5px rgba(0,0,0,0.15)",
            }}
          />
        </div>

        {/* Width */}
        <div className="relative space-y-1">
          <div className="flex justify-between text-zinc-400 font-medium">
            <span>Width</span>
            <span className="font-mono text-zinc-500">{wVal}%</span>
          </div>
          <input
            type="range"
            min="1"
            max="100"
            value={wVal}
            disabled={isWConnected}
            onChange={(e) => handleSliderChange("width", Number(e.target.value))}
            className={`w-full accent-purple-500 h-1 bg-zinc-800 rounded-lg cursor-pointer ${isWConnected ? "opacity-30 cursor-not-allowed" : ""}`}
          />
          <Handle
            type="target"
            position={Position.Left}
            id="width"
            style={{
              left: "-8px",
              width: 12,
              height: 12,
              background: "#10b981",
              border: "3px solid #ffffff",
              boxShadow: "0 0 0 1.5px rgba(0,0,0,0.15)",
            }}
          />
        </div>

        {/* Height */}
        <div className="relative space-y-1">
          <div className="flex justify-between text-zinc-400 font-medium">
            <span>Height</span>
            <span className="font-mono text-zinc-500">{hVal}%</span>
          </div>
          <input
            type="range"
            min="1"
            max="100"
            value={hVal}
            disabled={isHConnected}
            onChange={(e) => handleSliderChange("height", Number(e.target.value))}
            className={`w-full accent-purple-500 h-1 bg-zinc-800 rounded-lg cursor-pointer ${isHConnected ? "opacity-30 cursor-not-allowed" : ""}`}
          />
          <Handle
            type="target"
            position={Position.Left}
            id="height"
            style={{
              left: "-8px",
              width: 12,
              height: 12,
              background: "#10b981",
              border: "3px solid #ffffff",
              boxShadow: "0 0 0 1.5px rgba(0,0,0,0.15)",
            }}
          />
        </div>

        {/* Output handle on the right */}
        <div className="relative flex justify-end items-center py-1 border-t border-zinc-800/40 mt-1">
          <span className="text-[10px] text-purple-400 font-semibold mr-1.5">Output Image</span>
          <Handle
            type="source"
            position={Position.Right}
            id="output_image"
            style={{
              right: "-8px",
              width: 12,
              height: 12,
              background: "#3b82f6",
              border: "3px solid #ffffff",
              boxShadow: "0 0 0 1.5px rgba(0,0,0,0.15)",
            }}
          />
        </div>

        {/* Thumbnail Preview of outputs (if success) */}
        {nodeResult?.outputs?.url && (
          <div className="mt-2 space-y-1.5">
            <span className="text-[10px] text-zinc-500">Cropped Preview:</span>
            <div className="rounded overflow-hidden border border-zinc-800 bg-zinc-950 aspect-video">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={nodeResult.outputs.url}
                alt="Cropped output"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        )}
      </div>
    </NodeWrapper>
  );
}
