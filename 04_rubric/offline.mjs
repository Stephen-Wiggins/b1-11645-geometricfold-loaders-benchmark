import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIST = path.join(ROOT, "03_solution/dist");
const OUT_HTML = path.join(ROOT, "GeometricFold-02634.html");

const distHtml = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
const assetsDir = path.join(DIST, "assets");
const files = fs.readdirSync(assetsDir);

let css = "";
let js = "";
for (const f of files) {
  const txt = fs.readFileSync(path.join(assetsDir, f), "utf8");
  if (f.endsWith(".css")) css += txt + "\n";
  if (f.endsWith(".js")) js += txt + "\n";
}

const lic = fs.readFileSync(path.join(ROOT, "LICENSE"), "utf8").replace(/-->/g, "-- >");

let single = distHtml
  .replace(/<link[^>]*rel="stylesheet"[^>]*>/g, "")
  .replace(/<script[^>]*type="module"[^>]*><\/script>/g, "");

single = single.replace(
  "</head>",
  () => `  <style>\n${css}\n  </style>\n</head>`,
);
single = single.replace(
  "</body>",
  () => `  <!-- License (MIT): ${lic.split("\n")[0]} -->\n  <script type="module">\n${js}\n  </script>\n</body>`,
);

fs.writeFileSync(OUT_HTML, single, "utf8");
console.log(JSON.stringify({ out: path.basename(OUT_HTML), bytes: fs.statSync(OUT_HTML).size }));
