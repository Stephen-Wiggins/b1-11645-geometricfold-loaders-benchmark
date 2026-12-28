# 36 项自动化验收标准（B1-11645 / #02634 GeometricFold Loaders）

所有 36 项（`V-01..V-12`、`F-01..F-14`、`Q-01..Q-10`）由 `04_rubric/verify_rubric.mjs --strict --report 04_rubric/rubric_report.json` 在真实 Chromium 浏览器中实测判定（是/否）：

- **视觉维度（`V-01..V-12`）**：页眉松墨绿 `rgb(19, 42, 35)`、主舞台描边翡翠青 `rgb(15, 118, 110)`、HUD 时间/图层/阶段可见、`840×540` 三联 Showcase Grid 三件套同屏展示、24 个多边形顶点锚点、2 处热点、5 书签、3 图层独立隐藏、Reduced Motion 开关、`1440×900` & `1280×720` & `390×844` 零横向溢出、WCAG AA 对比度 `>= 4.5:1`。
- **功能维度（`F-01..F-14`）**：Play/Reset/1x↔2x 受控时钟倍速加倍、首尾书签跳转、滑块拉动、2 热点切换、3 图层独立开关、`.svg` XML 导出经 `DOMParser` 校验、Reduced Motion 禁用 Play、Seed 切换（`203445` vs `314`）与模式切换（`showcase-grid` → `poly-morph`）、分时刻 `0s→2s→4s→8s` 顶点位移与回退 `2.0s` 比特级复现。
- **定量维度（`Q-01..Q-10`）**：零 `console.error` / `pageerror`、恒定 `24` 顶点、零布局回流（舞台包围盒与控件位置全程零位移）且三动效并发播放下交互点击响应延迟 `< 50ms`、图层归 `0 / 3`、导出 `.svg` 节点属性与 DOM 100% 一致、视口无溢宽、`typecheck && build` 退出码 0、输入素材 SHA256SUMS 完整。
