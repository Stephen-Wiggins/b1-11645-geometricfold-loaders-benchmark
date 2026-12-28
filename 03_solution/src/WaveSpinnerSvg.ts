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
}

export interface GeometricFoldSnapshot {
  width: number;
  height: number;
  mode: LoaderMode;
  origamiFacets: OrigamiFacet[];
  waveBars: WaveBar[];
  waveRings: Array<{ cx: number; cy: number; r: number; dashArray: number; dashOffset: number; opacity: number }>;
  polyPointsAttr: string;
  polyPoints: Array<{ x: number; y: number }>;
  bays: Array<{ title: string; x: number; y: number; w: number; h: number; cx: number; cy: number }>;
}

export function buildWaveSpinner(
  cx: number,
  cy: number,
  baseRadius: number,
  t: number,
  seed: number,
): {
  bars: WaveBar[];
  rings: Array<{ cx: number; cy: number; r: number; dashArray: number; dashOffset: number; opacity: number }>;
} {
  const phase = (t / DURATION_SEC) * Math.PI * 2 + seededPhase(seed, 5) * 0.5;
  const bars: WaveBar[] = [];
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const amp = 0.45 + 0.55 * Math.abs(Math.sin(phase * 2 + i * 0.55));
    const rIn = baseRadius * 0.42;
    const rOut = rIn + baseRadius * 0.58 * amp;
    bars.push({
      id: `W${i + 1}`,
      x1: Number((cx + Math.cos(angle) * rIn).toFixed(2)),
      y1: Number((cy + Math.sin(angle) * rIn).toFixed(2)),
      x2: Number((cx + Math.cos(angle) * rOut).toFixed(2)),
      y2: Number((cy + Math.sin(angle) * rOut).toFixed(2)),
      opacity: Number((0.45 + 0.55 * amp).toFixed(2)),
    });
  }

  const rings = [0, 1, 2].map((idx) => {
    const r = Number((baseRadius * (0.58 + idx * 0.24)).toFixed(2));
    const c = Number((2 * Math.PI * r).toFixed(2));
    const frac = ((t / DURATION_SEC) * 2 + idx * 0.33) % 1;
    return {
      cx,
      cy,
      r,
      dashArray: c,
      dashOffset: Number((c * (1 - frac)).toFixed(2)),
      opacity: Number((0.88 - idx * 0.22).toFixed(2)),
    };
  });

  return { bars, rings };
}

export function buildGeometricSnapshot(
  mode: LoaderMode,
  t: number,
  seed: number,
  reducedMotion: boolean,
): GeometricFoldSnapshot {
  const effectiveT = reducedMotion ? 0 : t;
  const bays = [
    { title: "01 Origami Cube", x: 36, y: 84, w: 236, h: 340, cx: 154, cy: 254 },
    { title: "02 Acoustic Wave", x: 302, y: 84, w: 236, h: 340, cx: 420, cy: 254 },
    { title: "03 PolyMorph (24v)", x: 568, y: 84, w: 236, h: 340, cx: 686, cy: 254 },
  ];

  const isGrid = mode === "showcase-grid";
  const origamiCenter = isGrid ? { cx: 154, cy: 254, size: 112 } : { cx: 420, cy: 262, size: 185 };
  const waveCenter = isGrid ? { cx: 420, cy: 254, r: 78 } : { cx: 420, cy: 262, r: 138 };
  const polyCenter = isGrid ? { cx: 686, cy: 254, r: 74 } : { cx: 420, cy: 262, r: 136 };

  const origamiFacets = computeOrigamiCubeFacets(origamiCenter.cx, origamiCenter.cy, origamiCenter.size, effectiveT, seed);
  const wave = buildWaveSpinner(waveCenter.cx, waveCenter.cy, waveCenter.r, effectiveT, seed);
  const polyPoints = computePolyMorphPoints(polyCenter.cx, polyCenter.cy, polyCenter.r, effectiveT, seed);
  const polyPointsAttr = polyPoints.map((p) => `${p.x},${p.y}`).join(" ");

  return {
    width: 840,
    height: 540,
    mode,
    origamiFacets,
    waveBars: wave.bars,
    waveRings: wave.rings,
    polyPointsAttr,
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
    gridLines.push(`    <line x1="${gx}" y1="0" x2="${gx}" y2="${snap.height}" stroke="#CBD5E1" stroke-width="0.7" />`);
  }
  for (let gy = 40; gy < snap.height; gy += 40) {
    gridLines.push(`    <line x1="0" y1="${gy}" x2="${snap.width}" y2="${gy}" stroke="#CBD5E1" stroke-width="0.7" />`);
  }

  const cubeXml = showCube
    ? snap.origamiFacets
        .map(
          (f) =>
            `    <polygon data-facet-id="${f.id}" points="${f.points}" fill="${f.fill}" fill-opacity="${f.opacity}" stroke="#132A23" stroke-width="1.5" />`,
        )
        .join("\n")
    : "";

  const waveXml = showWave
    ? [
        ...snap.waveRings.map(
          (r) =>
            `    <circle cx="${r.cx}" cy="${r.cy}" r="${r.r}" fill="none" stroke="#0F766E" stroke-opacity="${r.opacity}" stroke-width="2" stroke-dasharray="${r.dashArray}" stroke-dashoffset="${r.dashOffset}" />`,
        ),
        ...snap.waveBars.map(
          (b) =>
            `    <line data-wave-id="${b.id}" x1="${b.x1}" y1="${b.y1}" x2="${b.x2}" y2="${b.y2}" stroke="#C2410C" stroke-width="3.5" stroke-linecap="round" opacity="${b.opacity}" />`,
        ),
      ].join("\n")
    : "";

  const polyXml = showPoly
    ? `    <polygon data-morph-poly="true" points="${snap.polyPointsAttr}" fill="#0F766E" fill-opacity="0.18" stroke="#C2410C" stroke-width="3" stroke-linejoin="round" />\n` +
      snap.polyPoints
        .map((p, idx) => `    <circle data-vertex-id="V${idx + 1}" cx="${p.x}" cy="${p.y}" r="3.2" fill="#132A23" />`)
        .join("\n")
    : "";

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${snap.width} ${snap.height}" width="${snap.width}" height="${snap.height}">`,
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
    `    <text x="420" y="492" text-anchor="middle" fill="#132A23" font-family="monospace" font-size="14">GeometricFold #11645 | mode=${mode} | t=${t.toFixed(1)}s | seed=${seed}</text>`,
    `  </g>`,
    `</svg>`,
  ]
    .filter(Boolean)
    .join("\n");
}
