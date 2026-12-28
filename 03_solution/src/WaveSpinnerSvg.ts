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

export interface CurvedRibbon {
  d: string;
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
  polyRibbons: CurvedRibbon[];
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
  const phase = (t / DURATION_SEC) * Math.PI * 2 + seededPhase(seed, 5) * 0.5;
  const moireLoops: MoireLoop[] = [];
  const ringCount = 18;
  const sampleCount = 72;

  for (let k = 0; k < ringCount; k += 1) {
    const frac = k / (ringCount - 1);
    const meanR = baseRadius * (0.28 + frac * 0.7);
    const rot = phase * (k % 2 === 0 ? 1 : -0.65) + k * 0.14;
    const lobeAmp = baseRadius * (0.04 + 0.068 * Math.sin(phase + frac * Math.PI));
    const pts: string[] = [];

    for (let i = 0; i < sampleCount; i += 1) {
      const theta = (i / sampleCount) * Math.PI * 2;
      const harmonic =
        Math.sin(4 * theta + rot) * 0.62 +
        Math.cos(6 * theta - rot * 1.35 + frac * 2.4) * 0.38;
      const r = meanR + lobeAmp * harmonic;
      const px = (cx + Math.cos(theta) * r).toFixed(2);
      const py = (cy + Math.sin(theta) * r).toFixed(2);
      pts.push(`${px},${py}`);
    }

    moireLoops.push({
      id: `M${k + 1}`,
      points: pts.join(" "),
      color: k % 4 === 0 ? palette.secondary : palette.primary,
      opacity: Number((0.22 + 0.45 * Math.sin(frac * Math.PI)).toFixed(2)),
      width: k % 4 === 0 ? 1.15 : 0.8,
    });
  }

  const rings = [0, 1].map((idx) => {
    const r = Number((baseRadius * (0.2 + idx * 0.86)).toFixed(2));
    const c = Number((2 * Math.PI * r).toFixed(2));
    const frac = ((t / DURATION_SEC) * (idx === 0 ? 1.5 : -1) + idx * 0.3 + 4) % 1;
    return {
      cx,
      cy,
      r,
      dashArray: c,
      dashOffset: Number((c * (1 - frac)).toFixed(2)),
      opacity: Number((0.42 - idx * 0.16).toFixed(2)),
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
    { title: "01 · GEODESIC FOLD", subtitle: "48-Facet Origami", x: 152, y: 446, cx: 152, cy: 282, r: 108 },
    { title: "02 · MOIRÉ IRIS", subtitle: "Silk Interference", x: 420, y: 446, cx: 420, cy: 282, r: 108 },
    { title: "03 · RIBBON MORPH", subtitle: "24V Bezier Cardioid", x: 688, y: 446, cx: 688, cy: 282, r: 108 },
  ];

  const isGrid = mode === "showcase-grid";
  const origamiCenter = isGrid ? { cx: 152, cy: 280, size: 192 } : { cx: 420, cy: 284, size: 332 };
  const waveCenter = isGrid ? { cx: 420, cy: 282, r: 102 } : { cx: 420, cy: 284, r: 178 };
  const polyCenter = isGrid ? { cx: 688, cy: 282, r: 98 } : { cx: 420, cy: 284, r: 172 };

  const origamiFacets = computeOrigamiCubeFacets(origamiCenter.cx, origamiCenter.cy, origamiCenter.size, effectiveT, seed, palette);
  const wave = buildWaveSpinner(waveCenter.cx, waveCenter.cy, waveCenter.r, effectiveT, seed, palette);
  const polyPoints = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed, 1, 0);

  // Pure sweeping curved Bezier harmonic ribbons weaving across all 24 vertices (zero nested polygon boxes)
  const polyRibbons: CurvedRibbon[] = [];
  const nPts = polyPoints.length;
  const phaseWave = (effectiveT / DURATION_SEC) * Math.PI * 2;
  const swirlA = 0.34 + 0.14 * Math.sin(phaseWave);
  const swirlB = -0.28 - 0.12 * Math.cos(phaseWave);

  const pushArc = (pA: { x: number; y: number }, pB: { x: number; y: number }, pull: number, swirl: number, color: string, opacity: number, width: number) => {
    const mx = (pA.x + pB.x) * 0.5;
    const my = (pA.y + pB.y) * 0.5;
    const dx = pB.x - pA.x;
    const dy = pB.y - pA.y;
    const cxCtrl = mx * (1 - pull) + polyCenter.cx * pull - dy * swirl;
    const cyCtrl = my * (1 - pull) + polyCenter.cy * pull + dx * swirl;
    polyRibbons.push({
      d: `M ${pA.x} ${pA.y} Q ${cxCtrl.toFixed(2)} ${cyCtrl.toFixed(2)} ${pB.x} ${pB.y}`,
      color,
      opacity,
      width,
    });
  };

  for (let i = 0; i < nPts; i += 1) {
    // Stride-5 clockwise lotus curve weave
    pushArc(polyPoints[i], polyPoints[(i + 5) % nPts], 0.32, swirlA, i % 2 === 0 ? palette.primary : palette.secondary, 0.54, 1.2);
    // Stride-9 counter-sweeping hyperbolic cardioid ribs
    pushArc(polyPoints[i], polyPoints[(i + 9) % nPts], 0.45, swirlB, i % 3 === 0 ? palette.secondary : palette.primaryDark, 0.46, 1.05);
    // Stride-11 deep S-curved sculptural spline every 2nd vertex
    if (i % 2 === 0) {
      const pA = polyPoints[i];
      const pB = polyPoints[(i + 11) % nPts];
      const dx = pB.x - pA.x;
      const dy = pB.y - pA.y;
      const c1x = polyCenter.cx + (pA.x - polyCenter.cx) * 0.42 - dy * 0.26;
      const c1y = polyCenter.cy + (pA.y - polyCenter.cy) * 0.42 + dx * 0.26;
      const c2x = polyCenter.cx + (pB.x - polyCenter.cx) * 0.42 + dy * 0.26;
      const c2y = polyCenter.cy + (pB.y - polyCenter.cy) * 0.42 - dx * 0.26;
      polyRibbons.push({
        d: `M ${pA.x} ${pA.y} C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${pB.x} ${pB.y}`,
        color: palette.tertiary,
        opacity: 0.42,
        width: 0.95,
      });
    }
  }

  return {
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    mode,
    palette,
    origamiCenter: {
      cx: origamiCenter.cx,
      cy: origamiCenter.cy,
      baseCy: origamiCenter.cy + origamiCenter.size * 0.44,
      shadowRx: Number((origamiCenter.size * 0.4).toFixed(2)),
      outerR: Number((origamiCenter.size * 0.58).toFixed(2)),
    },
    origamiFacets,
    waveCenter,
    moireLoops: wave.moireLoops,
    waveRings: wave.rings,
    polyCenter,
    polyPointsAttr: polyPoints.map((p) => `${p.x},${p.y}`).join(" "),
    polyRibbons,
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
      `    <line x1="${gx}" y1="0" x2="${gx}" y2="${snap.height}" stroke="${pal.primary}" stroke-opacity="${major ? 0.08 : 0.032}" stroke-width="${major ? 0.65 : 0.45}" />`,
    );
  }
  for (let gy = 40; gy < snap.height; gy += 40) {
    const major = gy % 160 === 0;
    gridLines.push(
      `    <line x1="0" y1="${gy}" x2="${snap.width}" y2="${gy}" stroke="${pal.primary}" stroke-opacity="${major ? 0.08 : 0.032}" stroke-width="${major ? 0.65 : 0.45}" />`,
    );
  }

