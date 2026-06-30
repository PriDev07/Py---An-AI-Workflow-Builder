"use client";

import React from "react";
import { useWorkflowStore } from "@/store/workflowStore";
import { Loader2, Trash2, CheckCircle2, AlertCircle } from "lucide-react";

interface NodeWrapperProps {
  id: string;
  selected?: boolean;
  title: string;
  icon: React.ReactNode;
  deletable?: boolean;
  children: React.ReactNode;
}

export function NodeWrapper({
  id,
  selected,
  title,
  icon,
  deletable = true,
  children,
}: NodeWrapperProps) {
  const nodeStatus = useWorkflowStore((state) => state.nodeStatuses[id] || "IDLE");
  const nodeResult = useWorkflowStore((state) => state.nodeResults[id]);
  const deleteNode = useWorkflowStore((state) => state.deleteNode);

  const isRunning = nodeStatus === "RUNNING";
  const isSuccess = nodeStatus === "SUCCESS";
  const isFailed = nodeStatus === "FAILED";

  return (
    <div
      className={`relative w-80 rounded-xl bg-zinc-900/90 border text-zinc-100 shadow-2xl backdrop-blur-md transition-all duration-200 hover:border-zinc-700 select-none
        ${selected ? "border-purple-500 ring-1 ring-purple-500/30" : "border-zinc-800"}
        ${isRunning ? "executing-node" : ""}
      `}
    >
      {/* Node Header */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-3 bg-zinc-950/40 rounded-t-xl">
        <div className="flex items-center gap-2">
          <span className="text-purple-400">{icon}</span>
          <span className="font-semibold text-sm tracking-wide text-zinc-200">{title}</span>
        </div>

        <div className="flex items-center gap-1">
          {/* Status Badge */}
          {isRunning && (
            <Loader2 className="h-4 w-4 animate-spin text-purple-400" />
          )}
          {isSuccess && (
            <CheckCircle2 className="h-4 w-4 text-emerald-500 fill-emerald-950/20" />
          )}
          {isFailed && (
            <AlertCircle className="h-4 w-4 text-rose-500 fill-rose-950/20" />
          )}

          {/* Delete Button */}
          {deletable && (
            <button
              onClick={() => deleteNode(id)}
              className="ml-2 rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-rose-400 transition-colors"
              title="Delete node (Del)"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Node Content */}
      <div className="p-4 space-y-4">{children}</div>

      {/* Node Footer Duration (if run complete) */}
      {nodeResult?.duration !== undefined && (
        <div className="border-t border-zinc-800/40 bg-zinc-950/10 px-4 py-1.5 rounded-b-xl flex justify-between text-[10px] text-zinc-500">
          <span>Execution time:</span>
          <span className="font-mono text-zinc-400">{nodeResult.duration.toFixed(2)}s</span>
        </div>
      )}
    </div>
  );
}
