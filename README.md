# GeometricFold Loaders #11645（#02634）

Visual Coding B1 基准题：`SVG + HTML5 Canvas2D + TypeScript` 构建的纯合成层折纸立方、脉冲声波与 24 顶点多边形变形无阻塞加载动效套件。

## 四部分同仓结构
- `01_prompt/`：三轮委托原始需求（`prompt.md`、`prompt_evolution.md`）
- `02_inputs/`：脱敏基准配置 `spec_11645_geometricfold_.json`、矢量蓝图 `blueprint_11645.svg`、`SHA256SUMS`
- `03_solution/`：React 19 + TypeScript 5.8 + Vite 6 参考成品（`PolyMorphLoader.ts`、`WaveSpinnerSvg.ts`、`ShowcaseGrid.tsx`）
- `04_rubric/`：36 项是/否 Rubric（`rubric.json`、`RUBRIC.md`）、Playwright 实测 `verify_rubric.mjs`、离线打包 `offline.mjs`、来源去重 `provenance_dedup_check.mjs`
- `GeometricFold-02634.html`：零外网请求的离线单文件试玩包

## 一键运行与验收
```bash
npm ci --prefix 03_solution
npm run --prefix 03_solution typecheck && npm run --prefix 03_solution build
node 04_rubric/verify_rubric.mjs --strict --report 04_rubric/rubric_report.json
node 04_rubric/provenance_dedup_check.mjs --strict
node 04_rubric/offline.mjs
```
