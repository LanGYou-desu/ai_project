# 陶然制器 · Taoran Studio

<!-- archive-nav -->
[总目录](../../README.md)　[网页应用](../README.md)　[创作与工作台](https://langyousaikyo.top/?category=apps&section=%E5%88%9B%E4%BD%9C%E4%B8%8E%E5%B7%A5%E4%BD%9C%E5%8F%B0#works)　[作品页](https://langyousaikyo.top/#work/taoRan)　[在线体验](https://play.langyousaikyo.top/taoRan/)

**本地入口**　`index.html`
<!-- /archive-nav -->

在浏览器里做一件带自己落款的陶器。拖动轮廓改变器身的曲线，为它选择釉色和纹饰，再转动观察成品。

![制器台](preview.jpg)

## 使用

完整解压后双击 [index.html](index.html)。单文件版可直接用浏览器打开。需要启用 WebGL，模型计算、纹饰绘制和导出均在本机完成。

- 选玉壶春、梅瓶、天球瓶、直筒或茶盏。在「塑形」模式下，按住器身向中心拖动可收紧，往外拖动可扩张。塑形范围决定相邻部分随之变化的幅度。切换器型会重置轮廓和高度，并保留釉色、纹饰与落款。
- 用「器高」调整到 7–35 厘米。拖动背景、按住 Shift 拖动或使用「观察」模式可旋转和俯看。滚轮或双指缩放，空格切换自转，取景框图标恢复视角。
- 选择月白、粉青、霁蓝、柿红、松石或乌金。纹饰有远山、竹影、飞鹤、海波和素面。远山和竹影可以点「换一幅」重新构图。落款最多四个汉字，留空可去掉印章。
- 顶栏支持撤销与重做，也可用 Ctrl/Cmd + Z 和 Ctrl/Cmd + Shift + Z。最多保留 60 步历史。刷新后只恢复最后的草稿。
- 「收入藏品架」保存独立快照，最多收藏 36 件。点缩略图可继续编辑，移除要在 3 秒内点击两次。草稿和藏品依赖浏览器本地存储。移动文件、切换浏览器、清除数据后可能无法访问，重要作品建议导出 JSON。

![飞鹤梅瓶](crane.jpg)

## 导出

| 格式 | 内容 |
| --- | --- |
| PNG | 2400 × 3000 作品照。按当前角度重新构图，含转台，不含界面 |
| GLB | 带贴图的陶器网格，含内壁、圈足和圆口，以米为单位。可在 Blender 中导入查看。浏览器的环境反光与转台不写入模型 |
| JSON | 保存器型、109 个半径采样、器高、纹饰种子、釉色和落款。通过「藏品架 → 导入工程」恢复 |

这是旋转对称的造型工具，拖动时整圈半径同步变化。界面尺寸表示几何尺寸，未模拟泥料体积、干燥收缩或窑烧过程。GLB 适于可视化，实际制作前需自行核验壁厚与工艺。

![粉青竹影](bamboo.jpg)

## 代码与测试

- `js/clay.js` 实现轮廓插值、局部变形、旋转曲面网格、历史和工程校验。
- `js/porcelain.js` 在 Canvas 上生成釉面纹饰与落款。相同的工程参数可恢复构图，系统字体差异可能改变印章字形。
- `js/stage.js` 使用 Three.js 和自定义着色器绘制器物、转台、接触阴影与反光。
- `js/studio.js` 处理键鼠、触屏、藏品和文件操作。`js/glb.js` 打包材质、UV、法线和内嵌贴图。
- `vendor/` 包含 Three.js r160 和 [MIT 许可](vendor/three-LICENSE.txt)。

在本目录用 Node.js 18 或更高版本运行。

```sh
node test/run.js
node tools/bundle.js taoRan.html
```

第一条命令执行 19 项测试。第二条生成独立 HTML，目标文件已存在时会停止。仓库根目录也可执行 `npm test -- taoRan`。

浏览器测试需要测试环境提供 playwright-core 和 Edge。执行 `node test/browser.js` 验证项目，或 `node test/browser.js taoRan.html` 验证单文件版。测试覆盖断网加载、塑形、撤销、选择器、收藏、工程读写、导出和四种视口。

![藏品架示例，初次打开时为空](gallery.jpg)

## 设计参考

从 [Google Arts & Culture 的 3D Pottery](https://experiments.withgoogle.com/3d-pottery) 和 [Keramos](https://github.com/tol-is/keramos) 获得在线制陶与直接拉动轮廓的灵感。器型、程序化纹饰、交互和渲染代码均独立实现。
