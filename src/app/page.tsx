import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { HeroGraph } from "@/components/landing/HeroGraph";
import "./landing.css";

const GITHUB_URL = "https://github.com/PriDev07/Py---An-AI-Workflow-Builder";

const steps = [
  {
    title: "Define the inputs",
    body: "The Request inputs node holds the text fields and images a run starts from. Fill them in once and every node downstream can use them.",
  },
  {
    title: "Run the graph",
    body: "Py sorts the graph and runs independent branches at the same time. A slow crop never holds up a fast Gemini call sitting next to it.",
  },
  {
    title: "Read the results",
    body: "Outputs land in the Response node, and the run is saved to history with the status, timing and output of every node.",
  },
];

const wires = [
  { color: "var(--wire-image)", name: "Image", body: "Uploaded photos and cropped results" },
  { color: "var(--wire-text)", name: "Text", body: "Prompts and generated copy" },
  { color: "var(--wire-number)", name: "Number", body: "Crop coordinates and sizes" },
  { color: "var(--wire-file)", name: "File", body: "Any other media you pass along" },
];

const nodes = [
  { name: "Request inputs", body: "Text fields and image uploads that start every run." },
  { name: "Gemini 2.5 Flash", body: "Prompts with optional vision input. Chain several to refine an answer." },
  { name: "Crop image", body: "Crops an image to a box you set, then passes the result on." },
  { name: "Response", body: "Collects the final outputs of the graph in one place." },
];

const details = [
  { term: "Run what you need", desc: "Run the full graph, only the nodes you selected, or a single node from its header." },
  { term: "No loops by accident", desc: "Connections that would create a cycle are refused while you wire." },
  { term: "Undo anything", desc: "Every canvas change can be undone and redone." },
  { term: "Take it with you", desc: "Export a workflow as JSON and import it into another account." },
  { term: "Saved as you go", desc: "The canvas autosaves, and every run is kept with its full trace." },
  { term: "Live status", desc: "Nodes show Running, Success or Failed as results stream back." },
];

export default async function LandingPage() {
  const { userId } = await auth();
  const signedIn = Boolean(userId);

  return (
    <div className="lp">
      <header className="lp-nav">
        <Link href="/" className="lp-logo" aria-label="Py home">
          <LogoMark />
          <span>Py</span>
        </Link>
        <nav className="lp-nav-links" aria-label="Sections">
          <a href="#how">How it works</a>
          <a href="#nodes">Nodes</a>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">GitHub</a>
        </nav>
        <div className="lp-nav-actions">
          {signedIn ? (
            <Link href="/dashboard" className="lp-btn lp-btn-dark">Open your workflows</Link>
          ) : (
            <>
              <Link href="/sign-in" className="lp-btn lp-btn-quiet">Sign in</Link>
              <Link href="/sign-up" className="lp-btn lp-btn-dark">Start building</Link>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-hero-copy">
            <h1>Wire AI models together on a canvas, then run the whole graph.</h1>
            <p>
              Py is a visual workflow builder. Drop in inputs, Gemini and image nodes, connect them,
              and independent branches run in parallel. Every run is saved with a trace for each node.
            </p>
            <div className="lp-hero-ctas">
              {signedIn ? (
                <Link href="/dashboard" className="lp-btn lp-btn-violet lp-btn-lg">Open your workflows</Link>
              ) : (
                <>
                  <Link href="/sign-up" className="lp-btn lp-btn-violet lp-btn-lg">Start building, it&apos;s free</Link>
                  <a href="#how" className="lp-btn lp-btn-outline lp-btn-lg">See how a run works</a>
                </>
              )}
            </div>
          </div>

          <figure className="lp-canvas" aria-label="Example workflow: a product photo and a prompt go to Gemini and a crop node in parallel, and both results reach the Response node">
            <HeroGraph />
            <figcaption>
              A product-caption workflow. Gemini and Crop image start together; Gemini finishes first.
            </figcaption>
          </figure>
        </section>

        <section id="how" className="lp-section">
          <h2>How a run works</h2>
          <ol className="lp-steps">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span className="lp-step-num" aria-hidden="true">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="nodes" className="lp-section lp-split">
          <div>
            <h2>Nodes, and the wires between them</h2>
            <p className="lp-lede">
              Each handle is colored by the kind of data it carries, so you can see at a glance which
              outputs fit which inputs.
            </p>
            <ul className="lp-wires">
              {wires.map((w) => (
                <li key={w.name}>
                  <svg width="44" height="12" aria-hidden="true">
                    <path d="M2 6 H36" stroke={w.color} strokeWidth="2.5" strokeLinecap="round" />
                    <circle cx="38" cy="6" r="4.5" fill={w.color} stroke="#fff" strokeWidth="2" />
                  </svg>
                  <strong>{w.name}</strong>
                  <span>{w.body}</span>
                </li>
              ))}
            </ul>
          </div>
          <ul className="lp-node-list">
            {nodes.map((n) => (
              <li key={n.name}>
                <h3>{n.name}</h3>
                <p>{n.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="lp-section">
          <h2>Made for trying things</h2>
          <dl className="lp-details">
            {details.map((d) => (
              <div key={d.term}>
                <dt>{d.term}</dt>
                <dd>{d.desc}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="lp-final">
          <h2>Your first graph takes about a minute.</h2>
          <p>New workflows open with inputs and a response already on the canvas. Add a node between them and press Run.</p>
          {signedIn ? (
            <Link href="/dashboard" className="lp-btn lp-btn-light lp-btn-lg">Open your workflows</Link>
          ) : (
            <Link href="/sign-up" className="lp-btn lp-btn-light lp-btn-lg">Create a free account</Link>
          )}
        </section>
      </main>

      <footer className="lp-footer">
        <span className="lp-logo lp-logo-sm"><LogoMark /> Py</span>
        <span>Built with Next.js, React Flow, Trigger.dev and Gemini.</span>
        <a href={GITHUB_URL} target="_blank" rel="noreferrer">Source on GitHub</a>
      </footer>
    </div>
  );
}

function LogoMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      <rect width="26" height="26" rx="7" fill="var(--violet)" />
      <path d="M8 17 C 12 17, 12 9, 17 9" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="8" cy="17" r="2.6" fill="#fff" />
      <circle cx="18" cy="9" r="2.6" fill="#fff" />
    </svg>
  );
}
