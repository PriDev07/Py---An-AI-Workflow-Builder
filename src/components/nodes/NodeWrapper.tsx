"use client";

import React, { useState, useRef, useEffect } from "react";
import { useWorkflowStore } from "@/store/workflowStore";
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  Info,
  RotateCcw,
  Play,
  MoreHorizontal,
  Copy,
  Layers,
  Lock,
  Unlock,
  Trash2,
} from "lucide-react";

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
  const node = useWorkflowStore((state) => state.nodes.find((n) => n.id === id));
  const nodeStatus = useWorkflowStore((state) => state.nodeStatuses[id] || "IDLE");
  const nodeResult = useWorkflowStore((state) => state.nodeResults[id]);
  const deleteNode = useWorkflowStore((state) => state.deleteNode);
  const duplicateNode = useWorkflowStore((state) => state.duplicateNode);
  const toggleLockNode = useWorkflowStore((state) => state.toggleLockNode);
  const resetNodeState = useWorkflowStore((state) => state.resetNodeState);
  const runSingleNodeCallback = useWorkflowStore((state) => state.runSingleNodeCallback);

  const [menuOpen, setMenuOpen] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isRunning = nodeStatus === "RUNNING";
  const isSuccess = nodeStatus === "SUCCESS";
  const isFailed  = nodeStatus === "FAILED";
  const isLocked  = node?.draggable === false;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getNodeDescription = () => {
    if (node?.type === "cropImage")    return "Crop Image Node: Downloads the connected image, crops it with FFmpeg, and uploads the cropped file to Transloadit.";
    if (node?.type === "gemini")       return "Gemini Node: Resolves prompt details and multimodal inputs, calls Google Gemini, and outputs generative results.";
    if (node?.type === "requestInputs") return "Request Inputs Node: Captures local fields configured by the user or uploaded files.";
    if (node?.type === "response")     return "Response Node: Gathers outputs from connected terminal / Gemini / crop nodes.";
    return "Workflow Action Node.";
  };

  const handleRun = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isRunning || !runSingleNodeCallback) return;
    await runSingleNodeCallback(id);
  };

  const handleReset = (e: React.MouseEvent) => {
    e.stopPropagation();
    resetNodeState(id);
  };

  return (
    <div
      className={`lm-node ${isRunning ? "executing-node" : ""} ${selected ? "selected" : ""}`}
    >
      {/* ── Node Header ── */}
      <div className="lm-node-header">
        {/* Left: icon + title */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ color: "#a855f7", display: "flex" }}>{icon}</span>
          <span className="lm-node-title">{title}</span>
          {isLocked && <Lock style={{ width: 11, height: 11, color: "#f59e0b" }} />}
        </div>

        {/* Right: status + controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }} ref={menuRef}>
          {/* Status indicators */}
          {isRunning && <Loader2 style={{ width: 13, height: 13, color: "#a855f7" }} className="animate-spin" />}
          {isSuccess  && <CheckCircle2 style={{ width: 13, height: 13, color: "#10b981" }} />}
          {isFailed   && <AlertCircle  style={{ width: 13, height: 13, color: "#f43f5e" }} />}

          {deletable && (
            <>
              {/* Info */}
              <button
                onClick={(e) => { e.stopPropagation(); setShowInfo(!showInfo); }}
                className="lm-btn-icon"
                title="Node information"
              >
                <Info style={{ width: 13, height: 13 }} />
              </button>

              {/* Reset */}
              <button onClick={handleReset} className="lm-btn-icon" title="Reset execution">
                <RotateCcw style={{ width: 13, height: 13 }} />
              </button>

              {/* Run single */}
              <button
                onClick={handleRun}
                disabled={isRunning || !runSingleNodeCallback}
                className="lm-btn-run"
                title="Run this node"
              >
                <Play style={{ width: 11, height: 11, fill: "currentColor" }} />
                <span>Run</span>
              </button>

              {/* Three-dot menu */}
              <button
                onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
                className="lm-btn-icon"
                title="Node menu"
              >
                <MoreHorizontal style={{ width: 14, height: 14 }} />
              </button>

              {/* Dropdown */}
              {menuOpen && (
                <div
                  className="lm-dropdown"
                  style={{ position: "absolute", right: 0, top: "calc(100% + 4px)", width: 180 }}
                >
                  <button
                    className="lm-dropdown-item"
                    onClick={(e) => { e.stopPropagation(); duplicateNode(id, false); setMenuOpen(false); }}
                  >
                    <Copy style={{ width: 13, height: 13 }} /> Duplicate
                  </button>
                  <button
                    className="lm-dropdown-item"
                    onClick={(e) => { e.stopPropagation(); duplicateNode(id, true); setMenuOpen(false); }}
                  >
                    <Layers style={{ width: 13, height: 13 }} /> Duplicate with Edges
                  </button>
                  <button
                    className="lm-dropdown-item"
                    onClick={(e) => { e.stopPropagation(); toggleLockNode(id); setMenuOpen(false); }}
                  >
                    {isLocked
                      ? <><Unlock style={{ width: 13, height: 13, color: "#f59e0b" }} /> Unlock Node</>
                      : <><Lock   style={{ width: 13, height: 13 }} /> Lock Node</>
                    }
                  </button>
                  <div style={{ borderTop: "1px solid #ebebeb", margin: "4px 0" }} />
                  <button
                    className="lm-dropdown-item danger"
                    disabled={isLocked}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isLocked) {
                        deleteNode(id);
                      } else {
                        alert("Node is locked. Please unlock it before deleting.");
                      }
                      setMenuOpen(false);
                    }}
                  >
                    <Trash2 style={{ width: 13, height: 13 }} /> Delete
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Info popover */}
      {showInfo && (
        <div style={{
          margin: "10px 14px 0",
          padding: "10px 12px",
          background: "rgba(168,85,247,0.06)",
          border: "1px solid rgba(168,85,247,0.2)",
          borderRadius: 8,
          fontSize: 11.5,
          color: "#7c3aed",
          lineHeight: 1.55,
        }}>
          {getNodeDescription()}
        </div>
      )}

      {/* Body */}
      <div className="lm-node-body">{children}</div>

      {/* Footer */}
      {nodeResult?.duration !== undefined && (
        <div className="lm-node-footer">
          <span>Execution time</span>
          <span style={{ fontFamily: "monospace", color: "#555" }}>{nodeResult.duration.toFixed(2)}s</span>
        </div>
      )}
    </div>
  );
}
