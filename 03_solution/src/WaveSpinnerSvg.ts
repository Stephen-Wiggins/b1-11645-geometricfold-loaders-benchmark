import {
  DURATION_SEC,
  LoaderMode,
  MODES,
  computeOrigamiCubeFacets,
  computePolyMorphPoints,
  OrigamiFacet,
  seededPhase,
} from "./PolyMorphLoader";

export type LayerKey = "drafting-grid" | "loader-geometry" | "phase-telemetry";

export interface WaveBar {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  opacity: number;
  color: string;
}

export interface GeometricFoldSnapshot {
  width: number;
  height: number;
  mode: LoaderMode;
  origamiCenter: { cx: number; cy: number; shadowRx: number };
  origamiFacets: OrigamiFacet[];
  waveCenter: { cx: number; cy: number };
  waveBars: WaveBar[];
  waveEnvelopePoints: string;
  waveRings: Array<{ cx: number; cy: number; r: number; dashArray: number; dashOffset: number; opacity: number }>;
  polyCenter: { cx: number; cy: number; r: number };
  polyPointsAttr: string;
  polyInnerAttr: string;
  polyOuterAttr: string;
  polyPoints: Array<{ x: number; y: number }>;
  bays: Array<{ title: string; subtitle: string; x: number; y: number; w: number; h: number; cx: number; cy: number }>;
}

export function buildWaveSpinner(
  cx: number,
  cy: number,
  baseRadius: number,
  t: number,
  seed: number,
): {
  bars: WaveBar[];
  envelopePoints: string;
  rings: Array<{ cx: number; cy: number; r: number; dashArray: number; dashOffset: number; opacity: number }>;
} {
  const phase = (t / DURATION_SEC) * Math.PI * 2 + seededPhase(seed, 5) * 0.5;
  const bars: WaveBar[] = [];
  const envPts: string[] = [];
  const count = 32;

  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    const harmonic =
      0.5 +
      0.32 * Math.sin(phase * 2 + i * 0.42) +
      0.18 * Math.cos(phase * 3 - i * 0.78);
    const amp = Math.max(0.18, Math.min(1.0, harmonic));
    const rIn = baseRadius * 0.36;
    const rOut = rIn + baseRadius * 0.62 * amp;
    const x1 = Number((cx + Math.cos(angle) * rIn).toFixed(2));
    const y1 = Number((cy + Math.sin(angle) * rIn).toFixed(2));
    const x2 = Number((cx + Math.cos(angle) * rOut).toFixed(2));
    const y2 = Number((cy + Math.sin(angle) * rOut).toFixed(2));
    bars.push({
      id: `W${i + 1}`,
      x1,
      y1,
      x2,
      y2,
      opacity: Number((0.45 + 0.52 * amp).toFixed(2)),
      color: i % 2 === 0 ? "#0F766E" : "#C2410C",
    });
    envPts.push(`${x2},${y2}`);
  }

  const rings = [0, 1, 2].map((idx) => {
    const r = Number((baseRadius * (0.48 + idx * 0.25)).toFixed(2));
    const c = Number((2 * Math.PI * r).toFixed(2));
    const frac = ((t / DURATION_SEC) * (idx % 2 === 0 ? 2 : -1.5) + idx * 0.33 + 4) % 1;
    return {
      cx,
      cy,
      r,
      dashArray: c,
      dashOffset: Number((c * (1 - frac)).toFixed(2)),
      opacity: Number((0.78 - idx * 0.18).toFixed(2)),
    };
  });

  return { bars, envelopePoints: envPts.join(" "), rings };
}

