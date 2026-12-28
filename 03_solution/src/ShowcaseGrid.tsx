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
    y: 636,
    label: "A · ORIGAMI + CORONA",
    text: "Origami Cube + Acoustic Corona · 8-fold 棱镜光影折纸与 Chladni 谐波干涉场（零布局回流）",
  },
  {
    id: "hs2",
    x: 1004,
    y: 636,
    label: "B · 24V POLYMORPH",
    text: `Polygon Morph · 恒定 ${MORPH_VERTEX_COUNT} 顶点残影重采样形变（Triangle -> Square -> Hex -> Octa -> Star）`,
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

    // Serene warm gallery alabaster cotton gradient (subtle edge vignette only)
    const sheet = ctx.createRadialGradient(STAGE_WIDTH * 0.5, STAGE_HEIGHT * 0.44, 80, STAGE_WIDTH * 0.5, STAGE_HEIGHT * 0.48, 780);
    sheet.addColorStop(0, pal.paper);
    sheet.addColorStop(0.68, pal.bgTop);
    sheet.addColorStop(1, pal.bgBottom);
    ctx.fillStyle = sheet;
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
          <span className="brand-sep">/</span>
          <span className="brand-tag">Specimen 02634</span>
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
            {zenMode ? "Exit" : "Fullscreen"}
          </button>
        </div>
      </header>

      <main className="studio-main">
        <section
          className="stage-card"
          data-testid="stage-card"
          style={{
            backgroundColor: pal.bgTop,
            backgroundImage: `radial-gradient(circle at 50% 44%, ${pal.paper} 0%, ${pal.bgTop} 68%, ${pal.bgBottom} 100%)`,
          }}
        >
          {zenMode && (
            <button
              type="button"
              className="zen-exit"
              onClick={() => setZenMode(false)}
            >
              Esc · Exit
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
                  <stop offset="0%" stopColor={pal.primary} stopOpacity={0.14} />
                  <stop offset="100%" stopColor={pal.secondary} stopOpacity={0.05} />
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
                      strokeOpacity={major ? 0.075 : 0.03}
                      strokeWidth={major ? 0.7 : 0.45}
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
                      strokeOpacity={major ? 0.075 : 0.03}
                      strokeWidth={major ? 0.7 : 0.45}
                    />
                  );
                })}

                {/* Open architectural gallery pedestals (zero boxed cards) */}
                {mode === "showcase-grid" && (
                  <>
                    <line x1={410} y1={164} x2={410} y2={548} stroke={pal.ink} strokeOpacity={0.09} strokeWidth={0.75} strokeDasharray="3 6" />
                    <line x1={790} y1={164} x2={790} y2={548} stroke={pal.ink} strokeOpacity={0.09} strokeWidth={0.75} strokeDasharray="3 6" />
                    {snap.bays.map((b, idx) => (
                      <g key={b.title} data-testid={`bay-0${idx + 1}`}>
                        <circle
                          cx={b.cx}
                          cy={b.cy}
                          r={b.r}
                          fill="none"
                          stroke={pal.primary}
                          strokeOpacity={0.11}
                          strokeWidth={0.75}
                          strokeDasharray="2 7"
                        />
                        <text
                          x={b.x}
                          y={b.y}
                          textAnchor="middle"
                          fill={pal.ink}
                          fillOpacity={0.86}
                          fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
                          fontSize="10.5"
                          fontWeight="600"
                          letterSpacing="2"
                        >
                          {b.title}
                        </text>
                        <text
                          x={b.x}
                          y={b.y + 20}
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
                  </>
                )}
              </g>

              <g data-layer="loader-geometry" visibility={layers["loader-geometry"] ? "visible" : "hidden"}>
                {showCube && (
                  <g data-testid="origami-group">
                    <circle
                      cx={snap.origamiCenter.cx}
                      cy={snap.origamiCenter.cy}
                      r={snap.origamiCenter.outerR}
                      fill="none"
                      stroke={pal.ink}
                      strokeOpacity={0.08}
                      strokeDasharray="2 6"
                      strokeWidth={0.7}
                    />
                    <ellipse
                      cx={snap.origamiCenter.cx}
                      cy={snap.origamiCenter.baseCy}
                      rx={snap.origamiCenter.shadowRx}
                      ry={10}
                      fill={pal.ink}
                      fillOpacity={0.065}
                    />
                    {snap.origamiFacets.map((f) => (
                      <polygon
                        key={f.id}
                        data-facet-id={f.id}
                        points={f.points}
                        fill={f.fill}
                        fillOpacity={f.opacity}
                        stroke={f.stroke}
                        strokeOpacity={0.45}
                        strokeWidth={0.55}
                        strokeLinejoin="round"
                      />
                    ))}
                  </g>
                )}

                {showWave && (
                  <g data-testid="wave-group">
                    <polygon
                      points={snap.waveThirdPoints}
                      fill={pal.secondary}
                      fillOpacity={0.055}
                      stroke={pal.secondary}
                      strokeOpacity={0.22}
                      strokeWidth={0.9}
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={snap.waveEchoPoints}
                      fill={pal.primary}
                      fillOpacity={0.065}
                      stroke={pal.primary}
                      strokeOpacity={0.32}
                      strokeWidth={0.95}
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={snap.waveEnvelopePoints}
                      fill={pal.primary}
                      fillOpacity={0.1}
                      stroke={pal.primary}
                      strokeOpacity={0.58}
                      strokeWidth={1.25}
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
                        strokeWidth={0.85}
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
                        strokeWidth={b.major ? 1.3 : 0.8}
                        strokeLinecap="round"
                        opacity={b.opacity}
                      />
                    ))}
                    <circle
                      cx={snap.waveCenter.cx}
                      cy={snap.waveCenter.cy}
                      r={12}
                      fill={pal.paper}
                      stroke={pal.secondary}
                      strokeOpacity={0.65}
                      strokeWidth={1.1}
                    />
                    <circle cx={snap.waveCenter.cx} cy={snap.waveCenter.cy} r={3} fill={pal.primary} />
                  </g>
                )}

                {showPoly && (
                  <g data-testid="polymorph-group">
                    {snap.polyEchoAttrs.map((pts, idx) => (
                      <polygon
                        key={`echo-${idx}`}
                        points={pts}
                        fill="none"
                        stroke={pal.primary}
                        strokeOpacity={0.22 - idx * 0.06}
                        strokeWidth={0.85}
                        strokeLinejoin="round"
                      />
                    ))}
                    {snap.polyStringChords.map((ch, idx) => (
                      <line
                        key={`ch-${idx}`}
                        x1={ch.x1}
                        y1={ch.y1}
                        x2={ch.x2}
                        y2={ch.y2}
                        stroke={pal.primary}
                        strokeOpacity={0.12}
                        strokeWidth={0.6}
                      />
                    ))}
                    <polygon
                      data-testid="morph-poly"
                      data-morph-poly="true"
                      points={snap.polyPointsAttr}
                      fill="url(#poly-fill)"
                      stroke={pal.primary}
                      strokeWidth={1.65}
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={snap.polyInnerAttr}
                      fill={pal.secondary}
                      fillOpacity={0.08}
                      stroke={pal.secondary}
                      strokeOpacity={0.65}
                      strokeWidth={1.05}
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={snap.polyCoreAttr}
                      fill={pal.tertiary}
                      fillOpacity={0.14}
                      stroke={pal.tertiary}
                      strokeOpacity={0.58}
                      strokeWidth={0.95}
                      strokeLinejoin="round"
                    />
                    {snap.polyPoints.map((p, idx) => (
                      <circle
                        key={`v-${idx}`}
                        data-vertex-id={`V${idx + 1}`}
                        cx={p.x}
                        cy={p.y}
                        r={idx % 4 === 0 ? 2.6 : 1.5}
                        fill={idx % 4 === 0 ? pal.secondary : pal.primary}
                        fillOpacity={0.85}
                      />
                    ))}
                  </g>
                )}
              </g>

              <g data-layer="phase-telemetry" visibility={layers["phase-telemetry"] ? "visible" : "hidden"}>
                <text
                  x={64}
                  y={64}
                  fill={pal.ink}
                  fontFamily="Georgia, 'Times New Roman', serif"
                  fontStyle="italic"
                  fontSize="28"
                  letterSpacing="0.8"
                >
                  {modeObj.label}
                </text>
                <text
                  x={66}
                  y={86}
                  fill={pal.muted}
                  fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
                  fontSize="10"
                  letterSpacing="2.2"
                >
                  {modeObj.subtitle}
                </text>
                <g transform="translate(1092, 58)">
                  {[0, 1, 2, 3].map((dotIdx) => (
                    <circle
                      key={dotIdx}
                      cx={dotIdx * 15}
                      cy={0}
                      r={2.8}
                      fill={dotIdx <= phaseIndex ? pal.secondary : pal.primary}
                      fillOpacity={dotIdx <= phaseIndex ? 0.9 : 0.2}
                    />
                  ))}
                </g>
                <text
                  data-testid="stage-telemetry"
                  x={600}
                  y={688}
                  textAnchor="middle"
                  fill={pal.ink}
                  fillOpacity={0.44}
                  fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
                  fontSize="9.5"
                  fontWeight="500"
                  letterSpacing="2.2"
                >
                  {`GEOMETRICFOLD  ·  ${mode.toUpperCase()}  ·  ${snap.polyPoints.length}V  ·  SEED ${seed}`}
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
                    <rect x={hs.x - 10} y={hs.y - 12} width={152} height={24} fill="transparent" />
                    <line x1={hs.x - 5} y1={hs.y} x2={hs.x + 5} y2={hs.y} stroke={isActive ? pal.secondary : pal.ink} strokeOpacity={isActive ? 0.9 : 0.35} strokeWidth={1} />
                    <line x1={hs.x} y1={hs.y - 5} x2={hs.x} y2={hs.y + 5} stroke={isActive ? pal.secondary : pal.ink} strokeOpacity={isActive ? 0.9 : 0.35} strokeWidth={1} />
                    <text
                      x={hs.x + 12}
                      y={hs.y + 3.5}
                      fill={pal.ink}
                      fillOpacity={isActive ? 0.92 : 0.45}
                      fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
                      fontSize="9.5"
                      fontWeight={isActive ? "600" : "400"}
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
          <div className="dock-bar main-bar">
            <div className="transport-cluster">
              <button
                type="button"
                data-testid="play-btn"
                className="primary-pill"
                disabled={reducedMotion}
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? "Pause" : "Play"}
              </button>
              <button
                type="button"
                data-testid="reset-btn"
                className="text-btn"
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
                className="text-btn"
                onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
              >
                {`Speed: ${speed}x`}
              </button>
              <button
                type="button"
                data-testid="reduced-btn"
                className={reducedMotion ? "text-btn active" : "text-btn"}
                onClick={handleToggleReduced}
              >
                {`Reduced: ${reducedMotion ? "ON" : "OFF"}`}
              </button>
            </div>

            <div className="rail-divider" />

            <div className="timeline-track">
              <span className="time-readout">{`${t.toFixed(2)}s`}</span>
              <input
                data-testid="time-slider"
                className="hairline-slider"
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

          <div className="dock-bar sub-bar">
            <div className="rail-group">
              <span className="rail-lbl">Mode</span>
              <div className="seg-rail">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`mode-${m.id}`}
                    className={mode === m.id ? "seg-item active" : "seg-item"}
                    onClick={() => setMode(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rail-group">
              <span className="rail-lbl">Finish</span>
              <div className="palette-swatches" aria-label="Material Finish">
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

            <div className="rail-group">
              <span className="rail-lbl">Marks</span>
              <div className="btn-grid seg-rail">
                {BOOKMARKS.map((bm) => (
                  <button
                    key={bm.id}
                    type="button"
                    data-testid={bm.id}
                    className="seg-item"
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

            <div className="rail-group">
              <span className="rail-lbl">Layers</span>
              <div className="seg-rail">
                {LAYER_META.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    data-testid={`layer-${l.id}`}
                    className={layers[l.id] ? "seg-item active" : "seg-item"}
                    onClick={() => handleToggleLayer(l.id)}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rail-group">
              <span className="rail-lbl">Seed</span>
              <div className="seg-rail">
                {[203445, 314, 512].map((s) => (
                  <button
                    key={s}
                    type="button"
                    data-testid={`seed-${s}`}
                    className={seed === s ? "seg-item active" : "seg-item"}
                    onClick={() => setSeed(s)}
                  >
                    {`${s}`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="dock-bar spec-bar">
            <span className="spec-lbl">SPEC</span>
            <span className="inspector-inline" data-testid="inspector-text">
              {hotspotText}
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
};
