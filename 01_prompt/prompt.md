# 原始委托需求：GeometricFold Loaders #11645（SVG 与动画·加载动画·专家）

## 项目背景与三轮委托演进

### Turn 1 — 建筑纸感浅色工作台、三联体展示网格与参考线框对齐
围绕 `02_inputs/blueprint_11645.svg` 与 `02_inputs/spec_11645_geometricfold_.json`，构建 **GeometricFold Loaders #11645** 无阻塞加载动效套件：
- 顶部栏采用松墨深绿 `#132A23`，主舞台描边选用翡翠青 `#0F766E` 与陶土橙 `#C2410C`，底色为温润建筑制图纸 `#F4F1EA`，文本对比度全面满足 WCAG AA（`>= 4.5:1`）。
- 构建 `840×540` SVG 主舞台与 Canvas2D 同步制图坐标背景：支持「Showcase Grid 三联同屏」与 3 个单体聚焦模式（`origami-cube`、`pulse-wave`、`poly-morph`）无缝切换。

### Turn 2 — 折纸立方、声波脉冲与 24 顶点统一多边形变形引擎
1. **折纸立方（Origami Isometric Cube Fold）**：采用等轴测 3D 投影数学逐面计算折叠角度、明暗与闭合度（`PolyMorphLoader.ts`），仅驱动 SVG 多边形顶点与 `transform` / `opacity`。
2. **脉冲声波（Acoustic Pulse Wave Spinner）**：基于 `WaveSpinnerSvg.ts` 实现径向谐波阵与同心声波圆环（`stroke-dasharray` / `stroke-dashoffset` 与 `opacity`），同步展示瞬时振幅读数。
3. **多边形变形灯塔（Polygon Morphing Beacon）**：构造固定 24 顶点统一采样环，在三角形（3）→ 正方形（4）→ 正六边形（6）→ 正八边形（8）→ 五角星（10）间平滑插值变形，任意时刻顶点数恒定为 24，零 DOM 增删抖动。
4. 配备 3 个 `<g data-layer>` 独立开关（`drafting-grid`、`loader-geometry`、`phase-telemetry`）、3 组确定性种子（`203445` / `314` / `512`）、2 处画布工程热点与 5 个时间节点书签。

### Turn 3 — 零重排合成层、多线程无阻塞响应与离线自包含导出
1. **零重排 & 非阻塞保证**：所有动画严格作用于纯合成属性及固定 `viewBox` 内几何坐标（禁止触发布局回流的 `width/height/top/left` 动画）；即使在 `showcase-grid` 三大动效全开播放时，主舞台包围盒零位移，按钮点击交互响应延迟 `< 50ms`。
2. 支持固定步长、倍速（`1x / 2x`）、播放/暂停/重置及确定性 `seekMs` 跳转，回退到 `t=2.0s` 时全部几何顶点坐标比特级一致；开启「Reduced Motion」立即暂停并锁定播放。
3. 支持导出 `.svg`（`DOMParser` 精确校对导出节点与图层）与零外链离线单文件 `GeometricFold-02634.html`，桌面 `1440×900` / `1280×720` 与移动端 `390×844` 零横向溢出。
