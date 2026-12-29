import { useLanguage } from "./Locale";
import { useLayoutEffect, useRef } from "react";
import vertex from "./screen.glsl?raw";
import light from "./light.glsl?raw";
import trace from "./trace.glsl?raw";
import model from "./paper.glsl?raw";
import { tau, random } from "./Studio";
import additional from "./pleats.glsl?raw";
import { polygon } from "./PolyMorphLoader";
import { magnitude } from "./WaveSpinnerSvg";
export type Frame = {
  mode: number;
  t: number;
  seed: number;
  layers: boolean[];
  percent: number;
  fail: () => void;
};
function create(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    preserveDrawingBuffer: true,
    depth: false,
  });
  if (!gl) throw new Error("WebGL 2 unavailable");
  const program = gl.createProgram()!;
  for (const [type, text] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, [light, model, additional, trace].join("\n")],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(
        gl.getShaderInfoLog(shader) || "Shader compilation failed",
      );
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program) || "Link failed");
  const table = new Map<string, WebGLUniformLocation | null>();
  const u = (k: string) => {
    if (!table.has(k)) table.set(k, gl.getUniformLocation(program, k));
    return table.get(k)!;
  };
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  const rendererName = String(
    (dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) ||
      gl.getParameter(gl.RENDERER) ||
      "",
  );
  const soft = /SwiftShader|llvmpipe|Software/i.test(rendererName);
  return {
    destroy: () => gl.deleteProgram(program),
    paint: (state: Frame, w: number, h: number) => {
      const { mode, t, seed, layers, percent } = state;
      const ratio = soft
        ? Math.min(Math.max(devicePixelRatio, 0.75), 0.75)
        : Math.min(
            Math.max(devicePixelRatio, 1.72),
            2.5,
            Math.sqrt(2540000 / Math.max(1, w * h)),
          );
      const W = Math.max(1, Math.round(w * ratio)),
        H = Math.max(1, Math.round(h * ratio));
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      gl.useProgram(program);
      gl.uniform1f(u("phase"), (tau * t) / 8);
      gl.uniform1f(
        u("variation"),
        seed === 203445 ? 0 : (random(seed) - 0.5) * 3.9,
      );
      gl.uniform1f(u("amount"), percent / 100);
      gl.uniform3f(u("layers"), +layers[0], +layers[1], +layers[2]);
      gl.uniform1f(u("shapeShift"), random(seed));
      gl.uniform1f(u("amplitude"), magnitude(t, seed));
      const outline = polygon(t)
        .split(/[ ,]/)
        .map((n) => Number(n) / 99);
      gl.uniform2fv(u("outline[0]"), outline);
      const stack = w < 680 && !mode,
        count = mode ? 1 : 3;
      for (let j = 0; j < count; j++) {
        const x = stack ? 0 : Math.round((j * W) / count),
          end = stack ? W : Math.round(((j + 1) * W) / count);
        const y = stack ? Math.round(((2 - j) * H) / 3) : 0,
          up = stack ? Math.round(((3 - j) * H) / 3) : H;
        const width = end - x,
          height = up - y,
          span =
            mode && w > 710
              ? Math.min(width * 0.86, height * 1.05)
              : Math.min(
                  width * 0.983,
                  (height - ratio * (stack ? 90 : 118)) * 1.055,
                );
        gl.viewport(x, y, width, height);
        gl.uniform2f(u("origin"), x, y);
        gl.uniform2f(u("size"), width, height);
        gl.uniform1f(u("renderSpan"), Math.max(1, span));
        gl.uniform1f(
          u("offsetY"),
          -ratio * (stack ? 4 : mode && w > 710 ? 0 : 18),
        );
        gl.uniform1i(u("preset"), mode ? mode - 1 : j);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    },
  };
}
export function Material(props: Frame) {
  const { cn } = useLanguage();
  const node = useRef<HTMLCanvasElement>(null),
    current = useRef(props),
    paint = useRef<() => void>(() => {});
  current.current = props;
  useLayoutEffect(() => {
    const canvas = node.current!;
    let frame: ReturnType<typeof create> | undefined;
    let w = canvas.clientWidth,
      h = canvas.clientHeight;
    const onLoss = (e: Event) => {
      e.preventDefault();
      current.current.fail();
    };
    try {
      frame = create(canvas);
    } catch (e) {
      console.warn(e);
      current.current.fail();
      return;
    }
    const resize = new ResizeObserver(([entry]) => {
      w = entry.contentRect.width;
      h = entry.contentRect.height;
      paint.current();
    });
    canvas.addEventListener("webglcontextlost", onLoss);
    paint.current = () => {
      if (w && h) frame?.paint(current.current, w, h);
    };
    resize.observe(canvas);
    return () => {
      resize.disconnect();
      canvas.removeEventListener("webglcontextlost", onLoss);
      frame?.destroy();
    };
  }, []);
  useLayoutEffect(() => paint.current());
  return (
    <canvas
      ref={node}
      className="material"
      data-testid="material"
      role="img"
      aria-label={cn ? "烫金纸雕" : "Paper sculptures with foil edges"}
    />
  );
}
export function savePlate(name: string) {
  const plate = document.querySelector<HTMLCanvasElement>("canvas.material");
  if (!plate) return;
  // Freeze the frame on click, including when animation frames have stopped.
  const pixels = atob(plate.toDataURL("image/png").split(",")[1]);
  const bytes = new Uint8Array(pixels.length);
  for (let i = 0; i < pixels.length; i++) bytes[i] = pixels.charCodeAt(i);
  const blob = new Blob([bytes], { type: "image/png" });
  const a = document.createElement("a");
  a.download = name + ".png";
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
