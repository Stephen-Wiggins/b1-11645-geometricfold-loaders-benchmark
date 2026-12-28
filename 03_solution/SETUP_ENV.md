# 运行环境与复现说明（#11645）

- 运行环境：Node.js 22 LTS（见 `.nvmrc`）、React 19、TypeScript 5.8、Vite 6、Playwright 1.52+（零外部网络/API Key/GPU 依赖）。
- 启动本地开发服务：`npm ci --prefix 03_solution && npm run --prefix 03_solution dev`（访问 `127.0.0.1:5192`）。
- 无头自动验收：在仓库根目录执行 `node 04_rubric/verify_rubric.mjs --strict --report 04_rubric/rubric_report.json`（Linux 首次运行需在 `03_solution` 执行 `npx playwright install --with-deps chromium`）。
