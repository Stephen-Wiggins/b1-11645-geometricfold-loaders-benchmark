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
  primaryLight: string;
  primaryDark: string;
  secondary: string;
  secondaryLight: string;
  tertiary: string;
  paper: string;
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
    label: "Celadon Travertine",
    swatch: "#0F766E",
    bgTop: "#F4F1EA",
    bgBottom: "#EAE5DA",
    ink: "#132A23",
    muted: "#475569",
    primary: "#0F766E",
    primaryLight: "#5EEAD4",
    primaryDark: "#114B44",
    secondary: "#B4532A",
    secondaryLight: "#E8A07E",
    tertiary: "#92704B",
    paper: "#FCFBF7",
    waveStroke: "#0F766E",
  },
  {
    id: "blueprint",
    label: "Prussian Drafting",
    swatch: "#1D4ED8",
    bgTop: "#F0F3F9",
    bgBottom: "#E1E7F4",
    ink: "#172554",
    muted: "#475569",
    primary: "#1E40AF",
    primaryLight: "#93C5FD",
    primaryDark: "#172554",
    secondary: "#C2592B",
    secondaryLight: "#FDBA74",
    tertiary: "#0369A1",
    paper: "#FAFBFD",
    waveStroke: "#1E40AF",
  },
  {
    id: "vellum",
    label: "Ochre Limestone",
    swatch: "#C2410C",
    bgTop: "#F8F3E9",
    bgBottom: "#EDE3D2",
    ink: "#3F1D11",
    muted: "#57534E",
    primary: "#B4532A",
    primaryLight: "#F5B895",
    primaryDark: "#6C2B12",
    secondary: "#0F766E",
    secondaryLight: "#5EEAD4",
    tertiary: "#A16207",
    paper: "#FFFDF9",
    waveStroke: "#9A3412",
  },
  {
    id: "nocturne",
    label: "Pine Obsidian",
    swatch: "#132A23",
    bgTop: "#0B191E",
    bgBottom: "#060E12",
    ink: "#E2E8F0",
    muted: "#94A3B8",
    primary: "#2DD4BF",
    primaryLight: "#99F6E4",
    primaryDark: "#0F766E",
    secondary: "#FB923C",
    secondaryLight: "#FED7AA",
    tertiary: "#EAB308",
    paper: "#12262D",
    waveStroke: "#2DD4BF",
  },
];

