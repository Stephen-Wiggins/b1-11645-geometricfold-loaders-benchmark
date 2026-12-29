# 渲染结构

Material.tsx、paper.glsl 和 pleats.glsl 负责叠纸、声波和多边形。PolyMorphLoader.ts 使用父面和子面的共边坐标计算折叠、正投影和深度排序，按轮廓边长分配固定的 24 个采样点。WaveSpinnerSvg.tsx 生成谐波曲线、声环及叠层轮廓。ShowcaseGrid.tsx 维护展板布局、纸纹和交互。

Locale.tsx 维护界面语言、文档语言和本地偏好。Studio.tsx 维护 8 秒时钟、单步、系统动效偏好与点击即时导出。浏览器端可用 window.__LOADER_DEBUG__.seekMs(2000) 定位，getState() 读取时钟。
