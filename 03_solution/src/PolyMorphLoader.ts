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
export const STAGE_WIDTH = 1080;
export const STAGE_HEIGHT = 760;
export const MORPH_VERTEX_COUNT = 24;

export const ATELIER_PALETTES: AtelierPalette[] = [
  {
    id: "tideline",
    label: "Celadon Travertine",
    swatch: "#0F766E",
    bgTop: "#F3F1EA",
    bgBottom: "#E8E4DA",
    ink: "#132A23",
    muted: "#475569",
    primary: "#1A5F57",
    primaryLight: "#89B7B0",
    primaryDark: "#103934",
    secondary: "#9D5538",
    secondaryLight: "#D7A58F",
    tertiary: "#7D6E59",
    paper: "#FBF9F4",
    waveStroke: "#1A5F57",
  },
  {
    id: "blueprint",
    label: "Prussian Slate",
    swatch: "#1D4ED8",
    bgTop: "#EFF2F8",
    bgBottom: "#E0E6F2",
    ink: "#172554",
    muted: "#475569",
    primary: "#1E40AF",
    primaryLight: "#93C5FD",
    primaryDark: "#172554",
    secondary: "#B4532A",
    secondaryLight: "#FDBA74",
    tertiary: "#0369A1",
    paper: "#FAFBFD",
    waveStroke: "#1E40AF",
  },
  {
    id: "vellum",
    label: "Ochre Limestone",
    swatch: "#C2410C",
    bgTop: "#F7F2E8",
    bgBottom: "#EBE1D0",
    ink: "#3F1D11",
    muted: "#57534E",
    primary: "#9D4B2B",
    primaryLight: "#DFA48C",
    primaryDark: "#5A2411",
    secondary: "#0F766E",
    secondaryLight: "#89B7B0",
    tertiary: "#926227",
    paper: "#FFFDF9",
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
    subtitle: "ARCHITECTURAL KINETIC SUITE · KRESLING + MOIRÉ + HYPERBOLIC MESH",
    bg: "#F3F1EA",
    phaseLabel: (t) => (t < 2.0 ? "Fold Zero" : t < 4.0 ? "Tri-Sync" : t < 6.0 ? "Harmonic" : "Star Lock"),
  },
  {
    id: "origami-cube",
    label: "Origami",
    subtitle: "KRESLING HELICAL BELLOWS · 36-FACET ARCHITECTURAL FOLD",
    bg: "#F2F0E9",
    phaseLabel: (t) => (t < 2.0 ? "Unfold" : t < 4.0 ? "Helix Twist" : t < 6.0 ? "Crease Lock" : "Compressed"),
  },
  {
    id: "pulse-wave",
    label: "Corona",
    subtitle: "SILK MOIRÉ INTERFERENCE · PHASED SUPERELLIPSE IRIS",
    bg: "#EFF4F3",
    phaseLabel: (t) => (t < 2.0 ? "Strike" : t < 4.0 ? "Resonance" : t < 6.0 ? "Decay" : "Steady Wave"),
  },
  {
    id: "poly-morph",
    label: "PolyMorph",
    subtitle: "24-VERTEX HYPERBOLIC STRING ENVELOPE · 3 -> 4 -> 6 -> 8 -> STAR",
    bg: "#F5F2EB",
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
  // 3-tier twisted Kresling Architectural Origami Bellows (6 sides x 3 tiers = 36 facets + top cap)
  // Twisting compresses & extends accordion creases seamlessly with Lambertian sculptural lighting.
  const phase = (clampTime(t) / DURATION_SEC) * Math.PI * 2 + seededPhase(seed, 2) * 0.35;
  const yaw = 0.25 + phase * 0.5;
  const pitch = 0.44 + 0.08 * Math.sin(phase * 2);
  const foldFrac = 0.5 - 0.5 * Math.cos(phase * 2);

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

  const keyLight = norm3([-0.55, 0.72, 0.42]);
  const shadeFill = (lightCol: string, darkCol: string, n: Vec3): { fill: string; edge: string } => {
    const ndl = Math.max(0, Math.min(1, dot3(n, keyLight) * 0.58 + 0.42));
    const fill = mixHex(darkCol, lightCol, ndl);
    const edge = mixHex(fill, "#FFFFFF", 0.32);
    return { fill, edge };
  };

  const sides = 6;
  const tiers = 3;
  const totalH = 0.76 - foldFrac * 0.24;
  const twistStep = 0.34 + foldFrac * 0.44;
  const rings: Vec3[][] = [];

  for (let tier = 0; tier <= tiers; tier += 1) {
    const y = -totalH / 2 + (tier / tiers) * totalH;
    const bulge = 1 + 0.08 * Math.sin((tier / tiers) * Math.PI) * (1 - foldFrac * 0.5);
    const r = 0.38 * bulge;
    const twist = (tier % 2 === 0 ? 1 : -1) * twistStep * 0.5 + (tier - 1.5) * 0.16;
    const ring: Vec3[] = [];
    for (let s = 0; s < sides; s += 1) {
      const a = (s / sides) * Math.PI * 2 + twist;
      ring.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    rings.push(ring);
  }

  const out: OrigamiFacet[] = [];
  const pushTri = (id: string, a3: Vec3, b3: Vec3, c3: Vec3, lightC: string, darkC: string, bias = 0, alwaysShow = false) => {
    const vA = rotView(a3);
    const vB = rotView(b3);
    const vC = rotView(c3);
    const nView = norm3(cross3(sub3(vB, vA), sub3(vC, vA)));
    if (!alwaysShow && nView[2] <= -0.16) return;
    const shadeN: Vec3 = nView[2] >= 0 ? [nView[0], -nView[1], nView[2]] : [-nView[0], nView[1], -nView[2]];
    const { fill, edge } = shadeFill(lightC, darkC, shadeN);
    const pts = [proj(a3), proj(b3), proj(c3)];
    out.push({
      id,
      points: pts.map((p) => `${p.x},${p.y}`).join(" "),
      fill,
      stroke: edge,
      opacity: 0.98,
      depth: (pts[0].z + pts[1].z + pts[2].z) / 3 + bias,
    });
  };

  for (let tier = 0; tier < tiers; tier += 1) {
    const low = rings[tier];
    const high = rings[tier + 1];
    const alt = tier % 2 === 0;
    for (let s = 0; s < sides; s += 1) {
      const next = (s + 1) % sides;
      const p00 = low[s];
      const p10 = low[next];
      const p01 = high[s];
      const p11 = high[next];
      const warmAccent = tier === 1 && s % 2 === 0;
      const lightA = warmAccent ? palette.secondaryLight : palette.paper;
      const darkA = warmAccent ? palette.secondary : palette.primaryLight;
      const lightB = palette.primaryLight;
      const darkB = palette.primaryDark;

      if (alt) {
        pushTri(`kr-t${tier}-a-${s}`, p00, p10, p11, lightA, darkA);
        pushTri(`kr-t${tier}-b-${s}`, p00, p11, p01, lightB, darkB);
      } else {
        pushTri(`kr-t${tier}-a-${s}`, p00, p10, p01, lightA, darkA);
        pushTri(`kr-t${tier}-b-${s}`, p10, p11, p01, lightB, darkB);
      }
    }
  }

  // Closed faceted geodesic origami roof crown (zero cutout gaps or ears)
  const topRing = rings[tiers];
  const crownApex: Vec3 = [0, rings[tiers][0][1] + 0.11 + (1 - foldFrac) * 0.06, 0];
  for (let s = 0; s < sides; s += 1) {
    const next = (s + 1) % sides;
    pushTri(`kr-crown-${s}`, topRing[s], topRing[next], crownApex, palette.paper, palette.primary, 0.02, true);
  }

  return out.sort((a, b) => a.depth - b.depth);
}
