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
    x: 64,
    y: 632,
    label: "ORIGAMI",
    text: "Origami Cube + Acoustic Corona · 等轴铰接折纸与谐波波导，固定 viewBox 纯合成属性零回流",
  },
  {
    id: "hs2",
    x: 1020,
    y: 632,
    label: "24V MORPH",
    text: `Polygon Morph · 恒定 ${MORPH_VERTEX_COUNT} 顶点周向重采样插值（Triangle -> Square -> Hex -> Octa -> Star）`,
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

    // Clean warm architectural drafting sheet (zero noisy stripes behind SVG figures)
    const sheet = ctx.createRadialGradient(STAGE_WIDTH * 0.5, STAGE_HEIGHT * 0.45, 60, STAGE_WIDTH * 0.5, STAGE_HEIGHT * 0.48, 760);
    sheet.addColorStop(0, pal.paper);
    sheet.addColorStop(0.65, pal.bgTop);
    sheet.addColorStop(1, pal.bgBottom);
    ctx.fillStyle = sheet;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

    // Subtle matte cotton vignette halo centered over the stage focal line
    const halo = ctx.createRadialGradient(STAGE_WIDTH * 0.5, 344, 40, STAGE_WIDTH * 0.5, 344, 440);
    halo.addColorStop(0, `${pal.primary}0C`);
    halo.addColorStop(0.65, `${pal.secondary}06`);
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  }, [pal]);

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
          <span className="brand-dot" style={{ backgroundColor: pal.secondaryLight }} />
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
            Export SVG
          </button>
          <button
            type="button"
            data-testid="fullscreen-btn"
            className="ghost-btn"
            onClick={() => setZenMode((z) => !z)}
          >
            {zenMode ? "Exit Zen" : "Zen View"}
          </button>
        </div>
      </header>

      <main className="studio-main">
        <section
          className="stage-card"
          data-testid="stage-card"
          style={{
            backgroundColor: pal.bgTop,
            backgroundImage: `radial-gradient(circle at 50% 45%, ${pal.paper} 0%, ${pal.bgTop} 65%, ${pal.bgBottom} 100%)`,
          }}
        >
          {zenMode && (
            <button
              type="button"
              className="zen-exit"
              onClick={() => setZenMode(false)}
            >
              Esc · Exit Zen View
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
                <linearGradient id="poly-fill" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={pal.primary} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={pal.secondary} stopOpacity={0.12} />
                </linearGradient>
              </defs>

              <g data-layer="drafting-grid" visibility={layers["drafting-grid"] ? "visible" : "hidden"}>
                {Array.from({ length: 29 }, (_, i) => (i + 1) * 40).map((gx) => {
                  const major = gx % 160 === 0;
                  return (
                    <line
                      key={`gx-${gx}`}
                      x1={gx}
                      y1={0}
                      x2={gx}
                      y2={STAGE_HEIGHT}
                      stroke={pal.primary}
                      strokeOpacity={major ? 0.12 : 0.055}
                      strokeWidth={major ? 0.8 : 0.5}
                    />
                  );
                })}
                {Array.from({ length: 17 }, (_, i) => (i + 1) * 40).map((gy) => {
                  const major = gy % 160 === 0;
                  return (
                    <line
                      key={`gy-${gy}`}
                      x1={0}
                      y1={gy}
                      x2={STAGE_WIDTH}
                      y2={gy}
                      stroke={pal.primary}
                      strokeOpacity={major ? 0.12 : 0.055}
                      strokeWidth={major ? 0.8 : 0.5}
                    />
                  );
                })}

                {/* Clean Swiss gallery specimen frames in showcase-grid */}
                {mode === "showcase-grid" &&
                  snap.bays.map((b, idx) => (
                    <g key={b.title} data-testid={`bay-0${idx + 1}`}>
                      <rect
                        x={b.x}
                        y={b.y}
                        width={b.w}
                        height={b.h}
                        rx={12}
                        fill={pal.paper}
                        fillOpacity={0.58}
                        stroke={pal.primary}
                        strokeOpacity={0.2}
                        strokeWidth={1}
                      />
                      {/* Corner architectural datum hairlines */}
                      <path
                        d={`M ${b.x + 14} ${b.y} L ${b.x} ${b.y} L ${b.x} ${b.y + 14} M ${b.x + b.w - 14} ${b.y} L ${b.x + b.w} ${b.y} L ${b.x + b.w} ${b.y + 14}`}
                        fill="none"
                        stroke={pal.secondary}
                        strokeOpacity={0.65}
                        strokeWidth={1.5}
                      />
                      <circle
                        cx={b.cx}
                        cy={b.cy}
                        r={b.r}
                        fill="none"
                        stroke={pal.primary}
                        strokeOpacity={0.14}
                        strokeWidth={0.85}
                        strokeDasharray="3 6"
                      />
                      <text
                        x={b.cx}
                        y={b.y + b.h - 46}
                        textAnchor="middle"
                        fill={pal.ink}
                        fontFamily="monospace"
                        fontSize="10.5"
                        fontWeight="700"
                        letterSpacing="2"
                      >
                        {b.title}
                      </text>
                      <text
                        x={b.cx}
                        y={b.y + b.h - 24}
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
                      cy={snap.origamiCenter.cy}
                      r={snap.origamiCenter.outerR}
                      fill="none"
                      stroke={pal.muted}
                      strokeOpacity={0.22}
                      strokeDasharray="3 6"
                      strokeWidth={0.85}
                    />
                    <ellipse
                      cx={snap.origamiCenter.cx}
                      cy={snap.origamiCenter.baseCy}
                      rx={snap.origamiCenter.shadowRx}
                      ry={12}
                      fill={pal.ink}
                      fillOpacity={0.1}
                    />
                    {snap.origamiFacets.map((f) => (
                      <polygon
                        key={f.id}
                        data-facet-id={f.id}
                        points={f.points}
                        fill={f.fill}
                        fillOpacity={f.opacity}
                        stroke={f.stroke}
                        strokeWidth={1.15}
                        strokeLinejoin="round"
                      />
                    ))}
                  </g>
                )}

                {showWave && (
                  <g data-testid="wave-group">
                    <polygon
                      points={snap.waveEchoPoints}
                      fill="none"
                      stroke={pal.secondary}
                      strokeOpacity={0.26}
                      strokeWidth={1.0}
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={snap.waveEnvelopePoints}
                      fill={pal.primary}
                      fillOpacity={0.09}
                      stroke={pal.primary}
                      strokeOpacity={0.56}
                      strokeWidth={1.35}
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
                        strokeWidth={b.major ? 2.1 : 1.4}
                        strokeLinecap="round"
                        opacity={b.opacity}
                      />
                    ))}
                    <circle
                      cx={snap.waveCenter.cx}
                      cy={snap.waveCenter.cy}
                      r={14}
                      fill={pal.paper}
                      stroke={pal.secondary}
                      strokeWidth={1.6}
                    />
                    <circle
                      cx={snap.waveCenter.cx}
                      cy={snap.waveCenter.cy}
                      r={4}
                      fill={pal.primary}
                    />
                  </g>
                )}

                {showPoly && (
                  <g data-testid="polymorph-group">
                    <circle
                      cx={snap.polyCenter.cx}
                      cy={snap.polyCenter.cy}
                      r={snap.polyCenter.r * 1.14}
                      fill="none"
                      stroke={pal.muted}
                      strokeOpacity={0.26}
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
                        strokeOpacity={0.22}
                        strokeWidth={0.7}
                      />
                    ))}
                    <polygon
                      points={snap.polyOuterAttr}
                      fill="none"
                      stroke={pal.primary}
                      strokeOpacity={0.24}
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
                      fillOpacity={0.12}
                      stroke={pal.secondary}
                      strokeWidth={1.4}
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
                        r={idx % 4 === 0 ? 3.2 : 2.1}
                        fill={pal.paper}
                        stroke={idx % 4 === 0 ? pal.secondary : pal.primary}
                        strokeWidth={1.35}
                      />
                    ))}
                  </g>
                )}
              </g>

              <g data-layer="phase-telemetry" visibility={layers["phase-telemetry"] ? "visible" : "hidden"}>
                <text
                  x={64}
                  y={66}
                  fill={pal.ink}
                  fontFamily="Georgia, 'Times New Roman', serif"
                  fontStyle="italic"
                  fontSize="28"
                  letterSpacing="1.2"
                >
                  {modeObj.label}
                </text>
                <text
                  x={66}
                  y={88}
                  fill={pal.muted}
                  fontFamily="monospace"
                  fontSize="10"
                  letterSpacing="2.2"
                >
                  {modeObj.subtitle}
                </text>
                <g transform="translate(1088, 60)">
                  {[0, 1, 2, 3].map((dotIdx) => (
                    <circle
                      key={dotIdx}
                      cx={dotIdx * 16}
                      cy={0}
                      r={3.2}
                      fill={dotIdx <= phaseIndex ? pal.secondary : pal.primary}
                      fillOpacity={dotIdx <= phaseIndex ? 0.94 : 0.24}
                    />
                  ))}
                </g>
                <text
                  data-testid="stage-telemetry"
                  x={600}
                  y={684}
                  textAnchor="middle"
                  fill={pal.ink}
                  fillOpacity={0.62}
                  fontFamily="monospace"
                  fontSize="10"
                  fontWeight="600"
                  letterSpacing="2"
                >
                  {`GEOMETRICFOLD · ${mode.toUpperCase()} · ${snap.polyPoints.length}V · SEED ${seed}`}
                </text>
              </g>

              {HOTSPOTS.map((hs) => {
                const isActive = activeHotspot === hs.id;
                return (
                  <g
                    key={hs.id}
                    data-testid={hs.id}
                    className="hotspot-dot"
                    style={{ cursor: "pointer" }}
                    onClick={() => setActiveHotspot(hs.id)}
                  >
                    <rect
                      x={hs.x - 16}
                      y={hs.y - 14}
                      width={116}
                      height={28}
                      rx={14}
                      fill={isActive ? pal.paper : "transparent"}
                      fillOpacity={isActive ? 0.85 : 0}
                      stroke={isActive ? pal.secondary : pal.primary}
                      strokeOpacity={isActive ? 0.65 : 0.24}
                      strokeWidth={0.95}
                    />
                    <circle
                      cx={hs.x}
                      cy={hs.y}
                      r={4}
                      fill={isActive ? pal.secondary : pal.primary}
                    />
                    <text
                      x={hs.x + 14}
                      y={hs.y + 3.5}
                      fill={pal.ink}
                      fillOpacity={isActive ? 0.98 : 0.68}
                      fontFamily="monospace"
                      fontSize="9.5"
                      fontWeight={isActive ? "700" : "500"}
                      letterSpacing="1.6"
                    >
                      {hs.label}
                    </text>
                  </g>
                );
              })}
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
              <button
                type="button"
                data-testid="reduced-btn"
                className={reducedMotion ? "tool-btn active" : "tool-btn"}
                onClick={handleToggleReduced}
              >
                {`Reduced: ${reducedMotion ? "ON" : "OFF"}`}
              </button>
            </div>

            <div className="timeline-track">
              <span className="time-readout">{`${t.toFixed(2)}s`}</span>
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
              <span className="time-readout">{`${DURATION_SEC.toFixed(1)}s`}</span>
            </div>
          </div>

          <div className="dock-row controls-row">
            <div className="control-group">
              <span className="group-lbl">Mode</span>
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
            </div>

            <div className="control-group">
              <span className="group-lbl">Theme</span>
              <div className="palette-swatches" aria-label="Theme Palette">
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
            </div>

            <div className="control-group">
              <span className="group-lbl">Marks</span>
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
            </div>

            <div className="control-group">
              <span className="group-lbl">Layers</span>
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
              </div>
            </div>

            <div className="control-group">
              <span className="group-lbl">Seed</span>
              <div className="dock-cluster">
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
            </div>
          </div>

          <div className="dock-row inspector-row">
            <span className="spec-badge">SPEC</span>
            <span className="inspector-inline" data-testid="inspector-text">
              {hotspotText}
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
};
