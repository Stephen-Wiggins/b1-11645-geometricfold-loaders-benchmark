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
    label: "浅湾纸墨",
    swatch: "#0F766E",
    bgTop: "#F6F3EC",
    bgBottom: "#EAE5DA",
    ink: "#132A23",
    muted: "#475569",
    primary: "#0F766E",
    primaryLight: "#2DD4BF",
    primaryDark: "#115E59",
    secondary: "#C2410C",
    secondaryLight: "#FB923C",
    tertiary: "#B45309",
    paper: "#FCFBF8",
    waveStroke: "#0F766E",
  },
  {
    id: "blueprint",
    label: "钴蓝制图",
    swatch: "#1D4ED8",
    bgTop: "#F0F4FB",
    bgBottom: "#DFE7F6",
    ink: "#172554",
    muted: "#475569",
    primary: "#1D4ED8",
    primaryLight: "#60A5FA",
    primaryDark: "#1E3A8A",
    secondary: "#EA580C",
    secondaryLight: "#FB923C",
    tertiary: "#0284C7",
    paper: "#F8FAFF",
    waveStroke: "#1E40AF",
  },
  {
    id: "vellum",
    label: "陶土羊皮",
    swatch: "#C2410C",
    bgTop: "#FAF5EB",
    bgBottom: "#EFE4D0",
    ink: "#431407",
    muted: "#57534E",
    primary: "#C2410C",
    primaryLight: "#FB923C",
    primaryDark: "#7C2D12",
    secondary: "#0F766E",
    secondaryLight: "#2DD4BF",
    tertiary: "#D97706",
    paper: "#FFFDF8",
    waveStroke: "#9A3412",
  },
  {
    id: "nocturne",
    label: "松墨夜汐",
    swatch: "#132A23",
    bgTop: "#0B191E",
    bgBottom: "#061014",
    ink: "#E2E8F0",
    muted: "#94A3B8",
    primary: "#2DD4BF",
    primaryLight: "#5EEAD4",
    primaryDark: "#0F766E",
    secondary: "#FB923C",
    secondaryLight: "#FDBA74",
    tertiary: "#FBBF24",
    paper: "#12262D",
    waveStroke: "#2DD4BF",
  },
];

