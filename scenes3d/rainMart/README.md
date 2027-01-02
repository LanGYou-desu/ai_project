# 雨夜便利店 · Rain Mart

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[城镇漫游](https://langyousaikyo.top/?category=three&section=%E5%9F%8E%E9%95%87%E6%BC%AB%E6%B8%B8#works)　[作品页](https://langyousaikyo.top/#work/rainMart)　[在线体验](https://play.langyousaikyo.top/rainMart/)

**本地入口**　`start.html`
<!-- /archive-nav -->

深夜的星降るマート还亮着灯。街边有拉面店、外送摩托车和自动售货机，店猫在长椅上避雨。移动视角可以观察招牌和路灯在积水里的倒影。

## 漫游

双击 [start.html](start.html) 即可离线打开，需要支持 WebGL 的浏览器。

- 数字键 1 至 4 对应街角、摸摸猫、买汽水和进店。也可以直接点猫、售货机或自动门。
- 右上角切换细雨、骤雨和雨停。雨停后路面仍保留积水。
- 拖动旋转，右键拖动平移，滚轮或双指缩放。WASD 平移，Q 和 E 调整高度。
- 双击画面或按 Esc 回到街角，H 隐藏或恢复界面。

## 开发

在本目录执行 `npm ci` 安装构建依赖，`npm start` 启动本地服务。修改 `src/`、`styles.css` 或模板 `index.html` 后执行 `npm run build`，生成离线入口 `start.html`。发布时用这份单文件作为在线首页。
