# 来源与使用说明

01_prompt 和 02_inputs 源自同编号的原项目，输入 SVG 与 JSON 原样保留。下方附原项目授权记录。沿用原工程的 npm 锁文件和 Vite 配置，离线打包工具在原脚本基础上调整。本版重新实现动效、交互界面、几何与用例。所有造型、纹理、图标均由代码生成，不嵌入外部图片、字体或音频。

02631 与 02634 共用 Studio.tsx 中的时钟、控制图标、减弱动效与导出逻辑，另共用语言切换组件、部分 WebGL 初始化和光照运算、打包和浏览器检查框架。各题的几何、布局、主题和专项检验单独实现。新增应用与测试代码随根目录 MIT 许可提供，允许训练、评测和改写。运行依赖 React、React DOM、Scheduler 的 MIT 文本已嵌入单文件。第三方工具按自身许可使用，许可证副本见 docs/licenses，版本以 package-lock.json 为准。

## 原项目记录

# 来源、许可与 AI 训练授权声明（#11645 / #02634）

本项目由作者从零原创设计与编写（100% 合成脱敏数据，Brand: **GeometricFold Loaders #11645**），不含真实生产数据、有效凭证、个人隐私或无权对外交付的第三方资源。

| 目录 / 文件 | 内容类别 | 授权协议 | AI 训练 / 评测 / 改写 |
| :--- | :--- | :--- | :--- |
| `01_prompt/`、`02_inputs/`、`04_rubric/rubric.json`、`04_rubric/RUBRIC.md`、`04_rubric/screenshots/` | 题面、脱敏配置、矢量蓝图、评分标准与实测截图 | CC0-1.0 Universal | 允许且明确授权 |
| `03_solution/src/`、`04_rubric/*.mjs`、`.github/workflows/` | 源码、自动化验收脚本与 CI 配置 | MIT License（见根目录 `LICENSE`） | 允许且明确授权 |
| `React 19.1`、`Vite 6`、`TypeScript 5.8`、`Playwright` | npm 锁文件记录的上游开源依赖 | MIT / Apache-2.0（见 `docs/licenses/`） | 遵循各自上游开源许可 |
