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
  waveThirdPoints: string;
  waveRings: Array<{ cx: number; cy: number; r: number; dashArray: number; dashOffset: number; opacity: number }>;
  polyCenter: { cx: number; cy: number; r: number };
  polyPointsAttr: string;
  polyEchoAttrs: string[];
  polyInnerAttr: string;
  polyCoreAttr: string;
  polyStringChords: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  polyPoints: Array<{ x: number; y: number }>;
  bays: Array<{ title: string; subtitle: string; x: number; y: number; cx: number; cy: number; r: number }>;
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
  thirdPoints: string;
  rings: Array<{ cx: number; cy: number; r: number; dashArray: number; dashOffset: number; opacity: number }>;
} {
  const phase = (t / DURATION_SEC) * Math.PI * 2 + seededPhase(seed, 5) * 0.5;
  const bars: WaveBar[] = [];
  const envPts: string[] = [];
  const echoPts: string[] = [];
  const thirdPts: string[] = [];
  const count = 48;

  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    const h1 = 0.54 + 0.32 * Math.sin(phase * 2 + i * 0.3927) + 0.14 * Math.cos(phase * 3 - i * 0.7854);
    const h2 = 0.5 + 0.28 * Math.cos(phase * 2 + i * 0.3927 + 1.1) + 0.12 * Math.sin(phase * 3 - i * 0.52);
    const h3 = 0.45 + 0.24 * Math.sin(phase * 2 - i * 0.3927 + 2.2);

    const amp = Math.max(0.18, Math.min(1.0, h1));
    const amp2 = Math.max(0.16, Math.min(0.95, h2));
    const amp3 = Math.max(0.14, Math.min(0.88, h3));

    const rIn = baseRadius * 0.38;
    const rOut = rIn + baseRadius * 0.52 * amp;
    const rEcho = rIn + baseRadius * 0.42 * amp2;
    const rThird = rIn + baseRadius * 0.32 * amp3;

    const x1 = Number((cx + Math.cos(angle) * rIn).toFixed(2));
    const y1 = Number((cy + Math.sin(angle) * rIn).toFixed(2));
    const x2 = Number((cx + Math.cos(angle) * rOut).toFixed(2));
    const y2 = Number((cy + Math.sin(angle) * rOut).toFixed(2));
    const ex = Number((cx + Math.cos(angle) * rEcho).toFixed(2));
    const ey = Number((cy + Math.sin(angle) * rEcho).toFixed(2));
    const tx = Number((cx + Math.cos(angle) * rThird).toFixed(2));
    const ty = Number((cy + Math.sin(angle) * rThird).toFixed(2));

    bars.push({
      id: `W${i + 1}`,
      x1,
      y1,
      x2,
      y2,
      opacity: Number((0.22 + 0.42 * amp).toFixed(2)),
      color: i % 4 === 0 ? palette.secondary : palette.primary,
      major: i % 4 === 0,
    });
    envPts.push(`${x2},${y2}`);
    echoPts.push(`${ex},${ey}`);
    thirdPts.push(`${tx},${ty}`);
  }

  const rings = [0, 1, 2].map((idx) => {
    const r = Number((baseRadius * (0.38 + idx * 0.28)).toFixed(2));
    const c = Number((2 * Math.PI * r).toFixed(2));
    const frac = ((t / DURATION_SEC) * (idx % 2 === 0 ? 1.5 : -1) + idx * 0.33 + 4) % 1;
    return {
      cx,
      cy,
      r,
      dashArray: c,
      dashOffset: Number((c * (1 - frac)).toFixed(2)),
      opacity: Number((0.36 - idx * 0.1).toFixed(2)),
    };
  });

  return {
    bars,
    envelopePoints: envPts.join(" "),
    echoPoints: echoPts.join(" "),
    thirdPoints: thirdPts.join(" "),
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
    { title: "01 · ORIGAMI CROWN", subtitle: "8-Fold Rosette", x: 220, y: 528, cx: 220, cy: 344, r: 132 },
    { title: "02 · CHLADNI WAVE", subtitle: "Standing Interference", x: 600, y: 528, cx: 600, cy: 344, r: 132 },
    { title: "03 · 24V MANIFOLD", subtitle: "Kinematic Echo", x: 980, y: 528, cx: 980, cy: 344, r: 132 },
  ];

  const isGrid = mode === "showcase-grid";
  const origamiCenter = isGrid ? { cx: 220, cy: 342, size: 196 } : { cx: 600, cy: 348, size: 310 };
  const waveCenter = isGrid ? { cx: 600, cy: 344, r: 130 } : { cx: 600, cy: 348, r: 218 };
  const polyCenter = isGrid ? { cx: 980, cy: 344, r: 122 } : { cx: 600, cy: 348, r: 204 };

  const origamiFacets = computeOrigamiCubeFacets(origamiCenter.cx, origamiCenter.cy, origamiCenter.size, effectiveT, seed, palette);
  const wave = buildWaveSpinner(waveCenter.cx, waveCenter.cy, waveCenter.r, effectiveT, seed, palette);
  const polyPoints = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 1, 0);
  const polyInner = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 0.54, 0.24);
  const polyCore = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 0.24, -0.38);

  // Smooth kinematic echo trails behind main 24v contour
  const polyEchoAttrs = [0.16, 0.34, 0.54].map((lag) =>
    computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, Math.max(0, effectiveT - lag), seed, 1 - lag * 0.25, -lag * 0.08)
      .map((p) => `${p.x},${p.y}`)
      .join(" "),
  );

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
      baseCy: origamiCenter.cy + origamiCenter.size * 0.5,
      shadowRx: Number((origamiCenter.size * 0.38).toFixed(2)),
      outerR: Number((origamiCenter.size * 0.68).toFixed(2)),
    },
    origamiFacets,
    waveCenter,
    waveBars: wave.bars,
    waveEnvelopePoints: wave.envelopePoints,
    waveEchoPoints: wave.echoPoints,
    waveThirdPoints: wave.thirdPoints,
    waveRings: wave.rings,
    polyCenter,
    polyPointsAttr: polyPoints.map((p) => `${p.x},${p.y}`).join(" "),
    polyEchoAttrs,
    polyInnerAttr: polyInner.map((p) => `${p.x},${p.y}`).join(" "),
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
      `    <line x1="${gx}" y1="0" x2="${gx}" y2="${snap.height}" stroke="${pal.primary}" stroke-opacity="${major ? 0.08 : 0.035}" stroke-width="${major ? 0.7 : 0.45}" />`,
    );
  }
  for (let gy = 40; gy < snap.height; gy += 40) {
    const major = gy % 160 === 0;
    gridLines.push(
      `    <line x1="0" y1="${gy}" x2="${snap.width}" y2="${gy}" stroke="${pal.primary}" stroke-opacity="${major ? 0.08 : 0.035}" stroke-width="${major ? 0.7 : 0.45}" />`,
    );
  }

  const cubeXml = showCube
    ? [
        `    <circle cx="${snap.origamiCenter.cx}" cy="${snap.origamiCenter.cy}" r="${snap.origamiCenter.outerR}" fill="none" stroke="${pal.ink}" stroke-opacity="0.09" stroke-dasharray="2 6" stroke-width="0.7" />`,
        `    <ellipse cx="${snap.origamiCenter.cx}" cy="${snap.origamiCenter.baseCy}" rx="${snap.origamiCenter.shadowRx}" ry="11" fill="${pal.ink}" fill-opacity="0.07" />`,
        ...snap.origamiFacets.map(
          (f) =>
            `    <polygon data-facet-id="${f.id}" points="${f.points}" fill="${f.fill}" fill-opacity="${f.opacity}" stroke="${f.stroke}" stroke-opacity="0.45" stroke-width="0.55" stroke-linejoin="round" />`,
        ),
      ].join("\n")
    : "";

  const waveXml = showWave
    ? [
        `    <polygon points="${snap.waveThirdPoints}" fill="${pal.secondary}" fill-opacity="0.06" stroke="${pal.secondary}" stroke-opacity="0.24" stroke-width="0.9" stroke-linejoin="round" />`,
        `    <polygon points="${snap.waveEchoPoints}" fill="${pal.primary}" fill-opacity="0.07" stroke="${pal.primary}" stroke-opacity="0.32" stroke-width="0.95" stroke-linejoin="round" />`,
        `    <polygon points="${snap.waveEnvelopePoints}" fill="${pal.primary}" fill-opacity="0.1" stroke="${pal.primary}" stroke-opacity="0.58" stroke-width="1.25" stroke-linejoin="round" />`,
        ...snap.waveRings.map(
          (r) =>
            `    <circle cx="${r.cx}" cy="${r.cy}" r="${r.r}" fill="none" stroke="${pal.primary}" stroke-opacity="${r.opacity}" stroke-width="0.85" stroke-dasharray="${r.dashArray}" stroke-dashoffset="${r.dashOffset}" />`,
        ),
        ...snap.waveBars.map(
          (b) =>
            `    <line data-wave-id="${b.id}" x1="${b.x1}" y1="${b.y1}" x2="${b.x2}" y2="${b.y2}" stroke="${b.color}" stroke-width="${b.major ? 1.3 : 0.8}" stroke-linecap="round" opacity="${b.opacity}" />`,
        ),
      ].join("\n")
    : "";

  const polyXml = showPoly
    ? [
        ...snap.polyEchoAttrs.map(
          (pts, idx) =>
            `    <polygon points="${pts}" fill="none" stroke="${pal.primary}" stroke-opacity="${0.22 - idx * 0.06}" stroke-width="0.85" stroke-linejoin="round" />`,
        ),
        ...snap.polyStringChords.map(
          (ch) =>
            `    <line x1="${ch.x1}" y1="${ch.y1}" x2="${ch.x2}" y2="${ch.y2}" stroke="${pal.primary}" stroke-opacity="0.12" stroke-width="0.6" />`,
        ),
        `    <polygon data-morph-poly="true" points="${snap.polyPointsAttr}" fill="url(#poly-fill)" stroke="${pal.primary}" stroke-width="1.65" stroke-linejoin="round" />`,
        `    <polygon points="${snap.polyInnerAttr}" fill="${pal.secondary}" fill-opacity="0.08" stroke="${pal.secondary}" stroke-opacity="0.65" stroke-width="1.05" stroke-linejoin="round" />`,
        `    <polygon points="${snap.polyCoreAttr}" fill="${pal.tertiary}" fill-opacity="0.15" stroke="${pal.tertiary}" stroke-opacity="0.6" stroke-width="0.95" stroke-linejoin="round" />`,
        ...snap.polyPoints.map(
          (p, idx) =>
            `    <circle data-vertex-id="V${idx + 1}" cx="${p.x}" cy="${p.y}" r="${idx % 4 === 0 ? 2.6 : 1.5}" fill="${idx % 4 === 0 ? pal.secondary : pal.primary}" fill-opacity="0.85" />`,
        ),
      ].join("\n")
    : "";

  const ns = "http" + "://www.w3.org/2000/svg";
  return [
    `<svg xmlns="${ns}" viewBox="0 0 ${snap.width} ${snap.height}" width="${snap.width}" height="${snap.height}">`,
    `  <defs>`,
    `    <linearGradient id="poly-fill" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${pal.primary}" stop-opacity="0.15" /><stop offset="100%" stop-color="${pal.secondary}" stop-opacity="0.06" /></linearGradient>`,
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
    `    <text x="600" y="694" text-anchor="middle" fill="${pal.ink}" font-family="system-ui, sans-serif" font-size="10" letter-spacing="2">GEOMETRICFOLD · ${mode.toUpperCase()} · ${snap.polyPoints.length}V · SEED ${seed}</text>`,
    `  </g>`,
    `</svg>`,
  ].join("\n");
}
