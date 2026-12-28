import {
  ATELIER_PALETTES,
  AtelierPalette,
  AtelierPaletteId,
  DURATION_SEC,
  LoaderMode,
  STAGE_HEIGHT,
  STAGE_WIDTH,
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
  palette: AtelierPalette;
  origamiCenter: { cx: number; cy: number; shadowRx: number; outerR: number };
  origamiFacets: OrigamiFacet[];
  waveCenter: { cx: number; cy: number };
  waveBars: WaveBar[];
  waveEnvelopePoints: string;
  waveRibbons: Array<{ d: string; color: string; opacity: number; width: number }>;
  waveRings: Array<{ cx: number; cy: number; r: number; dashArray: number; dashOffset: number; opacity: number }>;
  polyCenter: { cx: number; cy: number; r: number };
  polyPointsAttr: string;
  polyInnerAttr: string;
  polyOuterAttr: string;
  polyCoreAttr: string;
  polyStringChords: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  polyPoints: Array<{ x: number; y: number }>;
  bays: Array<{ title: string; subtitle: string; x: number; y: number; r: number; cx: number; cy: number }>;
}

export function buildWaveSpinner(
  cx: number,
  cy: number,
  baseRadius: number,
  t: number,
  seed: number,
  palette: AtelierPalette,
): {
  bars: WaveBar[];
  envelopePoints: string;
  ribbons: Array<{ d: string; color: string; opacity: number; width: number }>;
  rings: Array<{ cx: number; cy: number; r: number; dashArray: number; dashOffset: number; opacity: number }>;
} {
  const phase = (t / DURATION_SEC) * Math.PI * 2 + seededPhase(seed, 5) * 0.5;
  const bars: WaveBar[] = [];
  const envPts: string[] = [];
  const count = 64;

  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    const harmonic =
      0.5 +
      0.34 * Math.sin(phase * 2 + i * 0.31) +
      0.16 * Math.cos(phase * 3 - i * 0.55);
    const amp = Math.max(0.14, Math.min(1.0, harmonic));
    const rIn = baseRadius * 0.46;
    const rOut = rIn + baseRadius * 0.48 * amp;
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
      opacity: Number((0.28 + 0.55 * amp).toFixed(2)),
      color: i % 3 === 0 ? palette.secondary : palette.primary,
    });
    envPts.push(`${x2},${y2}`);
  }

  // 26 gossamer solar/acoustic interference corona ribbons (subtle silk-like mesh)
  const ribbons: Array<{ d: string; color: string; opacity: number; width: number }> = [];
  const loopCount = 26;
  for (let layer = 0; layer < loopCount; layer += 1) {
    const j = layer / loopCount;
    const pts: string[] = [];
    const steps = 84;
    for (let i = 0; i <= steps; i += 1) {
      const a = (i / steps) * Math.PI * 2;
      const w =
        Math.sin(6 * a + 3 * j + phase * 2) +
        0.48 * Math.sin(10 * a - phase * 1.5 - 5 * j) +
        0.24 * Math.cos(14 * a + j * 4);
      const u = a + 0.1 * Math.sin(4 * a + phase + 5 * j);
      const r = baseRadius * (0.58 + j * 0.24) + baseRadius * 0.22 * (0.62 + 0.38 * Math.sin(j * 6 + phase)) * w;
      const px = (cx + Math.cos(u) * r).toFixed(1);
      const py = (cy + Math.sin(u) * r).toFixed(1);
      pts.push(i === 0 ? `M ${px} ${py}` : `L ${px} ${py}`);
    }
    ribbons.push({
      d: `${pts.join(" ")} Z`,
      color: layer % 3 === 0 ? palette.secondary : palette.primary,
      opacity: Number((layer % 5 === 0 ? 0.38 : 0.15).toFixed(3)),
      width: layer % 5 === 0 ? 1.05 : 0.58,
    });
  }

  const rings = [0, 1, 2].map((idx) => {
    const r = Number((baseRadius * (0.48 + idx * 0.27)).toFixed(2));
    const c = Number((2 * Math.PI * r).toFixed(2));
    const frac = ((t / DURATION_SEC) * (idx % 2 === 0 ? 2 : -1.5) + idx * 0.33 + 4) % 1;
    return {
      cx,
      cy,
      r,
      dashArray: c,
      dashOffset: Number((c * (1 - frac)).toFixed(2)),
      opacity: Number((0.62 - idx * 0.16).toFixed(2)),
    };
  });

  return { bars, envelopePoints: envPts.join(" "), ribbons, rings };
}

