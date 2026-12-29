import { useLanguage } from "./Locale";
import { memo } from "react";
import { num, range, tau, random } from "./Studio";
import { polygon, origami } from "./PolyMorphLoader";
export const magnitude = (t: number, seed: number) =>
  0.54 +
  0.25 * Math.cos((t * tau) / 4 + random(seed)) +
  0.14 * Math.sin((t * tau) / 2);
const Defs = memo(function Defs() {
  return (
    <defs>
      <radialGradient id="shadow">
        <stop stopColor="#48331d" stopOpacity=".23" />
        <stop offset="1" stopColor="#48331d" stopOpacity="0" />
      </radialGradient>
      {[
        ["#09504a", "#012e32"],
        ["#48a698", "#004843"],
        ["#a0d8c0", "#4eb39b"],
        ["#1d877b", "#034640"],
        ["#ffc789", "#d66726"],
        ["#094745", "#032425"],
        ["#64bea3", "#227d75"],
        ["#2b9486", "#07534f"],
      ].map(([c, d], i) => (
        <linearGradient
          key={i}
          id={"p" + i}
          x1="0"
          x2=".9"
          y1={i % 2}
          y2={1 - (i % 2)}
        >
          <stop stopColor={c} />
          <stop offset="1" stopColor={d} />
        </linearGradient>
      ))}
      <linearGradient id="wave" x1="0" x2="1" y1="0" y2="1">
        <stop stopColor="#9a230c" />
        <stop offset=".45" stopColor="#ec4b15" />
        <stop offset=".78" stopColor="#ffa42b" />
        <stop offset="1" stopColor="#bd310c" />
      </linearGradient>
      <linearGradient id="indigo" x1="0" x2=".85" y1="0" y2=".85">
        <stop stopColor="#6493ab" />
        <stop offset=".25" stopColor="#326387" />
        <stop offset=".52" stopColor="#20486a" />
        <stop offset=".74" stopColor="#0f2a44" />
        <stop offset="1" stopColor="#08192c" />
      </linearGradient>
      <radialGradient id="hollow">
        <stop stopColor="#0b1a54" />
        <stop offset=".62" stopColor="#0d266d" stopOpacity=".5" />
        <stop offset="1" stopColor="#2645ad" stopOpacity="0" />
      </radialGradient>
      <pattern id="grid" width="14" height="14" patternUnits="userSpaceOnUse">
        <path
          d="M0 14V0H14"
          stroke="#655a46"
          strokeWidth=".38"
          fill="none"
          opacity=".19"
        />
      </pattern>
    </defs>
  );
});
function Fold({ t, seed }: Params) {
  return (
    <g data-testid="origami-group">
      <ellipse cy="91" rx="76" ry="11" fill="url(#shadow)" />
      {origami(t, seed).map((f) => (
        <g data-face={f.id} key={f.id}>
          {f.patches.map((p, i) => (
            <polygon
              key={i}
              strokeWidth=".32"
              strokeLinejoin="round"
              stroke={
                [
                  "#15433c",
                  "#1a7264",
                  "#a7d3c1",
                  "#035448",
                  "#f0d596",
                  "#104b47",
                  "#7fbead",
                  "#377765",
                ][i]
              }
              fill={"url(#p" + i + ")"}
              points={p}
            />
          ))}
          <polygon
            points={f.outline}
            fill={f.light > 0.4 ? "#fff9d9" : "#001d25"}
            fillOpacity={
              f.light > 0.4
                ? (f.light - 0.38) * 0.52
                : 0.12 + Math.max(-f.light, 0) * 0.48
            }
            stroke="#fffeef"
            strokeWidth=".44"
            strokeOpacity=".56"
          />
        </g>
      ))}
    </g>
  );
}
// The camera basis and fold equation are shared with paper.glsl.
// Draw from the lowest leaf upwards so the visible rims occlude the sheet beneath.
function Stack({ t, seed }: Params) {
  const shift = seed === 203445 ? 0 : (random(seed) - 0.5) * 3.9;
  const a = (t * tau) / 8 + shift,
    open = 0.5 + 0.5 * Math.cos(a),
    pitch = 0.46 + 0.1 * Math.sin(a);
  const yaw = 0.7 + 0.21 * Math.cos(a) + shift * 0.26;
  return (
    <g data-testid="origami-group">
      <ellipse cy="91" rx="76" ry="11" fill="url(#shadow)" />
      {range(15).map((i) => {
        const theta =
          (i - 7) * (0.008 + 0.09 * open) + 0.12 * Math.sin(a) + yaw;
        const foil = i === 2 || i === 11;
        const point = (x: number, z: number, h = 0) => {
          const y =
            (i - 7) * (0.076 + 0.035 * open) +
            (0.07 + 0.09 * open) * (Math.abs(x - z) - 0.58) +
            h;
          const X = x * Math.cos(theta) - z * Math.sin(theta),
            Z = x * Math.sin(theta) + z * Math.cos(theta);
          return (
            num(X * 68) +
            "," +
            num((Z * Math.sin(pitch) - y * Math.cos(pitch)) * 68)
          );
        };
        const square = (r: number, h = 0) => [
          point(-r, -r, h),
          point(r, -r, h),
          point(r, r, h),
          point(-r, r, h),
        ];
        const top = square(0.699, 0.018),
          low = square(0.699, -0.019);
        return (
          <g key={i} data-leaf={i}>
            <polygon
              points={low.join(" ")}
              fill={foil ? "#71330b" : "#042b25"}
            />
            {range(4).map((j) => (
              <polygon
                key={j}
                points={[
                  top[j],
                  low[j],
                  low[(j + 1) % 4],
                  top[(j + 1) % 4],
                ].join(" ")}
                fill={foil ? "url(#p4)" : j % 2 ? "url(#p1)" : "url(#p3)"}
              />
            ))}
            <polygon
              points={top.join(" ")}
              fill={foil ? "url(#p4)" : i === 14 ? "url(#p1)" : "url(#p0)"}
              stroke={foil ? "#ffe09a" : "#77ac98"}
              strokeWidth=".34"
            />
            <polygon
              points={[top[0], top[1], top[2]].join(" ")}
              fill="#001f1a"
              opacity=".22"
            />
            {i === 14 && (
              <>
                <polygon
                  points={square(0.625, 0.019).join(" ")}
                  fill="none"
                  stroke="#f4de98"
                  strokeWidth=".52"
                />
                {top.map((p, j) => (
                  <polygon
                    key={j}
                    points={[p, point(0, 0, 0.018), top[(j + 1) % 4]].join(" ")}
                    fill={j % 2 ? "#275b4e" : "#ffe4b7"}
                    opacity=".16"
                  />
                ))}
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}

type Params = { t: number; seed: number };
function Pulse({ t, seed }: Params) {
  const a = (t * tau) / 8,
    p = random(seed) * tau,
    amp = magnitude(t, seed);
  const lines = range(156).map((i) => {
    const b = (i * tau) / 156 + a * 0.5;
    const s = Math.sin(3 * b - 2 * a + p),
      v = Math.sin(5 * b + 2 * a);
    const ro = 79 + (11 + amp * 7) * s + 6 * v,
      ri = 30 + 7 * Math.cos(3 * b - a + p) + 4 * v;
    const pol = (r: number, k: number) =>
      num(r * Math.cos(k)) + "," + num(r * Math.sin(k));
    return (
      "M" +
      pol(ri, b - 0.28) +
      " Q" +
      pol(58 + 10 * v, b + 0.36) +
      " " +
      pol(ro, b + 0.67 + 0.17 * s)
    );
  });
  return (
    <g data-testid="wave-group">
      {[100, 94, 25, 21, 13].map((r, i) => (
        <circle
          key={r}
          r={r}
          fill="none"
          stroke={i === 1 ? "#dd611d" : "#b03a14"}
          strokeWidth={i === 1 ? 1 : 0.58}
          strokeDasharray={i === 0 ? "1 4" : r * 3 + " " + r * 3.2832}
          strokeDashoffset={num(-r * a * (i % 2 ? 1 : -1))}
          opacity={0.49 + 0.33 * Math.cos(a + i)}
        />
      ))}
      <path
        d={lines.join("")}
        fill="none"
        stroke="url(#wave)"
        strokeWidth="1.44"
        strokeLinecap="round"
      />
      <circle r={4 + amp * 4} fill="#e85e22" />
    </g>
  );
}
function Morph({ t, seed }: Params) {
  const points = polygon(t),
    pitch = 7 + 3 * Math.sin((t * tau) / 8 + random(seed)),
    angle = (t / 8) * 72 + random(seed) * 18;
  return (
    <g data-testid="polymorph-group" transform={"rotate(" + angle + ")"}>
      {range(14).map((i) => (
        <g
          key={i}
          transform={
            "scale(" + num(0.88 ** i) + ") rotate(" + num(pitch * i) + ")"
          }
        >
          <polygon
            points={points}
            data-testid={i === 0 ? "morph-poly" : undefined}
            fill={i === 3 || i === 10 ? "url(#p4)" : "url(#indigo)"}
            stroke="#e3cf9f"
            strokeWidth={0.67 + i * 0.09}
            strokeLinejoin="round"
          />
          <polygon
            points={points}
            fill="url(#hollow)"
            opacity={i === 3 || i === 10 ? 0.22 : 0.95}
          />
        </g>
      ))}
    </g>
  );
}
const places = [140, 420, 700];
const titles = ["Origami Cube", "Pulse Wave", "Polygon Morph"];
export function Exhibit({
  mode,
  net,
  layers,
  t,
  seed,
  w,
  h,
}: {
  net: boolean;
  w: number;
  h: number;
  mode: number;
  layers: boolean[];
} & Params) {
  const { cn } = useLanguage();
  const xs = mode === 0 ? [0, 1, 2] : [mode - 1];
  const unit = Math.max(w / 840, h / 540),
    stack = w < 680 && !mode,
    cellW = mode || stack ? w : w / 3,
    cellH = stack ? h / 3 : h;
  const k =
    (mode && w > 710
      ? Math.min(w * 0.8, h * 0.89)
      : Math.min(cellW * 0.82, cellH - (stack ? 84 : 118))) /
    (224 * unit);
  const pos = (i: number) =>
    "translate(" +
    num(420 + (mode || stack ? 0 : (((places[i] - 420) / 840) * w) / unit)) +
    " " +
    num(270 + (stack ? ((i - 1) * h) / 3 / unit : 0) - 7 / unit) +
    ") scale(" +
    num(k) +
    ")";
  const visible = (i: number) => (layers[i] ? "visible" : "hidden");
  return (
    <svg
      data-testid="main-svg"
      className="art"
      role="img"
      aria-label={
        cn
          ? ["三组几何动效", "折纸立方", "脉冲声波", "多边形变形"][mode]
          : mode
            ? titles[mode - 1]
            : "Three kinetic studies"
      }
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 840 540"
      preserveAspectRatio="xMidYMid slice"
    >
      <Defs />
      <rect width="840" height="540" fill="#faf7ee" />
      <g data-layer="drafting-grid" visibility={visible(0)}>
        <rect width="840" height="540" fill="url(#grid)" />
        {xs.map((i) => (
          <g
            key={i}
            transform={pos(i)}
            fill="none"
            stroke="#785d40"
            strokeWidth=".45"
            opacity=".40"
          >
            <circle r="112" strokeDasharray="1 3" />
            <path d="M-119 0H-103M103 0H119M0 -119V-103M0 103V119" />
          </g>
        ))}
      </g>
      <g data-layer="loader-geometry" visibility={visible(1)}>
        {xs.map((i) => (
          <g key={i} transform={pos(i)}>
            {i === 0 ? (
              net ? (
                <Fold t={t} seed={seed} />
              ) : (
                <Stack t={t} seed={seed} />
              )
            ) : i === 1 ? (
              <Pulse t={t} seed={seed} />
            ) : (
              <Morph t={t} seed={seed} />
            )}
          </g>
        ))}
      </g>
      <g data-layer="phase-telemetry" visibility={visible(2)}>
        {xs.map((i) => (
          <g key={i} transform={pos(i)}>
            <circle
              r="112"
              fill="none"
              stroke={["#0f766e", "#c2410c", "#274e94"][i]}
              strokeWidth=".85"
              strokeDasharray={num((112 * tau * t) / 8) + " 705"}
              transform="rotate(-90)"
              opacity=".61"
            />
            <circle
              cx={num(112 * Math.sin((t * tau) / 8))}
              cy={num(-112 * Math.cos((t * tau) / 8))}
              r="2.25"
              fill={["#0f766e", "#c2410c", "#274e94"][i]}
            />
          </g>
        ))}
      </g>
    </svg>
  );
}
