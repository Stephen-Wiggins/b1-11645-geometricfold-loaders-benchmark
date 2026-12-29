# 运行与复验

在根目录执行以下命令，建议使用 Node.js 22 和 npm 10。首次安装依赖或浏览器需要联网。离线预览本身不需要安装依赖。

```sh
npm ci --prefix 03_solution
npm run --prefix 03_solution dev
```

打开 http://127.0.0.1:5192/ 查看。停止开发服务后，在根目录运行以下命令复验。

```sh
node 04_rubric/verify_rubric.mjs
```

macOS 有标准路径的 Google Chrome 时直接使用。其他环境可先在 03_solution 目录执行 `npx playwright install chromium`。脚本会做类型检查和构建，重新打包离线 HTML，与原件比较 SHA-256，然后使用断网浏览器打开离线文件，刷新 04_rubric 下的报告和截图。若有失败项，进程以非零状态结束。不同版本的 Node.js、操作系统行尾或构建器可能改变字节校验值。

完整自动测试需要支持 WebGL 2 的浏览器，还会模拟 WebGL 2 不可用的场景。

单独重建离线文件可执行 `npm run --prefix 03_solution build && node 04_rubric/offline.mjs`。
