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
          <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
            <CheckCircle2 className="h-3 w-3" />
            <span>Success</span>
          </span>
        );
      case "FAILED":
        return (
          <span className="flex items-center gap-1 text-[10px] font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-full">
            <XCircle className="h-3 w-3" />
            <span>Failed</span>
          </span>
        );
      case "PARTIAL":
        return (
          <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
            <AlertTriangle className="h-3 w-3" />
            <span>Partial</span>
          </span>
        );
      case "RUNNING":
        return (
          <span className="flex items-center gap-1 text-[10px] font-semibold text-purple-400 bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded-full animate-pulse">
            <Clock className="h-3 w-3 animate-spin" />
            <span>Running</span>
          </span>
        );
      default:
        return (
          <span className="text-[10px] text-zinc-500 bg-zinc-950 px-2 py-0.5 rounded-full">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="w-96 border-l border-zinc-800 bg-zinc-900/80 backdrop-blur-md flex flex-col select-none">
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3 bg-zinc-950/20">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-purple-400" />
          <span className="font-semibold text-sm tracking-wide text-zinc-200">
            Execution History
          </span>
        </div>
        {onClose ? (
          <button
            onClick={onClose}
            className="px-3 py-1 font-semibold text-xs text-zinc-300 hover:text-zinc-100 bg-zinc-850 hover:bg-zinc-800 border border-zinc-800 rounded-lg cursor-pointer transition-all hover:scale-105 active:scale-95"
          >
            Close
          </button>
        ) : (
          <span className="text-[10px] font-mono text-zinc-500 bg-zinc-950 px-2 py-0.5 rounded border border-zinc-850">
            {historyRuns.length} runs
          </span>
        )}
      </div>

      {/* History List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {historyRuns.length > 0 ? (
          historyRuns.map((run) => {
            const isExpanded = expandedRunId === run.id;
            const formattedDate = new Date(run.startedAt).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
              hour12: true,
            });

            // Extract nodeResults mapping
            const results = (run.nodeResults as Record<string, any>) || {};

            return (
              <div
                key={run.id}
                className={`rounded-xl border bg-zinc-950/40 transition-all duration-200 overflow-hidden
                  ${isExpanded ? "border-zinc-700 bg-zinc-950/70" : "border-zinc-850 hover:border-zinc-800"}
                `}
              >
                {/* Run Summary Row */}
                <button
                  onClick={() => toggleExpand(run.id)}
                  className="flex items-center justify-between w-full p-3.5 text-left transition-colors hover:bg-zinc-900/40"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-zinc-200">Run #{run.id.slice(0, 5)}</span>
                      {getStatusBadge(run.status)}
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-zinc-500 font-medium">
                      <span>{formattedDate}</span>
                      {run.duration && (
                        <span className="flex items-center gap-0.5">
                          <Clock className="h-2.5 w-2.5" />
                          {run.duration.toFixed(1)}s
                        </span>
                      )}
                      <span className="flex items-center gap-0.5 uppercase tracking-wide text-[9px] text-zinc-500">
                        <Layers className="h-2.5 w-2.5 text-purple-500" />
                        {run.scope}
                      </span>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 text-zinc-500" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-zinc-500" />
                  )}
                </button>

                {/* Expanded Node Level Details */}
                {isExpanded && (
                  <div className="border-t border-zinc-850 bg-zinc-950/80 p-3.5 space-y-2 text-[11px] font-mono leading-relaxed">
                    <div className="text-[10px] text-purple-400 font-semibold mb-2 flex items-center gap-1 select-none">
                      <Layers className="h-3.5 w-3.5" />
                      <span>Node-Level Trace:</span>
                    </div>

                    {Object.keys(results).length > 0 ? (
                      <div className="space-y-3.5">
                        {Object.entries(results).map(([nodeId, res]: [string, any]) => {
                          const statusColor =
                            res.status === "SUCCESS"
                              ? "text-emerald-500"
                              : res.status === "FAILED"
                              ? "text-rose-500"
                              : "text-amber-500 animate-pulse";

                          const statusIcon =
                            res.status === "SUCCESS"
                              ? "✅"
                              : res.status === "FAILED"
                              ? "❌"
                              : "⏳";

                          // Format output display string/media
                          let outputDisplay = "";
                          let isUrl = false;

                          if (res.outputs) {
                            if (res.outputs.text) {
                              outputDisplay = res.outputs.text;
                            } else if (res.outputs.url) {
                              outputDisplay = res.outputs.url;
                              isUrl = true;
                            } else if (res.outputs.result) {
                              outputDisplay = JSON.stringify(res.outputs.result);
                            } else {
                              outputDisplay = JSON.stringify(res.outputs);
                            }
                          } else if (res.error) {
                            outputDisplay = typeof res.error === "object" && res.error !== null
                              ? (res.error.message || JSON.stringify(res.error))
                              : String(res.error);
                          }

                          const getNodeLabel = (nId: string): string => {
                            return nId;
                          };

                          return (
                            <div key={nodeId} className="pl-3 border-l-2 border-zinc-800 space-y-1">
                              {/* Node header */}
                              <div className="flex items-center justify-between font-semibold">
                                <span className="text-zinc-300 text-xs font-semibold">{getNodeLabel(nodeId)}</span>
                                <span className={`text-[10px] ${statusColor}`}>
                                  {statusIcon} {res.duration !== undefined ? `${res.duration.toFixed(1)}s` : ""}
                                </span>
                              </div>

                              {/* Node inputs list */}
                              {res.inputs && Object.keys(res.inputs).length > 0 && (
                                <div className="text-[10px] text-zinc-500">
                                  <span className="font-semibold text-zinc-600">Inputs: </span>
                                  {Object.keys(res.inputs).join(", ")}
                                </div>
                              )}

                              {/* Output link or box */}
                              {outputDisplay && (
                                <div className="mt-1 bg-zinc-900 border border-zinc-850 p-2 rounded max-w-full overflow-hidden text-zinc-400 text-[10px] flex items-start gap-1 justify-between">
                                  {isUrl ? (
                                    <a
                                      href={outputDisplay}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-purple-400 hover:underline flex items-center gap-1 break-all pr-1 pr-4"
                                    >
                                      <span>{outputDisplay}</span>
                                      <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                    </a>
                                  ) : (
                                    <span className="break-words whitespace-pre-wrap select-all w-full leading-normal">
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
                      <div className="text-center py-2 text-zinc-600 italic select-none">
                        No node executions trace found for this run.
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="text-center py-20 text-zinc-600 italic select-none flex flex-col items-center">
            <History className="h-6 w-6 text-zinc-700 mb-2 stroke-[1.5]" />
            <span className="text-xs font-semibold">No run history yet</span>
            <p className="text-[10px] text-zinc-700 mt-1 max-w-[200px]">
              Execute the workflow to see execution times, traces, and intermediate node statuses.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
