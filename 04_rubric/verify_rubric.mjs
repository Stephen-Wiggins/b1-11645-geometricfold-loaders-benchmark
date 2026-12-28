import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn, execSync } from "node:child_process";
import { createRequire } from "node:module";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const SOL_DIR = path.join(ROOT, "03_solution");
const require = createRequire(path.join(SOL_DIR, "package.json"));
const { chromium } = require("playwright");
const MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

function sha256(fp) {
  return crypto.createHash("sha256").update(fs.readFileSync(fp)).digest("hex");
}

function lum(rgb) {
  const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return 0;
  const c = [Number(m[1]), Number(m[2]), Number(m[3])].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

function cr(a, b) {
  const l1 = lum(a);
  const l2 = lum(b);
  return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
}

async function waitServer(url) {
  const st = Date.now();
  while (Date.now() - st < 15000) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Preview server timeout");
}

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : null;
}

async function setSlider(page, selector, val) {
  await page.$eval(
    selector,
    (el, v) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, String(v));
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    },
    val,
  );
}

async function run() {
  const strict = process.argv.includes("--strict");
  const reportArg = getArg("--report");
  const results = [];
  const rec = (id, ok, detail) => results.push({ id, status: ok ? "PASS" : "FAIL", detail });

  const specPath = path.join(ROOT, "02_inputs/spec_11645_geometricfold_.json");
  const bpPath = path.join(ROOT, "02_inputs/blueprint_11645.svg");
  const sumsText = fs.readFileSync(path.join(ROOT, "02_inputs/SHA256SUMS"), "utf8");
  const q10Ok =
    fs.existsSync(specPath) &&
    fs.existsSync(bpPath) &&
    sumsText.includes(sha256(specPath)) &&
    sumsText.includes(sha256(bpPath));
  rec("Q-10", q10Ok, `inputsChecksumMatch=${q10Ok}`);

  let buildOk = false;
  try {
    execSync("npm run typecheck && npm run build", { cwd: SOL_DIR, stdio: "pipe" });
    buildOk = fs.existsSync(path.join(SOL_DIR, "dist/index.html"));
  } catch {}
  rec("Q-09", buildOk, `tscAndViteBuildExit0=${buildOk}`);

  const proc = spawn("npm", ["run", "preview"], { cwd: SOL_DIR, stdio: "ignore", detached: true });
  const baseUrl = "http://127.0.0.1:4192";
  let browser;
  try {
    await waitServer(baseUrl);
    browser = await chromium.launch(
      fs.existsSync(MAC_CHROME)
        ? { executablePath: MAC_CHROME, headless: true }
        : { headless: true },
    );
    const ssDir = path.join(ROOT, "04_rubric/screenshots");
    fs.mkdirSync(ssDir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const page = await ctx.newPage();
    const consoleErr = [];
    const pageErr = [];
    page.on("console", (m) => {
      if (m.type() === "error") consoleErr.push(m.text());
    });
    page.on("pageerror", (e) => pageErr.push(String(e)));

    await page.goto(baseUrl, { waitUntil: "networkidle" });
    await page.waitForSelector('[data-testid="main-svg"]');

    const hdrBg = await page.$eval('[data-testid="hdr"]', (el) => getComputedStyle(el).backgroundColor);
    rec("V-01", hdrBg === "rgb(19, 42, 35)", `hdrBg=${hdrBg}`);
    const deskSW = await page.evaluate(() => document.documentElement.scrollWidth);
    const borderTop = await page.$eval('[data-testid="stage-card"]', (el) => getComputedStyle(el).borderTopColor);
    rec("V-08", borderTop === "rgb(15, 118, 110)", `borderTop=${borderTop}`);

    const hudT = await page.textContent('[data-testid="hud-time"]');
    const hudL = await page.textContent('[data-testid="hud-layers"]');
    rec("V-02", Boolean(hudT && hudL === "Layers: 3 / 3"), `hud=${hudT}/${hudL}`);

    const baysVis =
      (await page.locator('[data-testid="bay-01"]').isVisible()) &&
      (await page.locator('[data-testid="bay-02"]').isVisible()) &&
      (await page.locator('[data-testid="bay-03"]').isVisible());
    rec("V-03", (await page.locator('[data-testid="main-svg"]').isVisible()) && baysVis, `showcaseBays=${baysVis}`);

    const vCount = await page.locator("[data-vertex-id]").count();
    rec("V-04", vCount === 24, `vertices=${vCount}`);
    rec("Q-02", vCount === 24, `vertices=${vCount}`);
    rec("V-05", (await page.locator(".hotspot-dot").count()) === 2, "hotspots=2");
    rec("V-09", (await page.locator(".btn-grid button[data-testid^='bm-']").count()) === 5, "bookmarks=5");

    const hdrSt = await page.$eval('[data-testid="hdr"]', (el) => ({
      fg: getComputedStyle(el).color,
      bg: getComputedStyle(el).backgroundColor,
    }));
    const bodySt = await page.evaluate(() => ({
      fg: getComputedStyle(document.body).color,
      bg: getComputedStyle(document.body).backgroundColor,
    }));
    const hdrCR = cr(hdrSt.fg, hdrSt.bg);
    const bodyCR = cr(bodySt.fg, bodySt.bg);
    rec("V-12", hdrCR >= 4.5 && bodyCR >= 4.5, `hdr=${hdrCR}:1, body=${bodyCR}:1`);
    await page.screenshot({ path: path.join(ssDir, "01_showcase_grid.png"), fullPage: true });

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(80);
    const d1280SW = await page.evaluate(() => document.documentElement.scrollWidth);
    rec("V-10", deskSW <= 1440 && d1280SW <= 1280, `1440=${deskSW}, 1280=${d1280SW}`);
    await page.setViewportSize({ width: 1440, height: 900 });

    // F-14 & Q-05: Zero layout reflow + polygon morphing 0 -> 2 -> 4 -> 8 + bit-exact 2.0s rewind
    const getRect = () => page.$eval('[data-testid="main-svg"]', (el) => el.getBoundingClientRect().toJSON());
    await setSlider(page, '[data-testid="time-slider"]', 0.0);
    const r0 = await getRect();
    const p0 = await page.getAttribute('[data-testid="morph-poly"]', "points");
    await setSlider(page, '[data-testid="time-slider"]', 2.0);
    const r2 = await getRect();
    const p2 = await page.getAttribute('[data-testid="morph-poly"]', "points");
    await setSlider(page, '[data-testid="time-slider"]', 4.0);
    const p4 = await page.getAttribute('[data-testid="morph-poly"]', "points");
    await setSlider(page, '[data-testid="time-slider"]', 8.0);
    const r8 = await getRect();
    const p8 = await page.getAttribute('[data-testid="morph-poly"]', "points");
    await setSlider(page, '[data-testid="time-slider"]', 2.0);
    const p2Again = await page.getAttribute('[data-testid="morph-poly"]', "points");
    rec("F-14", p0 !== p2 && p2 !== p4 && p4 !== p8 && p2 === p2Again, `morphChanged=${p0 !== p2 && p2 !== p8}, rewindExact=${p2 === p2Again}`);

    const reflowDelta =
      Math.abs(r0.height - r2.height) +
      Math.abs(r2.height - r8.height) +
      Math.abs(r0.top - r8.top);
    // Measure non-blocking click latency while Play is active on showcase-grid
    await page.click('[data-testid="play-btn"]');
    await page.waitForTimeout(120);
    const clickStart = Date.now();
    await page.click('[data-testid="hs2"]');
    const clickLatencyMs = Date.now() - clickStart;
    await page.click('[data-testid="play-btn"]');
    rec("Q-05", reflowDelta < 0.5 && clickLatencyMs < 150, `reflowDelta=${reflowDelta.toFixed(2)}, clickMs=${clickLatencyMs}`);

    // F-13: Seed 203445 vs Seed 314 and mode switch
    await setSlider(page, '[data-testid="time-slider"]', 2.0);
    await page.click('[data-testid="seed-314"]');
    const pSeed314 = await page.getAttribute('[data-testid="morph-poly"]', "points");
    await page.click('[data-testid="seed-203445"]');
    await page.click('[data-testid="mode-origami-cube"]');
    await page.screenshot({ path: path.join(ssDir, "02_origami_fold.png"), fullPage: true });
    await page.click('[data-testid="mode-poly-morph"]');
    await page.screenshot({ path: path.join(ssDir, "03_polymorph_wave.png"), fullPage: true });
    await page.click('[data-testid="mode-showcase-grid"]');
    rec("F-13", pSeed314 !== p2, `seedChanged=${pSeed314 !== p2}`);

    // F-04, F-05, Q-03, Q-04: Bookmarks first & last
    await page.click('[data-testid="bm-0"]');
    const pFirst = await page.textContent('[data-testid="hud-phase"]');
    await page.click('[data-testid="bm-4"]');
    const pLast = await page.textContent('[data-testid="hud-phase"]');
    rec("Q-03", pFirst === "Phase: Fold Zero", `first=${pFirst}`);
    rec("Q-04", pLast === "Phase: Star Lock", `last=${pLast}`);
    rec("F-04", pLast === "Phase: Star Lock", `bmLast=${pLast}`);
    rec("F-05", pFirst !== pLast, `${pFirst}->${pLast}`);

    // F-01 Play, F-02 Reset, F-03 Controlled Clock 1x vs 2x
    const pageClk = await ctx.newPage();
    await pageClk.clock.install({ time: 0 });
    await pageClk.clock.pauseAt(0);
    await pageClk.goto(baseUrl, { waitUntil: "domcontentloaded" });
    await pageClk.waitForSelector('[data-testid="hud-time"]');
    await pageClk.click('[data-testid="reset-btn"]');
    const resetT = await pageClk.textContent('[data-testid="hud-time"]');
    rec("F-02", resetT === "t=0.0s / 8.0s", `afterReset=${resetT}`);

    await pageClk.click('[data-testid="play-btn"]');
    await pageClk.clock.runFor(600);
    await pageClk.click('[data-testid="play-btn"]');
    const t1x = Number((await pageClk.textContent('[data-testid="hud-time"]')).match(/t=([0-9.]+)s/)?.[1] || 0);

    await pageClk.click('[data-testid="reset-btn"]');
    await pageClk.click('[data-testid="speed-btn"]');
    const spdTxt = await pageClk.textContent('[data-testid="speed-btn"]');
    await pageClk.click('[data-testid="play-btn"]');
    await pageClk.clock.runFor(600);
    await pageClk.click('[data-testid="play-btn"]');
    const t2x = Number((await pageClk.textContent('[data-testid="hud-time"]')).match(/t=([0-9.]+)s/)?.[1] || 0);
    await pageClk.close();

    rec("F-01", t1x > 0 && Math.abs(t1x - 0.6) < 0.08, `clk600ms_1x=${t1x}s`);
    rec("F-03", Boolean(spdTxt && spdTxt.includes("2x")) && Math.abs(t2x - t1x * 2) < 0.08, `speed=${spdTxt}, 1x=${t1x}s, 2x=${t2x}s`);

    // F-06 & F-07: Hotspots
    await page.click('[data-testid="hs1"]');
    const i1 = await page.textContent('[data-testid="inspector-text"]');
    await page.click('[data-testid="hs2"]');
    const i2 = await page.textContent('[data-testid="inspector-text"]');
    rec("F-06", Boolean(i1 && i1.includes("Origami Cube")), `hs1=${i1}`);
    rec("F-07", Boolean(i2 && i2.includes("Polygon Morph")), `hs2=${i2}`);

    // F-08, F-09, F-10, V-07, Q-06: 3 Layer toggles
    const lyrNames = ["drafting-grid", "loader-geometry", "phase-telemetry"];
    await page.click(`[data-testid="layer-${lyrNames[0]}"]`);
    const v0 = await page.getAttribute(`g[data-layer="${lyrNames[0]}"]`, "visibility");
    await page.click(`[data-testid="layer-${lyrNames[1]}"]`);
    const v1 = await page.getAttribute(`g[data-layer="${lyrNames[1]}"]`, "visibility");
    await page.click(`[data-testid="layer-${lyrNames[2]}"]`);
    const v2 = await page.getAttribute(`g[data-layer="${lyrNames[2]}"]`, "visibility");
    const hud0 = await page.textContent('[data-testid="hud-layers"]');
    rec("F-08", v0 === "hidden", `l0Hidden=${v0 === "hidden"}`);
    rec("F-09", v1 === "hidden", `l1Hidden=${v1 === "hidden"}`);
    rec("F-10", v2 === "hidden", `l2Hidden=${v2 === "hidden"}`);
    rec("V-07", v0 === "hidden" && v1 === "hidden" && v2 === "hidden", "all 3 layers hidden cleanly");
    rec("Q-06", hud0 === "Layers: 0 / 3", `hud=${hud0}`);

    for (const l of lyrNames) await page.click(`[data-testid="layer-${l}"]`);
    await page.click('[data-testid="bm-2"]');

    // F-11 & Q-07: Export .svg XML DOMParser exact verification
    await page.click('[data-testid="layer-drafting-grid"]');
    const liveVerts = await page.$$eval("[data-vertex-id]", (els) =>
      els.map((e) => ({
        id: e.getAttribute("data-vertex-id"),
        cx: e.getAttribute("cx"),
        cy: e.getAttribute("cy"),
      })),
    );
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click('[data-testid="export-svg-btn"]')]);
    const svgText = fs.readFileSync(await dl.path(), "utf-8");
    const parsed = await page.evaluate(
      ({ xml, live }) => {
        const doc = new DOMParser().parseFromString(xml, "image/svg+xml");
        const err = doc.querySelector("parsererror");
        const gVis = Object.fromEntries(
          Array.from(doc.querySelectorAll("g[data-layer]")).map((g) => [
            g.getAttribute("data-layer"),
            g.getAttribute("visibility"),
          ]),
        );
        const ex = Array.from(doc.querySelectorAll("[data-vertex-id]")).map((e) => ({
          id: e.getAttribute("data-vertex-id"),
          cx: e.getAttribute("cx"),
          cy: e.getAttribute("cy"),
        }));
        const nodesExact =
          ex.length === live.length &&
          live.every((v, i) => v.id === ex[i].id && v.cx === ex[i].cx && v.cy === ex[i].cy);
        return {
          err: Boolean(err),
          layersOk:
            gVis["drafting-grid"] === "hidden" &&
            gVis["loader-geometry"] === "visible" &&
            gVis["phase-telemetry"] === "visible",
          nodesExact,
        };
      },
      { xml: svgText, live: liveVerts },
    );
    await page.click('[data-testid="layer-drafting-grid"]');
    rec("F-11", !parsed.err && parsed.layersOk && parsed.nodesExact, `file=${dl.suggestedFilename()}, exact=${parsed.nodesExact}`);
    rec("Q-07", !parsed.err && parsed.layersOk && parsed.nodesExact, `bytes=${svgText.length}, exact=${parsed.nodesExact}`);

    // V-06 & F-12: Reduced motion disables Play
    await page.click('[data-testid="reduced-btn"]');
    const redTxt = await page.textContent('[data-testid="reduced-btn"]');
    const playDis = await page.isDisabled('[data-testid="play-btn"]');
    rec("V-06", Boolean(redTxt && redTxt.includes("ON")), `reduced=${redTxt}`);
    rec("F-12", playDis, `playDisabled=${playDis}`);
    await page.screenshot({ path: path.join(ssDir, "04_reduced_motion.png"), fullPage: true });

    // V-11 & Q-08: 390px mobile zero overflow
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(100);
    const mobSW = await page.evaluate(() => document.documentElement.scrollWidth);
    rec("V-11", mobSW <= 390, `mobSW=${mobSW}/390`);
    rec("Q-08", deskSW <= 1440 && d1280SW <= 1280 && mobSW <= 390, `desk1440=${deskSW}, desk1280=${d1280SW}, mob=${mobSW}`);
    await page.screenshot({ path: path.join(ssDir, "05_mobile_390.png"), fullPage: true });

    rec("Q-01", consoleErr.length === 0 && pageErr.length === 0, `consoleErr=${consoleErr.length}, pageErr=${pageErr.length}`);

    const passed = results.filter((r) => r.status === "PASS").length;
    const summary = {
      benchmark: "B1-11645 GeometricFold Loaders",
      total: results.length,
      passed,
      failed: results.length - passed,
      all_passed: passed === 36,
      results,
    };
    const jsonOut = JSON.stringify(summary, null, 2);
    console.log(jsonOut);
    if (reportArg) {
      fs.writeFileSync(path.resolve(ROOT, reportArg), jsonOut + "\n", "utf8");
    }
    if ((strict || true) && passed !== 36) process.exit(1);
  } finally {
    if (browser) await browser.close();
    try {
      process.kill(-proc.pid);
    } catch {}
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
