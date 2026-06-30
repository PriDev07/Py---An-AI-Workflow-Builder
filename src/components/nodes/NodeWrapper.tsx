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
  const isFailed = nodeStatus === "FAILED";
  const isLocked = node?.draggable === false;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const getNodeDescription = () => {
    if (node?.type === "cropImage") {
      return "Crop Image Node: Downloads the image connection, crops it with FFmpeg based on coordinates, and uploads the cropped file back to Transloadit.";
    }
    if (node?.type === "gemini") {
      return "Gemini Node: Resolves prompt details and multimodal image inputs, calls Google Gemini, and outputs generative text results.";
    }
    if (node?.type === "requestInputs") {
      return "Request Inputs Node: Captures local fields configured by the user or uploaded files.";
    }
    if (node?.type === "response") {
      return "Response Node: Gathers outputs from connected terminal/Gemini/crop nodes.";
    }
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

  const getGlowColor = () => {
    if (node?.type === "cropImage") return "59, 130, 246"; // blue
    if (node?.type === "gemini") return "6, 182, 212"; // cyan
    if (node?.type === "requestInputs") return "168, 85, 247"; // purple
    if (node?.type === "response") return "16, 185, 129"; // emerald
    return "168, 85, 247"; // default purple
  };

  return (
    <div
      style={isRunning ? { "--glow-color": getGlowColor() } as React.CSSProperties : undefined}
      className={`relative w-80 rounded-xl bg-zinc-900/90 border text-zinc-100 shadow-2xl backdrop-blur-md transition-all duration-200 hover:border-zinc-700 select-none
        ${isRunning ? "executing-node" : selected ? "border-purple-500 ring-1 ring-purple-500/30" : "border-zinc-800"}
      `}
    >
      {/* Node Header */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-3 bg-zinc-950/40 rounded-t-xl">
        <div className="flex items-center gap-2">
          <span className="text-purple-400">{icon}</span>
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm tracking-wide text-zinc-200">{title}</span>
            {isLocked && <span title="Locked"><Lock className="h-3 w-3 text-amber-500" /></span>}
          </div>
        </div>

        <div className="flex items-center gap-2 relative" ref={menuRef}>
          {/* Status Indicators */}
          {isRunning && <Loader2 className="h-3.5 w-3.5 animate-spin text-purple-400" />}
          {isSuccess && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 fill-emerald-950/20" />}
          {isFailed && <AlertCircle className="h-3.5 w-3.5 text-rose-500 fill-rose-950/20" />}

          {/* Controls except Input/Response */}
          {deletable && (
            <>
              {/* Info Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowInfo(!showInfo);
                }}
                className={`p-1 rounded text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 transition-colors cursor-pointer ${
                  showInfo ? "text-purple-400 bg-zinc-800" : ""
                }`}
                title="Node Information"
              >
                <Info className="h-3.5 w-3.5" />
              </button>

              {/* Resave/Reset State Button */}
              <button
                onClick={handleReset}
                className="p-1 rounded text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 transition-colors cursor-pointer"
                title="Reset execution logs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              {/* Run Single Node Button */}
              <button
                onClick={handleRun}
                disabled={isRunning || !runSingleNodeCallback}
                className={`flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-semibold transition-all cursor-pointer hover:scale-105 active:scale-95
                  ${
                    isRunning
                      ? "bg-zinc-800 border-zinc-700 text-zinc-500 cursor-not-allowed"
                      : "bg-emerald-950/40 border-emerald-500/20 text-emerald-400 hover:bg-emerald-950 hover:border-emerald-400"
                  }
                `}
                title="Run this node only"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>Run</span>
              </button>

              {/* Three Dots dropdown menu trigger */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(!menuOpen);
                }}
                className="p-1 rounded text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 transition-colors cursor-pointer"
                title="Node menu"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>

              {/* Dropdown Menu */}
              {menuOpen && (
                <div className="absolute right-0 top-7 w-48 bg-zinc-950 border border-zinc-800 rounded-lg shadow-2xl py-1 z-50 animate-in fade-in slide-in-from-top-1 duration-100">
                  {/* Duplicate */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      duplicateNode(id, false);
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-900 hover:text-zinc-100 transition-colors text-left"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Duplicate</span>
                  </button>

                  {/* Duplicate with edges */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      duplicateNode(id, true);
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-900 hover:text-zinc-100 transition-colors text-left"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Duplicate with Edges</span>
                  </button>

                  {/* Lock / Unlock */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleLockNode(id);
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-900 hover:text-zinc-100 transition-colors text-left"
                  >
                    {isLocked ? (
                      <>
                        <Unlock className="h-3.5 w-3.5 text-amber-500" />
                        <span>Unlock Node</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5 text-zinc-400" />
                        <span>Lock Node</span>
                      </>
                    )}
                  </button>

                  {/* Divider */}
                  <div className="border-t border-zinc-900 my-1" />

                  {/* Delete */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isLocked) {
                        deleteNode(id);
                      } else {
                        alert("Node is locked. Please unlock it before deleting.");
                      }
                      setMenuOpen(false);
                    }}
                    disabled={isLocked}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-xs text-left transition-colors
                      ${
                        isLocked
                          ? "text-zinc-650 cursor-not-allowed"
                          : "text-rose-400 hover:bg-zinc-900 hover:text-rose-300"
                      }
                    `}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Info Popover Description */}
      {showInfo && (
        <div className="mx-4 mt-3 p-3 bg-purple-950/20 border border-purple-500/20 rounded-lg text-xs text-purple-300 leading-relaxed animate-in fade-in duration-200">
          {getNodeDescription()}
        </div>
      )}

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
