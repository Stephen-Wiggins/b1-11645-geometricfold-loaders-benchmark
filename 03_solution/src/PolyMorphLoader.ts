import { range, num, tau, random } from "./Studio";
type Vec = [number, number, number];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const cross = ([a, b, c]: Vec, [x, y, z]: Vec): Vec => [
  b * z - c * y,
  c * x - a * z,
  a * y - b * x,
];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const smooth = (v: number) => v * v * (3 - 2 * v);
export function foldValue(t: number) {
  return smooth(0.5 - 0.5 * Math.cos(((t - 2) * tau) / 4));
}
export function origami(t: number, seed: number) {
  const phase = (t * tau) / 8,
    opened = foldValue(t);
  const az =
      Math.PI / 4 + 0.36 * Math.sin(phase * 2) + 0.14 * (random(seed) - 0.5),
    el = Math.asin(1 / Math.sqrt(3)) + 0.24 * opened;
  const right: Vec = [Math.cos(az), 0, -Math.sin(az)],
    toward: Vec = [Math.sin(az), 0, Math.cos(az)],
    up: Vec = [0, 1, 0];
  const vertical = add(mul(toward, Math.sin(el)), mul(up, -Math.cos(el))),
    gaze = cross(vertical, right);
  const scale = 51 / (1 + 0.94 * opened);
  const proj = (p: Vec) => [
    dot(right, p) * scale,
    dot(vertical, p) * scale - 55 * opened,
  ];
  const faces: { id: number; base: Vec; u: Vec; v: Vec }[] = [];
  faces.push({ id: 0, base: [-1, -1, -1], u: [2, 0, 0], v: [0, 0, 2] });
  // The four walls share their lower edge with the base. The lid moves with the rear wall.
  for (const i of range(4)) {
    const n: Vec = [Math.sin((i * tau) / 4), 0, Math.cos((i * tau) / 4)],
      u = mul(cross(up, n), 2);
    const base = add(add(n, mul(u, -0.5)), [0, -1, 0]);
    const h = opened * (1.56 - 0.1 * (i % 2)),
      v = mul(add(mul(n, Math.sin(h)), mul(up, Math.cos(h))), 2);
    faces.push({ id: i + 1, base, u, v });
    if (i === 2) {
      const b = h - Math.PI / 2 + opened * 1.56;
      faces.push({
        id: 5,
        base: add(base, v),
        u,
        v: mul(add(mul(n, Math.sin(b)), mul(up, Math.cos(b))), 2),
      });
    }
  }
  const vertices = faces.flatMap((f) =>
    [
      f.base,
      add(f.base, f.u),
      add(f.base, f.v),
      add(add(f.base, f.u), f.v),
    ].map(proj),
  );
  const minmax = (i: number) => {
    let s = vertices.map((v) => v[i]);
    return (Math.min(...s) + Math.max(...s)) / 2;
  };
  const dx = minmax(0),
    dy = minmax(1);
  return faces
    .map(({ id, base, u, v }) => {
      const middle = add(base, mul(add(u, v), 0.5)),
        normal = mul(cross(u, v), 0.25),
        light = dot(normal, [-0.62, 0.82, 0.46]);
      const point = (a: number, b: number) => {
        const q = proj(add(base, add(mul(u, a), mul(v, b))));
        return num(q[0] - dx) + "," + num(q[1] - dy);
      };
      const A = point(0, 0),
        B = point(1, 0),
        C = point(1, 1),
        D = point(0, 1),
        P = point(0.34, 0.56),
        Q = point(0.56, 0.72),
        E = point(0, 0.28),
        F = point(0.66, 1);
      const patches = [
        [A, B, C, D],
        [B, C, D],
        [A, B, P],
        [D, P, B],
        [E, P, D],
        [D, Q, B],
        [Q, F, B],
        [F, C, B],
      ];
      return {
        id,
        depth: dot(gaze, middle),
        light,
        outline: patches[0].join(" "),
        patches: patches.map((p) => p.join(" ")),
      };
    })
    .sort((a, b) => a.depth - b.depth);
}
// Each key silhouette retains its exact corners. Extra collinear samples keep all paths at 24 points.
function profile(n: number) {
  const corner = (k: number) => {
    const a = (k * tau) / n - Math.PI / 2 + (n === 4 ? Math.PI / 4 : 0),
      r = n === 10 && k % 2 ? 0.51 : 1;
    return [r * Math.cos(a), r * Math.sin(a)];
  };
  const out: number[][] = [];
  for (let i = 0; i < n; i++) {
    const a = corner(i),
      b = corner(i + 1),
      len = Math.round(((i + 1) * 24) / n) - Math.round((i * 24) / n);
    for (let j = 0; j < len; j++)
      out.push([
        a[0] + ((b[0] - a[0]) * j) / len,
        a[1] + ((b[1] - a[1]) * j) / len,
      ]);
  }
  return out;
}
const profiles = [3, 4, 6, 8, 10].map(profile);
export function polygon(t: number) {
  const k = Math.min(3, Math.floor(t / 2)),
    f = smooth(t / 2 - k);
  return profiles[k]
    .map((pt, i) =>
      pt
        .map((v, j) => num(99 * (v + (profiles[k + 1][i][j] - v) * f)))
        .join(","),
    )
    .join(" ");
}
