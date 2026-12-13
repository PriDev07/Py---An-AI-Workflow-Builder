"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import { Plus, Trash2, Pencil, Search, Loader2, Layers, X } from "lucide-react";
import "./dashboard.css";

interface Run {
  status: string;
  createdAt?: string;
}

interface Workflow {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  nodes: any;
  edges: any;
  runs?: Run[];
}

const NODE_COLORS: Record<string, string> = {
  requestInputs: "#3B82F6",
  gemini: "#F97316",
  cropImage: "#10B981",
  response: "#7C3AED",
};

function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return "Edited just now";
  if (min < 60) return `Edited ${min} min ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `Edited ${hr} h ago`;
  const day = Math.round(hr / 24);
  if (day < 7) return `Edited ${day} d ago`;
  return `Edited ${new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
}

function latestRun(runs?: Run[]) {
  if (!runs || runs.length === 0) return null;
  const running = runs.find((r) => r.status === "RUNNING");
  if (running) return running;
  if (runs[0]?.createdAt) {
    return [...runs].sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime())[0];
  }
  return runs[0];
}

function StatusPill({ run }: { run: Run | null }) {
  if (!run) return <span className="db-pill db-pill-idle">Never run</span>;
  switch (run.status) {
    case "RUNNING":
      return <span className="db-pill db-pill-running"><Loader2 size={11} className="animate-spin" /> Running</span>;
    case "SUCCESS":
      return <span className="db-pill db-pill-ok">Last run succeeded</span>;
    case "FAILED":
      return <span className="db-pill db-pill-fail">Last run failed</span>;
    default:
      return <span className="db-pill db-pill-idle">{run.status.toLowerCase()}</span>;
  }
}

