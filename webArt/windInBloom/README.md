# 风过花野 · Wind in Bloom

<!-- archive-nav -->
[总目录](../../README.md)　[生成艺术](../README.md)　[风景与文字](https://langyousaikyo.top/?category=art&section=%E9%A3%8E%E6%99%AF%E4%B8%8E%E6%96%87%E5%AD%97#works)　[作品页](https://langyousaikyo.top/#work/windInBloom)　[在线体验](https://play.langyousaikyo.top/windInBloom/)

**本地入口**　`index.html`
<!-- /archive-nav -->

从正午的虞美人花田到傍晚的薰衣草山谷，再到月下的海岬。三幅可以停下来取景的动态风景画。

![六月红坡](preview.jpg)

## 开始欣赏

在新版 Edge 或 Chrome 中双击打开 [index.html](index.html)。画面、图层和所有运行脚本已内嵌，离线可用。打开右下角的缩略图可以切换场景，点同一张可回到初始取景。

| 画作 | 画面中的动态 |
| --- | --- |
| [六月红坡](index.html#poppies) | 雨燕滑翔，双蝶穿过麦穗，在花丛中移动指针会扬起花瓣 |
| [紫穗长谷](index.html#lavender) | 帆叶的影子沿石墙转动，在轴心附近划动能加快风车的转速 |
| [白花海岬](index.html#daisies) | 灯塔扫过海面，水上反光起伏，流星从云隙间划过 |

## 操作

- 划过近景带起风。双击放大或还原，拖动画面查看取景框以外的区域。
- 方向键左右换景，P 暂停或继续，Z 放大取景，F 切换浏览器全屏。
- H 隐藏界面。轻点画面、按 H 或 Esc 可以恢复。系统开启“减少动态”时默认暂停。
- 右上角下载按钮会定格当前时刻。点击对应预览，保存不带界面的 PNG。S 直接保存当前取景，Shift + S 保存完整画幅。

## 分辨率和素材

完整画幅为 5120 × 2880。当前取景沿用窗口比例，以 5120 像素长边、约 1475 万像素面积为上限。例如 390 × 844 的手机取景导出为 2366 × 5120。预览随屏幕分辨率调整。

三幅静态底画由内置 imagegen 生成，原图各为 1672 × 941，见 [assets](assets/) 和 [生成提示词](prompts.md)。导出时，Canvas 先缩放底画并处理局部对比与纸纹，再按目标分辨率重新绘制动态图层。底画的细节受源分辨率限制，局部放大会更明显。实际 5K 文件每幅约 23 至 29 MB。

## 目录与验证

[场景与取景](js/atelier.js) 管理视口映射、风场和输出尺寸。[动态层](js/motion.js) 绘制受风的花茎、飞鸟、蝴蝶和花瓣。[光影](js/light.js) 绘制风车、投影、海面反光和灯塔。[导出](js/print.js) 分带处理高清底画。[交互](js/app.js) 管理触控、键盘、切景和定格。

修改 [模板](shell.html)、样式、脚本或底画后，在本项目目录运行以下命令。直接打开开发模板可能因浏览器的本地文件安全限制无法导出，请使用打包入口。

```sh
node build.js
node test/run.js
```

浏览器测试使用本机 Edge 和 playwright-core。在仓库根目录的 PowerShell 可复用网站依赖。

```powershell
$env:NODE_PATH = (Resolve-Path website/node_modules).Path
node webArt/windInBloom/test/browser.js
```

17 项测试覆盖打包一致性、素材尺寸、场景切换、风场、横竖屏取景与高清导出坐标。浏览器测试额外检查离线交互与实际下载文件尺寸。
