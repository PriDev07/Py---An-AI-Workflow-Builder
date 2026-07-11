"use client";

import React, { useState } from "react";
import { useWorkflowStore } from "@/store/workflowStore";
import { History, Play, CheckCircle2, XCircle, AlertTriangle, ChevronRight, ChevronDown, Clock, Layers, HelpCircle, ExternalLink } from "lucide-react";

interface HistoryPanelProps {
  workflowId: string;
  onClose?: () => void;
}

export function HistoryPanel({ workflowId, onClose }: HistoryPanelProps) {
  const historyRuns = useWorkflowStore((state) => state.historyRuns);
  const nodes = useWorkflowStore((state) => state.nodes);
  const [expandedRunId, setExpandedRunId] = useState<string | null>(null);

  const toggleExpand = (runId: string) => {
    setExpandedRunId(expandedRunId === runId ? null : runId);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "SUCCESS":
        return (
          <span className="lm-badge lm-badge-green" style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
            <CheckCircle2 style={{ width: 10, height: 10 }} />
            Success
          </span>
        );
      case "FAILED":
        return (
          <span className="lm-badge lm-badge-red" style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
            <XCircle style={{ width: 10, height: 10 }} />
            Failed
          </span>
        );
      case "PARTIAL":
        return (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 8px", borderRadius: 99, fontSize: 10, fontWeight: 700, background: "#fffbeb", color: "#d97706", border: "1px solid rgba(245,158,11,0.25)" }}>
            <AlertTriangle style={{ width: 10, height: 10 }} />
            Partial
          </span>
        );
      case "RUNNING":
        return (
          <span className="lm-badge lm-badge-purple" style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
            <Clock style={{ width: 10, height: 10 }} className="animate-spin" />
            Running
          </span>
        );
      default:
        return (
          <span style={{ fontSize: 10, color: "#aaa", background: "#f5f5f5", padding: "2px 8px", borderRadius: 99 }}>
            {status}
          </span>
        );
    }
  };

  return (
    <div style={{ width: 340, height: "100%", maxHeight: "100vh", minHeight: 0, overflow: "hidden", borderLeft: "1px solid #e8e8e8", background: "#ffffff", display: "flex", flexDirection: "column", flexShrink: 0, userSelect: "none" }}>
      {/* Panel Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid #ebebeb", padding: "11px 14px", background: "#fafafa" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <History style={{ width: 14, height: 14, color: "#a855f7" }} />
          <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#444" }}>Execution History</span>
        </div>
        {onClose ? (
          <button
            onClick={onClose}
            className="lm-btn-ghost"
            style={{ fontSize: 11, padding: "4px 10px" }}
          >
            Close
          </button>
        ) : (
          <span style={{ fontSize: 10.5, fontFamily: "monospace", color: "#555", background: "#f5f5f5", border: "1px solid #ebebeb", borderRadius: 6, padding: "2px 8px" }}>
            {historyRuns.length} runs
          </span>
        )}
      </div>

      {/* History List */}
      <div style={{ flex: 1, overflowY: "auto", minHeight: 0, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
        {historyRuns.length > 0 ? (
          historyRuns.map((run) => {
            const isExpanded = expandedRunId === run.id;
            const formattedDate = new Date(run.startedAt).toLocaleString("en-US", {
              month: "short", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true,
            });
            const results = (run.nodeResults as Record<string, any>) || {};

            return (
              <div
                key={run.id}
                style={{ border: `1px solid ${isExpanded ? "#d0d0d0" : "#ebebeb"}`, borderRadius: 10, background: isExpanded ? "#f9f9f9" : "#fff", overflow: "hidden", transition: "all 0.15s" }}
              >
                {/* Run Summary Row */}
                <button
                  onClick={() => toggleExpand(run.id)}
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "10px 12px", textAlign: "left", background: "transparent", border: "none", cursor: "pointer" }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                      <span style={{ fontWeight: 700, fontSize: 12, color: "#333" }}>Run #{run.id.slice(0, 5)}</span>
                      {getStatusBadge(run.status)}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 10.5, color: "#666" }}>
                      <span>{formattedDate}</span>
                      {run.duration && (
                        <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                          <Clock style={{ width: 10, height: 10 }} />
                          {run.duration.toFixed(1)}s
                        </span>
                      )}
                      <span style={{ display: "flex", alignItems: "center", gap: 3, textTransform: "uppercase", letterSpacing: "0.04em", fontSize: 9.5 }}>
                        <Layers style={{ width: 10, height: 10, color: "#a855f7" }} />
                        {run.scope}
                      </span>
                    </div>
                  </div>
                  {isExpanded
                    ? <ChevronDown style={{ width: 14, height: 14, color: "#666" }} />
                    : <ChevronRight style={{ width: 14, height: 14, color: "#666" }} />}
                </button>

                {/* Expanded Node Level Details */}
                {isExpanded && (
                  <div style={{ borderTop: "1px solid #ebebeb", background: "#f9f9f9", padding: "12px 12px", fontSize: 11, fontFamily: "monospace", lineHeight: 1.55, maxHeight: "320px", overflowY: "auto" }}>
                    <div style={{ fontSize: 10, color: "#a855f7", fontWeight: 700, marginBottom: 8, display: "flex", alignItems: "center", gap: 4 }}>
                      <Layers style={{ width: 12, height: 12 }} />
                      Node-Level Trace:
                    </div>

                    {Object.keys(results).length > 0 ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {Object.entries(results).map(([nodeId, res]: [string, any]) => {
                          const statusColor =
                            res.status === "SUCCESS" ? "#10b981"
                            : res.status === "FAILED" ? "#f43f5e"
                            : "#f59e0b";

                          const statusIcon =
                            res.status === "SUCCESS" ? "✅"
                            : res.status === "FAILED" ? "❌"
                            : "⏳";

                          let outputDisplay = "";
                          let isUrl = false;

                          if (res.outputs) {
                            if (res.outputs.text)        { outputDisplay = res.outputs.text; }
                            else if (res.outputs.url)    { outputDisplay = res.outputs.url; isUrl = true; }
                            else if (res.outputs.result) { outputDisplay = JSON.stringify(res.outputs.result); }
                            else                         { outputDisplay = JSON.stringify(res.outputs); }
                          } else if (res.error) {
                            outputDisplay = typeof res.error === "object" && res.error !== null
                              ? (res.error.message || JSON.stringify(res.error))
                              : String(res.error);
                          }

                          return (
                            <div key={nodeId} style={{ paddingLeft: 10, borderLeft: "2px solid #e0e0e0" }}>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 3 }}>
                                <span style={{ fontWeight: 700, fontSize: 11, color: "#333" }}>{nodeId}</span>
                                <span style={{ fontSize: 10, color: statusColor }}>{statusIcon} {res.duration !== undefined ? `${res.duration.toFixed(1)}s` : ""}</span>
                              </div>

                              {res.inputs && Object.keys(res.inputs).length > 0 && (
                                <div style={{ fontSize: 10, color: "#666", marginBottom: 3 }}>
                                  <span style={{ fontWeight: 700, color: "#555" }}>Inputs: </span>
                                  {Object.keys(res.inputs).join(", ")}
                                </div>
                              )}

                              {outputDisplay && (
                                <div style={{ marginTop: 4, background: "#fff", border: "1px solid #ebebeb", borderRadius: 6, padding: "5px 8px", fontSize: 10.5, color: "#444", maxHeight: 180, overflow: "auto" }}>
                                  {isUrl ? (
                                    <a href={outputDisplay} target="_blank" rel="noreferrer" style={{ color: "#7c3aed", wordBreak: "break-all" }}>
                                      {outputDisplay} <ExternalLink style={{ width: 10, height: 10, display: "inline" }} />
                                    </a>
                                  ) : (
                                    <span style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", userSelect: "all", display: "block" }}>
                                      {outputDisplay}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div style={{ textAlign: "center", padding: "10px 0", color: "#666", fontStyle: "italic" }}>
                        No node trace found for this run.
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div style={{ textAlign: "center", padding: "60px 20px", display: "flex", flexDirection: "column", alignItems: "center" }}>
            <History style={{ width: 24, height: 24, color: "#aaa", strokeWidth: 1.5, marginBottom: 8 }} />
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "#222" }}>No run history yet</span>
            <p style={{ fontSize: 11, color: "#555", marginTop: 5, maxWidth: 200, textAlign: "center", lineHeight: 1.55 }}>
              Execute the workflow to see execution times, traces, and node statuses.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
