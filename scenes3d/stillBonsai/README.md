# 寸山 · Still Bonsai

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[庭园与光影](https://langyousaikyo.top/?category=three&section=%E5%BA%AD%E5%9B%AD%E4%B8%8E%E5%85%89%E5%BD%B1#works)　[作品页](https://langyousaikyo.top/#work/stillBonsai)　[在线体验](https://play.langyousaikyo.top/stillBonsai/)

**本地入口**　`index.html`
<!-- /archive-nav -->

一盆掌叶枫，一盏石灯。春夏看新叶与浓荫，秋天看枫色从朱红渐变至金橙，冬天看枝干上的薄霜。

![秋景实机画面](preview.jpg)

## 打开与操作

双击 [index.html](index.html) 即可离线使用。建议用支持 WebGL 的现代浏览器，并开启硬件加速。

- 拖动旋转，滚轮缩放，按住右键或 Shift 拖动平移。触屏可用双指缩放和平移。
- 点上方环绕按钮启动或暂停旋转，点复位按钮回到初始视角。键盘可用空格、R。按 H 隐藏界面，轻点画面或再按 H 返回。
- 点春、夏、秋、冬换季。点「盆釉」可选孔雀青、霁蓝、月白或紫砂。
- 点「修枝」后，在枫叶或枝干上轻点，金色高亮标出将移除的整组侧枝。点「剪下」才会生效。点空白或按 Esc 取消选择。
- 可剪范围是 15 组预设侧枝。支持撤销、重做、还原全树。浏览器允许本地存储时会记住修剪结果、季节和盆釉。撤销记录只在当前页面内保留。
- 点右上角「5K」导出无界面的 PNG。宽窗口输出 5120 × 2880，竖窗口输出 2880 × 5120。导出保留当前角度和缩放，居中构图会随画幅微调。软件渲染可能需要等待数十秒。

## 实现与验证

树干、干脊、露根和侧枝沿三维曲线扫掠成形。树冠分组批量生成 14,400 片五裂叶，另有 53 片秋日落叶。土丘、草叶和碎石共用高度函数。树皮、釉面与石纹由固定种子的噪声生成。正交相机分块渲染大图。运行时无需联网。

编辑 `shell.html`、`css/` 或 `js/` 后，在项目目录运行以下命令。

```sh
node build.js
node test/run.js
```

浏览器测试还需 Edge 与 Playwright Core。若已在仓库的 `website/` 安装依赖，可在仓库根目录的 PowerShell 运行以下命令。

```powershell
$env:NODE_PATH = (Resolve-Path website/node_modules).Path
node scenes3d/stillBonsai/test/browser.js
```

本项目使用本地 [Three.js](vendor/three.min.js)，许可见 [MIT License](vendor/three-LICENSE.txt)。页面使用系统字体。
