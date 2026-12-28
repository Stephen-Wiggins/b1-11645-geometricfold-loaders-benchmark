export type LoaderMode = "showcase-grid" | "origami-cube" | "pulse-wave" | "poly-morph";

export interface ModeConfig {
  id: LoaderMode;
  label: string;
  bg: string;
  phaseLabel: (t: number) => string;
}

export const DURATION_SEC = 8.0;
export const MORPH_VERTEX_COUNT = 24;

export const MODES: ModeConfig[] = [
  {
    id: "showcase-grid",
    label: "Showcase Grid (3-in-1)",
    bg: "#FBF9F4",
    phaseLabel: (t) => (t < 2.0 ? "Fold Zero" : t < 4.0 ? "Tri-Sync" : t < 6.0 ? "Harmonic" : "Star Lock"),
  },
  {
    id: "origami-cube",
    label: "Origami Cube Fold",
    bg: "#F5F7F4",
    phaseLabel: (t) => (t < 2.0 ? "Unfold" : t < 4.0 ? "Iso Twist" : t < 6.0 ? "Crease Lock" : "Closed Cube"),
  },
  {
    id: "pulse-wave",
    label: "Acoustic Pulse Wave",
    bg: "#F2F8F7",
    phaseLabel: (t) => (t < 2.0 ? "Strike" : t < 4.0 ? "Resonance" : t < 6.0 ? "Decay" : "Steady Wave"),
  },
  {
    id: "poly-morph",
    label: "Polygon Morph Beacon",
    bg: "#FBF6F1",
    phaseLabel: (t) => (t < 2.0 ? "Triangle->Square" : t < 4.0 ? "Hex Morph" : t < 6.0 ? "Octa Expand" : "5-Point Star"),
  },
];

export const BOOKMARKS = [
  { id: "bm-0", label: "Fold Zero", t: 0.0 },
  { id: "bm-1", label: "Triangle/Cube", t: 2.0 },
  { id: "bm-2", label: "Hex Harmonic", t: 4.0 },
  { id: "bm-3", label: "Octa Surge", t: 6.0 },
  { id: "bm-4", label: "Star Finale", t: 8.0 },
] as const;

export function clampTime(t: number): number {
  return Number(Math.max(0, Math.min(DURATION_SEC, t)).toFixed(4));
}

export function seededPhase(seed: number, idx: number): number {
  const x = Math.sin(seed * 17.31 + idx * 43.17) * 19381.47;
  return x - Math.floor(x);
}

function regularPolygonRadius(theta: number, sides: number, radius: number): number {
  const step = (Math.PI * 2) / sides;
  const half = step / 2;
  const wrapped = ((theta % step) + step) % step - half;
  const denom = Math.cos(wrapped);
  return denom > 0.25 ? (radius * Math.cos(half)) / denom : radius;
}

function starPolygonRadius(theta: number, points: number, outerR: number, innerR: number): number {
  const seg = Math.PI / points;
  const m = ((theta % (2 * seg)) + 2 * seg) % (2 * seg);
  const ratio = m <= seg ? m / seg : (2 * seg - m) / seg;
  return outerR * (1 - ratio) + innerR * ratio;
}

export function computePolyMorphPoints(
  cx: number,
  cy: number,
  radius: number,
  t: number,
  seed: number,
): Array<{ x: number; y: number }> {
  const u = (clampTime(t) / DURATION_SEC) * 4; // 0..4 across 5 key shapes
  const seg = Math.min(3, Math.floor(u));
  const frac = u - seg;
  const ease = frac * frac * (3 - 2 * frac);
  const spin = (t / DURATION_SEC) * Math.PI * 0.65 + seededPhase(seed, 1) * 0.4;

  const shapeRadiusAt = (shapeIdx: number, theta: number): number => {
    if (shapeIdx === 0) return regularPolygonRadius(theta, 3, radius * 1.04);
    if (shapeIdx === 1) return regularPolygonRadius(theta, 4, radius * 0.96);
    if (shapeIdx === 2) return regularPolygonRadius(theta, 6, radius * 0.92);
    if (shapeIdx === 3) return regularPolygonRadius(theta, 8, radius * 0.92);
    return starPolygonRadius(theta, 5, radius * 1.05, radius * 0.48);
  };

  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < MORPH_VERTEX_COUNT; i += 1) {
    const theta = (i / MORPH_VERTEX_COUNT) * Math.PI * 2 - Math.PI / 2;
    const r0 = shapeRadiusAt(seg, theta);
    const r1 = shapeRadiusAt(seg + 1, theta);
    const r = r0 * (1 - ease) + r1 * ease;
    const a = theta + spin;
    pts.push({
      x: Number((cx + Math.cos(a) * r).toFixed(2)),
      y: Number((cy + Math.sin(a) * r).toFixed(2)),
    });
  }
  return pts;
}

export interface OrigamiFacet {
  id: string;
  points: string;
  fill: string;
  opacity: number;
}

export function computeOrigamiCubeFacets(
  cx: number,
  cy: number,
  size: number,
  t: number,
  seed: number,
): OrigamiFacet[] {
  const phase = (clampTime(t) / DURATION_SEC) * Math.PI * 2 + seededPhase(seed, 2) * 0.35;
  const yaw = 0.62 + phase * 0.35;
  const pitch = 0.56 + 0.14 * Math.sin(phase * 2);
  const foldSpread = 0.96 + 0.14 * Math.sin(phase * 2);

  const proj = (vx: number, vy: number, vz: number): [number, number] => {
    const x1 = vx * Math.cos(yaw) - vz * Math.sin(yaw);
    const z1 = vx * Math.sin(yaw) + vz * Math.cos(yaw);
    const y2 = vy * Math.cos(pitch) - z1 * Math.sin(pitch);
    return [Number((cx + x1 * size * foldSpread).toFixed(2)), Number((cy + y2 * size * foldSpread).toFixed(2))];
  };

  const flapAngle = 0.25 * Math.sin(phase * 2);
  const top = [proj(-0.5, -0.5 - flapAngle * 0.35, -0.5), proj(0.5, -0.5, -0.5), proj(0.5, -0.5, 0.5), proj(-0.5, -0.5, 0.5)];
  const front = [proj(-0.5, -0.5, 0.5), proj(0.5, -0.5, 0.5), proj(0.5, 0.5, 0.5), proj(-0.5, 0.5, 0.5)];
  const right = [proj(0.5, -0.5, 0.5), proj(0.5, -0.5, -0.5), proj(0.5, 0.5, -0.5), proj(0.5, 0.5, 0.5)];
  const crease = [proj(-0.5, 0.5, -0.5), proj(0.5, 0.5, -0.5), proj(0.5, 0.5, 0.5), proj(-0.5, 0.5, 0.5)];

  const fmt = (arr: Array<[number, number]>) => arr.map(([x, y]) => `${x},${y}`).join(" ");
  return [
    { id: "origami-base", points: fmt(crease), fill: "#CBD5E1", opacity: 0.55 },
    { id: "origami-front", points: fmt(front), fill: "#0F766E", opacity: 0.88 },
    { id: "origami-right", points: fmt(right), fill: "#C2410C", opacity: 0.84 },
    { id: "origami-top", points: fmt(top), fill: "#132A23", opacity: 0.92 },
  ];
}