export function buildGeometricSnapshot(
  mode: LoaderMode,
  t: number,
  seed: number,
  reducedMotion: boolean,
): GeometricFoldSnapshot {
  const effectiveT = reducedMotion ? 0 : t;
  const bays = [
    { title: "01 ORIGAMI CUBE", subtitle: "Isometric Hinged Polyhedron", x: 36, y: 74, w: 236, h: 356, cx: 154, cy: 254 },
    { title: "02 ACOUSTIC WAVE", subtitle: "Dual-Harmonic Corona", x: 302, y: 74, w: 236, h: 356, cx: 420, cy: 254 },
    { title: "03 POLYMORPH 24V", subtitle: "Nested Topological Shell", x: 568, y: 74, w: 236, h: 356, cx: 686, cy: 254 },
  ];

  const isGrid = mode === "showcase-grid";
  const origamiCenter = isGrid ? { cx: 154, cy: 248, size: 112 } : { cx: 420, cy: 256, size: 185 };
  const waveCenter = isGrid ? { cx: 420, cy: 254, r: 80 } : { cx: 420, cy: 262, r: 142 };
  const polyCenter = isGrid ? { cx: 686, cy: 254, r: 74 } : { cx: 420, cy: 262, r: 138 };

  const origamiFacets = computeOrigamiCubeFacets(origamiCenter.cx, origamiCenter.cy, origamiCenter.size, effectiveT, seed);
  const wave = buildWaveSpinner(waveCenter.cx, waveCenter.cy, waveCenter.r, effectiveT, seed);
  const polyPoints = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 1, 0);
  const polyInner = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 0.56, 0.25);
  const polyOuter = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 1.18, -0.18);

  return {
    width: 840,
    height: 540,
    mode,
    origamiCenter: {
      cx: origamiCenter.cx,
      cy: origamiCenter.cy + origamiCenter.size * 0.72,
      shadowRx: Number((origamiCenter.size * 0.56).toFixed(2)),
    },
    origamiFacets,
    waveCenter: { cx: waveCenter.cx, cy: waveCenter.cy },
    waveBars: wave.bars,
    waveEnvelopePoints: wave.envelopePoints,
    waveRings: wave.rings,
    polyCenter,
    polyPointsAttr: polyPoints.map((p) => `${p.x},${p.y}`).join(" "),
    polyInnerAttr: polyInner.map((p) => `${p.x},${p.y}`).join(" "),
    polyOuterAttr: polyOuter.map((p) => `${p.x},${p.y}`).join(" "),
    polyPoints,
    bays,
  };
}