export const MODES: ModeConfig[] = [
  {
    id: "showcase-grid",
    label: "Showcase",
    subtitle: "ARCHITECTURAL KINETIC SUITE · ORIGAMI + CHLADNI + POLYMORPH",
    bg: "#F4F1EA",
    phaseLabel: (t) => (t < 2.0 ? "Fold Zero" : t < 4.0 ? "Tri-Sync" : t < 6.0 ? "Harmonic" : "Star Lock"),
  },
  {
    id: "origami-cube",
    label: "Origami",
    subtitle: "8-FOLD LAMBERTIAN ROSETTE · RADIAL CREASE KINEMATICS",
    bg: "#F3F1EA",
    phaseLabel: (t) => (t < 2.0 ? "Unfold" : t < 4.0 ? "Lotus Open" : t < 6.0 ? "Crease Lock" : "Closed Crown"),
  },
  {
    id: "pulse-wave",
    label: "Corona",
    subtitle: "SILK STANDING-WAVE INTERFERENCE · CHLADNI HARMONICS",
    bg: "#F0F4F3",
    phaseLabel: (t) => (t < 2.0 ? "Strike" : t < 4.0 ? "Resonance" : t < 6.0 ? "Decay" : "Steady Wave"),
  },
  {
    id: "poly-morph",
    label: "PolyMorph",
    subtitle: "24-VERTEX KINEMATIC MANIFOLD · ECHO HARMONIC TRACE",
    bg: "#F6F2EC",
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
  const clamped = clampTime(t);
  const u = (clamped / DURATION_SEC) * 4;
  const seg = Math.min(3, Math.floor(u));
  const frac = u - seg;
  const ease = frac * frac * frac * (frac * (frac * 6 - 15) + 10);
  const spin = (clamped / DURATION_SEC) * Math.PI * 0.5 + seededPhase(seed, 1) * 0.4 + phaseShift;

  const shapeRadiusAt = (shapeIdx: number, theta: number): number => {
    if (shapeIdx === 0) return regularPolygonRadius(theta, 3, radius * 1.02);
    if (shapeIdx === 1) return regularPolygonRadius(theta, 4, radius * 0.94);
    if (shapeIdx === 2) return regularPolygonRadius(theta, 6, radius * 0.9);
    if (shapeIdx === 3) return regularPolygonRadius(theta, 8, radius * 0.9);
    return starPolygonRadius(theta, 5, radius * 1.02, radius * 0.46);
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

type Vec3 = [number, number, number];

function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace("#", "");
  return [
    parseInt(m.slice(0, 2), 16),
    parseInt(m.slice(2, 4), 16),
    parseInt(m.slice(4, 6), 16),
  ];
}

function mixHex(a: string, b: string, weightB: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const t = Math.max(0, Math.min(1, weightB));
  const r = Math.round(ar * (1 - t) + br * t);
  const g = Math.round(ag * (1 - t) + bg * t);
  const bl = Math.round(ab * (1 - t) + bb * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function norm3(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function computeOrigamiCubeFacets(
  cx: number,
  cy: number,
  size: number,
  t: number,
  seed: number,
  palette: AtelierPalette = ATELIER_PALETTES[0],
): OrigamiFacet[] {
  // Architectural 8-fold sculptural polyhedral crown: 16 triangular mountain-valley facets
  // around an illuminated octahedron core, folded cleanly with edge-less tonal lighting.
  const phase = (clampTime(t) / DURATION_SEC) * Math.PI * 2 + seededPhase(seed, 2) * 0.35;
  const yaw = 0.35 + phase * 0.55;
  const pitch = 0.62 + 0.14 * Math.sin(phase);
  const bloom = 0.5 - 0.5 * Math.cos(phase * 2); // 0 = closed gem, 1 = wide rosette

  const rotView = (v: Vec3): Vec3 => {
    const x1 = v[0] * Math.cos(yaw) + v[2] * Math.sin(yaw);
    const z1 = -v[0] * Math.sin(yaw) + v[2] * Math.cos(yaw);
    const y2 = v[1] * Math.cos(pitch) - z1 * Math.sin(pitch);
    const z2 = v[1] * Math.sin(pitch) + z1 * Math.cos(pitch);
    return [x1, -y2, z2];
  };

  const proj = (v: Vec3) => {
    const r = rotView(v);
    return {
      x: Number((cx + r[0] * size).toFixed(2)),
      y: Number((cy + r[1] * size).toFixed(2)),
      z: r[2],
    };
  };

  const keyLight = norm3([-0.48, 0.76, 0.44]);
  const shadeFill = (lightCol: string, darkCol: string, n: Vec3): { fill: string; edge: string } => {
    const ndl = Math.max(0, Math.min(1, dot3(n, keyLight) * 0.52 + 0.48));
    const fill = mixHex(darkCol, lightCol, ndl);
    const edge = mixHex(darkCol, "#FFFFFF", Math.min(0.7, ndl * 0.55 + 0.18));
    return { fill, edge };
  };

  const out: OrigamiFacet[] = [];
  const N = 8;
  const rInner = 0.16 + bloom * 0.1;
  const rMid = 0.42 + bloom * 0.18;
  const rOuter = 0.34 + bloom * 0.28;
  const yCenter = 0.08 - bloom * 0.1;
  const yCrease = 0.22 - bloom * 0.08;
  const yRim = -0.14 + bloom * 0.18;
  const yBase = -0.34 + bloom * 0.04;

  const pushTri = (id: string, a3: Vec3, b3: Vec3, c3: Vec3, lightC: string, darkC: string, depthBias = 0) => {
    const vA = rotView(a3);
    const vB = rotView(b3);
    const vC = rotView(c3);
    const nView = norm3(cross3(sub3(vB, vA), sub3(vC, vA)));
    const shadeN: Vec3 = nView[2] >= 0 ? [nView[0], -nView[1], nView[2]] : [-nView[0], nView[1], -nView[2]];
    const { fill, edge } = shadeFill(lightC, darkC, shadeN);
    const pts = [proj(a3), proj(b3), proj(c3)];
    out.push({
      id,
      points: pts.map((p) => `${p.x},${p.y}`).join(" "),
      fill,
      stroke: edge,
      opacity: 0.96,
      depth: (pts[0].z + pts[1].z + pts[2].z) / 3 + depthBias,
    });
  };

  for (let i = 0; i < N; i += 1) {
    const a0 = (i / N) * Math.PI * 2;
    const aHalf = ((i + 0.5) / N) * Math.PI * 2;
    const a1 = ((i + 1) / N) * Math.PI * 2;

    const pInner0: Vec3 = [Math.cos(a0) * rInner, yCenter, Math.sin(a0) * rInner];
    const pInner1: Vec3 = [Math.cos(a1) * rInner, yCenter, Math.sin(a1) * rInner];
    const pRidge: Vec3 = [Math.cos(aHalf) * rMid, yCrease, Math.sin(aHalf) * rMid];
    const pTip: Vec3 = [Math.cos(aHalf) * rOuter, yRim, Math.sin(aHalf) * rOuter];
    const pKeel: Vec3 = [Math.cos(a0) * (rOuter * 0.62), yBase, Math.sin(a0) * (rOuter * 0.62)];
    const apex: Vec3 = [0, -0.02 + bloom * 0.08, 0];

    // Inner faceted rosette core + watertight ridge valley + dual mountain cheeks + closed outer skirt
    pushTri(`origami-core-${i}`, apex, pInner0, pInner1, palette.secondaryLight, palette.secondary, 0.02);
    pushTri(`origami-valley-${i}`, pInner0, pInner1, pRidge, palette.paper, palette.primary, 0.005);
    pushTri(`origami-left-${i}`, pInner0, pRidge, pTip, palette.paper, palette.primaryLight, 0.01);
    pushTri(`origami-right-${i}`, pInner1, pTip, pRidge, palette.primaryLight, palette.primary, 0.01);
    pushTri(`origami-base-${i}`, pInner0, pTip, pKeel, palette.primary, palette.primaryDark, -0.02);
    pushTri(`origami-skirt-${i}`, pInner1, pKeel, pTip, palette.primaryDark, palette.ink, -0.025);
  }

  return out.sort((a, b) => a.depth - b.depth);
}
