"use client";

import React from "react";
import { Handle, Position, useEdges } from "@xyflow/react";
import { NodeWrapper } from "./NodeWrapper";
import { useWorkflowStore } from "@/store/workflowStore";
import { ArrowRightLeft, FileText, Image as ImageIcon } from "lucide-react";

export function ResponseNode({ id, selected }: { id: string; selected?: boolean }) {
  const nodeResult = useWorkflowStore((state) => state.nodeResults[id]);
  const edges = useEdges();

  const isConnected = edges.some((e) => e.target === id && e.targetHandle === "result");
  const results = nodeResult?.outputs?.result || [];

  return (
    <NodeWrapper id={id} selected={selected} title="Response" icon={<ArrowRightLeft className="h-4 w-4" />} deletable={false}>
      <div className="space-y-3.5 text-xs">
        {/* Connection Handle */}
        <div className="relative flex items-center justify-between py-1 border-b border-zinc-800/40">
          <span className="text-zinc-400 font-medium">Result Converge</span>
          <span className={`text-[10px] ${isConnected ? "text-purple-400 font-semibold" : "text-zinc-600"}`}>
            {isConnected ? "Wired" : "Connect handle"}
          </span>
          <Handle
            type="target"
            position={Position.Left}
            id="result"
            style={{
              left: "-28px",
              width: "8px",
              height: "8px",
              background: "#a855f7",
              border: "2px solid #18181b",
            }}
          />
        </div>

        {/* Display Converged Results */}
        <div className="space-y-3">
          {results.length > 0 ? (
            results.map((res: any, idx: number) => {
              const isImageUrl =
                typeof res === "string" &&
                (res.startsWith("http://") || res.startsWith("https://")) &&
                (res.includes(".png") || res.includes(".jpg") || res.includes(".jpeg") || res.includes(".webp") || res.includes("transloadit"));

              return (
                <div key={idx} className="rounded-lg border border-zinc-800/80 bg-zinc-950 p-2.5 space-y-1.5 shadow-inner">
                  <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">
                    {isImageUrl ? (
                      <>
                        <ImageIcon className="h-3 w-3 text-purple-400" />
                        <span>Media Output #{idx + 1}</span>
                      </>
                    ) : (
                      <>
                        <FileText className="h-3 w-3 text-cyan-400" />
                        <span>Text Output #{idx + 1}</span>
                      </>
                    )}
                  </div>
                  {isImageUrl ? (
                    <div className="rounded overflow-hidden border border-zinc-850 aspect-video">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={res}
                        alt={`Output image ${idx}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="nowheel nodrag font-mono text-[10px] text-zinc-300 select-all max-h-32 overflow-y-auto leading-relaxed">
                      {String(res)}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="text-center py-6 text-zinc-600 italic select-none">
              No outputs collected. Run the workflow to inspect final results here.
            </div>
          )}
        </div>
      </div>
    </NodeWrapper>
  );
}
