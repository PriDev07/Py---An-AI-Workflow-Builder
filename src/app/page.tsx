"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import {
  Plus,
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

  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const fetchWorkflows = async () => {
    try {
      const res = await fetch("/api/workflows");
      if (res.ok) {
        const data = await res.json();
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
      const pollInterval = setInterval(() => { fetchWorkflows(); }, 5000);
      return () => clearInterval(pollInterval);
    }
  }, [isLoaded, user]);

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
        setWorkflows(workflows.map((w) => (w.id === renameId ? { ...w, name: renameValue } : w)));
        setRenameId(null);
        setRenameValue("");
      } else {
        alert("Failed to rename workflow.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch(`/api/workflows/${deleteId}`, { method: "DELETE" });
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
    <div style={{ display: "flex", minHeight: "100vh", background: "#f5f5f5", color: "#111", fontFamily: "Inter, system-ui, sans-serif" }}>

      {/* ── Sidebar ── */}
      <aside style={{ width: 220, background: "#ffffff", borderRight: "1px solid #e8e8e8", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "20px 0" }}>
        <div>
          {/* Logo */}
          <div style={{ padding: "0 20px 24px", display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: "linear-gradient(135deg,#a855f7,#6366f1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Sparkles style={{ width: 16, height: 16, color: "#fff" }} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14, letterSpacing: "0.08em", color: "#111", textTransform: "uppercase" }}>Py</div>
              <div style={{ fontSize: 9, fontWeight: 600, color: "#a855f7", letterSpacing: "0.06em", textTransform: "uppercase", marginTop: -2 }}>Workflow Builder</div>
            </div>
          </div>

          {/* Nav */}
          <nav style={{ padding: "0 10px" }}>
            <button
              style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "9px 12px", background: "rgba(168,85,247,0.08)", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 600, color: "#7c3aed", textAlign: "left" }}
            >
              <Layers style={{ width: 15, height: 15 }} />
              Workflows
            </button>
          </nav>
        </div>

        {/* User */}
        <div style={{ padding: "16px 20px", borderTop: "1px solid #f0f0f0", display: "flex", alignItems: "center", gap: 10 }}>
          <UserButton />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#222", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {user?.fullName || user?.username || "Loading..."}
            </div>
            <div style={{ fontSize: 10.5, color: "#999", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {user?.primaryEmailAddress?.emailAddress || ""}
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", padding: "32px 36px", overflowY: "auto" }}>

        {/* Top Bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 24, borderBottom: "1px solid #e8e8e8", marginBottom: 24 }}>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: "#111", margin: 0 }}>My Workflows</h2>
            <p style={{ fontSize: 12, color: "#888", marginTop: 3 }}>Build and execute parallel LLM workflows</p>
          </div>

          <button
            onClick={handleCreateWorkflow}
            disabled={creating}
            style={{
              background: "#a855f7",
              color: "#fff",
              border: "none",
              borderRadius: 9,
              padding: "9px 18px",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
              transition: "background 0.15s"
            }}
          >
            {creating ? (
              <><Loader2 style={{ width: 14, height: 14 }} className="animate-spin" /><span>Creating...</span></>
            ) : (
              <><Plus style={{ width: 15, height: 15 }} /><span>New Workflow</span></>
            )}
          </button>
        </div>

        {/* Search */}
        {workflows.length > 0 && (
          <div style={{ position: "relative", maxWidth: 340, marginBottom: 24 }}>
            <Search style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", width: 14, height: 14, color: "#bbb" }} />
            <input
              type="text"
              placeholder="Search workflows..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: "100%", paddingLeft: 34, paddingRight: 12, paddingTop: 8, paddingBottom: 8, background: "#fff", border: "1px solid #e8e8e8", borderRadius: 9, fontSize: 13, color: "#333", outline: "none" }}
            />
          </div>
        )}

        {/* Grid */}
        {loading ? (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "80px 0" }}>
            <Loader2 style={{ width: 24, height: 24, color: "#a855f7" }} className="animate-spin" />
            <span style={{ fontSize: 12, color: "#999", marginTop: 8 }}>Fetching workflows...</span>
          </div>
        ) : filteredWorkflows.length > 0 ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {filteredWorkflows.map((wf) => {
              const activeRun = wf.runs?.find((r) => r.status === "RUNNING");
              const lastEdited = new Date(wf.updatedAt).toLocaleString("en-US", {
                month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
              });
              return (
                <div
                  key={wf.id}
                  style={{ background: "#fff", border: "1px solid #e8e8e8", borderRadius: 14, padding: "18px 20px", display: "flex", flexDirection: "column", justifyContent: "space-between", height: 160, boxShadow: "0 1px 4px rgba(0,0,0,0.04)", transition: "box-shadow 0.15s, border-color 0.15s", cursor: "default" }}
                  onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = "0 4px 16px rgba(0,0,0,0.09)"; (e.currentTarget as HTMLDivElement).style.borderColor = "#d0d0d0"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = "0 1px 4px rgba(0,0,0,0.04)"; (e.currentTarget as HTMLDivElement).style.borderColor = "#e8e8e8"; }}
                >
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                      <h3
                        onClick={() => router.push(`/workflows/${wf.id}`)}
                        style={{ fontWeight: 700, fontSize: 14, color: "#111", cursor: "pointer", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1, paddingRight: 8, margin: 0 }}
                        onMouseEnter={e => (e.currentTarget.style.color = "#7c3aed")}
                        onMouseLeave={e => (e.currentTarget.style.color = "#111")}
                      >
                        {wf.name}
                      </h3>
                      {activeRun && (
                        <span className="lm-badge lm-badge-purple" style={{ animationName: "pulse", animationDuration: "2s", animationIterationCount: "infinite" }}>
                          <Loader2 style={{ width: 9, height: 9 }} className="animate-spin" /> Running
                        </span>
                      )}
                    </div>
                    <p style={{ fontSize: 11, color: "#aaa", display: "flex", alignItems: "center", gap: 4, margin: 0 }}>
                      <Calendar style={{ width: 11, height: 11 }} />
                      {lastEdited}
                    </p>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #f0f0f0", paddingTop: 12 }}>
                    <button
                      onClick={() => router.push(`/workflows/${wf.id}`)}
                      style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: "#666", fontWeight: 600, background: "none", border: "none", cursor: "pointer" }}
                      onMouseEnter={e => (e.currentTarget.style.color = "#7c3aed")}
                      onMouseLeave={e => (e.currentTarget.style.color = "#666")}
                    >
                      <FolderOpen style={{ width: 13, height: 13 }} />
                      Open Canvas
                      <ChevronRight style={{ width: 12, height: 12 }} />
                    </button>

                    <div style={{ display: "flex", gap: 4 }}>
                      <button
                        onClick={() => { setRenameId(wf.id); setRenameValue(wf.name); }}
                        title="Rename"
                        style={{
                          background: "transparent",
                          border: "1px solid transparent",
                          borderRadius: 7,
                          padding: 5,
                          color: "#888",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          transition: "all 0.1s"
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = "#f0f0f0"; e.currentTarget.style.color = "#555"; e.currentTarget.style.borderColor = "#e2e2e2"; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#888"; e.currentTarget.style.borderColor = "transparent"; }}
                      >
                        <Edit2 style={{ width: 13, height: 13 }} />
                      </button>
                      <button
                        onClick={() => setDeleteId(wf.id)}
                        title="Delete"
                        style={{
                          background: "transparent",
                          border: "1px solid transparent",
                          borderRadius: 7,
                          padding: 5,
                          color: "#888",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          transition: "all 0.1s"
                        }}
                        onMouseEnter={e => { e.currentTarget.style.color = "#f43f5e"; e.currentTarget.style.background = "#fff5f5"; e.currentTarget.style.borderColor = "rgba(244,63,94,0.15)"; }}
                        onMouseLeave={e => { e.currentTarget.style.color = "#888"; e.currentTarget.style.background = "transparent"; e.currentTarget.style.borderColor = "transparent"; }}
                      >
                        <Trash2 style={{ width: 13, height: 13 }} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Empty state */
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 0", border: "1.5px dashed #e0e0e0", borderRadius: 16, background: "#fafafa" }}>
            <Layers style={{ width: 36, height: 36, color: "#d0d0d0", strokeWidth: 1.5, marginBottom: 12 }} />
            <h3 style={{ fontSize: 14, fontWeight: 700, color: "#555", margin: "0 0 6px" }}>No workflows yet</h3>
            <p style={{ fontSize: 12, color: "#aaa", maxWidth: 280, textAlign: "center", lineHeight: 1.55, margin: "0 0 18px" }}>
              Create your first workflow canvas to start building parallel LLM pipelines.
            </p>
            <button
              onClick={handleCreateWorkflow}
              disabled={creating}
              style={{
                background: "#a855f7",
                color: "#fff",
                border: "none",
                borderRadius: 9,
                padding: "8px 18px",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                transition: "background 0.15s"
              }}
            >
              <Plus style={{ width: 14, height: 14 }} />
              Create New Workflow
            </button>
          </div>
        )}
      </main>

      {/* ── Rename Modal ── */}
      {renameId && (
        <div className="lm-modal-backdrop">
          <form onSubmit={handleRenameSubmit} className="lm-modal">
            <h3 style={{ fontSize: 14, fontWeight: 700, color: "#111", display: "flex", alignItems: "center", gap: 8, margin: "0 0 16px" }}>
              <Edit2 style={{ width: 16, height: 16, color: "#a855f7" }} />
              Rename Workflow
            </h3>
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="lm-input"
              style={{ marginBottom: 16 }}
              autoFocus
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                type="button"
                onClick={() => { setRenameId(null); setRenameValue(""); }}
                style={{
                  background: "transparent",
                  border: "1px solid #e2e2e2",
                  borderRadius: 8,
                  padding: "7px 16px",
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: "#555",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.15s"
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  background: "#a855f7",
                  color: "#fff",
                  border: "none",
                  borderRadius: 9,
                  padding: "7px 16px",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.1)"
                }}
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Delete Modal ── */}
      {deleteId && (
        <div className="lm-modal-backdrop">
          <div className="lm-modal">
            <h3 style={{ fontSize: 14, fontWeight: 700, color: "#111", display: "flex", alignItems: "center", gap: 8, margin: "0 0 12px" }}>
              <Trash2 style={{ width: 16, height: 16, color: "#f43f5e" }} />
              Delete Workflow
            </h3>
            <p style={{ fontSize: 12.5, color: "#666", lineHeight: 1.6, margin: "0 0 20px" }}>
              Are you sure you want to delete this workflow? This is permanent and removes all run history.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                type="button"
                onClick={() => setDeleteId(null)}
                style={{
                  background: "transparent",
                  border: "1px solid #e2e2e2",
                  borderRadius: 8,
                  padding: "7px 16px",
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: "#555",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.15s"
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                style={{ background: "#f43f5e", color: "#fff", border: "none", borderRadius: 9, padding: "7px 16px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
