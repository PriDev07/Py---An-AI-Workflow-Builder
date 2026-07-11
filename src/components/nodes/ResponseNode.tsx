"use client";

import React from "react";
import { Handle, Position, useEdges } from "@xyflow/react";
import { NodeWrapper } from "./NodeWrapper";
import { useWorkflowStore } from "@/store/workflowStore";
import { ArrowRightLeft, FileText, Image as ImageIcon, Copy, Download } from "lucide-react";

export function ResponseNode({ id, selected }: { id: string; selected?: boolean }) {
  const nodeResult = useWorkflowStore((state) => state.nodeResults[id]);
  const edges = useEdges();

  const isConnected = edges.some((e) => e.target === id && e.targetHandle === "result");
  const results = nodeResult?.outputs?.result || [];

  const handleCopy = (val: string) => {
    navigator.clipboard.writeText(val);
    alert("Copied to clipboard!");
  };

  const handleDownload = async (val: string, isImage: boolean, index: number) => {
    try {
      if (isImage) {
        const response = await fetch(val);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `media-output-${index}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      } else {
        const blob = new Blob([val], { type: "text/plain;charset=utf-8" });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `text-output-${index}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error("Download failed:", err);
      // Fallback for CORS images - open in new tab
      if (isImage) {
        window.open(val, "_blank");
      } else {
        alert("Failed to download output.");
      }
    }
  };

  return (
    <NodeWrapper id={id} selected={selected} title="Response" icon={<ArrowRightLeft className="h-4 w-4" />} deletable={false}>
      <div className="space-y-3.5 text-xs">
        {/* Connection Handle */}
        <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: 8, borderBottom: "1px solid #ebebeb", marginBottom: 2 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "#555" }}>Result Converge</span>
          <span style={{ fontSize: 10, color: isConnected ? "#a855f7" : "#bbb", fontWeight: 600 }}>
            {isConnected ? "Wired" : "Connect handle"}
          </span>
          <Handle
            type="target"
            position={Position.Left}
            id="result"
            style={{
              left: "-8px",
              width: 12,
              height: 12,
              background: "#a855f7",
              border: "3px solid #ffffff",
              boxShadow: "0 0 0 1.5px rgba(0,0,0,0.15)",
            }}
          />
        </div>

        {/* Display Converged Results */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {results.length > 0 ? (
            results.map((res: any, idx: number) => {
              const isImageUrl =
                typeof res === "string" &&
                (res.startsWith("http://") || res.startsWith("https://")) &&
                (res.includes(".png") || res.includes(".jpg") || res.includes(".jpeg") || res.includes(".webp") || res.includes("transloadit"));

              return (
                <div key={idx} style={{ border: "1px solid #e5e5e5", borderRadius: 10, background: "#f9f9f9", padding: "10px 12px" }}>
                  {/* Result header */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10.5, fontWeight: 700, color: "#888", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      {isImageUrl
                        ? <><ImageIcon style={{ width: 11, height: 11, color: "#a855f7" }} /><span>Media #{idx + 1}</span></>
                        : <><FileText  style={{ width: 11, height: 11, color: "#06b6d4" }} /><span>Text #{idx + 1}</span></>}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <button
                        onClick={() => handleCopy(String(res))}
                        className="lm-btn-icon"
                        title="Copy to clipboard"
                        style={{ padding: 4 }}
                      >
                        <Copy style={{ width: 12, height: 12 }} />
                      </button>
                      <button
                        onClick={() => handleDownload(String(res), isImageUrl, idx + 1)}
                        className="lm-btn-icon"
                        title="Download"
                        style={{ padding: 4 }}
                      >
                        <Download style={{ width: 12, height: 12 }} />
                      </button>
                    </div>
                  </div>
                  {isImageUrl ? (
                    <div style={{ borderRadius: 7, overflow: "hidden", border: "1px solid #e5e5e5", aspectRatio: "16/9" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={res} alt={`Output image ${idx}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                  ) : (
                    <div className="nowheel nodrag" style={{ fontFamily: "monospace", fontSize: 11, color: "#333", maxHeight: 120, overflowY: "auto", lineHeight: 1.55, userSelect: "all", background: "#fff", border: "1px solid #ebebeb", borderRadius: 6, padding: "6px 8px" }}>
                      {String(res)}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div style={{ textAlign: "center", padding: "20px 0", color: "#bbb", fontSize: 11.5, fontStyle: "italic" }}>
              No outputs yet. Run the workflow to see results here.
            </div>
          )}
        </div>
      </div>
    </NodeWrapper>
  );
}