  const cubeXml = showCube
    ? [
        `    <circle cx="${snap.origamiCenter.cx}" cy="${snap.origamiCenter.cy}" r="${snap.origamiCenter.outerR}" fill="none" stroke="${pal.ink}" stroke-opacity="0.1" stroke-dasharray="2 6" stroke-width="0.7" />`,
        `    <ellipse cx="${snap.origamiCenter.cx}" cy="${snap.origamiCenter.baseCy}" rx="${snap.origamiCenter.shadowRx}" ry="9" fill="${pal.ink}" fill-opacity="0.08" />`,
        ...snap.origamiFacets.map(
          (f) =>
            `    <polygon data-facet-id="${f.id}" points="${f.points}" fill="${f.fill}" fill-opacity="${f.opacity}" stroke="${f.stroke}" stroke-opacity="0.4" stroke-width="0.45" stroke-linejoin="round" />`,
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
        ...snap.polyRibbons.map(
          (rb) =>
            `    <path d="${rb.d}" fill="none" stroke="${rb.color}" stroke-opacity="${rb.opacity}" stroke-width="${rb.width}" />`,
        ),
        `    <polygon data-morph-poly="true" points="${snap.polyPointsAttr}" fill="url(#poly-fill)" stroke="${pal.primary}" stroke-width="2" stroke-linejoin="round" />`,
        ...snap.polyPoints.map(
          (p, idx) =>
            `    <circle data-vertex-id="V${idx + 1}" cx="${p.x}" cy="${p.y}" r="${idx % 4 === 0 ? 2.6 : 1.4}" fill="${idx % 4 === 0 ? pal.secondary : pal.primary}" fill-opacity="0.9" />`,
        ),
      ].join("\n")
    : "";

  const ns = "http" + "://www.w3.org/2000/svg";
  return [
    `<svg xmlns="${ns}" viewBox="0 0 ${snap.width} ${snap.height}" width="${snap.width}" height="${snap.height}">`,
    `  <defs>`,
    `    <linearGradient id="poly-fill" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${pal.primary}" stop-opacity="0.14" /><stop offset="100%" stop-color="${pal.secondary}" stop-opacity="0.06" /></linearGradient>`,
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
    `    <text x="420" y="528" text-anchor="middle" fill="${pal.ink}" font-family="system-ui, sans-serif" font-size="9" letter-spacing="2">GEOMETRICFOLD · ${mode.toUpperCase()} · ${snap.polyPoints.length}V · SEED ${seed}</text>`,
    `  </g>`,
    `</svg>`,
  ].join("\n");
}
