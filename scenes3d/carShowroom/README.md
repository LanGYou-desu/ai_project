# 3D 跑车展厅 · Ferrari 458

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[模型鉴赏](https://langyousaikyo.top/?category=three&section=%E6%A8%A1%E5%9E%8B%E9%89%B4%E8%B5%8F#works)　[作品页](https://langyousaikyo.top/#work/carShowroom)　[在线体验](https://play.langyousaikyo.top/carShowroom/)

**本地入口**　`node server.js`
<!-- /archive-nav -->

在摩德纳风格的工位上查看跑车。车库的地面会实时反射车身与墙面，环形试车道提供随车视角、座舱仪表与可调的巡航速度。

![工位实景](preview.png)

## 使用

在本目录运行 `node server.js` 或双击 Windows 的 `start.bat`，访问终端给出的地址。换端口可用 `PORT=9000 node server.js`，在 PowerShell 中用 `$env:PORT=9000` 后再启动。本地服务器提供离线依赖。直接打开 `index.html` 需要网络。

- 拖动环视，滚轮或双指缩放。数字 1 到 5 依次切换全车、正侧、车尾、驾驶席和拆轮。拆轮时可以放大查看制动与悬挂。
- 切换工场、暮光或夜场，选择车身漆与轮毂，按 L 开关车灯。拍照只输出三维画面。H 隐藏或显示界面。
- 按 D 进出环形试车道。车辆自动循迹，拖动速度条或按上下键调速，仪表、轮胎和圈数随车速变化。Esc 返回全车视角。

## 结构与检查

入口 `index.html` 使用 Three.js r160，以 `ferrari.glb` 的 51 个网格为基础，在运行时装配工位、仪表与道路。`vendor/` 包含模块配置 `package.json`、引擎、加载器、`utils/` 及解码器。
运行 `node test/run.js` 检查本地服务、资源路径、模块回退、模型和运动计算，预期通过 150 项。

## 说明与许可

- 本项目纯本地运行，不采集或上传任何用户数据（联网直开模式仅从 CDN 拉取 Three.js 与模型文件）。
- 车辆模型来源于 [Three.js](https://threejs.org/) 官方示例资产 `ferrari.glb`，仅用于学习与演示，请勿用于商业发行。
- Three.js 引擎遵循 MIT License；本项目代码可供学习与参考。
