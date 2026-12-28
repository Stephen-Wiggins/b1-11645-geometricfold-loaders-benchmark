export type LoaderMode = "showcase-grid" | "origami-cube" | "pulse-wave" | "poly-morph";
export type AtelierPaletteId = "tideline" | "blueprint" | "vellum" | "nocturne";

export interface AtelierPalette {
  id: AtelierPaletteId;
  label: string;
  swatch: string;
  bgTop: string;
  bgBottom: string;
  ink: string;
  muted: string;
  primary: string;
  secondary: string;
  tertiary: string;
  waveStroke: string;
}

export interface ModeConfig {
  id: LoaderMode;
  label: string;
  subtitle: string;
  bg: string;
  phaseLabel: (t: number) => string;
}

export const DURATION_SEC = 8.0;
export const STAGE_WIDTH = 1200;
export const STAGE_HEIGHT = 720;
export const MORPH_VERTEX_COUNT = 24;

export const ATELIER_PALETTES: AtelierPalette[] = [
  {
    id: "tideline",
    label: "浅湾纸墨",
    swatch: "#0F766E",
    bgTop: "#EDF8F6",
    bgBottom: "#DFEFEA",
    ink: "#0B3B45",
    muted: "#475569",
    primary: "#0F766E",
    secondary: "#EA580C",
    tertiary: "#B45309",
    waveStroke: "#0F766E",
  },
  {
    id: "blueprint",
    label: "钴蓝海图",
    swatch: "#1D4ED8",
    bgTop: "#EEF3FF",
    bgBottom: "#DCE6FA",
    ink: "#172554",
    muted: "#475569",
    primary: "#2563EB",
    secondary: "#F97316",
    tertiary: "#0EA5E9",
    waveStroke: "#1E40AF",
  },
  {
    id: "vellum",
    label: "赭石羊皮",
    swatch: "#C2410C",
    bgTop: "#FBF6EC",
    bgBottom: "#F2E6D2",
    ink: "#431407",
    muted: "#57534E",
    primary: "#C2410C",
    secondary: "#0F766E",
    tertiary: "#D97706",
    waveStroke: "#9A3412",
  },
  {
    id: "nocturne",
    label: "松墨夜汐",
    swatch: "#132A23",
    bgTop: "#0B191E",
    bgBottom: "#060E12",
    ink: "#E2E8F0",
    muted: "#94A3B8",
    primary: "#2DD4BF",
    secondary: "#FB923C",
    tertiary: "#FBBF24",
    waveStroke: "#2DD4BF",
  },
];

export const MODES: ModeConfig[] = [
  {
    id: "showcase-grid",
    label: "Triptych",
    subtitle: "包豪斯三联动力工坊 · TRIPTYCH ATELIER",
    bg: "#EDF8F6",
    phaseLabel: (t) => (t < 2.0 ? "Fold Zero" : t < 4.0 ? "Tri-Sync" : t < 6.0 ? "Harmonic" : "Star Lock"),
  },
  {
    id: "origami-cube",
    label: "Origami",
    subtitle: "等轴测立体折纸翼 · ISOMETRIC ORIGAMI",
    bg: "#EEF5F2",
    phaseLabel: (t) => (t < 2.0 ? "Unfold" : t < 4.0 ? "Iso Twist" : t < 6.0 ? "Crease Lock" : "Closed Cube"),
  },
  {
    id: "pulse-wave",
    label: "Corona",
    subtitle: "谐波日冕干涉场 · HARMONIC CORONA",
    bg: "#EAF6F5",
    phaseLabel: (t) => (t < 2.0 ? "Strike" : t < 4.0 ? "Resonance" : t < 6.0 ? "Decay" : "Steady Wave"),
  },
  {
    id: "poly-morph",
    label: "PolyMorph",
    subtitle: "二十四顶点弦网拓扑 · 24V STRING MORPH",
    bg: "#F8F3EB",
    phaseLabel: (t) => (t < 2.0 ? "Triangle->Square" : t < 4.0 ? "Hex Morph" : t < 6.0 ? "Octa Expand" : "Star Lock"),
  },
];

export const BOOKMARKS = [
  { id: "bm-0", label: "Zero", t: 0.0 },
  { id: "bm-1", label: "Cube", t: 2.0 },
  { id: "bm-2", label: "Hex", t: 4.0 },
  { id: "bm-3", label: "Octa", t: 6.0 },
  { id: "bm-4", label: "Star", t: 8.0 },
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
  scale = 1,
  phaseShift = 0,
): Array<{ x: number; y: number }> {
  const u = (clampTime(t) / DURATION_SEC) * 4;
  const seg = Math.min(3, Math.floor(u));
  const frac = u - seg;
  const ease = frac * frac * (3 - 2 * frac);
  const spin = (t / DURATION_SEC) * Math.PI * 0.65 + seededPhase(seed, 1) * 0.4 + phaseShift;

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
    const r = (r0 * (1 - ease) + r1 * ease) * scale;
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
  stroke: string;
  opacity: number;
  depth: number;
}

