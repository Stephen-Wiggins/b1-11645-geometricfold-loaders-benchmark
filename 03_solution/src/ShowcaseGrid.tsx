import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BOOKMARKS,
  DURATION_SEC,
  LoaderMode,
  MODES,
  MORPH_VERTEX_COUNT,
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
  { id: "drafting-grid", label: "Drafting Grid" },
  { id: "loader-geometry", label: "Kinetic Sculptures" },
  { id: "phase-telemetry", label: "Phase Telemetry" },
];

const HOTSPOTS = [
  {
    id: "hs1",
    x: 44,
    y: 486,
    label: "Cube & Wave",
    text: "Origami Cube + Acoustic Wave · 固定 viewBox 纯合成属性驱动，零布局回流",
  },
  {
    id: "hs2",
    x: 704,
    y: 486,
    label: "24v Morph",
    text: `Polygon Morph · 恒定 ${MORPH_VERTEX_COUNT} 顶点周向重采样插值（Triangle→Square→Hex→Oct→Star）`,
  },
] as const;

export const ShowcaseGrid: React.FC = () => {
  const initialReduced =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;
  const [mode, setMode] = useState<LoaderMode>("showcase-grid");
  const [seed, setSeed] = useState<number>(203445);
  const [t, setT] = useState<number>(2.0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(initialReduced);
  const [playing, setPlaying] = useState<boolean>(!initialReduced);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({
    "drafting-grid": true,
    "loader-geometry": true,
    "phase-telemetry": true,
  });
  const [activeHotspot, setActiveHotspot] = useState<string>(HOTSPOTS[0].id);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeObj = useMemo(() => MODES.find((m) => m.id === mode) ?? MODES[0], [mode]);
  const snap = useMemo(
    () => buildGeometricSnapshot(mode, t, seed, reducedMotion),
    [mode, t, seed, reducedMotion],
  );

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

    // Subtle Swiss architectural paper grain & millimeter sub-grid
    ctx.strokeStyle = "rgba(15, 118, 110, 0.05)";
    ctx.lineWidth = 0.5;
    for (let x = 20; x < canvas.width; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 20; y < canvas.height; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    const effectiveT = reducedMotion ? 0 : t;
    const pulseR = 118 + 20 * Math.sin(effectiveT * 1.6);
    const radial = ctx.createRadialGradient(420, 260, 20, 420, 260, 390);
    radial.addColorStop(0, "rgba(15, 118, 110, 0.06)");
    radial.addColorStop(1, "rgba(244, 241, 234, 0)");
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "rgba(194, 65, 12, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(420, 254, pulseR, 0, Math.PI * 2);
    ctx.stroke();
  }, [t, reducedMotion]);

  useEffect(() => {
    window.__LOADER_DEBUG__ = {
      getState: () => ({
        mode,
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
  }, [mode, t, seed, speed, playing, reducedMotion, snap.polyPoints.length, layers]);

  const activeLayerCount = Object.values(layers).filter(Boolean).length;
  const hotspotText = HOTSPOTS.find((h) => h.id === activeHotspot)?.text ?? HOTSPOTS[0].text;
  const showCube = mode === "showcase-grid" || mode === "origami-cube";
  const showWave = mode === "showcase-grid" || mode === "pulse-wave";
  const showPoly = mode === "showcase-grid" || mode === "poly-morph";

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
    const xml = serializeGeometricSvg(mode, t, seed, reducedMotion, layers);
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
    <div className="app-shell">
      <header className="hdr" data-testid="hdr">
        <div className="hdr-title">
          <span className="badge">#11645 · #02634</span>
          <div className="title-stack">
            <h1>GeometricFold Loaders</h1>
            <span className="subtitle">{modeObj.subtitle}</span>
          </div>
        </div>
        <div className="hdr-hud">
          <span data-testid="hud-time">{`t=${t.toFixed(1)}s / ${DURATION_SEC.toFixed(1)}s`}</span>
          <span data-testid="hud-layers">{`Layers: ${activeLayerCount} / 3`}</span>
          <span data-testid="hud-phase">{`Phase: ${modeObj.phaseLabel(t)}`}</span>
        </div>
      </header>

      <main className="workspace">
        <section className="stage-card" data-testid="stage-card" style={{ backgroundColor: modeObj.bg }}>
          <div className="stage-wrap">
            <canvas
              ref={canvasRef}
              width={840}
              height={540}
              className="backdrop-canvas"
              aria-hidden="true"
            />
            <svg
              data-testid="main-svg"
              viewBox="0 0 840 540"
              className="main-svg"
              role="img"
              aria-label="GeometricFold Non-Blocking SVG Loaders"
            >
              <defs>
                <linearGradient id="cube-teal" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#14B8A6" />
                  <stop offset="100%" stopColor="#0F766E" />
                </linearGradient>
                <linearGradient id="cube-terra" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#EA580C" />
                  <stop offset="100%" stopColor="#9A3412" />
                </linearGradient>
                <linearGradient id="cube-pine" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#2D6A4F" />
                  <stop offset="100%" stopColor="#132A23" />
                </linearGradient>
                <linearGradient id="cube-brass" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#F59E0B" />
                  <stop offset="100%" stopColor="#B45309" />
                </linearGradient>
                <linearGradient id="poly-fill" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0F766E" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity={0.14} />
                </linearGradient>
              </defs>

              <g data-layer="drafting-grid" visibility={layers["drafting-grid"] ? "visible" : "hidden"}>
                {Array.from({ length: 20 }, (_, i) => (i + 1) * 40).map((gx) => (
                  <line
                    key={`gx-${gx}`}
                    x1={gx}
                    y1={0}
                    x2={gx}
                    y2={540}
                    stroke="#CBD5E1"
                    strokeOpacity={0.65}
                    strokeWidth={0.65}
                  />
                ))}
                {Array.from({ length: 13 }, (_, i) => (i + 1) * 40).map((gy) => (
                  <line
                    key={`gy-${gy}`}
                    x1={0}
                    y1={gy}
                    x2={840}
                    y2={gy}
                    stroke="#CBD5E1"
                    strokeOpacity={0.65}
                    strokeWidth={0.65}
                  />
                ))}
                {mode === "showcase-grid" &&
                  snap.bays.map((b) => (
                    <g key={b.title} data-testid={`bay-${b.title.slice(0, 2)}`}>
                      <rect
                        x={b.x}
                        y={b.y}
                        width={b.w}
                        height={b.h}
                        rx={14}
                        fill="#FFFFFF"
                        fillOpacity={0.78}
                        stroke="#0F766E"
                        strokeOpacity={0.28}
                        strokeWidth={1.2}
                      />
                      <text
                        x={b.cx}
                        y={b.y + 28}
                        textAnchor="middle"
                        fill="#132A23"
                        fontFamily="monospace"
                        fontSize="12.5"
                        fontWeight="700"
                        letterSpacing="0.8"
                      >
                        {b.title}
                      </text>
                      <text
                        x={b.cx}
                        y={b.y + 46}
                        textAnchor="middle"
                        fill="#475569"
                        fontFamily="sans-serif"
                        fontSize="10.5"
                      >
                        {b.subtitle}
                      </text>
                    </g>
                  ))}
              </g>

              <g data-layer="loader-geometry" visibility={layers["loader-geometry"] ? "visible" : "hidden"}>
                {showCube && (
                  <g data-testid="origami-group">
                    <ellipse
                      cx={snap.origamiCenter.cx}
                      cy={snap.origamiCenter.cy}
                      rx={snap.origamiCenter.shadowRx}
                      ry={14}
                      fill="#132A23"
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
                        strokeWidth={1.4}
                        strokeLinejoin="round"
                      />
                    ))}
                  </g>
                )}

                {showWave && (
                  <g data-testid="wave-group">
                    <polygon
                      points={snap.waveEnvelopePoints}
                      fill="#0F766E"
                      fillOpacity={0.1}
                      stroke="#0F766E"
                      strokeOpacity={0.45}
                      strokeWidth={1.4}
                      strokeLinejoin="round"
                    />
                    {snap.waveRings.map((r, idx) => (
                      <circle
                        key={`wr-${idx}`}
                        cx={r.cx}
                        cy={r.cy}
                        r={r.r}
                        fill="none"
                        stroke="#0F766E"
                        strokeOpacity={r.opacity}
                        strokeWidth={1.6}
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
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        opacity={b.opacity}
                      />
                    ))}
                    <circle
                      cx={snap.waveCenter.cx}
                      cy={snap.waveCenter.cy}
                      r={14}
                      fill="#FBF9F4"
                      stroke="#C2410C"
                      strokeWidth={2.2}
                    />
                  </g>
                )}

                {showPoly && (
                  <g data-testid="polymorph-group">
                    <circle
                      cx={snap.polyCenter.cx}
                      cy={snap.polyCenter.cy}
                      r={snap.polyCenter.r * 1.16}
                      fill="none"
                      stroke="#94A3B8"
                      strokeDasharray="3 5"
                      strokeWidth={1}
                    />
                    <polygon
                      points={snap.polyOuterAttr}
                      fill="none"
                      stroke="#0F766E"
                      strokeOpacity={0.34}
                      strokeDasharray="4 4"
                      strokeWidth={1.2}
                    />
                    <polygon
                      data-testid="morph-poly"
                      data-morph-poly="true"
                      points={snap.polyPointsAttr}
                      fill="url(#poly-fill)"
                      stroke="#0F766E"
                      strokeWidth={2.4}
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={snap.polyInnerAttr}
                      fill="#C2410C"
                      fillOpacity={0.18}
                      stroke="#C2410C"
                      strokeWidth={1.8}
                      strokeLinejoin="round"
                    />
                    {snap.polyPoints.map((p, idx) => (
                      <circle
                        key={`v-${idx}`}
                        data-vertex-id={`V${idx + 1}`}
                        cx={p.x}
                        cy={p.y}
                        r={2.1}
                        fill="#FBF9F4"
                        stroke="#C2410C"
                        strokeWidth={1.4}
                      />
                    ))}
                  </g>
                )}
              </g>

              <g data-layer="phase-telemetry" visibility={layers["phase-telemetry"] ? "visible" : "hidden"}>
                <text
                  data-testid="stage-telemetry"
                  x={420}
                  y={490}
                  textAnchor="middle"
                  fill="#132A23"
                  fontFamily="monospace"
                  fontSize="12.5"
                  fontWeight="600"
                  letterSpacing="0.8"
                >
                  {`GEOMETRICFOLD · ${mode.toUpperCase()} · VERTICES ${snap.polyPoints.length} · SEED ${seed}`}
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
                    x={hs.x}
                    y={hs.y - 12}
                    width={92}
                    height={24}
                    rx={12}
                    fill={activeHotspot === hs.id ? "#C2410C" : "#132A23"}
                    stroke="#FFFFFF"
                    strokeWidth={1.2}
                  />
                  <text
                    x={hs.x + 46}
                    y={hs.y + 4}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontFamily="monospace"
                    fontSize="10.5"
                    fontWeight="600"
                  >
                    {hs.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
          <div className="inspector-bar" data-testid="inspector-text">
            {hotspotText}
          </div>
        </section>

        <aside className="controls-panel">
          <div className="ctrl-group">
            <h2>Loader Modes</h2>
            <div className="btn-grid">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`mode-${m.id}`}
                  className={mode === m.id ? "btn active" : "btn"}
                  onClick={() => setMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ctrl-group">
            <h2>Timeline Controls</h2>
            <div className="btn-row">
              <button
                type="button"
                data-testid="play-btn"
                className="btn primary"
                disabled={reducedMotion}
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? "Pause" : "Play"}
              </button>
              <button
                type="button"
                data-testid="reset-btn"
                className="btn"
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
                className="btn"
                onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
              >
                {`Speed: ${speed}x`}
              </button>
            </div>
            <label className="slider-lbl">
              <span>{`Time (t = ${t.toFixed(1)}s)`}</span>
              <input
                data-testid="time-slider"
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
            </label>
          </div>

          <div className="ctrl-group">
            <h2>Keyframes</h2>
            <div className="btn-grid">
              {BOOKMARKS.map((bm) => (
                <button
                  key={bm.id}
                  type="button"
                  data-testid={bm.id}
                  className="btn"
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

          <div className="ctrl-group">
            <h2>Layers & Seed</h2>
            <div className="btn-grid">
              {LAYER_META.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  data-testid={`layer-${l.id}`}
                  className={layers[l.id] ? "btn active" : "btn"}
                  onClick={() => handleToggleLayer(l.id)}
                >
                  {`${l.label}: ${layers[l.id] ? "ON" : "OFF"}`}
                </button>
              ))}
            </div>
            <div className="btn-row" style={{ marginTop: "8px" }}>
              {[203445, 314, 512].map((s) => (
                <button
                  key={s}
                  type="button"
                  data-testid={`seed-${s}`}
                  className={seed === s ? "btn active" : "btn"}
                  onClick={() => setSeed(s)}
                >
                  {`Seed ${s}`}
                </button>
              ))}
            </div>
          </div>

          <div className="ctrl-group">
            <h2>Accessibility & Export</h2>
            <div className="btn-row">
              <button
                type="button"
                data-testid="reduced-btn"
                className={reducedMotion ? "btn active" : "btn"}
                onClick={handleToggleReduced}
              >
                {`Reduced Motion: ${reducedMotion ? "ON" : "OFF"}`}
              </button>
              <button
                type="button"
                data-testid="export-svg-btn"
                className="btn primary"
                onClick={handleExportSvg}
              >
                导出 SVG
              </button>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
};