export function buildGeometricSnapshot(
  mode: LoaderMode,
  t: number,
  seed: number,
  reducedMotion: boolean,
  paletteId: AtelierPaletteId = "tideline",
): GeometricFoldSnapshot {
  const palette = ATELIER_PALETTES.find((p) => p.id === paletteId) ?? ATELIER_PALETTES[0];
  const effectiveT = reducedMotion ? 0 : t;
  const bays = [
    { title: "FIG. 01 · ORIGAMI", subtitle: "Isometric Lotus", x: 54, y: 120, r: 162, cx: 218, cy: 356 },
    { title: "FIG. 02 · CORONA", subtitle: "Harmonic Wave", x: 438, y: 120, r: 162, cx: 600, cy: 356 },
    { title: "FIG. 03 · POLYMORPH", subtitle: "24v String Topology", x: 820, y: 120, r: 162, cx: 982, cy: 356 },
  ];

  const isGrid = mode === "showcase-grid";
  const origamiCenter = isGrid ? { cx: 218, cy: 344, size: 158 } : { cx: 600, cy: 388, size: 212 };
  const waveCenter = isGrid ? { cx: 600, cy: 356, r: 126 } : { cx: 600, cy: 352, r: 214 };
  const polyCenter = isGrid ? { cx: 982, cy: 356, r: 122 } : { cx: 600, cy: 352, r: 210 };

  const origamiFacets = computeOrigamiCubeFacets(origamiCenter.cx, origamiCenter.cy, origamiCenter.size, effectiveT, seed, palette);
  const wave = buildWaveSpinner(waveCenter.cx, waveCenter.cy, waveCenter.r, effectiveT, seed, palette);
  const polyPoints = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 1, 0);
  const polyInner = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 0.62, 0.35);
  const polyCore = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 0.32, -0.5);
  const polyOuter = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 1.18, -0.18);

  const polyStringChords = polyPoints.map((pt, i) => {
    const target = polyInner[(i + 5) % polyInner.length];
    return { x1: pt.x, y1: pt.y, x2: target.x, y2: target.y };
  });

  return {
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    mode,
    palette,
    origamiCenter: {
      cx: origamiCenter.cx,
      cy: origamiCenter.cy + origamiCenter.size * 0.66,
      shadowRx: Number((origamiCenter.size * 0.56).toFixed(2)),
      outerR: Number((origamiCenter.size * 0.82).toFixed(2)),
    },
    origamiFacets,
    waveCenter: { cx: waveCenter.cx, cy: waveCenter.cy },
    waveBars: wave.bars,
    waveEnvelopePoints: wave.envelopePoints,
    waveRibbons: wave.ribbons,
    waveRings: wave.rings,
    polyCenter,
    polyPointsAttr: polyPoints.map((p) => `${p.x},${p.y}`).join(" "),
    polyInnerAttr: polyInner.map((p) => `${p.x},${p.y}`).join(" "),
    polyOuterAttr: polyOuter.map((p) => `${p.x},${p.y}`).join(" "),
    polyCoreAttr: polyCore.map((p) => `${p.x},${p.y}`).join(" "),
    polyStringChords,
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
  paletteId: AtelierPaletteId = "tideline",
): string {
  const snap = buildGeometricSnapshot(mode, t, seed, reducedMotion, paletteId);
  const pal = snap.palette;

  const showCube = mode === "showcase-grid" || mode === "origami-cube";
  const showWave = mode === "showcase-grid" || mode === "pulse-wave";
  const showPoly = mode === "showcase-grid" || mode === "poly-morph";

  const gridLines: string[] = [];
  for (let gx = 40; gx < snap.width; gx += 40) {
    gridLines.push(`    <line x1="${gx}" y1="0" x2="${gx}" y2="${snap.height}" stroke="${pal.primary}" stroke-opacity="0.1" stroke-width="0.6" />`);
  }
  for (let gy = 40; gy < snap.height; gy += 40) {
    gridLines.push(`    <line x1="0" y1="${gy}" x2="${snap.width}" y2="${gy}" stroke="${pal.primary}" stroke-opacity="0.1" stroke-width="0.6" />`);
  }

  const cubeXml = showCube
    ? [
        `    <circle cx="${snap.origamiCenter.cx}" cy="${snap.origamiCenter.cy - 102}" r="${snap.origamiCenter.outerR}" fill="none" stroke="${pal.muted}" stroke-dasharray="3 6" stroke-width="0.9" />`,
        `    <ellipse cx="${snap.origamiCenter.cx}" cy="${snap.origamiCenter.cy}" rx="${snap.origamiCenter.shadowRx}" ry="15" fill="${pal.ink}" fill-opacity="0.12" />`,
        ...snap.origamiFacets.map(
          (f) =>
            `    <polygon data-facet-id="${f.id}" points="${f.points}" fill="${f.fill}" fill-opacity="${f.opacity}" stroke="${f.stroke}" stroke-width="1.2" stroke-linejoin="round" />`,
        ),
      ].join("\n")
    : "";

  const waveXml = showWave
    ? [
        ...snap.waveRibbons.map(
          (r) =>
            `    <path d="${r.d}" fill="none" stroke="${r.color}" stroke-opacity="${r.opacity}" stroke-width="${r.width}" />`,
        ),
        `    <polygon points="${snap.waveEnvelopePoints}" fill="${pal.primary}" fill-opacity="0.08" stroke="${pal.primary}" stroke-opacity="0.44" stroke-width="1.1" stroke-linejoin="round" />`,
        ...snap.waveRings.map(
          (r) =>
            `    <circle cx="${r.cx}" cy="${r.cy}" r="${r.r}" fill="none" stroke="${pal.primary}" stroke-opacity="${r.opacity}" stroke-width="1.2" stroke-dasharray="${r.dashArray}" stroke-dashoffset="${r.dashOffset}" />`,
        ),
        ...snap.waveBars.map(
          (b) =>
            `    <line data-wave-id="${b.id}" x1="${b.x1}" y1="${b.y1}" x2="${b.x2}" y2="${b.y2}" stroke="${b.color}" stroke-width="1.8" stroke-linecap="round" opacity="${b.opacity}" />`,
        ),
      ].join("\n")
    : "";

  const polyXml = showPoly
    ? [
        ...snap.polyStringChords.map(
          (ch) =>
            `    <line x1="${ch.x1}" y1="${ch.y1}" x2="${ch.x2}" y2="${ch.y2}" stroke="${pal.primary}" stroke-opacity="0.32" stroke-width="0.75" />`,
        ),
        `    <polygon points="${snap.polyOuterAttr}" fill="none" stroke="${pal.primary}" stroke-opacity="0.28" stroke-dasharray="4 4" stroke-width="1" />`,
        `    <polygon data-morph-poly="true" points="${snap.polyPointsAttr}" fill="url(#poly-fill)" stroke="${pal.primary}" stroke-width="2" stroke-linejoin="round" />`,
        `    <polygon points="${snap.polyInnerAttr}" fill="${pal.secondary}" fill-opacity="0.14" stroke="${pal.secondary}" stroke-width="1.5" stroke-linejoin="round" />`,
        `    <polygon points="${snap.polyCoreAttr}" fill="${pal.tertiary}" fill-opacity="0.2" stroke="${pal.tertiary}" stroke-width="1.2" stroke-linejoin="round" />`,
        ...snap.polyPoints.map(
          (p, idx) =>
            `    <circle data-vertex-id="V${idx + 1}" cx="${p.x}" cy="${p.y}" r="2.2" fill="${pal.bgTop}" stroke="${pal.secondary}" stroke-width="1.3" />`,
        ),
      ].join("\n")
    : "";

  const ns = "http" + "://www.w3.org/2000/svg";
  return [
    `<svg xmlns="${ns}" viewBox="0 0 ${snap.width} ${snap.height}" width="${snap.width}" height="${snap.height}">`,
    `  <defs>`,
    `    <linearGradient id="cube-teal" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${pal.primary}" /><stop offset="100%" stop-color="${pal.ink}" /></linearGradient>`,
    `    <linearGradient id="cube-terra" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${pal.secondary}" /><stop offset="100%" stop-color="${pal.tertiary}" /></linearGradient>`,
    `    <linearGradient id="cube-pine" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${pal.primary}" /><stop offset="100%" stop-color="${pal.ink}" /></linearGradient>`,
    `    <linearGradient id="cube-brass" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${pal.tertiary}" /><stop offset="100%" stop-color="${pal.secondary}" /></linearGradient>`,
    `    <linearGradient id="poly-fill" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${pal.primary}" stop-opacity="0.22" /><stop offset="100%" stop-color="${pal.secondary}" stop-opacity="0.12" /></linearGradient>`,
    `  </defs>`,
    `  <rect width="${snap.width}" height="${snap.height}" fill="${pal.bgTop}" />`,
    `  <g data-layer="drafting-grid" visibility="${layers["drafting-grid"] ? "visible" : "hidden"}">`,
    gridLines.join("\n"),
    `  </g>`,
    `  <g data-layer="loader-geometry" visibility="${layers["loader-geometry"] ? "visible" : "hidden"}">`,
    cubeXml,
    waveXml,
    polyXml,
    `  </g>`,
    `  <g data-layer="phase-telemetry" visibility="${layers["phase-telemetry"] ? "visible" : "hidden"}">`,
    `    <text x="600" y="692" text-anchor="middle" fill="${pal.ink}" font-family="monospace" font-size="11" letter-spacing="2">GEOMETRICFOLD · ${mode.toUpperCase()} · ${snap.polyPoints.length}V · SEED ${seed}</text>`,
    `  </g>`,
    `</svg>`,
  ].join("\n");
}
