/**
 * Static SVG picture of a small Py workflow, with one short "run" played once on load:
 * signals travel down the wires, Gemini and Crop start together, Gemini finishes first,
 * and both results arrive in the Response node. Animation uses SMIL so it needs no JS.
 */

const T0 = 0.6; // wait for the page to settle
const t = (s: number) => `${(T0 + s).toFixed(2)}s`;

const WIRE = {
  image: "var(--wire-image)",
  text: "var(--wire-text)",
  number: "var(--wire-number)",
};

function curve(x1: number, y1: number, x2: number, y2: number) {
  const dx = Math.max(50, (x2 - x1) * 0.5);
  return `M${x1} ${y1} C${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

const edges = [
  { id: "e1", d: curve(262, 178, 388, 92), color: WIRE.text, start: 0, dur: 0.8 },
  { id: "e2", d: curve(262, 228, 388, 132), color: WIRE.image, start: 0, dur: 0.8 },
  { id: "e3", d: curve(262, 228, 388, 292), color: WIRE.image, start: 0, dur: 0.8 },
  { id: "e4", d: curve(632, 106, 748, 186), color: WIRE.text, start: 2.0, dur: 0.7 },
  { id: "e5", d: curve(632, 302, 748, 236), color: WIRE.image, start: 3.2, dur: 0.7 },
];

type Phase = { label: string; fill: string; color: string; from: number; to?: number };

function Badge({ x, y, phases }: { x: number; y: number; phases: Phase[] }) {
  return (
    <g transform={`translate(${x} ${y})`} className="hg-badge">
      {phases.map((p, i) => (
        <g key={p.label} opacity={i === 0 ? 1 : 0}>
          {i > 0 && <set attributeName="opacity" to="1" begin={t(p.from)} fill="freeze" />}
          {p.to !== undefined && <set attributeName="opacity" to="0" begin={t(p.to)} fill="freeze" />}
          <rect x={-p.label.length * 3.3 - 10} y={-9} width={p.label.length * 6.6 + 20} height={18} rx={9} fill={p.fill} />
          <text x={0} y={4} textAnchor="middle" fill={p.color}>{p.label}</text>
        </g>
      ))}
    </g>
  );
}

const idle = (to: number): Phase => ({ label: "Idle", fill: "#EEF0F3", color: "#6B7280", from: 0, to });
const running = (from: number, to: number): Phase => ({ label: "Running", fill: "#EDE4FF", color: "#6D28D9", from, to });
const success = (from: number): Phase => ({ label: "Success", fill: "#DDF5EA", color: "#047857", from });

function Handle({ x, y, color }: { x: number; y: number; color: string }) {
  return <circle cx={x} cy={y} r={5.5} fill={color} stroke="#fff" strokeWidth={2.5} className="hg-handle" />;
}

function NodeBox({ x, y, w, h, title, children }: { x: number; y: number; w: number; h: number; title: string; children?: React.ReactNode }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={14} className="hg-node" />
      <path d={`M${x} ${y + 40} H${x + w}`} className="hg-rule" />
      <text x={x + 16} y={y + 25} className="hg-title">{title}</text>
      {children}
    </g>
  );
}

export function HeroGraph() {
  return (
    <svg viewBox="0 0 1000 400" className="hg" role="img" aria-hidden="true">
      <defs>
        <pattern id="hg-dots" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.2" fill="#CDD2DA" />
        </pattern>
      </defs>
      <rect width="1000" height="400" fill="url(#hg-dots)" />

      {/* wires */}
      {edges.map((e) => (
        <g key={e.id}>
          <path id={`hg-${e.id}`} d={e.d} stroke={e.color} className="hg-wire" />
          <circle r={5} fill={e.color} className="hg-pulse" opacity={0}>
            <set attributeName="opacity" to="1" begin={t(e.start)} />
            <animateMotion dur={`${e.dur}s`} begin={t(e.start)} fill="freeze" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.4 0 0.2 1">
              <mpath href={`#hg-${e.id}`} />
            </animateMotion>
            <set attributeName="opacity" to="0" begin={t(e.start + e.dur + 0.05)} fill="freeze" />
          </circle>
        </g>
      ))}

      {/* Request inputs */}
      <NodeBox x={40} y={110} w={222} h={170} title="Request inputs">
        <text x={56} y={172} className="hg-label">prompt</text>
        <text x={56} y={190} className="hg-value">Write a caption for this</text>
        <text x={56} y={222} className="hg-label">photo</text>
        <rect x={56} y={232} width={30} height={30} rx={6} fill="#E7E2D6" />
        <path d="M60 256 l7 -9 5 6 4 -4 7 7 z" fill="#B9AE95" />
        <text x={96} y={252} className="hg-value">sneaker.jpg</text>
      </NodeBox>
      <Handle x={262} y={178} color={WIRE.text} />
      <Handle x={262} y={228} color={WIRE.image} />

      {/* Gemini */}
      <NodeBox x={388} y={30} w={244} h={150} title="Gemini 2.5 Flash">
        <text x={406} y={96} className="hg-label">prompt</text>
        <text x={406} y={136} className="hg-label">image</text>
        <text x={470} y={96} className="hg-value">From inputs</text>
        <text x={470} y={136} className="hg-value">From inputs</text>
        <text x={406} y={164} className="hg-muted">Temperature 0.7</text>
      </NodeBox>
      <Badge x={590} y={50} phases={[idle(0), running(0.8, 2.0), success(2.0)]} />
      <Handle x={388} y={92} color={WIRE.text} />
      <Handle x={388} y={132} color={WIRE.image} />
      <Handle x={632} y={106} color={WIRE.text} />

      {/* Crop image */}
      <NodeBox x={388} y={232} w={244} h={140} title="Crop image">
        <text x={406} y={296} className="hg-label">image</text>
        <text x={470} y={296} className="hg-value">From inputs</text>
        <Handle x={406} y={326} color={WIRE.number} />
        <text x={418} y={330} className="hg-muted">w 80%</text>
        <Handle x={478} y={326} color={WIRE.number} />
        <text x={490} y={330} className="hg-muted">h 80%</text>
        <text x={406} y={356} className="hg-muted">Centered</text>
      </NodeBox>
      <Badge x={590} y={252} phases={[idle(0), running(0.8, 3.2), success(3.2)]} />
      <Handle x={388} y={292} color={WIRE.image} />
      <Handle x={632} y={302} color={WIRE.image} />

      {/* Response */}
      <NodeBox x={748} y={120} w={212} h={170} title="Response">
        <text x={766} y={190} className="hg-label">text</text>
        <text x={766} y={240} className="hg-label">image</text>
        <g opacity={0}>
          <set attributeName="opacity" to="1" begin={t(2.7)} fill="freeze" />
          <text x={808} y={190} className="hg-value hg-out">“Built for the long</text>
          <text x={808} y={206} className="hg-value hg-out">way home.”</text>
        </g>
        <g opacity={0}>
          <set attributeName="opacity" to="1" begin={t(3.9)} fill="freeze" />
          <rect x={818} y={226} width={40} height={40} rx={7} fill="#E7E2D6" />
          <path d="M823 260 l10 -13 7 8 5 -5 9 10 z" fill="#B9AE95" />
        </g>
      </NodeBox>
      <Badge x={918} y={140} phases={[idle(3.9), success(3.9)]} />
      <Handle x={748} y={186} color={WIRE.text} />
      <Handle x={748} y={236} color={WIRE.image} />
    </svg>
  );
}
