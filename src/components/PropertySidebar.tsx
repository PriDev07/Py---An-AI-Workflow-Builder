"use client";

import React from "react";
import { useWorkflowStore } from "@/store/workflowStore";
import { PanelLeftClose, Settings2, ShieldCheck, Database, Sliders } from "lucide-react";

const S = {
  sidebar: {
    width: 290,
    borderRight: "1px solid #e8e8e8",
    background: "#ffffff",
    display: "flex" as const,
    flexDirection: "column" as const,
    flexShrink: 0,
    userSelect: "none" as const,
  },
  header: {
    display: "flex" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    borderBottom: "1px solid #ebebeb",
    padding: "11px 14px",
    background: "#fafafa",
  },
  headerLabel: { fontSize: 10.5, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.06em", color: "#444" },
  label: { fontSize: 10.5, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.05em", color: "#555", marginBottom: 5, display: "block" as const },
  value: { fontFamily: "monospace", fontSize: 11, background: "#f5f5f5", border: "1px solid #ebebeb", borderRadius: 6, padding: "5px 8px", color: "#111", userSelect: "all" as const },
  row: { display: "flex" as const, justifyContent: "space-between" as const, alignItems: "center" as const, fontSize: 12, color: "#333", marginBottom: 4 },
  mono: { fontFamily: "monospace", fontSize: 11.5, color: "#111" },
};

export function PropertySidebar() {
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);
  const nodes         = useWorkflowStore((state) => state.nodes);
  const updateNodeData = useWorkflowStore((state) => state.updateNodeData);
  const leftSidebarOpen = useWorkflowStore((state) => state.leftSidebarOpen);
  const setLeftSidebarOpen = useWorkflowStore((state) => state.setLeftSidebarOpen);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  if (!leftSidebarOpen) return null;

  if (!selectedNode) {
    return (
      <div style={S.sidebar}>
        <div style={S.header}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Settings2 style={{ width: 14, height: 14, color: "#a855f7" }} />
            <span style={S.headerLabel}>Properties</span>
          </div>
          <button className="lm-btn-icon" onClick={() => setLeftSidebarOpen(false)} title="Close panel" style={{ padding: 5 }}>
            <PanelLeftClose style={{ width: 14, height: 14 }} />
          </button>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 20 }}>
          <Settings2 style={{ width: 28, height: 28, color: "#aaa", strokeWidth: 1.5, marginBottom: 10 }} />
          <span style={{ fontSize: 12.5, fontWeight: 600, color: "#222" }}>Property Inspector</span>
          <p style={{ fontSize: 11, color: "#555", marginTop: 6, maxWidth: 200, lineHeight: 1.55 }}>
            Select a node on the canvas to inspect its variables and properties.
          </p>
        </div>
      </div>
    );
  }

  const handleUpdate = (field: string, value: any) => {
    updateNodeData(selectedNode.id, { [field]: value });
  };

  const data  = selectedNode.data;
  const cropX = typeof data.x         === "number" ? data.x         : 0;
  const cropY = typeof data.y         === "number" ? data.y         : 0;
  const cropW = typeof data.width     === "number" ? data.width     : 100;
  const cropH = typeof data.height    === "number" ? data.height    : 100;
  const temp  = typeof data.temperature === "number" ? data.temperature : 0.7;
  const topP  = typeof data.topP      === "number" ? data.topP      : 0.9;

  return (
    <div style={S.sidebar}>
      {/* Header */}
      <div style={S.header}>
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <Settings2 style={{ width: 14, height: 14, color: "#a855f7" }} />
          <span style={S.headerLabel}>Properties</span>
        </div>
        <button className="lm-btn-icon" onClick={() => setLeftSidebarOpen(false)} title="Close panel" style={{ padding: 5 }}>
          <PanelLeftClose style={{ width: 14, height: 14 }} />
        </button>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: "auto", padding: 14, display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Node ID */}
        <div>
          <label style={S.label}>Node ID</label>
          <div style={S.value}>{selectedNode.id}</div>
        </div>

        {/* Type */}
        <div>
          <label style={S.label}>Type</label>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 600, color: "#111" }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#a855f7", display: "inline-block" }} />
            {selectedNode.type}
          </div>
        </div>

        <div style={{ borderTop: "1px solid #f0f0f0", paddingTop: 16, display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Request Inputs */}
          {selectedNode.type === "requestInputs" && (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 600, color: "#333", marginBottom: 6 }}>
                <Database style={{ width: 13, height: 13, color: "#a855f7" }} /> Input Variables
              </div>
              <p style={{ fontSize: 11, color: "#555", lineHeight: 1.55 }}>
                Add input variables directly inside the node block. Wire output handles to downstream nodes.
              </p>
            </div>
          )}

          {/* Crop Image */}
          {selectedNode.type === "cropImage" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 600, color: "#333" }}>
                <Sliders style={{ width: 13, height: 13, color: "#a855f7" }} /> Crop Coordinates
              </div>
              {([
                { label: "X Position (%)", key: "x", val: cropX, accent: "#a855f7" },
                { label: "Y Position (%)", key: "y", val: cropY, accent: "#a855f7" },
                { label: "Width (%)",      key: "width",  val: cropW, min: 1, accent: "#a855f7" },
                { label: "Height (%)",     key: "height", val: cropH, min: 1, accent: "#a855f7" },
              ] as any[]).map((row) => (
                <div key={row.key}>
                  <div style={{ ...S.row, marginBottom: 4 }}>
                    <span>{row.label}</span>
                    <span style={S.mono}>{row.val}%</span>
                  </div>
                  <input
                    type="range" min={row.min ?? 0} max={100} step={1} value={row.val}
                    onChange={(e) => handleUpdate(row.key, Number(e.target.value))}
                    style={{ width: "100%", accentColor: row.accent }}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Gemini */}
          {selectedNode.type === "gemini" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 600, color: "#333" }}>
                <Sliders style={{ width: 13, height: 13, color: "#06b6d4" }} /> Model Parameters
              </div>
              {([
                { label: "Temperature", key: "temperature", val: temp, min: 0, max: 2, step: 0.1, accent: "#06b6d4" },
                { label: "Top P",       key: "topP",        val: topP, min: 0, max: 1, step: 0.05, accent: "#06b6d4" },
              ] as any[]).map((row) => (
                <div key={row.key}>
                  <div style={{ ...S.row, marginBottom: 4 }}>
                    <span>{row.label}</span>
                    <span style={S.mono}>{row.val}</span>
                  </div>
                  <input
                    type="range" min={row.min} max={row.max} step={row.step} value={row.val}
                    onChange={(e) => handleUpdate(row.key, Number(e.target.value))}
                    style={{ width: "100%", accentColor: row.accent }}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Response */}
          {selectedNode.type === "response" && (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 600, color: "#333", marginBottom: 6 }}>
                <ShieldCheck style={{ width: 13, height: 13, color: "#a855f7" }} /> Response Collector
              </div>
              <p style={{ fontSize: 11, color: "#555", lineHeight: 1.55 }}>
                Wire final textual and image assets to the response collector. Results will be saved here in a list.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
