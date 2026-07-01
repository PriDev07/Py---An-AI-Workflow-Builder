"use client";

import React, { useState } from "react";
import { Handle, Position, useEdges } from "@xyflow/react";
import { NodeWrapper } from "./NodeWrapper";
import { useWorkflowStore } from "@/store/workflowStore";
import { Brain, Sliders, ChevronDown, ChevronUp, Image as ImageIcon, FileText } from "lucide-react";

export function GeminiNode({ id, selected }: { id: string; selected?: boolean }) {
  const node = useWorkflowStore((state) => state.nodes.find((n) => n.id === id));
  const updateNodeData = useWorkflowStore((state) => state.updateNodeData);
  const nodeResult = useWorkflowStore((state) => state.nodeResults[id]);
  const edges = useEdges();

  const [settingsOpen, setSettingsOpen] = useState(false);

  if (!node) return null;

  const data = node.data;
  const model = typeof data.model === "string" ? data.model : "gemini-2.5-flash";
  const prompt = typeof data.prompt === "string" ? data.prompt : "";
  const systemPrompt = typeof data.systemPrompt === "string" ? data.systemPrompt : "";
  const temp = typeof data.temperature === "number" ? data.temperature : 0.7;
  const topP = typeof data.topP === "number" ? data.topP : 0.9;

  // Check if inputs are connected
  const isPromptConnected = edges.some((e) => e.target === id && e.targetHandle === "prompt_text");
  const isSystemConnected = edges.some((e) => e.target === id && e.targetHandle === "system_prompt");
  const isVisionConnected = edges.some((e) => e.target === id && e.targetHandle === "image_vision");

  const handleUpdate = (field: string, value: any) => {
    updateNodeData(id, { [field]: value });
  };

  const modelNames: Record<string, string> = {
    "gemini-3.1-pro-preview": "Gemini 3.1 Pro",
    "gemini-2.5-flash": "Gemini 2.5 Flash",
    "gemini-2.5-pro": "Gemini 2.5 Pro",
    "gemini-2.0-flash": "Gemini 2.0 Flash",
  };
  const displayTitle = modelNames[model] || "Gemini Node";

  return (
    <NodeWrapper id={id} selected={selected} title={displayTitle} icon={<Brain className="h-4 w-4 text-cyan-400" />}>
      <div className="space-y-3.5 text-xs">
        {/* Model Selector in the node header (inline body top) */}
        <div className="space-y-1">
          <label className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">Model</label>
          <select
            value={model}
            onChange={(e) => handleUpdate("model", e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-zinc-300 focus:outline-none focus:border-zinc-700"
          >
            <option value="gemini-2.5-flash">Gemini 2.5 Flash (Default)</option>
            <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro Preview</option>
            <option value="gemini-2.5-pro">Gemini 2.5 Pro</option>
            <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
          </select>
        </div>

        {/* System Prompt Input */}
        <div className="relative space-y-1">
          <div className="flex justify-between text-zinc-400 font-medium">
            <span>System Prompt</span>
            {isSystemConnected && <span className="text-[10px] text-purple-400 font-semibold">Wired</span>}
          </div>
          {!isSystemConnected ? (
            <textarea
              value={systemPrompt}
              onChange={(e) => handleUpdate("systemPrompt", e.target.value)}
              placeholder="You are a helpful assistant..."
              className="nowheel nodrag w-full h-12 bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-zinc-300 focus:outline-none focus:border-zinc-700 resize-none"
            />
          ) : (
            <div className="w-full h-12 bg-zinc-900 border border-zinc-800 text-zinc-500 rounded px-2 py-3.5 italic select-none">
              Controlled by connection
            </div>
          )}
          <Handle
            type="target"
            position={Position.Left}
            id="system_prompt"
            style={{
              left: "-28px",
              width: "8px",
              height: "8px",
              background: "#f97316",
              border: "2px solid #18181b",
            }}
          />
        </div>

        {/* Prompt Input */}
        <div className="relative space-y-1">
          <div className="flex justify-between text-zinc-400 font-medium">
            <span>Prompt</span>
            {isPromptConnected && <span className="text-[10px] text-purple-400 font-semibold">Wired</span>}
          </div>
          {!isPromptConnected ? (
            <textarea
              value={prompt}
              onChange={(e) => handleUpdate("prompt", e.target.value)}
              placeholder="Enter your prompt here..."
              className="nowheel nodrag w-full h-16 bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-zinc-300 focus:outline-none focus:border-zinc-700 resize-y"
            />
          ) : (
            <div className="w-full h-16 bg-zinc-900 border border-zinc-800 text-zinc-500 rounded px-2 py-5.5 italic select-none">
              Controlled by connection
            </div>
          )}
          <Handle
            type="target"
            position={Position.Left}
            id="prompt_text"
            style={{
              left: "-28px",
              width: "8px",
              height: "8px",
              background: "#f97316",
              border: "2px solid #18181b",
            }}
          />
        </div>

        {/* Image (Vision) Input Handle */}
        <div className="relative flex items-center justify-between py-1 border-b border-zinc-800/40">
          <span className="text-zinc-400 font-medium flex items-center gap-1.5">
            <ImageIcon className="h-3 w-3 text-purple-400" />
            Image (Vision)
          </span>
          <span className={`text-[10px] ${isVisionConnected ? "text-purple-400 font-semibold" : "text-zinc-600"}`}>
            {isVisionConnected ? "Wired (Multimodal)" : "Optional"}
          </span>
          <Handle
            type="target"
            position={Position.Left}
            id="image_vision"
            style={{
              left: "-28px",
              width: "8px",
              height: "8px",
              background: "#3b82f6",
              border: "2px solid #18181b",
            }}
          />
        </div>

        {/* Video, Audio, File target handles */}
        <div className="space-y-2 pt-2 border-t border-zinc-800/40">
          <div className="relative flex items-center justify-between">
            <span className="text-[10px] text-zinc-500">Video (Optional)</span>
            <Handle
              type="target"
              position={Position.Left}
              id="video"
              style={{
                left: "-28px",
                width: "8px",
                height: "8px",
                background: "#a855f7",
                border: "2px solid #18181b",
              }}
            />
          </div>
          <div className="relative flex items-center justify-between">
            <span className="text-[10px] text-zinc-500">Audio (Optional)</span>
            <Handle
              type="target"
              position={Position.Left}
              id="audio"
              style={{
                left: "-28px",
                width: "8px",
                height: "8px",
                background: "#a855f7",
                border: "2px solid #18181b",
              }}
            />
          </div>
          <div className="relative flex items-center justify-between">
            <span className="text-[10px] text-zinc-500">File (Optional)</span>
            <Handle
              type="target"
              position={Position.Left}
              id="file"
              style={{
                left: "-28px",
                width: "8px",
                height: "8px",
                background: "#a855f7",
                border: "2px solid #18181b",
              }}
            />
          </div>
        </div>

        {/* Collapsible Settings */}
        <div className="border border-zinc-800 rounded bg-zinc-950/20">
          <button
            type="button"
            onClick={() => setSettingsOpen(!settingsOpen)}
            className="flex items-center justify-between w-full px-2 py-1.5 hover:bg-zinc-900 transition-colors"
          >
            <span className="font-semibold text-zinc-400 flex items-center gap-1">
              <Sliders className="h-3.5 w-3.5 text-zinc-500" />
              Settings
            </span>
            {settingsOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>

          {settingsOpen && (
            <div className="p-2.5 border-t border-zinc-800 space-y-2.5 bg-zinc-950/60">
              {/* Temperature */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-zinc-400">
                  <span>Temperature</span>
                  <span className="font-mono text-zinc-500">{temp}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={temp}
                  onChange={(e) => handleUpdate("temperature", Number(e.target.value))}
                  className="w-full accent-cyan-400 h-0.5 bg-zinc-800 rounded cursor-pointer"
                />
              </div>

              {/* Top P */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-zinc-400">
                  <span>Top P</span>
                  <span className="font-mono text-zinc-500">{topP}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={topP}
                  onChange={(e) => handleUpdate("topP", Number(e.target.value))}
                  className="w-full accent-cyan-400 h-0.5 bg-zinc-800 rounded cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        {/* Response handle on the right */}
        <div className="relative flex justify-end items-center py-1 border-t border-zinc-800/40">
          <span className="text-[10px] text-orange-400 font-semibold mr-1.5 flex items-center gap-1">
            <FileText className="h-3 w-3" />
            Response
          </span>
          <Handle
            type="source"
            position={Position.Right}
            id="output_response"
            style={{
              right: "-28px",
              width: "8px",
              height: "8px",
              background: "#f97316",
              border: "2px solid #18181b",
            }}
          />
        </div>

        {/* Inline Response Viewer */}
        {nodeResult?.outputs?.text && (
          <div className="mt-2 space-y-1">
            <span className="text-[10px] text-zinc-500 font-medium">Inline Result:</span>
            <div className="nowheel nodrag max-h-24 overflow-y-auto rounded bg-zinc-950 border border-zinc-800 p-2 font-mono text-[10px] leading-relaxed text-zinc-300 select-all">
              {nodeResult.outputs.text}
            </div>
          </div>
        )}
      </div>
    </NodeWrapper>
  );
}
