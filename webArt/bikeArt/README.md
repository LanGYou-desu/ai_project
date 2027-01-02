# 骑行小画 · Bike Art

<!-- archive-nav -->
[总目录](../../README.md)　[生成艺术](../README.md)　[动画与声音](https://langyousaikyo.top/?category=art&section=%E5%8A%A8%E7%94%BB%E4%B8%8E%E5%A3%B0%E9%9F%B3#works)　[作品页](https://langyousaikyo.top/#work/bikeArt)　[在线体验](https://play.langyousaikyo.top/bikeArt/)

**本地入口**　`index.html`
<!-- /archive-nav -->

三段可以变速的骑行插画。转动的曲柄带动双脚和膝盖，云、树林、屋顶与路边花丛以不同速度掠过。

## 选一条路

- [鹈鹕与海](bike0931/pelican-bike.html)　穿过海风、白帆和红白相间的灯塔。
- [山间邮差](bike1017/pelican-bike.html)　跟着背信袋的鹈鹕骑过雪峰与松林。
- [艾玛追星](bike1017/emma-bike.html)　戴上头盔，迎着流星骑过夜色里的楼群。

双击 [index.html](index.html) 或上面任一入口都可以离线体验。按 1、2、3 切换路线，向左右划动调节速度，轻点画面按铃。空格控制暂停，H 隐藏界面。「存画」保存当前帧的 PNG，不包含按钮。

## 开发

画面和动作由 Canvas 2D 实时绘制。修改 `ride.html` 和 `ride.js` 后运行 `node build.mjs`，同步生成四个可以单独分发的 HTML 文件。构建只使用 Node.js 内置模块。