export function serializeGeometricSvg(
  mode: LoaderMode,
  t: number,
  seed: number,
  reducedMotion: boolean,
  layers: Record<LayerKey, boolean>,
): string {
  const modeObj = MODES.find((m) => m.id === mode) ?? MODES[0];
  const snap = buildGeometricSnapshot(mode, t, seed, reducedMotion);

  const showCube = mode === "showcase-grid" || mode === "origami-cube";
  const showWave = mode === "showcase-grid" || mode === "pulse-wave";
  const showPoly = mode === "showcase-grid" || mode === "poly-morph";

  const gridLines: string[] = [];
  for (let gx = 40; gx < snap.width; gx += 40) {
    gridLines.push(`    <line x1="${gx}" y1="0" x2="${gx}" y2="${snap.height}" stroke="#CBD5E1" stroke-opacity="0.65" stroke-width="0.65" />`);
  }
  for (let gy = 40; gy < snap.height; gy += 40) {
    gridLines.push(`    <line x1="0" y1="${gy}" x2="${snap.width}" y2="${gy}" stroke="#CBD5E1" stroke-opacity="0.65" stroke-width="0.65" />`);
  }

  const cubeXml = showCube
    ? [
        `    <ellipse cx="${snap.origamiCenter.cx}" cy="${snap.origamiCenter.cy}" rx="${snap.origamiCenter.shadowRx}" ry="14" fill="#132A23" fill-opacity="0.1" />`,
        ...snap.origamiFacets.map(
          (f) =>
            `    <polygon data-facet-id="${f.id}" points="${f.points}" fill="${f.fill}" fill-opacity="${f.opacity}" stroke="${f.stroke}" stroke-width="1.4" stroke-linejoin="round" />`,
        ),
      ].join("\n")
    : "";

  const waveXml = showWave
    ? [
        `    <polygon points="${snap.waveEnvelopePoints}" fill="#0F766E" fill-opacity="0.1" stroke="#0F766E" stroke-opacity="0.45" stroke-width="1.4" stroke-linejoin="round" />`,
        ...snap.waveRings.map(
          (r) =>
            `    <circle cx="${r.cx}" cy="${r.cy}" r="${r.r}" fill="none" stroke="#0F766E" stroke-opacity="${r.opacity}" stroke-width="1.6" stroke-dasharray="${r.dashArray}" stroke-dashoffset="${r.dashOffset}" />`,
        ),
        ...snap.waveBars.map(
          (b) =>
            `    <line data-wave-id="${b.id}" x1="${b.x1}" y1="${b.y1}" x2="${b.x2}" y2="${b.y2}" stroke="${b.color}" stroke-width="2.4" stroke-linecap="round" opacity="${b.opacity}" />`,
        ),
        `    <circle cx="${snap.waveCenter.cx}" cy="${snap.waveCenter.cy}" r="14" fill="#FBF9F4" stroke="#C2410C" stroke-width="2.2" />`,
      ].join("\n")
    : "";

  const polyXml = showPoly
    ? [
        `    <circle cx="${snap.polyCenter.cx}" cy="${snap.polyCenter.cy}" r="${snap.polyCenter.r * 1.16}" fill="none" stroke="#94A3B8" stroke-dasharray="3 5" stroke-width="1" />`,
        `    <polygon points="${snap.polyOuterAttr}" fill="none" stroke="#0F766E" stroke-opacity="0.32" stroke-dasharray="4 4" stroke-width="1.2" />`,
        `    <polygon data-morph-poly="true" points="${snap.polyPointsAttr}" fill="#0F766E" fill-opacity="0.16" stroke="#0F766E" stroke-width="2.4" stroke-linejoin="round" />`,
        `    <polygon points="${snap.polyInnerAttr}" fill="#C2410C" fill-opacity="0.18" stroke="#C2410C" stroke-width="1.8" stroke-linejoin="round" />`,
        ...snap.polyPoints.map(
          (p, idx) =>
            `    <circle data-vertex-id="V${idx + 1}" cx="${p.x}" cy="${p.y}" r="2.1" fill="#FBF9F4" stroke="#C2410C" stroke-width="1.4" />`,
        ),
      ].join("\n")
    : "";

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${snap.width} ${snap.height}" width="${snap.width}" height="${snap.height}">`,
    `  <defs>`,
    `    <linearGradient id="cube-teal" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#14B8A6" /><stop offset="100%" stop-color="#0F766E" /></linearGradient>`,
    `    <linearGradient id="cube-terra" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#EA580C" /><stop offset="100%" stop-color="#9A3412" /></linearGradient>`,
    `    <linearGradient id="cube-pine" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#2D6A4F" /><stop offset="100%" stop-color="#132A23" /></linearGradient>`,
    `    <linearGradient id="cube-brass" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#F59E0B" /><stop offset="100%" stop-color="#B45309" /></linearGradient>`,
    `  </defs>`,
    `  <rect width="${snap.width}" height="${snap.height}" fill="${modeObj.bg}" />`,
    `  <g data-layer="drafting-grid" visibility="${layers["drafting-grid"] ? "visible" : "hidden"}">`,
    ...gridLines,
    `  </g>`,
    `  <g data-layer="loader-geometry" visibility="${layers["loader-geometry"] ? "visible" : "hidden"}">`,
    cubeXml,
    waveXml,
    polyXml,
    `  </g>`,
    `  <g data-layer="phase-telemetry" visibility="${layers["phase-telemetry"] ? "visible" : "hidden"}">`,
    `    <text x="420" y="492" text-anchor="middle" fill="#132A23" font-family="monospace" font-size="13">GEOMETRICFOLD #11645 | mode=${mode} | vertices=${snap.polyPoints.length} | t=${t.toFixed(1)}s | seed=${seed}</text>`,
    `  </g>`,
    `</svg>`,
  ]
    .filter(Boolean)
    .join("\n");
}
