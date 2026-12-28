# 03_solution — GeometricFold Loaders #11645 参考成品

核心模块划分：
- `src/PolyMorphLoader.ts`：等轴测折纸立方 3D 面片投影与 24 顶点统一多边形插值引擎（三角形→正方形→六边形→八边形→五角星）。
- `src/WaveSpinnerSvg.ts`：径向声波脉冲旋转器几何生成、固定 `viewBox` 零重排坐标构造与 `.svg` XML 序列化器。
- `src/ShowcaseGrid.tsx`：Canvas2D 建筑制图底纹、三联并发展示网格与单体模式切换、3 图层开关、2 热点与交互响应式控制台。
