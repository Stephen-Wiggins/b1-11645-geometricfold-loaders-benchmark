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
  stoneHighlight: string;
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
export const STAGE_WIDTH = 840;
export const STAGE_HEIGHT = 580;
export const MORPH_VERTEX_COUNT = 24;

export const ATELIER_PALETTES: AtelierPalette[] = [
  {
    id: "tideline",
    label: "Travertine & Verdigris",
    swatch: "#0F766E",
    bgTop: "#F1EEE6",
    bgBottom: "#E4DFD3",
    ink: "#132A23",
    muted: "#475569",
    primary: "#185A52",
    primaryLight: "#6FA19A",
    primaryDark: "#0F3833",
    secondary: "#9D5538",
    secondaryLight: "#D1957C",
    tertiary: "#7A6A55",
    paper: "#F7F4EC",
    stoneHighlight: "#DDD8CC",
    waveStroke: "#185A52",
  },
  {
    id: "blueprint",
    label: "Prussian Slate",
    swatch: "#1D4ED8",
    bgTop: "#ECEFF7",
    bgBottom: "#DCE3F1",
    ink: "#172554",
    muted: "#475569",
    primary: "#1E40AF",
    primaryLight: "#7AA4EC",
    primaryDark: "#172554",
    secondary: "#B4532A",
    secondaryLight: "#E29B7B",
    tertiary: "#0369A1",
    paper: "#F6F8FC",
    stoneHighlight: "#D6DEEE",
    waveStroke: "#1E40AF",
  },
  {
    id: "vellum",
    label: "Ochre Limestone",
    swatch: "#C2410C",
    bgTop: "#F4EFE5",
    bgBottom: "#E6DBC9",
    ink: "#3F1D11",
    muted: "#57534E",
    primary: "#9D4B2B",
    primaryLight: "#D5957D",
    primaryDark: "#5A2411",
    secondary: "#0F766E",
    secondaryLight: "#72A8A1",
    tertiary: "#926227",
    paper: "#FAF6EE",
    stoneHighlight: "#E4D7C5",
    waveStroke: "#9D4B2B",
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
    primaryLight: "#8CECE0",
    primaryDark: "#0F766E",
    secondary: "#FB923C",
    secondaryLight: "#FDBA74",
    tertiary: "#EAB308",
    paper: "#12262D",
    stoneHighlight: "#1B3B46",
    waveStroke: "#2DD4BF",
  },
];

export const MODES: ModeConfig[] = [
  {
    id: "showcase-grid",
    label: "Showcase",
    subtitle: "ARCHITECTURAL KINETIC SUITE · PLEATED IRIS + MOIRÉ + HYPERBOLIC RIBBONS",
    bg: "#F1EEE6",
    phaseLabel: (t) => (t < 2.0 ? "Fold Zero" : t < 4.0 ? "Tri-Sync" : t < 6.0 ? "Harmonic" : "Star Lock"),
  },
  {
    id: "origami-cube",
    label: "Origami",
    subtitle: "24-PLEAT FOLD · HOLLOW APERTURE",
    bg: "#F1EEE6",
    phaseLabel: (t) => (t < 2.0 ? "Unfold" : t < 4.0 ? "Iris Twist" : t < 6.0 ? "Crease Lock" : "Closed Fold"),
  },
  {
    id: "pulse-wave",
    label: "Corona",
    subtitle: "SILK MOIRÉ · PHASED SUPERELLIPSE",
    bg: "#EDF3F2",
    phaseLabel: (t) => (t < 2.0 ? "Strike" : t < 4.0 ? "Resonance" : t < 6.0 ? "Decay" : "Steady Wave"),
  },
  {
    id: "poly-morph",
    label: "PolyMorph",
    subtitle: "24V HYPERBOLIC SPIRAL RIBBONS",
    bg: "#F4F0E8",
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
  // Architectural 12-Leaf Hollow Folded Origami Aperture (24 alternating mountain/valley pleats
  // around a recessed luminous center oculus — crisp folded paper craft with balanced midtones).
  const phase = (clampTime(t) / DURATION_SEC) * Math.PI * 2 + seededPhase(seed, 2) * 0.35;
  const yaw = phase * 0.5;
  const pitch = 0.52 + 0.1 * Math.sin(phase * 2);
  const irisFrac = 0.5 - 0.5 * Math.cos(phase * 2);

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

  const keyLight = norm3([-0.48, 0.78, 0.4]);
  const shadeFill = (lightCol: string, darkCol: string, n: Vec3): { fill: string; edge: string } => {
    const ndl = Math.max(0, Math.min(1, dot3(n, keyLight) * 0.52 + 0.48));
    const fill = mixHex(darkCol, lightCol, ndl);
    const edge = mixHex(fill, palette.stoneHighlight, 0.42);
    return { fill, edge };
  };

  const N = 12;
  const rHole = 0.14 + irisFrac * 0.11;
  const rCrease = 0.32 + irisFrac * 0.08;
  const rOuter = 0.52 - irisFrac * 0.04;
  const zMountain = 0.11 + irisFrac * 0.06;
  const zValley = -0.07 - irisFrac * 0.05;

  const out: OrigamiFacet[] = [];
  const pushTri = (id: string, a3: Vec3, b3: Vec3, c3: Vec3, lightC: string, darkC: string, bias = 0) => {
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
      depth: (pts[0].z + pts[1].z + pts[2].z) / 3 + bias,
    });
  };

  for (let i = 0; i < N; i += 1) {
    const a0 = (i / N) * Math.PI * 2;
    const aMid = ((i + 0.5) / N) * Math.PI * 2;
    const a1 = ((i + 1) / N) * Math.PI * 2;
    const twistAngle = 0.18 + irisFrac * 0.22;

    const inner0: Vec3 = [Math.cos(a0) * rHole, 0.02, Math.sin(a0) * rHole];
    const inner1: Vec3 = [Math.cos(a1) * rHole, 0.02, Math.sin(a1) * rHole];
    const ridge: Vec3 = [Math.cos(a0 + twistAngle) * rCrease, zMountain, Math.sin(a0 + twistAngle) * rCrease];
    const valley: Vec3 = [Math.cos(aMid + twistAngle) * (rCrease * 0.92), zValley, Math.sin(aMid + twistAngle) * (rCrease * 0.92)];
    const tipOuter: Vec3 = [Math.cos(aMid + twistAngle * 1.15) * rOuter, 0.0, Math.sin(aMid + twistAngle * 1.15) * rOuter];

    const accentBay = i % 3 === 0;
    const lightM = accentBay ? palette.secondaryLight : palette.stoneHighlight;
    const darkM = accentBay ? palette.secondary : palette.primaryLight;

    // 4 crisp interlocking paper pleats per leaf around hollow aperture
    pushTri(`pleat-a-${i}`, inner0, ridge, valley, lightM, darkM, 0.01);
    pushTri(`pleat-b-${i}`, ridge, tipOuter, valley, palette.stoneHighlight, palette.primary, 0.015);
    pushTri(`pleat-c-${i}`, inner0, valley, inner1, palette.primaryLight, palette.primaryDark, -0.01);
    pushTri(`pleat-d-${i}`, inner1, valley, tipOuter, palette.primary, palette.primaryDark, 0.0);
  }

  return out.sort((a, b) => a.depth - b.depth);
}
