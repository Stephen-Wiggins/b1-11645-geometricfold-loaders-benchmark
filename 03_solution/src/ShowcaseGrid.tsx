import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ATELIER_PALETTES,
  AtelierPaletteId,
  BOOKMARKS,
  DURATION_SEC,
  LoaderMode,
  MODES,
  MORPH_VERTEX_COUNT,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  clampTime,
  seededPhase,
} from "./PolyMorphLoader";
import {
  LayerKey,
  buildGeometricSnapshot,
  serializeGeometricSvg,
} from "./WaveSpinnerSvg";

declare global {
  interface Window {
    __LOADER_DEBUG__?: {
      getState: () => {
        mode: LoaderMode;
        palette: AtelierPaletteId;
        t: number;
        seed: number;
        speed: number;
        playing: boolean;
        reducedMotion: boolean;
        vertexCount: number;
        layers: Record<LayerKey, boolean>;
      };
      seekMs: (ms: number) => void;
    };
  }
}

const LAYER_META: Array<{ id: LayerKey; label: string }> = [
  { id: "drafting-grid", label: "Grid" },
  { id: "loader-geometry", label: "Sculptures" },
  { id: "phase-telemetry", label: "Legends" },
];

const HOTSPOTS = [
  {
    id: "hs1",
    x: 56,
    y: 632,
    label: "ORIGAMI",
    text: "Origami Cube + Acoustic Corona · 固定 viewBox 纯合成属性驱动，零布局回流",
  },
  {
    id: "hs2",
    x: 1068,
    y: 632,
    label: "24V MORPH",
    text: `Polygon Morph · 恒定 ${MORPH_VERTEX_COUNT} 顶点周向重采样插值（Triangle→Square→Hex→Oct→Star）`,
  },
] as const;

