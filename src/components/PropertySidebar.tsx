"use client";

import React from "react";
import { useWorkflowStore } from "@/store/workflowStore";
import { PanelLeftClose, Settings2, ShieldCheck, Database, Sliders } from "lucide-react";

export function PropertySidebar() {
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);
  const nodes = useWorkflowStore((state) => state.nodes);
  const updateNodeData = useWorkflowStore((state) => state.updateNodeData);
  const leftSidebarOpen = useWorkflowStore((state) => state.leftSidebarOpen);
  const setLeftSidebarOpen = useWorkflowStore((state) => state.setLeftSidebarOpen);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  if (!leftSidebarOpen) {
    return null;
  }

  if (!selectedNode) {
    return (
      <div className="w-80 border-r border-zinc-800 bg-zinc-900/40 backdrop-blur-md flex flex-col select-none">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3.5 bg-zinc-950/20">
          <div className="flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-purple-400" />
            <span className="font-semibold text-xs tracking-wider uppercase text-zinc-300">
              Node Properties
            </span>
          </div>
          <button
            onClick={() => setLeftSidebarOpen(false)}
            className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 transition-colors"
            title="Close panel"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 flex flex-col justify-center items-center text-center p-4">
          <Settings2 className="h-8 w-8 text-zinc-700 mb-2 stroke-[1.5]" />
          <span className="text-xs font-semibold text-zinc-500">Property Inspector</span>
          <p className="text-[10px] text-zinc-600 mt-1 max-w-[200px] leading-relaxed">
            Select a node on the canvas to inspect its variables and properties.
          </p>
        </div>
      </div>
    );
  }

  const handleUpdate = (field: string, value: any) => {
    updateNodeData(selectedNode.id, { [field]: value });
  };

  const data = selectedNode.data;
  const cropX = typeof data.x === "number" ? data.x : 0;
  const cropY = typeof data.y === "number" ? data.y : 0;
  const cropW = typeof data.width === "number" ? data.width : 100;
  const cropH = typeof data.height === "number" ? data.height : 100;
  
  const temp = typeof data.temperature === "number" ? data.temperature : 0.7;
  const topP = typeof data.topP === "number" ? data.topP : 0.9;

  return (
    <div className="w-80 border-r border-zinc-800 bg-zinc-900/80 backdrop-blur-md flex flex-col select-none">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3.5 bg-zinc-950/20">
        <div className="flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-purple-400 animate-pulse" />
          <span className="font-semibold text-xs tracking-wider uppercase text-zinc-300">
            Node Properties
          </span>
        </div>
        <button
          onClick={() => setLeftSidebarOpen(false)}
          className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 transition-colors"
          title="Close panel"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
        {/* Node Metadata */}
        <div className="space-y-1.5">
          <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Node ID</label>
          <div className="font-mono text-[10px] bg-zinc-950 border border-zinc-850 p-2 rounded text-zinc-400 select-all">
            {selectedNode.id}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Type</label>
          <div className="flex items-center gap-1.5 font-semibold text-zinc-300">
            <span className="h-1.5 w-1.5 rounded-full bg-purple-500"></span>
            {selectedNode.type}
          </div>
        </div>

        <div className="border-t border-zinc-800/80 pt-4 space-y-4">
          {/* Node Specific Properties */}
          {selectedNode.type === "requestInputs" && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-zinc-400 font-semibold mb-1">
                <Database className="h-3.5 w-3.5 text-purple-400" />
                <span>Input Variables</span>
              </div>
              <p className="text-[10px] text-zinc-500 leading-relaxed">
                Add input variables directly inside the node block. Wire output handles to downstream Gemini or Crop nodes.
              </p>
            </div>
          )}

          {selectedNode.type === "cropImage" && (
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 text-zinc-400 font-semibold mb-1">
                <Sliders className="h-3.5 w-3.5 text-purple-400" />
                <span>Crop Coordinates</span>
              </div>

              {/* Range settings */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-zinc-500">
                    <span>X Position (%)</span>
                    <span className="font-mono text-zinc-300">{cropX}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={cropX}
                    onChange={(e) => handleUpdate("x", Number(e.target.value))}
                    className="w-full accent-purple-500 h-1 bg-zinc-800 rounded"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-zinc-500">
                    <span>Y Position (%)</span>
                    <span className="font-mono text-zinc-300">{cropY}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={cropY}
                    onChange={(e) => handleUpdate("y", Number(e.target.value))}
                    className="w-full accent-purple-500 h-1 bg-zinc-800 rounded"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-zinc-500">
                    <span>Width (%)</span>
                    <span className="font-mono text-zinc-300">{cropW}%</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={cropW}
                    onChange={(e) => handleUpdate("width", Number(e.target.value))}
                    className="w-full accent-purple-500 h-1 bg-zinc-800 rounded"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-zinc-500">
                    <span>Height (%)</span>
                    <span className="font-mono text-zinc-300">{cropH}%</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={cropH}
                    onChange={(e) => handleUpdate("height", Number(e.target.value))}
                    className="w-full accent-purple-500 h-1 bg-zinc-800 rounded"
                  />
                </div>
              </div>
            </div>
          )}

          {selectedNode.type === "gemini" && (
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 text-zinc-400 font-semibold mb-1">
                <Sliders className="h-3.5 w-3.5 text-cyan-400" />
                <span>Model Parameters</span>
              </div>

              {/* Temperature setting */}
              <div className="space-y-1">
                <div className="flex justify-between text-zinc-500">
                  <span>Temperature</span>
                  <span className="font-mono text-zinc-300">{temp}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={temp}
                  onChange={(e) => handleUpdate("temperature", Number(e.target.value))}
                  className="w-full accent-cyan-400 h-1 bg-zinc-800 rounded"
                />
              </div>

              {/* Top P setting */}
              <div className="space-y-1">
                <div className="flex justify-between text-zinc-500">
                  <span>Top P</span>
                  <span className="font-mono text-zinc-300">{topP}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={topP}
                  onChange={(e) => handleUpdate("topP", Number(e.target.value))}
                  className="w-full accent-cyan-400 h-1 bg-zinc-800 rounded"
                />
              </div>
            </div>
          )}

          {selectedNode.type === "response" && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-zinc-400 font-semibold mb-1">
                <ShieldCheck className="h-3.5 w-3.5 text-purple-400" />
                <span>Response Collector</span>
              </div>
              <p className="text-[10px] text-zinc-500 leading-relaxed">
                Wire final textual and image assets to the response collector. Results will be saved here in a list.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
