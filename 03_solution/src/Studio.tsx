import { useState, useEffect, useRef } from "react";
const glyphs = {
  play: "M7 4L20 12 7 20Z",
  pause: "M6 5H9V19H6ZM15 5H18V19H15Z",
  reset: "M3 10A9 9 0 1 1 5 18M3 4V10H9",
  download: "M12 3V15M7 10L12 15 17 10M4 15V20H20V15",
  focus: "M9 4H4V9M15 4H20V9M4 15V20H9M15 20H20V15",
  close: "M5 5L19 19M5 19L19 5",
  layers: "M2 8L12 3 22 8 12 13ZM3 12L12 17 21 12M3 16L12 21 21 16",
  eye: "M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12 3 3 0 1 1 15 12",
  hide: "M2 3L22 21M7 7Q4 9 2 12Q8 20 15 18M10 5Q17 4 22 12L19 16",
  info: "M22 12A10 10 0 1 1 2 12 10 10 0 1 1 22 12M12 11V17M12 7V7.5",
  arrow: "M5 19L19 5M7 5H19V17",
  left: "M20 12H4M11 5L4 12 11 19",
  plus: "M12 5V19M5 12H19",
  motion:
    "M3 6H15A3 3 0 0 0 18 3M2 11H19A3 3 0 1 1 16 14M5 16H10A3 3 0 1 1 7 19",
  adjust: "M3 7H6M10 7H21M3 17H14M18 17H21M6 4H10V10H6ZM14 14H18V20H14Z",
  next: "M5 6L14 12 5 18ZM18 6V18",
  back: "M19 6L10 12 19 18ZM6 6V18",
  tick: "M4 13L9 18 20 6",
  grid: "M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z",
};
export function Icon({
  name,
  size = 18,
}: {
  name: keyof typeof glyphs;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={["play", "pause"].includes(name) ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={glyphs[name]} />
    </svg>
  );
}
export function useClock() {
  const mq = useRef(matchMedia("(prefers-reduced-motion: reduce)"));
  const [reduced, setReduced] = useState(mq.current.matches),
    [playing, play] = useState(!reduced),
    [speed, rate] = useState(1),
    [t, time] = useState(0);
  const now = useRef(0),
    stopped = useRef(reduced);
  function place(sec: number) {
    now.current = Math.max(0, Math.min(8, Math.round(sec * 1000) / 1000));
    time(now.current);
  }
  function seek(sec: number) {
    stopped.current = true;
    play(false);
    place(sec);
  }
  function reduce(r: boolean) {
    setReduced(r);
    if (r) {
      stopped.current = true;
      play(false);
    }
  }
  useEffect(() => {
    const media = mq.current,
      on = () => reduce(media.matches);
    media.addEventListener("change", on);
    return () => media.removeEventListener("change", on);
  }, []);
  useEffect(() => {
    if (!playing || reduced) return;
    stopped.current = false;
    let id = 0,
      ref = performance.now(),
      start = now.current;
    function frame(ts: number) {
      if (stopped.current) return;
      const pos = start + (Math.max(0, ts - ref) * speed) / 1000;
      place(pos > 8 ? pos % 8 : pos);
      id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [playing, speed, reduced]);
  function toggle() {
    if (!reduced) {
      if (!playing && now.current >= 8) place(0);
      stopped.current = playing;
      play((x) => !x);
    }
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.target as Element).closest(
          'input,button,select,textarea,[role="button"]',
        ) ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        toggle();
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        seek(now.current + (e.key === "ArrowRight" ? 0.1 : -0.1));
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [reduced, playing]);
  useEffect(() => {
    Object.assign(window, {
      __LOADER_DEBUG__: {
        seekMs: (ms: number) => seek(ms / 1000),
        getState: () => ({ t, playing, speed, reducedMotion: reduced }),
      },
    });
  }, [t, playing, speed, reduced]);
  return {
    t,
    playing,
    speed,
    reduced,
    toggle,
    seek,
    reduce,
    rate,
    step: (sign: number) => seek(now.current + sign * 0.1),
  };
}
export type Clock = ReturnType<typeof useClock>;
export function Switch({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      role="switch"
      aria-label={label}
      title={label}
      aria-checked={active}
      className="switch"
      data-testid="reduced-btn"
      onClick={onClick}
    >
      <span>{label}</span>
      <i />
    </button>
  );
}
export function save(name: string) {
  const svg = document
    .querySelector<SVGSVGElement>("[data-testid=main-svg]")!
    .cloneNode(true) as SVGSVGElement;
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(svg)], {
      type: "image/svg+xml",
    }),
  );
  a.download = name + ".svg";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export const tau = Math.PI * 2;
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const num = (n: number) => +n.toFixed(3);
export const random = (i: number) => {
  const x = Math.sin(i * 1327.42) * 3456.945;
  return x - Math.floor(x);
};