/** Tiny picture of the workflow's real node layout. */
function GraphPreview({ nodes, edges }: { nodes: any; edges: any }) {
  const list: any[] = Array.isArray(nodes) ? nodes : [];
  const links: any[] = Array.isArray(edges) ? edges : [];
  if (list.length === 0) {
    return <div className="db-preview db-preview-empty">Empty canvas</div>;
  }
  const W = 280, H = 110, PAD = 16, NW = 34, NH = 14;
  const xs = list.map((n) => n.position?.x ?? 0);
  const ys = list.map((n) => n.position?.y ?? 0);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const sx = (W - PAD * 2 - NW) / Math.max(1, maxX - minX);
  const sy = (H - PAD * 2 - NH) / Math.max(1, maxY - minY);
  const s = Math.min(sx, sy, 0.25);
  const offX = (W - ((maxX - minX) * s + NW)) / 2;
  const offY = (H - ((maxY - minY) * s + NH)) / 2;
  const pos = new Map<string, { x: number; y: number; type: string }>();
  list.forEach((n) => {
    pos.set(n.id, {
      x: offX + ((n.position?.x ?? 0) - minX) * s,
      y: offY + ((n.position?.y ?? 0) - minY) * s,
      type: n.type,
    });
  });

  return (
    <div className="db-preview">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        {links.map((e, i) => {
          const a = pos.get(e.source);
          const b = pos.get(e.target);
          if (!a || !b) return null;
          const x1 = a.x + NW, y1 = a.y + NH / 2, x2 = b.x, y2 = b.y + NH / 2;
          const dx = Math.max(12, (x2 - x1) / 2);
          return (
            <path key={i} d={`M${x1} ${y1} C${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`} fill="none" stroke="#B8BEC9" strokeWidth={1.4} />
          );
        })}
        {[...pos.entries()].map(([id, p]) => (
          <g key={id}>
            <rect x={p.x} y={p.y} width={NW} height={NH} rx={4} fill="#fff" stroke="#D3D8E0" />
            <rect x={p.x} y={p.y} width={4} height={NH} rx={2} fill={NODE_COLORS[p.type] ?? "#9CA3AF"} />
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const fetchWorkflows = useCallback(async () => {
    try {
      const res = await fetch("/api/workflows");
      if (!res.ok) throw new Error(`Server responded ${res.status}`);
      const data: Workflow[] = await res.json();
      const enriched = await Promise.all(
        data.map(async (wf) => {
          try {
            const runRes = await fetch(`/api/runs?workflowId=${wf.id}`);
            if (runRes.ok) return { ...wf, runs: await runRes.json() };
          } catch {}
          return wf;
        })
      );
      setWorkflows(enriched);
      setLoadError(null);
    } catch (e) {
      console.error("Failed to load workflows:", e);
      setLoadError("Your workflows couldn't be loaded. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const anyRunning = workflows.some((w) => w.runs?.some((r) => r.status === "RUNNING"));

  // Poll quickly while something is running, slowly otherwise.
  useEffect(() => {
    if (!isLoaded || !user) return;
    fetchWorkflows();
  }, [isLoaded, user, fetchWorkflows]);

  useEffect(() => {
    if (!isLoaded || !user) return;
    const id = setInterval(fetchWorkflows, anyRunning ? 4000 : 20000);
    return () => clearInterval(id);
  }, [isLoaded, user, anyRunning, fetchWorkflows]);

  // "/" focuses search, Escape closes dialogs
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setRenameId(null); setDeleteId(null); return; }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || renameId || deleteId) return;
      if (e.key === "/") { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [renameId, deleteId]);

  const handleCreateWorkflow = async () => {
    if (creating) return;
    setCreating(true);
    setActionError(null);
    try {
      const res = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Untitled Workflow" }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      router.push(`/workflows/${data.id}`);
    } catch {
      setActionError("The workflow wasn't created. Try again in a moment.");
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
        body: JSON.stringify({ name: renameValue.trim() }),
      });
      if (!res.ok) throw new Error();
      setWorkflows((ws) => ws.map((w) => (w.id === renameId ? { ...w, name: renameValue.trim() } : w)));
      setRenameId(null);
      setRenameValue("");
    } catch {
      setActionError("The name wasn't saved. Try again.");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch(`/api/workflows/${deleteId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setWorkflows((ws) => ws.filter((w) => w.id !== deleteId));
      setDeleteId(null);
    } catch {
      setActionError("The workflow wasn't deleted. Try again.");
      setDeleteId(null);
    }
  };

  const filtered = useMemo(
    () => workflows.filter((w) => w.name.toLowerCase().includes(searchQuery.toLowerCase())),
    [workflows, searchQuery]
  );

  const totalRuns = workflows.reduce((n, w) => n + (w.runs?.length ?? 0), 0);
  const firstName = user?.firstName || user?.username || "";
  const deleting = workflows.find((w) => w.id === deleteId);

  return (
    <div className="db">
      <header className="db-top">
        <Link href="/" className="db-logo" aria-label="Py home">
          <svg width="24" height="24" viewBox="0 0 26 26" aria-hidden="true">
            <rect width="26" height="26" rx="7" fill="var(--violet)" />
            <path d="M8 17 C 12 17, 12 9, 17 9" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
            <circle cx="8" cy="17" r="2.6" fill="#fff" />
            <circle cx="18" cy="9" r="2.6" fill="#fff" />
          </svg>
          Py
        </Link>
        <nav className="db-tabs" aria-label="Main">
          <span className="db-tab db-tab-active" aria-current="page">Workflows</span>
        </nav>
        <div className="db-user">
          <span className="db-user-email">{user?.primaryEmailAddress?.emailAddress}</span>
          <UserButton />
        </div>
      </header>

      <main className="db-main">
        <div className="db-head">
          <div>
            <h1>{firstName ? `${firstName}'s workflows` : "Your workflows"}</h1>
            {!loading && workflows.length > 0 && (
              <p className="db-sub">
                {workflows.length} {workflows.length === 1 ? "workflow" : "workflows"}, {totalRuns} {totalRuns === 1 ? "run" : "runs"} in history
              </p>
            )}
          </div>
          <button className="db-btn db-btn-primary" onClick={handleCreateWorkflow} disabled={creating}>
            {creating ? <Loader2 size={15} className="animate-spin" /> : <Plus size={16} />}
            {creating ? "Creating workflow" : "New workflow"}
          </button>
        </div>

        {actionError && (
          <div className="db-alert" role="alert">
            <span>{actionError}</span>
            <button onClick={() => setActionError(null)} aria-label="Dismiss"><X size={14} /></button>
          </div>
        )}

        {workflows.length > 0 && (
          <div className="db-search">
            <Search size={15} aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              placeholder="Search workflows"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search workflows"
            />
            <kbd>/</kbd>
          </div>
        )}

        {loading ? (
          <div className="db-grid" aria-busy="true" aria-label="Loading workflows">
            {[0, 1, 2].map((i) => <div key={i} className="db-card db-skeleton" />)}
          </div>
        ) : loadError ? (
          <div className="db-empty">
            <h2>Workflows didn&apos;t load</h2>
            <p>{loadError}</p>
            <button className="db-btn db-btn-outline" onClick={() => { setLoading(true); fetchWorkflows(); }}>Try again</button>
          </div>
        ) : workflows.length === 0 ? (
          <div className="db-empty">
            <Layers size={34} strokeWidth={1.5} aria-hidden="true" />
            <h2>Start your first workflow</h2>
            <p>A new canvas opens with a Request inputs node and a Response node already placed. Add a Gemini or Crop image node between them and press Run.</p>
            <button className="db-btn db-btn-primary" onClick={handleCreateWorkflow} disabled={creating}>
              <Plus size={16} /> New workflow
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="db-empty db-empty-small">
            <p>No workflows match “{searchQuery}”.</p>
            <button className="db-btn db-btn-outline" onClick={() => setSearchQuery("")}>Clear search</button>
          </div>
        ) : (
          <div className="db-grid">
            <button className="db-card db-card-new" onClick={handleCreateWorkflow} disabled={creating}>
              <span className="db-card-new-icon"><Plus size={20} /></span>
              New workflow
            </button>
            {filtered.map((wf) => {
              const run = latestRun(wf.runs);
              const nodeCount = Array.isArray(wf.nodes) ? wf.nodes.length : 0;
              return (
                <article key={wf.id} className={`db-card ${run?.status === "RUNNING" ? "db-card-running" : ""}`}>
                  <Link href={`/workflows/${wf.id}`} className="db-card-link" aria-label={`Open ${wf.name}`}>
                    <GraphPreview nodes={wf.nodes} edges={wf.edges} />
                  </Link>
                  <div className="db-card-body">
                    <div className="db-card-row">
                      <h3><Link href={`/workflows/${wf.id}`}>{wf.name}</Link></h3>
                      <div className="db-card-actions">
                        <button
                          className="db-icon-btn"
                          onClick={() => { setRenameId(wf.id); setRenameValue(wf.name); }}
                          aria-label={`Rename ${wf.name}`}
                          title="Rename"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="db-icon-btn db-icon-danger"
                          onClick={() => setDeleteId(wf.id)}
                          aria-label={`Delete ${wf.name}`}
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="db-card-meta">
                      <StatusPill run={run} />
                      <span>{nodeCount} {nodeCount === 1 ? "node" : "nodes"}</span>
                      <span>{relativeTime(wf.updatedAt)}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {renameId && (
        <div className="lm-modal-backdrop" onClick={() => setRenameId(null)}>
          <form onSubmit={handleRenameSubmit} className="lm-modal db-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="rename-title">
            <h2 id="rename-title">Rename workflow</h2>
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="lm-input"
              autoFocus
              onFocus={(e) => e.currentTarget.select()}
            />
            <div className="db-modal-actions">
              <button type="button" className="db-btn db-btn-outline" onClick={() => { setRenameId(null); setRenameValue(""); }}>Cancel</button>
              <button type="submit" className="db-btn db-btn-primary" disabled={!renameValue.trim()}>Save name</button>
            </div>
          </form>
        </div>
      )}

      {deleteId && (
        <div className="lm-modal-backdrop" onClick={() => setDeleteId(null)}>
          <div className="lm-modal db-modal" onClick={(e) => e.stopPropagation()} role="alertdialog" aria-modal="true" aria-labelledby="delete-title">
            <h2 id="delete-title">Delete “{deleting?.name}”?</h2>
            <p>The workflow and its run history will be removed permanently.</p>
            <div className="db-modal-actions">
              <button type="button" className="db-btn db-btn-outline" onClick={() => setDeleteId(null)} autoFocus>Cancel</button>
              <button className="db-btn db-btn-danger" onClick={handleDeleteConfirm}>Delete workflow</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
