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

export interface MoireLoop {
  id: string;
  points: string;
  color: string;
  opacity: number;
  width: number;
}

export interface GeometricFoldSnapshot {
  width: number;
  height: number;
  mode: LoaderMode;
  palette: AtelierPalette;
  origamiCenter: { cx: number; cy: number; shadowRx: number; outerR: number; baseCy: number };
  origamiFacets: OrigamiFacet[];
  waveCenter: { cx: number; cy: number; r: number };
  moireLoops: MoireLoop[];
  waveRings: Array<{ cx: number; cy: number; r: number; dashArray: number; dashOffset: number; opacity: number }>;
  polyCenter: { cx: number; cy: number; r: number };
  polyPointsAttr: string;
  polyEchoAttrs: string[];
  polyInnerAttr: string;
  polyStringChords: Array<{ x1: number; y1: number; x2: number; y2: number; heavy: boolean }>;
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
  moireLoops: MoireLoop[];
  rings: Array<{ cx: number; cy: number; r: number; dashArray: number; dashOffset: number; opacity: number }>;
} {
  // Silk Moire Interference Iris: 16 layered phase-shifted harmonic closed splines
  const phase = (t / DURATION_SEC) * Math.PI * 2 + seededPhase(seed, 5) * 0.5;
  const moireLoops: MoireLoop[] = [];
  const ringCount = 16;
  const sampleCount = 72;

  for (let k = 0; k < ringCount; k += 1) {
    const frac = k / (ringCount - 1);
    const meanR = baseRadius * (0.34 + frac * 0.64);
    const rot = phase * (k % 2 === 0 ? 1 : -0.65) + k * 0.14;
    const lobeAmp = baseRadius * (0.045 + 0.065 * Math.sin(phase + frac * Math.PI));
    const pts: string[] = [];

    for (let i = 0; i < sampleCount; i += 1) {
      const theta = (i / sampleCount) * Math.PI * 2;
      const harmonic =
        Math.sin(4 * theta + rot) * 0.62 +
        Math.cos(6 * theta - rot * 1.4 + frac * 2.2) * 0.38;
      const r = meanR + lobeAmp * harmonic;
      const px = (cx + Math.cos(theta) * r).toFixed(2);
      const py = (cy + Math.sin(theta) * r).toFixed(2);
      pts.push(`${px},${py}`);
    }

    moireLoops.push({
      id: `M${k + 1}`,
      points: pts.join(" "),
      color: k % 4 === 0 ? palette.secondary : palette.primary,
      opacity: Number((0.18 + 0.42 * Math.sin(frac * Math.PI)).toFixed(2)),
      width: k % 4 === 0 ? 1.05 : 0.75,
    });
  }

  const rings = [0, 1].map((idx) => {
    const r = Number((baseRadius * (0.24 + idx * 0.84)).toFixed(2));
    const c = Number((2 * Math.PI * r).toFixed(2));
    const frac = ((t / DURATION_SEC) * (idx === 0 ? 1.5 : -1) + idx * 0.3 + 4) % 1;
    return {
      cx,
      cy,
      r,
      dashArray: c,
      dashOffset: Number((c * (1 - frac)).toFixed(2)),
      opacity: Number((0.38 - idx * 0.16).toFixed(2)),
    };
  });

  return { moireLoops, rings };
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
    { title: "01 · KRESLING FOLD", subtitle: "Helical Bellows", x: 196, y: 540, cx: 196, cy: 344, r: 126 },
    { title: "02 · MOIRÉ IRIS", subtitle: "Silk Harmonic Field", x: 540, y: 540, cx: 540, cy: 344, r: 126 },
    { title: "03 · HYPERBOLIC MESH", subtitle: "24-Vertex String Envelope", x: 884, y: 540, cx: 884, cy: 344, r: 126 },
  ];

  const isGrid = mode === "showcase-grid";
  const origamiCenter = isGrid ? { cx: 196, cy: 336, size: 224 } : { cx: 540, cy: 350, size: 360 };
  const waveCenter = isGrid ? { cx: 540, cy: 344, r: 124 } : { cx: 540, cy: 352, r: 214 };
  const polyCenter = isGrid ? { cx: 884, cy: 344, r: 118 } : { cx: 540, cy: 352, r: 208 };

  const origamiFacets = computeOrigamiCubeFacets(origamiCenter.cx, origamiCenter.cy, origamiCenter.size, effectiveT, seed, palette);
  const wave = buildWaveSpinner(waveCenter.cx, waveCenter.cy, waveCenter.r, effectiveT, seed, palette);
  const polyPoints = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 1, 0);
  const polyInner = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 0.42, 0.25);

  const polyEchoAttrs = [0.22, 0.46].map((lag) =>
    computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, Math.max(0, effectiveT - lag), seed, 1 - lag * 0.16, -lag * 0.12)
      .map((p) => `${p.x},${p.y}`)
      .join(" "),
  );

  // Dual-harmonic Gabo string-art chords across the 24 perimeter vertices (k=7 and k=10)
  const polyStringChords: Array<{ x1: number; y1: number; x2: number; y2: number; heavy: boolean }> = [];
  for (let i = 0; i < polyPoints.length; i += 1) {
    const a = polyPoints[i];
    const b1 = polyPoints[(i + 7) % polyPoints.length];
    const b2 = polyPoints[(i + 10) % polyPoints.length];
    polyStringChords.push({ x1: a.x, y1: a.y, x2: b1.x, y2: b1.y, heavy: true });
    polyStringChords.push({ x1: a.x, y1: a.y, x2: b2.x, y2: b2.y, heavy: false });
  }

  return {
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    mode,
    palette,
    origamiCenter: {
      cx: origamiCenter.cx,
      cy: origamiCenter.cy,
      baseCy: origamiCenter.cy + origamiCenter.size * 0.56,
      shadowRx: Number((origamiCenter.size * 0.36).toFixed(2)),
      outerR: Number((origamiCenter.size * 0.62).toFixed(2)),
    },
    origamiFacets,
    waveCenter,
    moireLoops: wave.moireLoops,
    waveRings: wave.rings,
    polyCenter,
    polyPointsAttr: polyPoints.map((p) => `${p.x},${p.y}`).join(" "),
    polyEchoAttrs,
    polyInnerAttr: polyInner.map((p) => `${p.x},${p.y}`).join(" "),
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
      `    <line x1="${gx}" y1="0" x2="${gx}" y2="${snap.height}" stroke="${pal.primary}" stroke-opacity="${major ? 0.065 : 0.028}" stroke-width="${major ? 0.65 : 0.45}" />`,
    );
  }
  for (let gy = 40; gy < snap.height; gy += 40) {
    const major = gy % 160 === 0;
    gridLines.push(
      `    <line x1="0" y1="${gy}" x2="${snap.width}" y2="${gy}" stroke="${pal.primary}" stroke-opacity="${major ? 0.065 : 0.028}" stroke-width="${major ? 0.65 : 0.45}" />`,
    );
  }

  const cubeXml = showCube
    ? [
        `    <circle cx="${snap.origamiCenter.cx}" cy="${snap.origamiCenter.cy}" r="${snap.origamiCenter.outerR}" fill="none" stroke="${pal.ink}" stroke-opacity="0.08" stroke-dasharray="2 6" stroke-width="0.65" />`,
        `    <ellipse cx="${snap.origamiCenter.cx}" cy="${snap.origamiCenter.baseCy}" rx="${snap.origamiCenter.shadowRx}" ry="10" fill="${pal.ink}" fill-opacity="0.07" />`,
        ...snap.origamiFacets.map(
          (f) =>
            `    <polygon data-facet-id="${f.id}" points="${f.points}" fill="${f.fill}" fill-opacity="${f.opacity}" stroke="${f.stroke}" stroke-opacity="0.35" stroke-width="0.45" stroke-linejoin="round" />`,
        ),
      ].join("\n")
    : "";

  const waveXml = showWave
    ? [
        ...snap.moireLoops.map(
          (loop) =>
            `    <polygon data-moire-id="${loop.id}" points="${loop.points}" fill="none" stroke="${loop.color}" stroke-opacity="${loop.opacity}" stroke-width="${loop.width}" stroke-linejoin="round" />`,
        ),
        ...snap.waveRings.map(
          (r) =>
            `    <circle cx="${r.cx}" cy="${r.cy}" r="${r.r}" fill="none" stroke="${pal.primary}" stroke-opacity="${r.opacity}" stroke-width="0.85" stroke-dasharray="${r.dashArray}" stroke-dashoffset="${r.dashOffset}" />`,
        ),
      ].join("\n")
    : "";

  const polyXml = showPoly
    ? [
        ...snap.polyEchoAttrs.map(
          (pts, idx) =>
            `    <polygon points="${pts}" fill="none" stroke="${pal.primary}" stroke-opacity="${0.2 - idx * 0.07}" stroke-width="0.75" stroke-linejoin="round" />`,
        ),
        ...snap.polyStringChords.map(
          (ch) =>
            `    <line x1="${ch.x1}" y1="${ch.y1}" x2="${ch.x2}" y2="${ch.y2}" stroke="${ch.heavy ? pal.primary : pal.secondary}" stroke-opacity="${ch.heavy ? 0.16 : 0.09}" stroke-width="0.55" />`,
        ),
        `    <polygon data-morph-poly="true" points="${snap.polyPointsAttr}" fill="url(#poly-fill)" stroke="${pal.primary}" stroke-width="1.65" stroke-linejoin="round" />`,
        `    <polygon points="${snap.polyInnerAttr}" fill="${pal.secondary}" fill-opacity="0.06" stroke="${pal.secondary}" stroke-opacity="0.45" stroke-width="0.85" stroke-linejoin="round" />`,
        ...snap.polyPoints.map(
          (p, idx) =>
            `    <circle data-vertex-id="V${idx + 1}" cx="${p.x}" cy="${p.y}" r="${idx % 4 === 0 ? 2.4 : 1.35}" fill="${idx % 4 === 0 ? pal.secondary : pal.primary}" fill-opacity="0.85" />`,
        ),
      ].join("\n")
    : "";

  const ns = "http" + "://www.w3.org/2000/svg";
  return [
    `<svg xmlns="${ns}" viewBox="0 0 ${snap.width} ${snap.height}" width="${snap.width}" height="${snap.height}">`,
    `  <defs>`,
    `    <linearGradient id="poly-fill" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${pal.primary}" stop-opacity="0.11" /><stop offset="100%" stop-color="${pal.secondary}" stop-opacity="0.04" /></linearGradient>`,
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
    `    <text x="540" y="694" text-anchor="middle" fill="${pal.ink}" font-family="system-ui, sans-serif" font-size="9.5" letter-spacing="2">GEOMETRICFOLD · ${mode.toUpperCase()} · ${snap.polyPoints.length}V · SEED ${seed}</text>`,
    `  </g>`,
    `</svg>`,
  ].join("\n");
}
