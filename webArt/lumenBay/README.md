# 光湾市 · Lumen Bay

<!-- archive-nav -->
[总目录](../../README.md)　[生成艺术](../README.md)　[动画与声音](https://langyousaikyo.top/?category=art&section=%E5%8A%A8%E7%94%BB%E4%B8%8E%E5%A3%B0%E9%9F%B3#works)　[作品页](https://langyousaikyo.top/#work/lumenBay)　[在线体验](https://play.langyousaikyo.top/lumenBay/)

**本地入口**　`index.html`
<!-- /archive-nav -->

一座沿着海湾生长的像素小城。日落时，山坡上的房子点起窗灯，渡轮从灯塔下驶过。水面逐行采样岸景，随波纹轻轻错开。

## 漫游

双击 [index.html](index.html) 即可离线运行。默认黄昏、静音，无需构建。

- 数字键 1 至 3 切换清晨、黄昏和夜景。点击「开启声音」或按 M，使用滑杆调整音量。
- 点击渡轮切换船灯，点击海面激起涟漪。划过前景灌木会吹动落叶。
- 点击行人或「打招呼」听到回应，看他们挥手。Esc 收起对话，H 隐藏或恢复界面。
- 「暂停」冻结画面，声音单独控制。启用系统减少动态效果时，默认暂停。

`js/scene.js` 绘制场景，`js/palettes.js` 定义三套色板，`js/audio.js` 控制原有的声音，`js/app.js` 连接界面和快捷键。