export const MODES: ModeConfig[] = [
  {
    id: "showcase-grid",
    label: "Showcase",
    subtitle: "ARCHITECTURAL TRIPTYCH · ORIGAMI + CORONA + 24V POLYMORPH",
    bg: "#F6F3EC",
    phaseLabel: (t) => (t < 2.0 ? "Fold Zero" : t < 4.0 ? "Tri-Sync" : t < 6.0 ? "Harmonic" : "Star Lock"),
  },
  {
    id: "origami-cube",
    label: "Origami",
    subtitle: "HINGED LAMBERTIAN APERTURE · ISOMETRIC FOLDS",
    bg: "#F3F5F0",
    phaseLabel: (t) => (t < 2.0 ? "Unfold" : t < 4.0 ? "Lotus Open" : t < 6.0 ? "Crease Lock" : "Cube Close"),
  },
  {
    id: "pulse-wave",
    label: "Corona",
    subtitle: "HARMONIC ACOUSTIC WAVEGUIDE · PHASE ENVELOPE",
    bg: "#EFF6F5",
    phaseLabel: (t) => (t < 2.0 ? "Strike" : t < 4.0 ? "Resonance" : t < 6.0 ? "Decay" : "Steady Wave"),
  },
  {
    id: "poly-morph",
    label: "PolyMorph",
    subtitle: "24-VERTEX KINEMATIC MORPH · 3 -> 4 -> 6 -> 8 -> STAR",
    bg: "#F8F3EC",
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
  const ease = frac * frac * frac * (frac * (frac * 6 - 15) + 10);
  const spin = (t / DURATION_SEC) * Math.PI * 0.5 + seededPhase(seed, 1) * 0.4 + phaseShift;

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

// Rotate point p around directed hinge segment a -> b by angle theta (Rodrigues rotation)
function rotateAroundEdge(p: Vec3, a: Vec3, b: Vec3, theta: number): Vec3 {
  const k = norm3(sub3(b, a));
  const v = sub3(p, a);
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const kCrossV = cross3(k, v);
  const kDotV = dot3(k, v);
  return [
    a[0] + v[0] * cos + kCrossV[0] * sin + k[0] * kDotV * (1 - cos),
    a[1] + v[1] * cos + kCrossV[1] * sin + k[1] * kDotV * (1 - cos),
    a[2] + v[2] * cos + kCrossV[2] * sin + k[2] * kDotV * (1 - cos),
  ];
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
  const yaw = 0.62 + phase * 0.5;
  const pitch = 0.54 + 0.09 * Math.sin(phase * 2);
  const floatY = Math.sin(phase * 2) * 5;

  // Smooth architectural iris aperture: 0.04 rad (flush X-miter lid) -> 2.72 rad (156 deg open folded lotus collar)
  const openFrac = 0.5 - 0.5 * Math.cos(phase * 2);
  const hingeAngle = 0.04 + openFrac * 2.68;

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
      y: Number((cy + floatY + r[1] * size).toFixed(2)),
      z: r[2],
    };
  };

  // Directional key light for crisp paper crease shading
  const lightDir = norm3([-0.42, 0.72, 0.56]);
  const shadeFill = (baseLight: string, baseDark: string, normalView: Vec3): string => {
    const ndl = Math.max(0, Math.min(1, dot3(normalView, lightDir) * 0.55 + 0.45));
    return mixHex(baseDark, baseLight, ndl);
  };

  const h = 0.34;
  const cubeFaces: Array<{
    id: string;
    normal: Vec3;
    verts: Vec3[];
    light: string;
    dark: string;
  }> = [
    { id: "origami-bottom", normal: [0, -1, 0], verts: [[-h, -h, h], [h, -h, h], [h, -h, -h], [-h, -h, -h]], light: palette.bgBottom, dark: palette.ink },
    { id: "origami-front", normal: [0, 0, 1], verts: [[-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]], light: palette.primaryLight, dark: palette.primaryDark },
    { id: "origami-back", normal: [0, 0, -1], verts: [[h, -h, -h], [-h, -h, -h], [-h, h, -h], [h, h, -h]], light: palette.primaryLight, dark: palette.primaryDark },
    { id: "origami-right", normal: [1, 0, 0], verts: [[h, -h, h], [h, -h, -h], [h, h, -h], [h, h, h]], light: palette.primary, dark: palette.ink },
    { id: "origami-left", normal: [-1, 0, 0], verts: [[-h, -h, -h], [-h, -h, h], [-h, h, h], [-h, h, -h]], light: palette.primary, dark: palette.ink },
  ];

  const out: OrigamiFacet[] = [];
  for (const f of cubeFaces) {
    const rn = rotView(f.normal);
    if (rn[2] <= 0.01) continue;
    const pts = f.verts.map(proj);
    out.push({
      id: f.id,
      points: pts.map((p) => `${p.x},${p.y}`).join(" "),
      fill: shadeFill(f.light, f.dark, norm3([rn[0], -rn[1], rn[2]])),
      stroke: palette.ink,
      opacity: 0.97,
      depth: pts.reduce((acc, p) => acc + p.z, 0) / pts.length,
    });
  }

  // Sunken origami inner inverted pyramid cavity (depth behind hinged lid petals)
  const cavityApex: Vec3 = [0, h * 0.24, 0];
  const cavityEdges: Array<{ id: string; a: Vec3; b: Vec3; warm: boolean }> = [
    { id: "cavity-n", a: [-h, h, -h], b: [h, h, -h], warm: false },
    { id: "cavity-e", a: [h, h, -h], b: [h, h, h], warm: true },
    { id: "cavity-s", a: [h, h, h], b: [-h, h, h], warm: false },
    { id: "cavity-w", a: [-h, h, h], b: [-h, h, -h], warm: true },
  ];
  for (const ce of cavityEdges) {
    const vA = rotView(ce.a);
    const vB = rotView(ce.b);
    const vC = rotView(cavityApex);
    const nView = norm3(cross3(sub3(vB, vA), sub3(vC, vA)));
    const shadingN: Vec3 = nView[2] >= 0 ? [nView[0], -nView[1], nView[2]] : [-nView[0], nView[1], -nView[2]];
    const pts = [proj(ce.a), proj(ce.b), proj(cavityApex)];
    out.push({
      id: ce.id,
      points: pts.map((p) => `${p.x},${p.y}`).join(" "),
      fill: ce.warm ? shadeFill(palette.primaryDark, palette.ink, shadingN) : shadeFill(palette.primary, palette.primaryDark, shadingN),
      stroke: palette.ink,
      opacity: 0.94,
      depth: pts.reduce((acc, p) => acc + p.z, 0) / pts.length - 0.04,
    });
  }

  // Four hinged triangular origami aperture petals resting at a refined low cantilever
  const flapEdges: Array<{ id: string; a: Vec3; b: Vec3; apexLocal: Vec3; sign: number; warm: boolean }> = [
    { id: "origami-wing-a", a: [-h, h, -h], b: [h, h, -h], apexLocal: [0, h, 0], sign: -1, warm: true },
    { id: "origami-wing-b", a: [h, h, -h], b: [h, h, h], apexLocal: [0, h, 0], sign: -1, warm: false },
    { id: "origami-wing-c", a: [h, h, h], b: [-h, h, h], apexLocal: [0, h, 0], sign: -1, warm: true },
    { id: "origami-wing-d", a: [-h, h, h], b: [-h, h, -h], apexLocal: [0, h, 0], sign: -1, warm: false },
  ];

  for (const fl of flapEdges) {
    const apex3 = rotateAroundEdge(fl.apexLocal, fl.a, fl.b, fl.sign * hingeAngle);
    const vA = rotView(fl.a);
    const vB = rotView(fl.b);
    const vC = rotView(apex3);
    const nView = norm3(cross3(sub3(vB, vA), sub3(vC, vA)));
    const facingOut = nView[2] >= 0;
    const shadingN: Vec3 = facingOut ? [nView[0], -nView[1], nView[2]] : [-nView[0], nView[1], -nView[2]];

    const pts = [proj(fl.a), proj(fl.b), proj(apex3)];
    out.push({
      id: fl.id,
      points: pts.map((p) => `${p.x},${p.y}`).join(" "),
      fill: fl.warm
        ? shadeFill(palette.paper, palette.primaryLight, shadingN)
        : shadeFill(palette.secondaryLight, palette.secondary, shadingN),
      stroke: palette.ink,
      opacity: facingOut ? 0.96 : 0.9,
      depth: pts.reduce((acc, p) => acc + p.z, 0) / pts.length + 0.03,
    });
  }

  return out.sort((a, b) => a.depth - b.depth);
}