export const ShowcaseGrid: React.FC = () => {
  const initialReduced =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;
  const [mode, setMode] = useState<LoaderMode>("showcase-grid");
  const [paletteId, setPaletteId] = useState<AtelierPaletteId>("tideline");
  const [seed, setSeed] = useState<number>(203445);
  const [t, setT] = useState<number>(2.0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(initialReduced);
  const [playing, setPlaying] = useState<boolean>(!initialReduced);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [zenMode, setZenMode] = useState<boolean>(false);
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({
    "drafting-grid": true,
    "loader-geometry": true,
    "phase-telemetry": true,
  });
  const [activeHotspot, setActiveHotspot] = useState<string>(HOTSPOTS[0].id);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeObj = useMemo(() => MODES.find((m) => m.id === mode) ?? MODES[0], [mode]);
  const snap = useMemo(
    () => buildGeometricSnapshot(mode, t, seed, reducedMotion, paletteId),
    [mode, t, seed, reducedMotion, paletteId],
  );
  const pal = snap.palette;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && zenMode) setZenMode(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zenMode]);

  useEffect(() => {
    if (!playing || reducedMotion) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)) * speed;
      last = now;
      if (dt > 0) {
        setT((prev) => {
          const next = prev + dt;
          return Number((next > DURATION_SEC ? next - DURATION_SEC : next).toFixed(4));
        });
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [playing, speed, reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const effectiveT = reducedMotion ? 0 : t;
    const sky = ctx.createLinearGradient(0, 0, 0, STAGE_HEIGHT);
    sky.addColorStop(0, pal.bgTop);
    sky.addColorStop(1, pal.bgBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

    // Subtle luminous center aperture halo (Tidelines sun atmosphere)
    const sunGrad = ctx.createRadialGradient(600, 310, 28, 600, 310, 520);
    sunGrad.addColorStop(0, `${pal.secondary}26`);
    sunGrad.addColorStop(0.42, `${pal.primary}14`);
    sunGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

    // Delicate wind drift hairlines in upper atmosphere
    for (let i = 0; i < 42; i += 1) {
      const u1 = seededPhase(seed + 13, i);
      const u2 = seededPhase(seed + 29, i);
      const sx = u1 * STAGE_WIDTH + Math.sin(effectiveT * 0.45 + i) * 28;
      const sy = 34 + u2 * 330;
      const sw = 32 + u1 * 130;
      const lg = ctx.createLinearGradient(sx - sw, 0, sx + sw, 0);
      lg.addColorStop(0, "rgba(255,255,255,0)");
      lg.addColorStop(0.5, `${pal.primary}1A`);
      lg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = lg;
      ctx.fillRect(sx - sw, sy, sw * 2, 1);
    }

    // 14-row perspective Tidelines bathymetric wave ridges across bottom horizon
    for (let layer = 0; layer < 14; layer += 1) {
      const depthFrac = layer / 13;
      const baseY = 516 + layer * 16.5;
      ctx.beginPath();
      ctx.moveTo(0, STAGE_HEIGHT);
      const pts: Array<[number, number]> = [];
      for (let x = 0; x <= STAGE_WIDTH; x += 18) {
        const y =
          baseY +
          Math.sin(x * 0.0065 + effectiveT * 0.65 + layer * 0.46) * (10 + depthFrac * 10) +
          Math.cos(x * 0.015 - effectiveT * 0.35 + layer * 0.25) * 5;
        pts.push([x, y]);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(STAGE_WIDTH, STAGE_HEIGHT);
      ctx.closePath();
      ctx.fillStyle = pal.primary;
      ctx.globalAlpha = 0.024 + depthFrac * 0.055;
      ctx.fill();

      ctx.beginPath();
      pts.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = layer % 3 === 0 ? "#FFFFFF" : pal.waveStroke;
      ctx.globalAlpha = layer % 3 === 0 ? 0.55 : 0.22;
      ctx.lineWidth = layer % 3 === 0 ? 1.15 : 0.65;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, [t, seed, reducedMotion, pal]);

  useEffect(() => {
    window.__LOADER_DEBUG__ = {
      getState: () => ({
        mode,
        palette: paletteId,
        t,
        seed,
        speed,
        playing,
        reducedMotion,
        vertexCount: snap.polyPoints.length,
        layers,
      }),
      seekMs: (ms: number) => {
        setPlaying(false);
        setT(clampTime(ms / 1000));
      },
    };
  }, [mode, paletteId, t, seed, speed, playing, reducedMotion, snap.polyPoints.length, layers]);

  const activeLayerCount = Object.values(layers).filter(Boolean).length;
  const hotspotText = HOTSPOTS.find((h) => h.id === activeHotspot)?.text ?? HOTSPOTS[0].text;
  const showCube = mode === "showcase-grid" || mode === "origami-cube";
  const showWave = mode === "showcase-grid" || mode === "pulse-wave";
  const showPoly = mode === "showcase-grid" || mode === "poly-morph";
  const phaseIndex = t < 2.0 ? 0 : t < 4.0 ? 1 : t < 6.0 ? 2 : 3;

  const handleToggleLayer = (key: LayerKey) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleReduced = () => {
    setReducedMotion((prev) => {
      const next = !prev;
      if (next) setPlaying(false);
      return next;
    });
  };

  const handleExportSvg = () => {
    const xml = serializeGeometricSvg(mode, t, seed, reducedMotion, layers, paletteId);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `geometricfold-11645-${mode}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={zenMode ? "app-shell zen-mode" : "app-shell"}>
      <header className="hdr" data-testid="hdr">
        <div className="hdr-brand">
          <span className="brand-dot" style={{ backgroundColor: pal.secondary }} />
          <span className="brand-title">GeometricFold</span>
          <span className="brand-tag">ATELIER</span>
        </div>

        <div className="hdr-hud">
          <span data-testid="hud-time">{`t=${t.toFixed(1)}s / ${DURATION_SEC.toFixed(1)}s`}</span>
          <span data-testid="hud-layers">{`Layers: ${activeLayerCount} / 3`}</span>
          <span data-testid="hud-phase">{`Phase: ${modeObj.phaseLabel(t)}`}</span>
        </div>

        <div className="hdr-actions">
          <button
            type="button"
            data-testid="export-svg-btn"
            className="ghost-btn"
            onClick={handleExportSvg}
          >
            导出 SVG
          </button>
          <button
            type="button"
            data-testid="fullscreen-btn"
            className="ghost-btn"
            onClick={() => setZenMode((z) => !z)}
          >
            {zenMode ? "退出全屏" : "全屏"}
          </button>
        </div>
      </header>

      <main className="studio-main">
        <section
          className="stage-card"
          data-testid="stage-card"
          style={{
            backgroundColor: pal.bgTop,
            backgroundImage: `linear-gradient(180deg, ${pal.bgTop} 0%, ${pal.bgBottom} 100%)`,
          }}
        >
          {zenMode && (
            <button
              type="button"
              className="zen-exit"
              onClick={() => setZenMode(false)}
            >
              Esc · 返回工坊
            </button>
          )}
          <div className="stage-wrap">
            <canvas
              ref={canvasRef}
              width={STAGE_WIDTH}
              height={STAGE_HEIGHT}
              className="backdrop-canvas"
              aria-hidden="true"
            />
            <svg
              data-testid="main-svg"
              viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
              preserveAspectRatio="xMidYMid meet"
              className="main-svg"
              role="img"
              aria-label="GeometricFold Non-Blocking SVG Loaders"
            >
              <defs>
                <linearGradient id="cube-teal" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={pal.primary} />
                  <stop offset="100%" stopColor={pal.ink} />
                </linearGradient>
                <linearGradient id="cube-terra" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={pal.secondary} />
                  <stop offset="100%" stopColor={pal.tertiary} />
                </linearGradient>
                <linearGradient id="cube-pine" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={pal.primary} />
                  <stop offset="100%" stopColor={pal.ink} />
                </linearGradient>
                <linearGradient id="cube-brass" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={pal.tertiary} />
                  <stop offset="100%" stopColor={pal.secondary} />
                </linearGradient>
                <linearGradient id="poly-fill" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={pal.primary} stopOpacity={0.2} />
                  <stop offset="100%" stopColor={pal.secondary} stopOpacity={0.12} />
                </linearGradient>
              </defs>

              <g data-layer="drafting-grid" visibility={layers["drafting-grid"] ? "visible" : "hidden"}>
                {Array.from({ length: 29 }, (_, i) => (i + 1) * 40).map((gx) => (
                  <line
                    key={`gx-${gx}`}
                    x1={gx}
                    y1={0}
                    x2={gx}
                    y2={STAGE_HEIGHT}
                    stroke={pal.primary}
                    strokeOpacity={0.075}
                    strokeWidth={0.55}
                  />
                ))}
                {Array.from({ length: 17 }, (_, i) => (i + 1) * 40).map((gy) => (
                  <line
                    key={`gy-${gy}`}
                    x1={0}
                    y1={gy}
                    x2={STAGE_WIDTH}
                    y2={gy}
                    stroke={pal.primary}
                    strokeOpacity={0.075}
                    strokeWidth={0.55}
                  />
                ))}
                {/* Open, unboxed Bauhaus triptych datum rings (zero SaaS cards) */}
                {mode === "showcase-grid" &&
                  snap.bays.map((b, idx) => (
                    <g key={b.title} data-testid={`bay-0${idx + 1}`}>
                      <circle
                        cx={b.cx}
                        cy={b.cy}
                        r={b.r}
                        fill={pal.bgTop}
                        fillOpacity={0.24}
                        stroke={pal.primary}
                        strokeOpacity={0.2}
                        strokeWidth={0.9}
                        strokeDasharray="4 6"
                      />
                      <circle
                        cx={b.cx}
                        cy={b.cy}
                        r={b.r + 14}
                        fill="none"
                        stroke={pal.primary}
                        strokeOpacity={0.12}
                        strokeWidth={0.7}
                      />
                      <text
                        x={b.cx}
                        y={558}
                        textAnchor="middle"
                        fill={pal.ink}
                        fontFamily="monospace"
                        fontSize="10.5"
                        fontWeight="700"
                        letterSpacing="2.2"
                      >
                        {b.title}
                      </text>
                      <text
                        x={b.cx}
                        y={576}
                        textAnchor="middle"
                        fill={pal.muted}
                        fontFamily="Georgia, serif"
                        fontStyle="italic"
                        fontSize="11.5"
                      >
                        {b.subtitle}
                      </text>
                    </g>
                  ))}
              </g>

              <g data-layer="loader-geometry" visibility={layers["loader-geometry"] ? "visible" : "hidden"}>
                {showCube && (
                  <g data-testid="origami-group">
                    <circle
                      cx={snap.origamiCenter.cx}
                      cy={snap.origamiCenter.cy - 102}
                      r={snap.origamiCenter.outerR}
                      fill="none"
                      stroke={pal.muted}
                      strokeOpacity={0.35}
                      strokeDasharray="3 6"
                      strokeWidth={0.8}
                    />
                    <ellipse
                      cx={snap.origamiCenter.cx}
                      cy={snap.origamiCenter.cy}
                      rx={snap.origamiCenter.shadowRx}
                      ry={14}
                      fill={pal.ink}
                      fillOpacity={0.12}
                    />
                    {snap.origamiFacets.map((f) => (
                      <polygon
                        key={f.id}
                        data-facet-id={f.id}
                        points={f.points}
                        fill={f.fill}
                        fillOpacity={f.opacity}
                        stroke={f.stroke}
                        strokeWidth={1.1}
                        strokeLinejoin="round"
                      />
                    ))}
                  </g>
                )}

                {showWave && (
                  <g data-testid="wave-group">
                    {snap.waveRibbons.map((r, idx) => (
                      <path
                        key={`rb-${idx}`}
                        d={r.d}
                        fill="none"
                        stroke={r.color}
                        strokeOpacity={r.opacity}
                        strokeWidth={r.width}
                      />
                    ))}
                    <polygon
                      points={snap.waveEnvelopePoints}
                      fill={pal.primary}
                      fillOpacity={0.07}
                      stroke={pal.primary}
                      strokeOpacity={0.42}
                      strokeWidth={1.1}
                      strokeLinejoin="round"
                    />
                    {snap.waveRings.map((r, idx) => (
                      <circle
                        key={`wr-${idx}`}
                        cx={r.cx}
                        cy={r.cy}
                        r={r.r}
                        fill="none"
                        stroke={pal.primary}
                        strokeOpacity={r.opacity}
                        strokeWidth={1.1}
                        strokeDasharray={r.dashArray}
                        strokeDashoffset={r.dashOffset}
                      />
                    ))}
                    {snap.waveBars.map((b) => (
                      <line
                        key={b.id}
                        data-wave-id={b.id}
                        x1={b.x1}
                        y1={b.y1}
                        x2={b.x2}
                        y2={b.y2}
                        stroke={b.color}
                        strokeWidth={1.8}
                        strokeLinecap="round"
                        opacity={b.opacity}
                      />
                    ))}
                    <circle
                      cx={snap.waveCenter.cx}
                      cy={snap.waveCenter.cy}
                      r={14}
                      fill={pal.bgTop}
                      fillOpacity={0.85}
                      stroke={pal.secondary}
                      strokeWidth={1.5}
                    />
                  </g>
                )}

                {showPoly && (
                  <g data-testid="polymorph-group">
                    <circle
                      cx={snap.polyCenter.cx}
                      cy={snap.polyCenter.cy}
                      r={snap.polyCenter.r * 1.18}
                      fill="none"
                      stroke={pal.muted}
                      strokeOpacity={0.35}
                      strokeDasharray="3 5"
                      strokeWidth={0.8}
                    />
                    {snap.polyStringChords.map((ch, idx) => (
                      <line
                        key={`ch-${idx}`}
                        x1={ch.x1}
                        y1={ch.y1}
                        x2={ch.x2}
                        y2={ch.y2}
                        stroke={pal.primary}
                        strokeOpacity={0.32}
                        strokeWidth={0.75}
                      />
                    ))}
                    <polygon
                      points={snap.polyOuterAttr}
                      fill="none"
                      stroke={pal.primary}
                      strokeOpacity={0.28}
                      strokeDasharray="4 4"
                      strokeWidth={1.0}
                    />
                    <polygon
                      data-testid="morph-poly"
                      data-morph-poly="true"
                      points={snap.polyPointsAttr}
                      fill="url(#poly-fill)"
                      stroke={pal.primary}
                      strokeWidth={2}
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={snap.polyInnerAttr}
                      fill={pal.secondary}
                      fillOpacity={0.14}
                      stroke={pal.secondary}
                      strokeWidth={1.5}
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={snap.polyCoreAttr}
                      fill={pal.tertiary}
                      fillOpacity={0.2}
                      stroke={pal.tertiary}
                      strokeWidth={1.2}
                      strokeLinejoin="round"
                    />
                    {snap.polyPoints.map((p, idx) => (
                      <circle
                        key={`v-${idx}`}
                        data-vertex-id={`V${idx + 1}`}
                        cx={p.x}
                        cy={p.y}
                        r={2.2}
                        fill={pal.bgTop}
                        stroke={pal.secondary}
                        strokeWidth={1.3}
                      />
                    ))}
                  </g>
                )}
              </g>

              <g data-layer="phase-telemetry" visibility={layers["phase-telemetry"] ? "visible" : "hidden"}>
                {/* Editorial Tidelines-style artwork legend */}
                <text
                  x={54}
                  y={70}
                  fill={pal.ink}
                  fontFamily="Georgia, 'Times New Roman', serif"
                  fontStyle="italic"
                  fontSize="30"
                  letterSpacing="1.6"
                >
                  Tideline Fold
                </text>
                <text
                  x={56}
                  y={94}
                  fill={pal.muted}
                  fontFamily="monospace"
                  fontSize="10.5"
                  letterSpacing="2.4"
                >
                  {modeObj.subtitle}
                </text>
                <g transform="translate(1078, 64)">
                  {[0, 1, 2, 3].map((dotIdx) => (
                    <circle
                      key={dotIdx}
                      cx={dotIdx * 16}
                      cy={0}
                      r={3}
                      fill={dotIdx <= phaseIndex ? pal.secondary : pal.primary}
                      fillOpacity={dotIdx <= phaseIndex ? 0.92 : 0.25}
                    />
                  ))}
                </g>
                <text
                  data-testid="stage-telemetry"
                  x={600}
                  y={672}
                  textAnchor="middle"
                  fill={pal.ink}
                  fillOpacity={0.68}
                  fontFamily="monospace"
                  fontSize="10.5"
                  fontWeight="600"
                  letterSpacing="2"
                >
                  {`GEOMETRICFOLD · ${mode.toUpperCase()} · ${snap.polyPoints.length}V · SEED ${seed}`}
                </text>
              </g>

              {HOTSPOTS.map((hs) => (
                <g
                  key={hs.id}
                  data-testid={hs.id}
                  className="hotspot-dot"
                  style={{ cursor: "pointer" }}
                  onClick={() => setActiveHotspot(hs.id)}
                >
                  <rect
                    x={hs.x - 14}
                    y={hs.y - 14}
                    width={106}
                    height={28}
                    rx={14}
                    fill="transparent"
                  />
                  <circle
                    cx={hs.x}
                    cy={hs.y}
                    r={10}
                    fill="none"
                    stroke={activeHotspot === hs.id ? pal.secondary : pal.primary}
                    strokeOpacity={activeHotspot === hs.id ? 0.9 : 0.4}
                    strokeWidth={1}
                  />
                  <circle
                    cx={hs.x}
                    cy={hs.y}
                    r={3}
                    fill={activeHotspot === hs.id ? pal.secondary : pal.primary}
                  />
                  <text
                    x={hs.x + 15}
                    y={hs.y + 3.5}
                    fill={pal.ink}
                    fillOpacity={activeHotspot === hs.id ? 0.95 : 0.58}
                    fontFamily="monospace"
                    fontSize="9.5"
                    letterSpacing="1.6"
                  >
                    {hs.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </section>

        <footer className="studio-dock">
          <div className="dock-row">
            <div className="dock-cluster">
              <button
                type="button"
                data-testid="play-btn"
                className="play-circle"
                disabled={reducedMotion}
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? "Pause" : "Play"}
              </button>
              <button
                type="button"
                data-testid="reset-btn"
                className="tool-btn"
                onClick={() => {
                  setPlaying(false);
                  setT(0.0);
                }}
              >
                Reset
              </button>
              <button
                type="button"
                data-testid="speed-btn"
                className="tool-btn"
                onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
              >
                {`Speed: ${speed}x`}
              </button>
            </div>

            <div className="timeline-track">
              <span className="time-readout">{`00:0${t.toFixed(2)}`}</span>
              <input
                data-testid="time-slider"
                className="scrubber"
                type="range"
                min={0}
                max={DURATION_SEC}
                step={0.1}
                value={t}
                onChange={(e) => {
                  setPlaying(false);
                  setT(clampTime(Number(e.target.value)));
                }}
              />
              <span className="time-readout">{`00:0${DURATION_SEC.toFixed(2)}`}</span>
            </div>

            <div className="dock-cluster">
              <button
                type="button"
                data-testid="reduced-btn"
                className={reducedMotion ? "tool-btn active" : "tool-btn"}
                onClick={handleToggleReduced}
              >
                {`Reduced: ${reducedMotion ? "ON" : "OFF"}`}
              </button>
            </div>
          </div>

          <div className="dock-row secondary-row">
            <div className="preset-tabs">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`mode-${m.id}`}
                  className={mode === m.id ? "seg-tab active" : "seg-tab"}
                  onClick={() => setMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="palette-swatches" aria-label="配色">
              {ATELIER_PALETTES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  className={paletteId === item.id ? "swatch active" : "swatch"}
                  style={{ backgroundColor: item.swatch }}
                  onClick={() => setPaletteId(item.id)}
                />
              ))}
            </div>

            <div className="btn-grid">
              {BOOKMARKS.map((bm) => (
                <button
                  key={bm.id}
                  type="button"
                  data-testid={bm.id}
                  className="mini-chip"
                  onClick={() => {
                    setPlaying(false);
                    setT(bm.t);
                  }}
                >
                  {bm.label}
                </button>
              ))}
            </div>

            <div className="dock-cluster">
              {LAYER_META.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  data-testid={`layer-${l.id}`}
                  className={layers[l.id] ? "dot-toggle active" : "dot-toggle"}
                  onClick={() => handleToggleLayer(l.id)}
                >
                  <span className="dot" />
                  {l.label}
                </button>
              ))}
              {[203445, 314, 512].map((s) => (
                <button
                  key={s}
                  type="button"
                  data-testid={`seed-${s}`}
                  className={seed === s ? "mini-chip active" : "mini-chip"}
                  onClick={() => setSeed(s)}
                >
                  {`#${s}`}
                </button>
              ))}
            </div>

            <span className="inspector-inline" data-testid="inspector-text">
              {hotspotText}
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
};