export function computeOrigamiCubeFacets(
  cx: number,
  cy: number,
  size: number,
  t: number,
  seed: number,
  palette: AtelierPalette = ATELIER_PALETTES[0],
): OrigamiFacet[] {
  const phase = (clampTime(t) / DURATION_SEC) * Math.PI * 2 + seededPhase(seed, 2) * 0.35;
  const yaw = 0.65 + phase;
  const pitch = 0.56 + 0.12 * Math.sin(phase * 2);
  const floatY = Math.sin(phase * 2) * 6;
  const wingOpen = 0.5 - 0.5 * Math.cos(phase * 2);

  const rot = (vx: number, vy: number, vz: number): { x: number; y: number; z: number } => {
    const x1 = vx * Math.cos(yaw) + vz * Math.sin(yaw);
    const z1 = -vx * Math.sin(yaw) + vz * Math.cos(yaw);
    const y2 = vy * Math.cos(pitch) - z1 * Math.sin(pitch);
    const z2 = vy * Math.sin(pitch) + z1 * Math.cos(pitch);
    return { x: x1, y: -y2, z: z2 };
  };

  const proj = (vx: number, vy: number, vz: number) => {
    const r = rot(vx, vy, vz);
    return {
      x: Number((cx + r.x * size).toFixed(2)),
      y: Number((cy + floatY + r.y * size).toFixed(2)),
      z: r.z,
    };
  };

  const h = 0.4;
  const cubeFaces: Array<{
    id: string;
    normal: [number, number, number];
    verts: Array<[number, number, number]>;
    fill: string;
    stroke: string;
    opacity: number;
  }> = [
    { id: "origami-top", normal: [0, 1, 0], verts: [[-h, h, -h], [h, h, -h], [h, h, h], [-h, h, h]], fill: "url(#cube-pine)", stroke: palette.ink, opacity: 0.94 },
    { id: "origami-bottom", normal: [0, -1, 0], verts: [[-h, -h, h], [h, -h, h], [h, -h, -h], [-h, -h, -h]], fill: palette.bgBottom, stroke: palette.muted, opacity: 0.88 },
    { id: "origami-front", normal: [0, 0, 1], verts: [[-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]], fill: "url(#cube-teal)", stroke: palette.ink, opacity: 0.92 },
    { id: "origami-back", normal: [0, 0, -1], verts: [[h, -h, -h], [-h, -h, -h], [-h, h, -h], [h, h, -h]], fill: "url(#cube-teal)", stroke: palette.ink, opacity: 0.92 },
    { id: "origami-right", normal: [1, 0, 0], verts: [[h, -h, h], [h, -h, -h], [h, h, -h], [h, h, h]], fill: "url(#cube-terra)", stroke: palette.ink, opacity: 0.92 },
    { id: "origami-left", normal: [-1, 0, 0], verts: [[-h, -h, -h], [-h, -h, h], [-h, h, h], [-h, h, -h]], fill: "url(#cube-terra)", stroke: palette.ink, opacity: 0.92 },
  ];

  const out: OrigamiFacet[] = [];
  for (const f of cubeFaces) {
    const rn = rot(f.normal[0], f.normal[1], f.normal[2]);
    if (rn.z <= 0.01) continue;
    const pts = f.verts.map(([x, y, z]) => proj(x, y, z));
    out.push({
      id: f.id,
      points: pts.map((p) => `${p.x},${p.y}`).join(" "),
      fill: f.fill,
      stroke: f.stroke,
      opacity: f.opacity,
      depth: pts.reduce((acc, p) => acc + p.z, 0) / pts.length,
    });
  }

  const lift = 0.28 + wingOpen * 0.44;
  const wingSpread = 0.72 + wingOpen * 0.34;
  const wings: Array<{ id: string; verts: Array<[number, number, number]>; fill: string; stroke: string; opacity: number }> = [
    { id: "origami-wing-a", verts: [[-h, h, -h], [h, h, -h], [0, h + lift, -wingSpread]], fill: "url(#cube-brass)", stroke: palette.ink, opacity: 0.9 },
    { id: "origami-wing-b", verts: [[h, h, -h], [h, h, h], [wingSpread, h + lift, 0]], fill: "url(#cube-brass)", stroke: palette.ink, opacity: 0.88 },
    { id: "origami-wing-c", verts: [[-h, h, h], [h, h, h], [0, h + lift * 0.88, wingSpread]], fill: "url(#cube-pine)", stroke: palette.ink, opacity: 0.82 },
    { id: "origami-wing-d", verts: [[-h, h, -h], [-h, h, h], [-wingSpread, h + lift * 0.88, 0]], fill: "url(#cube-pine)", stroke: palette.ink, opacity: 0.82 },
  ];

  for (const w of wings) {
    const pts = w.verts.map(([x, y, z]) => proj(x, y, z));
    out.push({
      id: w.id,
      points: pts.map((p) => `${p.x},${p.y}`).join(" "),
      fill: w.fill,
      stroke: w.stroke,
      opacity: w.opacity,
      depth: pts.reduce((acc, p) => acc + p.z, 0) / pts.length,
    });
  }

  return out.sort((a, b) => a.depth - b.depth);
}
