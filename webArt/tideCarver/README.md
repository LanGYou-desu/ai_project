# 潮汐刻岛 · Tide Carver

<!-- archive-nav -->
[总目录](../../README.md)　[生成艺术](../README.md)　[风景与文字](https://langyousaikyo.top/?category=art&section=%E9%A3%8E%E6%99%AF%E4%B8%8E%E6%96%87%E5%AD%97#works)　[作品页](https://langyousaikyo.top/#work/tideCarver)　[在线体验](https://play.langyousaikyo.top/tideCarver/)

**本地入口**　`index.html`
<!-- /archive-nav -->

一张可以动笔修改的群岛航拍图。把环礁的缺口填平，内海就成了湖。再从湖心向外划一笔，观察小船能否驶出这片新水域。

![弦月环礁](preview.jpg)

## 开始

双击 [index.html](index.html)，使用 Edge 或 Chrome 离线打开。入口已内嵌所有脚本和样式，单独复制这个文件即可运行。预览图仅用于展示，运行时从高度场绘制海图。

- **造岛**　点一下生成小岛，按住拖动形成半岛、堤岸或岛链。松手后重新计算地表。
- **开海**　在陆地划出水道。若入口被沙洲封住，可换大一号笔刷，将笔画延伸到两端的深水区。
- **航线**　先后点选两处深水。小船沿通航路线往返。海岸发生改变时，船会自动重新寻路。没有安全通道时暂停航行。
- **潮位**　左右滑动改变相对海平面，观察浅滩露出与航线改变。高度和水深使用作品内部单位，海域为虚构场景。
- **换一座岛**　保留当前海域的构图类型，生成新地形。用撤销按钮可以回到上一次修改前。

弦月环礁、潮声海峡、鲸落群岛各自保存当前地形。使用顶部左右按钮或方向键切换。单片海域最多保留 150 笔、6000 个采样点。撤销与重做最多记录 40 步，切换海域或重新加载后清空操作历史。

## 存档与壁纸

浏览器通过 localStorage 保留海图。更换浏览器或移动入口文件前，在问号菜单中导出 JSON。导入会替换对应海域的当前版本，可以撤销。

按 H 隐藏界面，轻点画面恢复。空格暂停动画，Ctrl + Z 撤销，Ctrl + Shift + Z 重做。按 S 或点下载按钮导出完整 PNG。横屏为 5120 × 2880，竖屏为 2880 × 5120。预览随窗口居中裁切，导出覆盖完整海图，包含定格的船、尾迹和鸟群。导出按目标分辨率分块计算，所需时间取决于设备性能。

## 绘制原理

- [coast.js](js/coast.js) 用种子、变形的椭圆岛链和连续笔画合成高度场。
- [relief.js](js/relief.js) 在目标像素坐标采样多尺度噪声，按坡度、遮光和水深生成树冠、沙滩、珊瑚礁与海水。
- [voyage.js](js/voyage.js) 用带水深代价的 Dijkstra 算法寻路，再检测直线通行性以缩短路线。
- [ocean.js](js/ocean.js) 在地形上叠加动态浪花、闪光和海鸟。[app.js](js/app.js) 处理编辑、旋转取景、存档和高清导出。

## 构建与验证

在项目目录运行以下命令。编辑模板、脚本或样式后，先重新生成入口。

```sh
node build.js
node test/run.js
```

19 项规则测试检查种子复现、三幅海图、通航与封航、笔画、存档和取景。浏览器测试使用本机 Edge 和 playwright-core。在仓库根目录运行以下 PowerShell 命令可以复用网站依赖。

```powershell
$env:NODE_PATH = (Resolve-Path website/node_modules).Path
node webArt/tideCarver/test/browser.js
```
