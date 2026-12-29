import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const cwd = path.join(root, "03_solution"),
  { chromium } = createRequire(path.join(cwd, "package.json"))("playwright");
const spec = JSON.parse(
  fs.readFileSync(
    "02_inputs/" + fs.readdirSync("02_inputs").find((s) => s.endsWith(".json")),
  ),
);
const orb = spec.problemCode === "02631",
  file = orb ? "KineticOrb-02631.html" : "GeometricFold-02634.html";
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, passed: !!ok, detail });
  console.log(ok ? "PASS" : "FAIL", name, detail);
};
const hash = (s) => createHash("sha256").update(s).digest("hex");
const inputs = fs
  .readFileSync("02_inputs/SHA256SUMS", "utf8")
  .trim()
  .split(/\r?\n/)
  .map((s) => s.split(/\s+/));
check(
  "输入稿与规格校验和",
  inputs.length === 2 &&
    inputs.every(
      ([h, f]) => hash(fs.readFileSync(path.join("02_inputs", f))) === h,
    ),
);
execFileSync("npm", ["run", "build"], { cwd, stdio: "inherit" });
const submitted = hash(fs.readFileSync(file));
execFileSync(process.execPath, ["04_rubric/offline.mjs"]);
check("离线文件由当前源码重建", hash(fs.readFileSync(file)) === submitted);
let browser = await chromium.launch(
  fs.existsSync("/Applications/Google Chrome.app")
    ? { channel: "chrome" }
    : { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
);
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1440, height: 900 },
    hasTouch: true,
    reducedMotion: "no-preference",
  });
  page.setDefaultTimeout(15000);
  const err = [],
    requests = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  page.on("pageerror", (e) => err.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") err.push(m.text());
  });
  const el = (s) => page.getByTestId(s),
    click = (id) => el(id).click(),
    svg = el("main-svg");
  const state = () => page.evaluate(() => window.__LOADER_DEBUG__.getState());
  const seek = async (t) => {
    await page.evaluate((ms) => window.__LOADER_DEBUG__.seekMs(ms), t * 1000);
    await page.waitForFunction(
      (t) => window.__LOADER_DEBUG__.getState().t === t,
      t,
    );
  };
  const stage = async () => hash(await svg.innerHTML());
  const photo = async (key) =>
    page.screenshot({
      path: "04_rubric/screenshots/" + key + ".png",
      fullPage: true,
    });
  await page.addInitScript(() => {
    new MutationObserver((_, m) => {
      let h = document.querySelector("[data-testid=hud-time]");
      if (h) {
        window.initial = h.textContent;
        m.disconnect();
      }
    }).observe(document, { subtree: true, childList: true });
  });
  await page.goto(pathToFileURL(path.join(root, file)).href);
  await svg.waitFor();
  await page.waitForFunction(() => !!window.__LOADER_DEBUG__);
  check(
    "首帧从 0.00 秒开始",
    await page.evaluate(() => window.initial.startsWith("0.00")),
  );
  check(
    "主舞台 SVG 坐标",
    (await svg.getAttribute("viewBox")) ===
      "0 0 " + spec.viewBox.width + " 540",
    await svg.getAttribute("viewBox"),
  );
  check(
    "顶部配色",
    (await page
      .locator("header")
      .evaluate((e) => getComputedStyle(e).backgroundColor)) ===
      (orb ? "rgb(18, 17, 29)" : "rgb(19, 42, 35)"),
  );
  const base = await svg.boundingBox();
  await page.waitForTimeout(340);
  const initialState = await state();
  check(
    "首 340ms 自动播放超过 0.26s",
    initialState.t > 0.26 && initialState.playing,
    initialState.t,
  );
  const hotspot = el("hs1");
  const response = await hotspot.evaluate(
    (e) =>
      new Promise((resolve) => {
        const m = new MutationObserver(() => {
          if (e.getAttribute("aria-pressed") === "true") {
            m.disconnect();
            resolve(performance.now() - start);
          }
        });
        m.observe(e, { attributes: true });
        const start = performance.now();
        e.click();
      }),
  );
  check(
    "播放中热点单击到面板 DOM 更新小于 50ms",
    response < 50,
    response.toFixed(2) + "ms",
  );
  const locale = () => page.evaluate(() => document.documentElement.lang);
  const title = () => page.locator("h1").innerText();
  check(
    "默认中文，热点说明已翻译",
    (await locale()) === "zh-CN" &&
      /[一-龥]/.test(await page.locator(".note").innerText()),
  );
  const beforeLang = (await state()).t;
  await click("lang-en");
  check(
    "播放中切换英语，说明更新且时钟继续",
    (await locale()) === "en" &&
      (await title()) === (orb ? "Atomic Fusion" : "Motion studies") &&
      !/[一-龥]/.test(await page.locator(".note").innerText()) &&
      (await state()).playing &&
      (await state()).t >= beforeLang,
  );
  await click("lang-zh");
  const delta = await svg.boundingBox();
  check(
    "播放期间舞台不位移",
    Object.keys(base).every((k) => base[k] === delta[k]),
  );
  await click("hs1");
  await click("play-btn");
  const frozen = await stage();
  await page.waitForTimeout(350);
  check(
    "暂停后 SVG 不变",
    frozen === (await stage()) && !(await state()).playing,
  );
  await click("reset-btn");
  check("归零", (await state()).t === 0);
  await page.getByRole("button", { name: "前进 0.1 秒" }).click();
  check("固定步长 0.1s", (await state()).t === 0.1);
  for (const speed of [1, 2]) {
    if (speed === 2) await click("speed-btn");
    await click("reset-btn");
    await click("play-btn");
    const [elapsed, observed] = await page.evaluate(async () => {
      const read = () => window.__LOADER_DEBUG__.getState().t;
      const nextTick = (prev) =>
        new Promise((resolve) => {
          const poll = () => {
            const cur = read();
            if (cur !== prev) resolve([performance.now(), cur]);
            else requestAnimationFrame(poll);
          };
          requestAnimationFrame(poll);
        });
      const [a, t] = await nextTick(read());
      await new Promise((r) => setTimeout(r, 1000));
      const [b, t2] = await nextTick(read());
      return [(b - a) / 1000, t2 - t];
    });
    check(
      speed + "× 时钟",
      Math.abs(observed / elapsed - speed) < 0.2,
      (observed / elapsed).toFixed(3),
    );
    await click("play-btn");
  }
  await click("speed-btn");
  let stamps = [];
  for (let i = 0; i < 5; i++) {
    await click("bm-" + i);
    stamps.push((await state()).t);
  }
  check(
    "五个时间书签",
    stamps.every((t, i) => t === spec.bookmarks[i].t),
    stamps,
  );
  const plate = el("material");
  const sample = () =>
    plate.evaluate((canvas) => {
      const gl = canvas.getContext("webgl2"),
        data = new Uint8Array(canvas.width * canvas.height * 4);
      gl.readPixels(
        0,
        0,
        canvas.width,
        canvas.height,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        data,
      );
      let a = 0,
        low = 255,
        high = 0;
      for (let j = 0; j < data.length; j += 412) {
        a = Math.imul(a ^ data[j], 16777619);
        low = Math.min(low, data[j]);
        high = Math.max(high, data[j]);
      }
      return [a, high - low];
    });
  check(
    "启动进入 3D 材质视图",
    (await plate.isVisible()) && (await sample())[1] > 80,
  );
  await seek(1.13);
  const first = await sample();
  await seek(4.57);
  const second = await sample();
  await seek(1.13);
  check(
    "3D 画面随时间变化且可精确回退",
    first[0] !== second[0] && first[0] === (await sample())[0],
  );
  const materialModes = spec.presets ?? spec.modes;
  const distinct = new Set();
  for (const obj of materialModes) {
    await click((orb ? "preset-" : "mode-") + obj.id);
    await page.waitForTimeout(150);
    distinct.add((await sample())[0]);
    await photo("3d-" + obj.id);
  }
  check("四个 3D 视图的实际像素不同", distinct.size === 4);
  await click((orb ? "preset-" : "mode-") + materialModes[0].id);
  await page.waitForTimeout(150);
  await seek(orb ? 3.29 : 0.21);
  await photo("desktop");
  const still = (await sample())[0],
    frozenT = (await state()).t;
  await click("lang-en");
  await page.mouse.move(0, 0);
  await photo("desktop-en");
  check(
    "切换英文后 3D 画面、暂停状态与进度一致",
    still === (await sample())[0] &&
      !(await state()).playing &&
      frozenT === (await state()).t &&
      (await el("export-png-btn").innerText()) === "Export PNG",
  );
  await click("lang-zh");
  check(
    "切回中文后 3D 帧不变",
    (await title()) === (orb ? "原子聚变" : "几何动势") &&
      still === (await sample())[0],
  );
  const canvasSize = await plate.evaluate((c) => [c.width, c.height]);
  const download = page.waitForEvent("download");
  await click("export-png-btn");
  const png = fs.readFileSync(await (await download).path());
  check(
    "PNG 签名及像素尺寸与 3D 画布一致",
    png.toString("ascii", 1, 4) === "PNG" &&
      png.readUInt32BE(16) === canvasSize[0] &&
      png.readUInt32BE(20) === canvasSize[1],
    canvasSize,
  );
  const baseLayer = (await sample())[0];
  if (!orb) await page.locator(".layerMenu").click();
  const layerPrints = new Set([baseLayer]);
  for (let j = 0; j < 3; j++) {
    await click("layer-" + j);
    layerPrints.add((await sample())[0]);
    await click("layer-" + j);
  }
  if (!orb) await page.locator(".layerMenu").click();
  check(
    "三个 3D 图层独立生效并可还原",
    layerPrints.size === 4 && (await sample())[0] === baseLayer,
  );
  const timeAtSwitch = (await state()).t;
  await click("vector-btn");
  check(
    "切至 SVG 保留时间和可见状态",
    (await state()).t === timeAtSwitch &&
      (await svg.evaluate((e) => getComputedStyle(e).opacity === "1")) &&
      (await el("export-svg-btn").isVisible()),
  );
  await seek(8);
  const savedVector = await stage();
  await click("lang-en");
  check(
    "矢量视图切换语言后保持几何与导出模式",
    savedVector === (await stage()) &&
      (await el("export-svg-btn").isVisible()) &&
      !/[一-龥]/.test(await svg.getAttribute("aria-label")),
  );
  await click("lang-zh");
  const endpoint = await stage();
  await seek(2);
  const signature = await stage();
  await seek(6.217);
  await seek(2);
  check("2s 回退后 SVG 完全一致", signature === (await stage()));
  const snapshots = new Set();
  for (const n of [spec.seed, ...spec.alternativeSeeds]) {
    if (orb) await click("seed-" + n);
    else await el("seed").selectOption(String(n));
    snapshots.add(await stage());
  }
  check("三个种子均改变几何", snapshots.size === 3);
  if (orb) await click("seed-" + spec.seed);
  else await el("seed").selectOption(String(spec.seed));
  check("恢复种子可重现", signature === (await stage()));
  const modes = spec.presets ?? spec.modes,
    seen = new Set(),
    select = (i) => click((orb ? "preset-" : "mode-") + modes[i].id);
  for (let i = 0; i < 4; i++) {
    await select(i);
    seen.add(await stage());
    if (i) await photo(modes[i].id);
  }
  check("四种显示模式", seen.size === 4);
  await select(0);
  await seek(orb ? 3.6 : 2);
  await photo("svg-desktop");
  if (orb) {
    const filter = page.locator("#kinetic-gooey");
    check(
      "液态滤镜边界",
      await filter.evaluate(
        (e) =>
          ["x", "y", "width", "height"]
            .map((k) => e.getAttribute(k))
            .join(",") === "-25%,-25%,150%,150%" &&
          !!e.querySelector("feGaussianBlur") &&
          !!e.querySelector("feColorMatrix"),
      ),
    );
    check(
      "12 颗粒子分布在三条轨道",
      (await svg
        .locator("[data-orbiter-id]")
        .evaluateAll(
          (es) =>
            new Set(es.map((e) => e.getAttribute("data-orbiter-id"))).size ===
            12,
        )) && (await svg.locator("polyline").count()) === 12,
    );
    const offsets = [];
    for (let t of [0, 4, 8]) {
      await seek(t);
      offsets.push(
        Number(await el("progress-ring").getAttribute("stroke-dashoffset")),
      );
    }
    check(
      "进度环 0、50、100% 误差小于 0.001px",
      offsets.every((v, i) => Math.abs(v - (2 - i) * Math.PI * 168) < 0.001),
      offsets,
    );
    await seek(4);
    await el("progress-slider").press("Home");
    check(
      "手动进度独立于播放时钟",
      !(await el("sync-progress-toggle").isChecked()) &&
        (await state()).t === 4 &&
        (await el("hud-progress").textContent()) === "0%",
    );
    await click("sync-progress-toggle");
    check(
      "暂停时重新同步立即恢复 50%",
      (await el("hud-progress").textContent()) === "50%",
    );
    await page.locator(".focus").click();
    const focus = await page.locator("aside").isHidden();
    await page.keyboard.press("Escape");
    check(
      "大图显示和 Esc 返回",
      focus && (await page.locator("aside").isVisible()),
    );
  } else {
    check("15 层折纸投影", (await page.locator("[data-leaf]").count()) === 15);
    await click("paper-net");
    const cube = page.locator("[data-face]"),
      poly = el("morph-poly");
    check("六个铰接面", (await cube.count()) === 6);
    const closed = await el("origami-group").innerHTML();
    await seek(0);
    check("展开和闭合不同", closed !== (await el("origami-group").innerHTML()));
    check(
      "实际声波射线数量 156",
      await el("wave-group")
        .locator("path")
        .evaluate((e) => e.getAttribute("d").split("M").length === 157),
    );
    check(
      "五条虚线声环",
      (await el("wave-group").locator("circle[stroke-dashoffset]").count()) ===
        5,
    );
    await click("paper-net");
    const samples = [];
    for (let t = 0; t <= 8; t += 0.25) {
      await seek(t);
      samples.push(await poly.getAttribute("points"));
    }
    check(
      "33 帧保持 24 个顶点",
      samples.every((s) => s.split(" ").length === 24),
    );
    const corners = (s) => {
      let pts = s.split(" ").map((v) => v.split(",").map(Number));
      return pts.filter(([x, y], i) => {
        const [a, b] = pts[(i + 1) % 24],
          [c, d] = pts[(i + 23) % 24];
        return Math.abs((a - x) * (d - y) - (c - x) * (b - y)) > 0.5;
      }).length;
    };
    const counts = samples.filter((_, i) => i % 8 === 0).map(corners);
    check("轮廓角点 3、4、6、8、10", counts.join() === "3,4,6,8,10", counts);
  }
  const layer = (i) => click("layer-" + i);
  if (!orb) await page.locator(".layerMenu").click();
  for (let i = 0; i < 3; i++) await layer(i);
  check(
    "三个图层可全部关闭",
    (await svg.locator("g[data-layer][visibility=hidden]").count()) === 3,
  );
  await layer(1);
  await layer(2);
  if (!orb) await page.locator(".layerMenu").click();
  const dl = page.waitForEvent("download");
  await click("export-svg-btn");
  const xml = fs.readFileSync(await (await dl).path(), "utf8");
  const exported = await svg.evaluate((live, xml) => {
    const doc = new DOMParser().parseFromString(xml, "image/svg+xml");
    return [
      doc.documentElement.localName === "svg" &&
        !doc.querySelector("parsererror,script,foreignObject"),
      doc.querySelectorAll('[data-layer][visibility="hidden"]').length === 1,
      Array.from(live.querySelectorAll("[data-layer]")).every((e, i) =>
        e.isEqualNode(doc.querySelectorAll("[data-layer]")[i]),
      ),
    ];
  }, xml);
  check("导出为独立 SVG", exported[0]);
  check("导出保留图层开关", exported[1]);
  check("导出图层节点等于当前帧", exported[2]);
  if (!orb) await page.locator(".layerMenu").click();
  await layer(0);
  if (!orb) await page.locator(".layerMenu").click();
  await click("play-btn");
  await page.locator(".switch:visible").click();
  check(
    "减弱动效锁定自动播放",
    (await el("play-btn").isDisabled()) && !(await state()).playing,
  );
  await click("bm-0");
  let begin = await stage();
  await click("bm-4");
  check(
    "减弱动效保留静态书签",
    begin !== (await stage()) &&
      (orb
        ? (await el("hud-progress").textContent()) === "100%"
        : (await el("morph-poly").getAttribute("points")).split(" ").length ===
          24),
  );
  if (!orb)
    check("减弱动效 8s 帧与正常 8s 帧完全一致", endpoint === (await stage()));
  await photo("reduced-end");
  await page.locator(".switch:visible").click();
  await click("material-btn");
  await seek(orb ? 3.29 : 0.21);
  await page.waitForTimeout(120);
  check(
    "矢量切回材质可正常渲染",
    (await plate.isVisible()) && (await sample())[1] > 80,
  );
  for (let [width, height] of [
    [1440, 900],
    [1280, 720],
    [768, 1024],
    [320, 650],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(110);
    check(
      width + "×" + height + " 无横向滚动",
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await photo("mobile");
  await el("lang-en").tap();
  await photo("mobile-en");
  check(
    "手机可触控切换英文且无横向溢出",
    (await locale()) === "en" &&
      (await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      )),
  );
  await el("lang-zh").tap();
  check(
    "手机可切回中文且书签不折行",
    (await locale()) === "zh-CN" &&
      (await el("bm-4").evaluate(
        (el) => el.getBoundingClientRect().height <= 40,
      )),
  );
  for (let k of [1, 2]) {
    const h = el("hs" + k);
    await h.scrollIntoViewIfNeeded();
    await h.tap();
    check(
      "手机触控热点 " + k,
      (await h.getAttribute("aria-pressed")) === "true" &&
        (await page.locator(".note").isVisible()),
    );
    await h.tap();
  }
  await click("lang-en");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await el("play-btn").waitFor();
  check(
    "系统减弱动效初次打开停在零帧",
    (await el("play-btn").isDisabled()) && (await state()).t === 0,
  );
  check("刷新后保留所选语言", (await locale()) === "en");
  await click("lang-zh");
  await page.addInitScript(() => {
    const prev = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...opts) {
      return k === "webgl2" ? null : prev.call(this, k, ...opts);
    };
  });
  await page.reload();
  await el("export-svg-btn").waitFor();
  check(
    "未启用 WebGL 时使用 SVG",
    (await el("material-btn").isDisabled()) &&
      (await svg.evaluate((e) => getComputedStyle(e).opacity === "1")),
  );
  check("离线无外部请求", requests.length === 0, requests);
  check("浏览器无控制台错误", err.length === 0, err);
} catch (e) {
  check("脚本完整执行", false, e.message);
} finally {
  await browser.close();
}
const report = {
  problem: spec.problemCode,
  total: results.length,
  passed: results.filter((r) => r.passed).length,
  results,
};
fs.writeFileSync(
  "04_rubric/rubric_report.json",
  JSON.stringify(report, null, 2),
);
if (report.total !== report.passed) process.exitCode = 1;
