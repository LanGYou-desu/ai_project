# POCKET ISLES · 掌心屿

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[体素沙盘](https://langyousaikyo.top/?category=three&section=%E4%BD%93%E7%B4%A0%E6%B2%99%E7%9B%98#works)　[作品页](https://langyousaikyo.top/#work/pocketIsles)　[在线体验](https://play.langyousaikyo.top/pocketIsles/)

**本地入口**　`index.html`
<!-- /archive-nav -->

一座能捧在手里拆开、拼回去的体素小岛。

![灯塔湾的白昼](preview.jpg)

## 打开方式

解压后双击 [index.html](index.html)。推荐使用支持 WebGL 2 的新版 Edge 或 Chrome。程序、渲染库、手部识别模型和 WebAssembly 运行时均在本目录。启动无需联网、安装依赖或配置 API 密钥。

若浏览器不允许本地文件打开摄像头，可在本目录运行 `python -m http.server 8098 --bind 127.0.0.1`，再打开 [本机页面](http://127.0.0.1:8098/)。手势功能需要摄像头权限、WebGL 2 和 WebAssembly SIMD 支持。无摄像头时可用鼠标、触屏和按钮完成操作。

## 去哪里玩

| 岛屿 | 景物 |
| --- | --- |
| 灯塔湾 | 红白航标、随风起伏的旗帜、海面上的帆船与木栈桥 |
| 风车谷 | 秋林、转动的风车、飘落的橙叶 |
| 樱花岛 | 樱树、飘落的花瓣、朱红鸟居和灯笼 |

点击月亮切换夜景。相机按钮可将当前视角保存成 PNG，照片只含天空与岛屿。

![樱花岛的夜晚](night.jpg)

## 搭建与手势

- 点击「搭建」或按 B，在 10 种颜色中选一种，轻点方块表面堆叠。拖动调整视角，滚轮或双指缩放。在小屏上，搭建入口是工具栏里的立方体。
- 橡皮擦和清空只影响自己添加的方块。每座岛可新增 1200 块，支持 80 步撤销与重做。浏览器会分别保存各岛当前的新增方块，撤销历史只在本次打开期间有效。更换浏览器、移动文件或清理站点数据可能影响本地存档。
- 点击「完成」，打开「AI 手势」，再点击「开启摄像头」。在光照充足处举起一只手，正对摄像头。张开手掌拆散小岛，握拳重组，拇指与食指捏合后移动手掌来旋转。尽量让其余三指伸展，以便和握拳区分。
- 识别模型只在启用手势时加载。预览保留在本机，不上传或保存视频。关闭预览、切到后台或进入搭建模式时，程序会停止摄像头。手掌遮挡、逆光和快速移动都可能影响识别。

| 按键 | 功能 |
| --- | --- |
| 1 / 2 / 3 | 切换岛屿 |
| 空格 | 画面聚焦时拆散、重组 |
| R | 重置视角并重组 |
| B | 进入或退出搭建 |
| Ctrl / Cmd + Z | 撤销，按住 Shift 可重做 |
| Esc | 退出搭建或关闭手势 |

## 代码结构

- `js/world.js` 定义三座岛的地形、建筑、植被和动态物件，并将单手关键点转换成动作。
- `js/view.js` 使用 Three.js 正交相机、实例化网格、阴影、发光精灵和射线拾取。拆散时每个方块沿确定方向移动，重组时回到原来位置。
- `js/blocks.js` 处理用户方块的吸附、碰撞、存档校验和历史。
- `js/sky.js` 绘制像素云、海鸟、星空和日月。
- `js/hands.js` 负责相机生命周期和本地推理，连续三帧动作一致后才触发。
- `js/main.js` 连接输入、模型、界面、存档和照片导出。

## 测试

从仓库根目录运行 `npm test -- pocketIsles`，或在本目录使用 Node 18 及以上版本运行 `node test/run.js`。单元测试无需安装依赖。

浏览器测试另需 Playwright Core 和本机 Edge。可以在本目录安装 `npm install --no-save --no-package-lock playwright-core`，然后执行 `node test/browser.js`。其他 Chromium 浏览器可通过 `BROWSER_PATH` 指定。测试不会开启实体摄像头。

默认测试用画布执行本地模型推理。同时指定环境变量 `OPEN_HAND` 和 `FIST` 为本机两张 JPEG 路径时，改用画布视频流测试张手和握拳。开发时使用的 MediaPipe 样图为 [right_hands.jpg](https://storage.googleapis.com/mediapipe-assets/right_hands.jpg) 和 [fist.jpg](https://storage.googleapis.com/mediapipe-assets/fist.jpg)，未打包到应用。

## 设计参考与本地组件

- 体素岛屿、实例化建模与交互参考 [Voxel-Art](https://github.com/TranHuuDat2004/Voxel-Art) 和 [Voxel Hollow](https://github.com/meow2149/voxel-hollow)。张手分散、握拳聚合的动作参考 [Lingxi Particle Art](https://github.com/seele0d00/saturn-gesture-particle-art)。三座岛的几何、动画、搭建逻辑及界面独立编写。
- [Three.js 0.160.0](https://www.npmjs.com/package/three/v/0.160.0) 使用原版浏览器脚本。见 [MIT 许可](vendor/three-LICENSE.txt)。
- [MediaPipe Tasks Vision 0.10.21](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.21) 使用 Google 的浏览器运行时。见 [Apache 2.0 许可](vendor/Apache-2.0.txt)。为支持本地文件直接打开，`vision.js` 为 CommonJS 包增加了浏览器命名空间，`vision_wasm_internal.js` 保存了加载器源码字符串，`wasm.js` 封装 SIMD 版二进制。
- [MediaPipe Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker) 的 [FP16 模型 v1](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) 以 Base64 形式封装在 `vendor/model.js`。原始文件 SHA-256 为 `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1`。
