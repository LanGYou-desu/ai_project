# 博丽神社 · Hakurei Shrine

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[庭园与光影](https://langyousaikyo.top/?category=three&section=%E5%BA%AD%E5%9B%AD%E4%B8%8E%E5%85%89%E5%BD%B1#works)　[作品页](https://langyousaikyo.top/#work/hakureiShrine)　[在线体验](https://play.langyousaikyo.top/hakureiShrine/)

**本地入口**　`hakureiShrine.html`
<!-- /archive-nav -->

使用 **Three.js** 制作的三渲二（Cel-Shaded）微缩庭院场景：一座 20 × 20 的正方形博丽神社立体模型，连同正在前院清扫落叶的 Q 版像素博丽灵梦，可自由拖拽、旋转与缩放近距离观赏。

![博丽神社微缩全景](preview.png)

![博丽灵梦近景](preview-character.png)

## 快速开始

### 方式一：单文件离线版（推荐）

直接双击项目根目录的 [`hakureiShrine.html`](hakureiShrine.html) 即可在浏览器中打开。Three.js、样式与全部程序化贴图均已内联，**无需安装依赖、无需启动服务器、无需联网**，支持桌面与移动端浏览器。

建议使用支持 **WebGL** 并开启硬件加速的现代浏览器以保证平滑渲染。

### 方式二：源码开发与构建

Windows 下可直接双击 [`run.bat`](run.bat)，或使用命令行启动 Vite 开发服务：

```bash
cd scenes3d/hakureiShrine
pnpm install
pnpm dev
```

生产构建与本地预览：

```bash
pnpm build
pnpm preview
```

## 操作与交互

| 操作 / 控件 | 效果 |
| --- | --- |
| 鼠标左键拖拽 / 单指拖动 | 环绕旋转微缩场景 |
| 滚轮 / 双指捏合 | 缩放镜头 |
| 双击画面 | 复位至默认三分之四视角 |
| 底部机位切换（全景 / 扫庭 / 参道 / 樱庭 / 手水） | 平滑切换五个预设机位；切至「扫庭」时镜头会跟随灵梦，近景自动隐藏遮挡视线的鸟居 |

## 场景内容与实现亮点

### 神社微缩庭院

- **收藏级微缩底座**：20 × 20 正方形圆角石砌底座，配木制夹层、木框与铜钉细节，正面镶嵌博丽神社铭牌。
- **本殿与参道设施**：红白柱身与深色曲面大屋顶（含千木、坚鱼木、椽子、纸拉门与圆形侧窗）、注连绳、纸垂、金色神社铃、赛钱箱、鸟居、石阶与石板参道；院内布置手水舍、绘马架、御神签架、告示牌、社务所、酒桶木箱、长凳、石狮子与石灯笼。
- **自然与动效**：樱花树、灌木、苔藓与草叶随风轻摆，绘马、纸垂与铃绳微动，灯笼火光轻闪，水面纹理缓动，花瓣与落叶持续飘落，背景点缀慢移薄云与灵性光点。

### Q 版像素博丽灵梦

- 重绘 64 × 64 像素图集（共 12 帧，覆盖待机、眨眼、扫地、起跳、腾空、落地），还原大红色蝴蝶结、黄色领巾、红白巫女服与分离袖细节。
- 以受光 `MeshToonMaterial` 公告板呈现并带柔和轮廓投影；每轮扫地后停顿并换向，并将附近落叶或花瓣推向前方；完成三轮后小跳换位至另一处空地，脚底贴合地面高度、地面影子随腾空高度缩放变淡。

### 技术实现

- **Three.js 0.186 + Vite 8**，原生 ES Modules。
- 石板、屋瓦、木纹、和纸、绘马、灯笼、告示牌等全部贴图均由 Canvas 2D 程序化生成，零外部图片依赖。
- 静态网格按材质合并以优化渲染，动态部件独立更新，整座场景约 370 次绘制调用（draw call），适配窗口缩放与移动端触控。

## 目录结构

```text
hakureiShrine/
├── hakureiShrine.html      # 离线双击即开的单文件版本
├── index.html              # Vite 开发入口
├── run.bat                 # Windows 开发启动脚本
├── package.json
├── preview.png             # 预览图：庭院全景
├── preview-character.png   # 预览图：像素灵梦近景
└── src/
    ├── main.js             # 渲染器、相机、预设机位与主循环
    ├── world.js            # 微缩底座、地形与场景总装
    ├── shrine.js           # 本殿、鸟居、手水舍、绘马架等建筑与道具
    ├── nature.js           # 樱树、草木、落叶、花瓣与环境动效
    ├── reimu.js            # 灵梦状态机（扫地、跳跃、交互与贴地逻辑）
    ├── reimuArt.js         # 64 × 64 像素图集（12 帧）绘制
    ├── helpers.js          # 程序化纹理、材质与静态网格合批工具
    └── style.css           # HUD 机位栏与响应式样式
```

## 测试与验证

本项目为纯静态 3D 展示场景，未配置自动化测试套件。修改源码后可运行构建并手动检查：

```bash
cd scenes3d/hakureiShrine
pnpm build
pnpm preview
```

打开页面（或直接打开单文件版 `hakureiShrine.html`）核查五个预设机位切换、灵梦扫地与跳跃动画、以及桌面/移动端拖拽缩放交互是否正常。

## 说明与许可

- 本作品为东方 Project 同人 3D 练习，博丽灵梦服饰设定参考通用角色特征，角色与世界观相关权利归原权利人（上海爱丽丝幻乐团）所有，仅作学习与非商业展示。
- 依赖 Three.js（MIT License）与 Vite（MIT License）。
