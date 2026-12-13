import Link from "next/link";
import "./auth.css";

export function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="au">
      <aside className="au-side">
        <Link href="/" className="au-logo">
          <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
            <rect width="26" height="26" rx="7" fill="#fff" />
            <path d="M8 17 C 12 17, 12 9, 17 9" stroke="var(--violet)" strokeWidth="2" fill="none" strokeLinecap="round" />
            <circle cx="8" cy="17" r="2.6" fill="var(--violet)" />
            <circle cx="18" cy="9" r="2.6" fill="var(--violet)" />
          </svg>
          Py
        </Link>
        <div className="au-side-copy">
          <h1>{title}</h1>
          <ul>
            <li><i style={{ background: "var(--wire-image)" }} />Inputs, Gemini and image nodes on one canvas</li>
            <li><i style={{ background: "var(--wire-text)" }} />Independent branches run in parallel</li>
            <li><i style={{ background: "var(--wire-number)" }} />Every run saved with a per-node trace</li>
          </ul>
        </div>
        <Link href="/" className="au-back">Back to the homepage</Link>
      </aside>
      <main className="au-main">{children}</main>
    </div>
  );
}
