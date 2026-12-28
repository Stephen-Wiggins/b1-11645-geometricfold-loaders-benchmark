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
  major: boolean;
}

export interface GeometricFoldSnapshot {
  width: number;
  height: number;
  mode: LoaderMode;
  palette: AtelierPalette;
  origamiCenter: { cx: number; cy: number; shadowRx: number; outerR: number; baseCy: number };
  origamiFacets: OrigamiFacet[];
  waveCenter: { cx: number; cy: number; r: number };
  waveBars: WaveBar[];
  waveEnvelopePoints: string;
  waveEchoPoints: string;
  waveRings: Array<{ cx: number; cy: number; r: number; dashArray: number; dashOffset: number; opacity: number }>;
  polyCenter: { cx: number; cy: number; r: number };
  polyPointsAttr: string;
  polyInnerAttr: string;
  polyOuterAttr: string;
  polyCoreAttr: string;
  polyStringChords: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  polyPoints: Array<{ x: number; y: number }>;
  bays: Array<{ title: string; subtitle: string; x: number; y: number; w: number; h: number; cx: number; cy: number; r: number }>;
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
  echoPoints: string;
  rings: Array<{ cx: number; cy: number; r: number; dashArray: number; dashOffset: number; opacity: number }>;
} {
  const phase = (t / DURATION_SEC) * Math.PI * 2 + seededPhase(seed, 5) * 0.5;
  const bars: WaveBar[] = [];
  const envPts: string[] = [];
  const echoPts: string[] = [];
  const count = 48;

  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    const harmonic =
      0.5 +
      0.34 * Math.sin(phase * 2 + i * 0.38) +
      0.16 * Math.cos(phase * 3 - i * 0.62);
    const echoHarmonic =
      0.46 +
      0.28 * Math.cos(phase * 2 + i * 0.38 + 1.05) +
      0.14 * Math.sin(phase * 3 - i * 0.52);

    const amp = Math.max(0.16, Math.min(1.0, harmonic));
    const ampEcho = Math.max(0.14, Math.min(0.95, echoHarmonic));
    const rIn = baseRadius * 0.42;
    const rOut = rIn + baseRadius * 0.5 * amp;
    const rEcho = rIn + baseRadius * 0.38 * ampEcho;

    const x1 = Number((cx + Math.cos(angle) * rIn).toFixed(2));
    const y1 = Number((cy + Math.sin(angle) * rIn).toFixed(2));
    const x2 = Number((cx + Math.cos(angle) * rOut).toFixed(2));
    const y2 = Number((cy + Math.sin(angle) * rOut).toFixed(2));
    const ex = Number((cx + Math.cos(angle) * rEcho).toFixed(2));
    const ey = Number((cy + Math.sin(angle) * rEcho).toFixed(2));

    bars.push({
      id: `W${i + 1}`,
      x1,
      y1,
      x2,
      y2,
      opacity: Number((0.36 + 0.58 * amp).toFixed(2)),
      color: i % 4 === 0 ? palette.secondary : palette.primary,
      major: i % 4 === 0,
    });
    envPts.push(`${x2},${y2}`);
    echoPts.push(`${ex},${ey}`);
  }

  const rings = [0, 1, 2].map((idx) => {
    const r = Number((baseRadius * (0.42 + idx * 0.29)).toFixed(2));
    const c = Number((2 * Math.PI * r).toFixed(2));
    const frac = ((t / DURATION_SEC) * (idx % 2 === 0 ? 1.5 : -1) + idx * 0.33 + 4) % 1;
    return {
      cx,
      cy,
      r,
      dashArray: c,
      dashOffset: Number((c * (1 - frac)).toFixed(2)),
      opacity: Number((0.52 - idx * 0.14).toFixed(2)),
    };
  });

  return {
    bars,
    envelopePoints: envPts.join(" "),
    echoPoints: echoPts.join(" "),
    rings,
  };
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
    { title: "FIG. 01 · ORIGAMI", subtitle: "Hinged Aperture Cube", x: 64, y: 146, w: 332, h: 422, cx: 230, cy: 344, r: 122 },
    { title: "FIG. 02 · CORONA", subtitle: "Harmonic Waveguide", x: 434, y: 146, w: 332, h: 422, cx: 600, cy: 344, r: 122 },
    { title: "FIG. 03 · POLYMORPH", subtitle: "24-Vertex Manifold", x: 804, y: 146, w: 332, h: 422, cx: 970, cy: 344, r: 122 },
  ];

  const isGrid = mode === "showcase-grid";
  const origamiCenter = isGrid ? { cx: 230, cy: 338, size: 158 } : { cx: 600, cy: 346, size: 238 };
  const waveCenter = isGrid ? { cx: 600, cy: 344, r: 124 } : { cx: 600, cy: 348, r: 210 };
  const polyCenter = isGrid ? { cx: 970, cy: 344, r: 118 } : { cx: 600, cy: 348, r: 204 };

  const origamiFacets = computeOrigamiCubeFacets(origamiCenter.cx, origamiCenter.cy, origamiCenter.size, effectiveT, seed, palette);
  const wave = buildWaveSpinner(waveCenter.cx, waveCenter.cy, waveCenter.r, effectiveT, seed, palette);
  const polyPoints = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 1, 0);
  const polyInner = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 0.64, 0.28);
  const polyCore = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 0.32, -0.45);
  const polyOuter = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 1.14, -0.14);

  const polyStringChords = polyPoints.map((pt, i) => {
    const target = polyInner[(i + 4) % polyInner.length];
    return { x1: pt.x, y1: pt.y, x2: target.x, y2: target.y };
  });

  return {
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    mode,
    palette,
    origamiCenter: {
      cx: origamiCenter.cx,
      cy: origamiCenter.cy,
      baseCy: origamiCenter.cy + origamiCenter.size * 0.64,
      shadowRx: Number((origamiCenter.size * 0.44).toFixed(2)),
      outerR: Number((origamiCenter.size * 0.72).toFixed(2)),
    },
    origamiFacets,
    waveCenter,
    waveBars: wave.bars,
    waveEnvelopePoints: wave.envelopePoints,
    waveEchoPoints: wave.echoPoints,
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
    const major = gx % 160 === 0;
    gridLines.push(
      `    <line x1="${gx}" y1="0" x2="${gx}" y2="${snap.height}" stroke="${pal.primary}" stroke-opacity="${major ? 0.14 : 0.06}" stroke-width="${major ? 0.8 : 0.5}" />`,
    );
  }
  for (let gy = 40; gy < snap.height; gy += 40) {
    const major = gy % 160 === 0;
    gridLines.push(
      `    <line x1="0" y1="${gy}" x2="${snap.width}" y2="${gy}" stroke="${pal.primary}" stroke-opacity="${major ? 0.14 : 0.06}" stroke-width="${major ? 0.8 : 0.5}" />`,
    );
  }

  const cubeXml = showCube
    ? [
        `    <circle cx="${snap.origamiCenter.cx}" cy="${snap.origamiCenter.cy}" r="${snap.origamiCenter.outerR}" fill="none" stroke="${pal.muted}" stroke-opacity="0.24" stroke-dasharray="3 6" stroke-width="0.85" />`,
        `    <ellipse cx="${snap.origamiCenter.cx}" cy="${snap.origamiCenter.baseCy}" rx="${snap.origamiCenter.shadowRx}" ry="13" fill="${pal.ink}" fill-opacity="0.1" />`,
        ...snap.origamiFacets.map(
          (f) =>
            `    <polygon data-facet-id="${f.id}" points="${f.points}" fill="${f.fill}" fill-opacity="${f.opacity}" stroke="${f.stroke}" stroke-width="1.2" stroke-linejoin="round" />`,
        ),
      ].join("\n")
    : "";

  const waveXml = showWave
    ? [
        `    <polygon points="${snap.waveEchoPoints}" fill="none" stroke="${pal.secondary}" stroke-opacity="0.26" stroke-width="1" stroke-linejoin="round" />`,
        `    <polygon points="${snap.waveEnvelopePoints}" fill="${pal.primary}" fill-opacity="0.09" stroke="${pal.primary}" stroke-opacity="0.56" stroke-width="1.35" stroke-linejoin="round" />`,
        ...snap.waveRings.map(
          (r) =>
            `    <circle cx="${r.cx}" cy="${r.cy}" r="${r.r}" fill="none" stroke="${pal.primary}" stroke-opacity="${r.opacity}" stroke-width="1.15" stroke-dasharray="${r.dashArray}" stroke-dashoffset="${r.dashOffset}" />`,
        ),
        ...snap.waveBars.map(
          (b) =>
            `    <line data-wave-id="${b.id}" x1="${b.x1}" y1="${b.y1}" x2="${b.x2}" y2="${b.y2}" stroke="${b.color}" stroke-width="${b.major ? 2.1 : 1.4}" stroke-linecap="round" opacity="${b.opacity}" />`,
        ),
      ].join("\n")
    : "";

  const polyXml = showPoly
    ? [
        ...snap.polyStringChords.map(
          (ch) =>
            `    <line x1="${ch.x1}" y1="${ch.y1}" x2="${ch.x2}" y2="${ch.y2}" stroke="${pal.primary}" stroke-opacity="0.22" stroke-width="0.7" />`,
        ),
        `    <polygon points="${snap.polyOuterAttr}" fill="none" stroke="${pal.primary}" stroke-opacity="0.24" stroke-dasharray="4 4" stroke-width="1" />`,
        `    <polygon data-morph-poly="true" points="${snap.polyPointsAttr}" fill="url(#poly-fill)" stroke="${pal.primary}" stroke-width="2" stroke-linejoin="round" />`,
        `    <polygon points="${snap.polyInnerAttr}" fill="${pal.secondary}" fill-opacity="0.12" stroke="${pal.secondary}" stroke-width="1.4" stroke-linejoin="round" />`,
        `    <polygon points="${snap.polyCoreAttr}" fill="${pal.tertiary}" fill-opacity="0.2" stroke="${pal.tertiary}" stroke-width="1.2" stroke-linejoin="round" />`,
        ...snap.polyPoints.map(
          (p, idx) =>
            `    <circle data-vertex-id="V${idx + 1}" cx="${p.x}" cy="${p.y}" r="${idx % 4 === 0 ? 3.2 : 2.1}" fill="${pal.paper}" stroke="${idx % 4 === 0 ? pal.secondary : pal.primary}" stroke-width="1.35" />`,
        ),
      ].join("\n")
    : "";

  const ns = "http" + "://www.w3.org/2000/svg";
  return [
    `<svg xmlns="${ns}" viewBox="0 0 ${snap.width} ${snap.height}" width="${snap.width}" height="${snap.height}">`,
    `  <defs>`,
    `    <linearGradient id="poly-fill" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${pal.primary}" stop-opacity="0.2" /><stop offset="100%" stop-color="${pal.secondary}" stop-opacity="0.1" /></linearGradient>`,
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
    `    <text x="600" y="690" text-anchor="middle" fill="${pal.ink}" font-family="monospace" font-size="11" letter-spacing="2">GEOMETRICFOLD · ${mode.toUpperCase()} · ${snap.polyPoints.length}V · SEED ${seed}</text>`,
    `  </g>`,
    `</svg>`,
  ].join("\n");
}
