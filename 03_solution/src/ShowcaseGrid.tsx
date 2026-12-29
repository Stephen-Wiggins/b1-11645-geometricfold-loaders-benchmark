import { Languages, useLanguage } from "./Locale";
import { Material, savePlate } from "./Material";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useClock, Icon, Switch, save, random } from "./Studio";
import { Exhibit, magnitude } from "./WaveSpinnerSvg";
import { foldValue } from "./PolyMorphLoader";
const englishTitles = [
  "All studies",
  "Origami Cube",
  "Pulse Wave",
  "Polygon Morph",
];
const modes = ["showcase-grid", "origami-cube", "pulse-wave", "poly-morph"];
const englishNotes = [
  "Six connected panels. The four sides rise from the base, carrying the lid along a second hinge.",
  "156 curved rays respond to a compound pulse. Five concentric rings track its phase.",
  "24 points trace five outlines. Each smaller copy turns a little further to carve a spiral.",
];
const englishMaterials = [
  "15 folded leaves · two gilt edges. The twist and spacing close into a square stack and open again.",
  "36 folded sectors rise with the pulse. Four gilt ribs mark the turning phase.",
  "14 layers of indigo paper. Each contour follows the same 24 points from triangle to star.",
];

export function Showcase() {
  const { cn } = useLanguage();
  const tr = (zh: string, en: string) => (cn ? zh : en);
  const getExportLabel = (material: boolean) =>
    tr("导出 ", "Export ") + (material ? "PNG" : "SVG");
  const titles = cn
    ? ["全部作品", "折纸立方", "脉冲声波", "多边形变形"]
    : englishTitles;
  const notes = cn
    ? [
        "六个面依次折起。四个侧面从底面立起，顶面沿第二道折痕合拢。",
        "156 条曲线随复合脉冲起伏，五个同心圆标记波动的相位。",
        "24 个顶点依次勾勒五种轮廓。每层向内缩小并旋转，形成螺旋。",
      ]
    : englishNotes;
  const materials = cn
    ? [
        "15 层折纸，两道金边。纸页旋转、收拢，叠成方块后再次舒展。",
        "36 道扇形折面随脉冲起伏，四道金色折脊标记旋转相位。",
        "14 层靛蓝纸页共用 24 个顶点，轮廓从三角形渐变为五角星。",
      ]
    : englishMaterials;
  const [net, setNet] = useState(false);
  const [material, setMaterial] = useState(true),
    [unavailable, setUnavailable] = useState(false);
  const fail = () => {
    setMaterial(false);
    setUnavailable(true);
  };
  const c = useClock(),
    [mode, select] = useState(0),
    [layers, show] = useState([true, true, true]),
    [seed, reseed] = useState(203445),
    [menu, pop] = useState(false),
    [info, inspect] = useState(-1);
  const paper = useRef<HTMLCanvasElement>(null),
    tools = useRef<HTMLDivElement>(null),
    [size, measure] = useState({ w: 1260, h: 490 });
  useLayoutEffect(() => {
    const canvas = paper.current!,
      g = canvas.getContext("2d")!;
    const obs = new ResizeObserver(() => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      measure({ w, h });
      canvas.width = w;
      canvas.height = h;
      const pixels = g.createImageData(w, h);
      let val = 481;
      for (let i = 0; i < pixels.data.length; i += 4) {
        val = (val * 16807) % 2147483647;
        pixels.data[i + 3] = val % 16;
      }
      g.putImageData(pixels, 0, 0);
      g.strokeStyle = "#64472722";
      g.lineWidth = 0.55;
      for (let j = 0; j < 24; j++) {
        const x = random(j) * w,
          y = random(j * 7) * h;
        g.strokeRect(x, y, 0.4, 0.4);
      }
    });
    obs.observe(canvas);
    return () => obs.disconnect();
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (menu) pop(false);
        else if (info >= 0) inspect(-1);
        else select(0);
      }
    };
    const out = (e: PointerEvent) => {
      if (!tools.current?.contains(e.target as Node)) pop(false);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", out);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", out);
    };
  }, [menu, info]);
  const choose = (i: number) => {
    select(i);
    inspect(-1);
    if (window.innerWidth <= 760) window.scrollTo(0, 0);
  };
  const values = [
    material || !net
      ? tr("扭转 ", "Twist ") +
        Math.round(
          (14 *
            (0.008 +
              0.09 *
                (0.5 +
                  0.5 *
                    Math.cos(
                      (c.t * Math.PI) / 4 +
                        (seed === 203445 ? 0 : (random(seed) - 0.5) * 3.9),
                    ))) *
            180) /
            Math.PI,
        ) +
        "°"
      : tr("折角 ", "Fold ") + Math.round((1 - foldValue(c.t)) * 90) + "°",
    tr("振幅 ", "Amp ") + Math.round(magnitude(c.t, seed) * 100) + "%",
    tr("24 个顶点", "24 vertices"),
  ];
  return (
    <div className="page">
      <header>
        <div className="brand">
          <svg aria-hidden viewBox="0 0 40 40" width="36" height="36">
            <path fill="#f4f1e5" d="M2 10L20 0 38 10 20 20Z" />
            <path fill="#b9d6c3" d="M2 12L19 22V40L2 30Z" />
            <path fill="#e47d49" d="M21 22L38 12V30L21 40Z" />
            <path fill="#476f5e" d="M2 12L19 22 2 30Z" />
            <path fill="#f7b185" d="M21 22L38 12V30Z" />
          </svg>
          GeometricFold
        </div>
        <Languages />
        <div
          className="renderer"
          role="group"
          aria-label={tr("渲染模式", "Rendering mode")}
        >
          <button
            data-testid="material-btn"
            aria-pressed={material}
            onClick={() => setMaterial(true)}
            disabled={unavailable}
            title={
              unavailable
                ? tr("当前环境不支持 WebGL 2", "WebGL 2 unavailable")
                : tr("三维材质渲染", "3D material render")
            }
          >
            3D
          </button>
          <button
            data-testid="vector-btn"
            aria-pressed={!material}
            onClick={() => setMaterial(false)}
            title={tr("可编辑矢量图", "Editable vector study")}
          >
            SVG
          </button>
        </div>
        <div className="options" ref={tools}>
          <button
            className="layerMenu"
            aria-label={tr("图层与动效", "Layers and motion")}
            aria-expanded={menu}
            onClick={() => pop(!menu)}
          >
            <Icon name="layers" />
            <span>{tr("图层", "Layers")}</span> {layers.filter(Boolean).length}
            /3
          </button>
          {menu && (
            <div className="pop">
              {[
                material
                  ? tr("棚拍背景", "Studio field")
                  : tr("制图网格", "Drafting grid"),
                tr("立体造型", "Sculptures"),
                tr("相位标记", "Phase markers"),
              ].map((v, i) => (
                <button
                  data-testid={"layer-" + i}
                  key={i}
                  aria-pressed={layers[i]}
                  onClick={() => show(layers.map((a, k) => (k === i ? !a : a)))}
                >
                  {v}
                  <Icon name={layers[i] ? "eye" : "hide"} />
                </button>
              ))}
              <div className="mobileReduce">
                <Switch
                  label={tr("减弱动效", "Reduced motion")}
                  active={c.reduced}
                  onClick={() => c.reduce(!c.reduced)}
                />
              </div>
            </div>
          )}
        </div>
        <div className="wideReduce">
          <Switch
            label={tr("减弱动效", "Reduced motion")}
            active={c.reduced}
            onClick={() => c.reduce(!c.reduced)}
          />
        </div>
        <button
          className="export"
          aria-label={getExportLabel(material)}
          title={getExportLabel(material)}
          data-testid={material ? "export-png-btn" : "export-svg-btn"}
          onClick={() =>
            (material ? savePlate : save)(
              modes[mode] + "-" + seed + "-" + c.t.toFixed(2),
            )
          }
        >
          <Icon name="download" size={16} />
          {getExportLabel(material)}
        </button>
      </header>
      <main>
        <div className="intro">
          <h1>
            {cn ? (
              <>
                几何<i>动势</i>
              </>
            ) : (
              <>
                Motion <i>studies</i>
              </>
            )}
          </h1>
          <nav aria-label={tr("作品选择", "Study")}>
            {(cn
              ? ["全部", "折纸", "声波", "变形"]
              : ["All three", "Origami", "Wave", "Morph"]
            ).map((v, i) => (
              <button
                key={i}
                aria-pressed={i === mode}
                data-testid={"mode-" + modes[i]}
                onClick={() => choose(i)}
              >
                {!i && <Icon name="grid" size={15} />}
                {v}
              </button>
            ))}
          </nav>
        </div>
        <div
          className={"sheet " + (mode ? "solo " : "") + (material ? "lit" : "")}
        >
          {material && (
            <Material
              {...{ mode, seed, t: c.t, layers, percent: c.t * 12.5, fail }}
            />
          )}
          <Exhibit {...{ ...size, mode, net, layers, seed, t: c.t }} />
          <canvas aria-hidden ref={paper} />
          {(mode ? [mode] : [1, 2, 3]).map((i) => (
            <section key={i} className={"fig f" + i}>
              <button
                className="open"
                aria-label={
                  mode
                    ? tr("返回全部作品", "Show collection")
                    : tr("放大查看", "Focus ") + titles[i]
                }
                onClick={() => choose(mode ? 0 : i)}
              >
                <span className="figNum">
                  <b />
                  {tr("图", "Fig.")} 0{i}
                </span>
                <Icon name={mode ? "close" : "arrow"} size={21} />
              </button>
              {i === 1 && !material && (
                <button
                  className="net"
                  data-testid="paper-net"
                  aria-pressed={net}
                  onClick={() => setNet(!net)}
                >
                  {net
                    ? tr("叠层折纸", "Layered fold")
                    : tr("立方体展开图", "Cube net")}
                </button>
              )}
              {info === i && (
                <div className="note" role="status">
                  {(material || (i === 1 && !net) ? materials : notes)[i - 1]}
                </div>
              )}
              <div className="cap">
                <h2>{titles[i]}</h2>
                <button
                  aria-pressed={info === i}
                  aria-label={tr("查看构造说明 · ", "Inspect ") + titles[i]}
                  data-testid={"hs" + i}
                  onClick={() => inspect(info === i ? -1 : i)}
                >
                  <Icon name={info === i ? "close" : "info"} size={16} />
                </button>
                <output
                  style={{ visibility: layers[2] ? "visible" : "hidden" }}
                >
                  {values[i - 1]}
                </output>
              </div>
            </section>
          ))}
        </div>
        <div className="player">
          <div className="keys">
            <button
              aria-label={tr("重置", "Reset")}
              data-testid="reset-btn"
              onClick={() => c.seek(0)}
            >
              <Icon name="reset" />
            </button>
            <button
              aria-label={c.playing ? tr("暂停", "Pause") : tr("播放", "Play")}
              data-testid="play-btn"
              className="play"
              disabled={c.reduced}
              onClick={c.toggle}
            >
              <Icon name={c.playing ? "pause" : "play"} size={20} />
            </button>
            <button
              aria-label={tr("前进 0.1 秒", "Step forward")}
              onClick={() => c.step(1)}
            >
              <Icon name="next" />
            </button>
          </div>
          <output data-testid="hud-time">
            {c.t.toFixed(2)}
            <span> / 8.00 s</span>
          </output>
          <div className="scrub">
            <input
              data-testid="time-slider"
              aria-label={tr("时间", "Time")}
              type="range"
              min="0"
              max="8"
              step=".01"
              value={c.t}
              onChange={(e) => c.seek(+e.target.value)}
              style={{
                background:
                  "linear-gradient(to right,#12634f " +
                  c.t * 12.5 +
                  "%,#bfbeb2 " +
                  c.t * 12.5 +
                  "%)",
              }}
            />
            <div>
              {(cn
                ? [
                    "起点",
                    material || !net ? "扭转" : "立方体",
                    "六边形",
                    "八边形",
                    "五角星",
                  ]
                : [
                    "Start",
                    material || !net ? "Twist" : "Cube",
                    "Hexagon",
                    "Octagon",
                    "Star",
                  ]
              ).map((v, i) => (
                <button
                  key={i}
                  aria-pressed={Math.abs(c.t - i * 2) < 0.005}
                  style={{ left: i * 25 + "%" }}
                  data-testid={"bm-" + i}
                  onClick={() => c.seek(i * 2)}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <button
            className="speed"
            aria-label={tr("播放速度 ", "Playback speed ") + c.speed + "×"}
            data-testid="speed-btn"
            onClick={() => c.rate(c.speed === 1 ? 2 : 1)}
          >
            {c.speed}×
          </button>
          <label>
            {tr("种子", "Seed")}{" "}
            <select
              data-testid="seed"
              value={seed}
              onChange={(e) => reseed(+e.target.value)}
            >
              {[203445, 314, 512].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>
      </main>
    </div>
  );
}
