# VICE BAY HORIZON · 罪恶湾地平线

<!-- archive-nav -->
[总目录](../../README.md)　[网页游戏](../README.md)　[驾驶飞行](https://langyousaikyo.top/?category=webgames&section=%E9%A9%BE%E9%A9%B6%E9%A3%9E%E8%A1%8C#works)　[作品页](https://langyousaikyo.top/#work/viceBayHorizon)　[在线体验](https://play.langyousaikyo.top/viceBayHorizon/)

**本地入口**　`npm ci → npm run dev -- --host 127.0.0.1`
<!-- /archive-nav -->

在热带海湾的街道与码头之间切换两位主角。Mira Sol 擅长精准射击，Nico Reed 擅长驾驶。进入城市后先打开 Pulse 手机查看任务，再沿小地图寻找车辆和目的地。

## 从源码启动

本项目使用 TypeScript、Three.js 和 Vite。进入本目录，在装有 Node.js 与 npm 的环境中运行以下命令。

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

用支持 WebGL 的浏览器访问终端打印的本地地址。在标题页选择角色和画质。低帧率时先调低画质，点击画面重新取得鼠标控制。

| 操作 | 按键 |
| --- | --- |
| 移动或驾驶 | WASD |
| 冲刺、氮气加速 | Shift |
| 跳跃、手刹漂移 | 空格 |
| 上下车或登船 | F |
| 切换主角 | Tab |
| 手机与任务 | P |
| 攻击、瞄准 | 鼠标左键、右键 |

## 开发与验证

- [主循环](src/main.ts) 连接场景、角色和输入。[输入管理](src/core/InputManager.ts) 处理键盘与鼠标。
- [车辆](src/entities/Vehicle.ts)、[角色](src/entities/PlayerController.ts) 和 [任务](src/systems/MissionSystem.ts) 分别控制移动与故事进度。
- 运行 `npm run build` 进行类型检查并生成 `dist/`。再用 `npm run preview -- --host 127.0.0.1` 打开构建结果，检查进入游戏、上下车、查看任务和切换角色。源码入口依赖 Vite 转换。
