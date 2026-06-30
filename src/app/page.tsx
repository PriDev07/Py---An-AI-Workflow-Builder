"use client";

import React, { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import {
  Plus,
  Play,
  Trash2,
  FolderOpen,
  Edit2,
  Calendar,
  Layers,
  Search,
  Sparkles,
  Loader2,
  ChevronRight,
} from "lucide-react";

interface Workflow {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  nodes: any;
  edges: any;
  runs?: { status: string }[];
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [creating, setCreating] = useState(false);

  // Modals state
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const fetchWorkflows = async () => {
    try {
      const res = await fetch("/api/workflows");
      if (res.ok) {
        const data = await res.json();
        
        // Fetch active runs for each workflow to display the status badge
        const enriched = await Promise.all(
          data.map(async (wf: Workflow) => {
            const runRes = await fetch(`/api/runs?workflowId=${wf.id}`);
            if (runRes.ok) {
              const runs = await runRes.json();
              return { ...wf, runs };
            }
            return wf;
          })
        );
        
        setWorkflows(enriched);
      }
    } catch (e) {
      console.error("Failed to load workflows:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoaded && user) {
      fetchWorkflows();

      // Poll workflows and their run statuses every 5 seconds to keep dashboard badges updated
      const pollInterval = setInterval(() => {
        fetchWorkflows();
      }, 5000);

      return () => clearInterval(pollInterval);
    }
  }, [isLoaded, user]);

  // Create new workflow
  const handleCreateWorkflow = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const res = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Untitled Workflow" }),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(`/workflows/${data.id}`);
      } else {
        alert("Failed to create workflow.");
      }
    } catch (e) {
      console.error(e);
      alert("Error creating workflow.");
    } finally {
      setCreating(false);
    }
  };

  // Rename workflow
  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameId || !renameValue.trim()) return;

    try {
      const res = await fetch(`/api/workflows/${renameId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: renameValue }),
      });

      if (res.ok) {
        setWorkflows(
          workflows.map((w) => (w.id === renameId ? { ...w, name: renameValue } : w))
        );
        setRenameId(null);
        setRenameValue("");
      } else {
        alert("Failed to rename workflow.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Delete workflow
  const handleDeleteConfirm = async () => {
    if (!deleteId) return;

    try {
      const res = await fetch(`/api/workflows/${deleteId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setWorkflows(workflows.filter((w) => w.id !== deleteId));
        setDeleteId(null);
      } else {
        alert("Failed to delete workflow.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredWorkflows = workflows.filter((w) =>
    w.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex min-h-screen bg-zinc-950 text-zinc-100 font-sans select-none">
      {/* Sidebar - Matches Galaxy.ai */}
      <aside className="w-64 border-r border-zinc-900 bg-zinc-900/30 flex flex-col justify-between p-6">
        <div className="space-y-8">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Sparkles className="h-4.5 w-4.5 text-white" />
            </div>
            <div>
              <span className="font-bold text-sm tracking-widest text-zinc-100 uppercase">Py</span>
              <p className="text-[9px] font-semibold text-purple-400 tracking-wider uppercase -mt-0.5">
                Galaxy Clone
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            <button className="flex items-center gap-3 w-full px-3 py-2 bg-purple-600/10 border border-purple-500/10 text-purple-400 font-semibold text-xs rounded-lg transition-all text-left">
              <Layers className="h-4 w-4" />
              <span>Workflows</span>
            </button>
            <button
              onClick={() => alert("History list is scoped directly inside the workflow builder sidebar!")}
              className="flex items-center gap-3 w-full px-3 py-2 text-zinc-500 hover:text-zinc-300 font-medium text-xs rounded-lg transition-all text-left hover:bg-zinc-900/30"
            >
              <Calendar className="h-4 w-4" />
              <span>Global History</span>
            </button>
          </nav>
        </div>

        {/* Profile / Clerk */}
        <div className="border-t border-zinc-900 pt-6 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <UserButton />
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-zinc-300 truncate">
                {user?.fullName || user?.username || "Loading..."}
              </span>
              <span className="block text-[10px] text-zinc-500 truncate">
                {user?.primaryEmailAddress?.emailAddress || ""}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="flex-1 flex flex-col p-8 overflow-y-auto">
        {/* Top Header */}
        <div className="flex justify-between items-center pb-6 border-b border-zinc-900/80">
          <div>
            <h2 className="text-xl font-bold text-zinc-100">My Workflows</h2>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Build and execute parallel LLM workflows
            </p>
          </div>

          <button
            onClick={handleCreateWorkflow}
            disabled={creating}
            className="flex items-center gap-2 px-4 py-2 border border-purple-500/30 hover:border-purple-500/60 bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs rounded-lg transition-all shadow-lg shadow-purple-600/10 active:scale-98"
          >
            {creating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Creating...</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                <span>Create New Workflow</span>
              </>
            )}
          </button>
        </div>

        {/* Filter / Search Bar */}
        {workflows.length > 0 && (
          <div className="relative mt-6 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
            <input
              type="text"
              placeholder="Search workflows by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 bg-zinc-900/20 border border-zinc-900 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-zinc-800 placeholder:text-zinc-650"
            />
          </div>
        )}

        {/* Workflows Grid / List */}
        {loading ? (
          <div className="flex-1 flex flex-col justify-center items-center py-40">
            <Loader2 className="h-6 w-6 animate-spin text-purple-400" />
            <span className="text-xs text-zinc-500 mt-2 font-medium">Fetching workflows...</span>
          </div>
        ) : filteredWorkflows.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
            {filteredWorkflows.map((wf) => {
              // Check if any run is in progress
              const activeRun = wf.runs?.find((r) => r.status === "RUNNING");
              const lastEdited = new Date(wf.updatedAt).toLocaleString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
              });

              return (
                <div
                  key={wf.id}
                  className="group rounded-xl border border-zinc-900 bg-zinc-900/20 p-5 hover:bg-zinc-900/40 hover:border-zinc-800 transition-all duration-300 flex flex-col justify-between h-44 shadow-lg hover:shadow-xl"
                >
                  <div className="space-y-1">
                    {/* Header */}
                    <div className="flex justify-between items-start">
                      <h3
                        onClick={() => router.push(`/workflows/${wf.id}`)}
                        className="font-bold text-sm text-zinc-200 group-hover:text-purple-400 cursor-pointer transition-colors line-clamp-1 flex-1 pr-2"
                      >
                        {wf.name}
                      </h3>

                      {activeRun && (
                        <span className="flex items-center gap-1 text-[9px] font-bold text-purple-400 bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded-full animate-pulse select-none">
                          <Loader2 className="h-2.5 w-2.5 animate-spin" />
                          <span>Running</span>
                        </span>
                      )}
                    </div>

                    <p className="text-[10px] text-zinc-500 font-medium flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-zinc-650" />
                      <span>Last edited: {lastEdited}</span>
                    </p>
                  </div>

                  {/* Actions footer */}
                  <div className="flex items-center justify-between border-t border-zinc-900/80 pt-4 mt-4">
                    <button
                      onClick={() => router.push(`/workflows/${wf.id}`)}
                      className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 hover:text-zinc-200 transition-colors"
                    >
                      <FolderOpen className="h-3.5 w-3.5 text-zinc-500" />
                      <span>Open Canvas</span>
                      <ChevronRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity ml-0.5" />
                    </button>

                    <div className="flex gap-1">
                      {/* Rename */}
                      <button
                        onClick={() => {
                          setRenameId(wf.id);
                          setRenameValue(wf.name);
                        }}
                        className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-cyan-400 transition-all"
                        title="Rename"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => setDeleteId(wf.id)}
                        className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-rose-400 transition-all"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Empty State */
          <div className="flex-1 flex flex-col justify-center items-center py-28 border border-dashed border-zinc-900 rounded-2xl bg-zinc-900/5 mt-6">
            <Layers className="h-10 w-10 text-zinc-800 mb-3 stroke-[1.5]" />
            <h3 className="font-bold text-sm text-zinc-350">No workflows found</h3>
            <p className="text-[11px] text-zinc-600 mt-1 max-w-xs text-center leading-relaxed">
              Create your very first workflow builder canvas using standard prompts and images, or search for another term.
            </p>
            <button
              onClick={handleCreateWorkflow}
              disabled={creating}
              className="flex items-center gap-1.5 px-4 py-2 border border-purple-500/20 bg-purple-600/10 hover:bg-purple-650/20 text-purple-400 hover:text-purple-300 font-semibold text-xs rounded-lg mt-4 transition-all"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create New Workflow</span>
            </button>
          </div>
        )}
      </main>

      {/* Rename Modal */}
      {renameId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center">
          <form
            onSubmit={handleRenameSubmit}
            className="w-96 rounded-2xl border border-zinc-800 bg-zinc-900 p-5 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150"
          >
            <h3 className="font-bold text-sm text-zinc-100 flex items-center gap-2">
              <Edit2 className="h-4 w-4 text-purple-400" />
              <span>Rename Workflow</span>
            </h3>

            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-850 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-700"
              autoFocus
            />

            <div className="flex justify-end gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setRenameId(null);
                  setRenameValue("");
                }}
                className="px-3.5 py-1.5 border border-zinc-850 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-colors border border-purple-500/30"
              >
                Save Rename
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="w-96 rounded-2xl border border-zinc-850 bg-zinc-900 p-5 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
            <h3 className="font-bold text-sm text-zinc-100 flex items-center gap-2">
              <Trash2 className="h-4 w-4 text-rose-500" />
              <span>Delete Workflow</span>
            </h3>

            <p className="text-xs text-zinc-450 leading-relaxed">
              Are you absolutely sure you want to delete this workflow? This action is permanent and will delete all associated run history logs.
            </p>

            <div className="flex justify-end gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setDeleteId(null)}
                className="px-3.5 py-1.5 border border-zinc-850 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition-colors border border-rose-500/30"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
