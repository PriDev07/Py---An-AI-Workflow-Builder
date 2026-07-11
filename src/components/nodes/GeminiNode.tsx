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
        <div style={{ marginBottom: 8 }}>
          <label style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#aaa", marginBottom: 5, display: "block" }}>Model</label>
          <select
            value={model}
            onChange={(e) => handleUpdate("model", e.target.value)}
            className="lm-select"
          >
            <option value="gemini-2.5-flash">Gemini 2.5 Flash (Default)</option>
            <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro Preview</option>
            <option value="gemini-2.5-pro">Gemini 2.5 Pro</option>
            <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
          </select>
        </div>

        {/* System Prompt Input */}
        <div style={{ position: "relative", marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, color: "#777", fontWeight: 600, marginBottom: 5 }}>
            <span>System Prompt</span>
            {isSystemConnected && <span style={{ fontSize: 10, color: "#a855f7", fontWeight: 700 }}>Wired</span>}
          </div>
          {!isSystemConnected ? (
            <textarea
              value={systemPrompt}
              onChange={(e) => handleUpdate("systemPrompt", e.target.value)}
              placeholder="You are a helpful assistant..."
              className="nowheel nodrag lm-input"
              style={{ height: 48, resize: "none" }}
            />
          ) : (
            <div style={{ height: 48, background: "#f9f9f9", border: "1px solid #e5e5e5", borderRadius: 8, padding: "8px 10px", fontSize: 11, color: "#bbb", fontStyle: "italic" }}>
              Controlled by connection
            </div>
          )}
          <Handle
            type="target"
            position={Position.Left}
            id="system_prompt"
            style={{ left: "-8px", width: 12, height: 12, background: "#f97316", border: "3px solid #ffffff", boxShadow: "0 0 0 1.5px rgba(0,0,0,0.15)" }}
          />
        </div>

        {/* Prompt Input */}
        <div style={{ position: "relative", marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, color: "#777", fontWeight: 600, marginBottom: 5 }}>
            <span>Prompt</span>
            {isPromptConnected && <span style={{ fontSize: 10, color: "#a855f7", fontWeight: 700 }}>Wired</span>}
          </div>
          {!isPromptConnected ? (
            <textarea
              value={prompt}
              onChange={(e) => handleUpdate("prompt", e.target.value)}
              placeholder="Enter your prompt here..."
              className="nowheel nodrag lm-input"
              style={{ height: 64, resize: "vertical" }}
            />
          ) : (
            <div style={{ height: 64, background: "#f9f9f9", border: "1px solid #e5e5e5", borderRadius: 8, padding: "8px 10px", fontSize: 11, color: "#bbb", fontStyle: "italic" }}>
              Controlled by connection
            </div>
          )}
          <Handle
            type="target"
            position={Position.Left}
            id="prompt_text"
            style={{ left: "-8px", width: 12, height: 12, background: "#f97316", border: "3px solid #ffffff", boxShadow: "0 0 0 1.5px rgba(0,0,0,0.15)" }}
          />
        </div>

        {/* Image (Vision) Input Handle */}
        <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: 8, borderBottom: "1px solid #ebebeb", marginBottom: 4 }}>
          <span style={{ fontSize: 11.5, color: "#666", fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}>
            <ImageIcon style={{ width: 12, height: 12, color: "#a855f7" }} />
            Image (Vision)
          </span>
          <span style={{ fontSize: 10, color: isVisionConnected ? "#a855f7" : "#ccc", fontWeight: 600 }}>
            {isVisionConnected ? "Wired" : "Optional"}
          </span>
          <Handle
            type="target"
            position={Position.Left}
            id="image_vision"
            style={{ left: "-8px", width: 12, height: 12, background: "#3b82f6", border: "3px solid #ffffff", boxShadow: "0 0 0 1.5px rgba(0,0,0,0.15)" }}
          />
        </div>

        {/* Video, Audio, File target handles */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8, paddingTop: 6, borderTop: "1px solid #ebebeb" }}>
          {([{ id: "video", label: "Video (Optional)" }, { id: "audio", label: "Audio (Optional)" }, { id: "file", label: "File (Optional)" }] as any[]).map((h) => (
            <div key={h.id} style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 10.5, color: "#bbb" }}>{h.label}</span>
              <Handle
                type="target"
                position={Position.Left}
                id={h.id}
                style={{ left: "-8px", width: 12, height: 12, background: "#a855f7", border: "3px solid #ffffff", boxShadow: "0 0 0 1.5px rgba(0,0,0,0.15)" }}
              />
            </div>
          ))}
        </div>

        {/* Collapsible Settings */}
        <div style={{ border: "1px solid #e5e5e5", borderRadius: 8, background: "#fafafa" }}>
          <button
            type="button"
            onClick={() => setSettingsOpen(!settingsOpen)}
            style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "7px 10px", background: "transparent", border: "none", cursor: "pointer", fontSize: 11, fontWeight: 600, color: "#666" }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <Sliders style={{ width: 13, height: 13, color: "#aaa" }} />
              Settings
            </span>
            {settingsOpen ? <ChevronUp style={{ width: 12, height: 12 }} /> : <ChevronDown style={{ width: 12, height: 12 }} />}
          </button>

          {settingsOpen && (
            <div style={{ padding: "10px 12px", borderTop: "1px solid #ebebeb", display: "flex", flexDirection: "column", gap: 10, background: "#f9f9f9" }}>
              {/* Temperature */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, color: "#777", marginBottom: 3 }}>
                  <span>Temperature</span>
                  <span style={{ fontFamily: "monospace" }}>{temp}</span>
                </div>
                <input type="range" min={0} max={2} step={0.1} value={temp}
                  onChange={(e) => handleUpdate("temperature", Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#06b6d4" }}
                />
              </div>
              {/* Top P */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, color: "#777", marginBottom: 3 }}>
                  <span>Top P</span>
                  <span style={{ fontFamily: "monospace" }}>{topP}</span>
                </div>
                <input type="range" min={0} max={1} step={0.05} value={topP}
                  onChange={(e) => handleUpdate("topP", Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#06b6d4" }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Response handle on the right */}
        <div style={{ position: "relative", display: "flex", justifyContent: "flex-end", alignItems: "center", paddingTop: 8, borderTop: "1px solid #ebebeb" }}>
          <span style={{ fontSize: 10.5, color: "#f97316", fontWeight: 700, display: "flex", alignItems: "center", gap: 4, marginRight: 6 }}>
            <FileText style={{ width: 11, height: 11 }} />
            Response
          </span>
          <Handle
            type="source"
            position={Position.Right}
            id="output_response"
            style={{ right: "-8px", width: 12, height: 12, background: "#f97316", border: "3px solid #ffffff", boxShadow: "0 0 0 1.5px rgba(0,0,0,0.15)" }}
          />
        </div>

        {/* Inline Response Viewer */}
        {nodeResult?.outputs?.text && (
          <div style={{ marginTop: 8 }}>
            <span style={{ fontSize: 10.5, color: "#aaa", fontWeight: 600 }}>Inline Result:</span>
            <div className="nowheel nodrag" style={{ maxHeight: 90, overflowY: "auto", borderRadius: 7, background: "#f9f9f9", border: "1px solid #ebebeb", padding: "6px 8px", fontFamily: "monospace", fontSize: 10.5, lineHeight: 1.55, color: "#333", userSelect: "all" }}>
              {nodeResult.outputs.text}
            </div>
          </div>
        )}
      </div>
    </NodeWrapper>
  );
}
