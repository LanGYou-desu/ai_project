# 骑行小画 · Bike Art

<!-- archive-nav -->
[总目录](../../README.md)　[生成艺术](../README.md)　[动画与声音](https://langyousaikyo.top/?category=art&section=%E5%8A%A8%E7%94%BB%E4%B8%8E%E5%A3%B0%E9%9F%B3#works)　[作品页](https://langyousaikyo.top/#work/bikeArt)　[在线体验](https://play.langyousaikyo.top/bikeArt/)

**本地入口**　`index.html`
<!-- /archive-nav -->

三幅以「骑车」为主题的**单文件 SVG 动画小画**：无第三方依赖、无外部图片或音频素材、无构建步骤——直接打开 HTML，就是一幅持续循环的矢量动画。

## 作品一览

| 编号 | 作品 | 文件 | 说明 |
| --- | --- | --- | --- |
| 01 | 海边的鹈鹕 · 骑单车（鹈鹕与海风） | [`bike0931/pelican-bike.html`](bike0931/pelican-bike.html) | 鹈鹕沿海边骑行，包含约 50 段 SMIL 动画元素，浪花、云层与踏板节奏联动 |
| 02 | 骑车的鹈鹕 | [`bike1017/pelican-bike.html`](bike1017/pelican-bike.html) | 同主题重绘版，镜头拉近，聚焦长喙与脚蹼的平衡姿态 |
| 03 | 艾玛骑车 | [`bike1017/emma-bike.html`](bike1017/emma-bike.html) | 紫色星空下小女孩艾玛骑行的清新画风 |

`bike0931` 与 `bike1017` 为保留作者原始编号的两个版次目录。

## 快速开始

- **进入画廊索引**：双击 [index.html](index.html)，通过三幅实时预览卡片挑选作品进入放映。
- **直接打开单幅作品**：双击上表中的任意 HTML 文件即可独立运行，单文件自带全部矢量图形、样式与动画，完全离线可用。
- **本地静态服务（可选）**：
  ```bash
  python -m http.server 8000
  # 浏览器访问 http://127.0.0.1:8000
  ```

## 浏览与交互说明

- 画廊页（`index.html`）通过嵌入式画框实时预览三幅作品，支持鼠标悬停微缩放与键盘 `Tab` / `Enter` 焦点导航。
- 点击任意卡片即可进入对应单文件作品的全屏循环放映，无需额外操作。
- 画廊页尊重系统的 `prefers-reduced-motion` 设置，并在窄屏（≤ 690px）自动切换为单列竖排布局。

## 目录结构

```text
bikeArt/
├── index.html                  作品画廊索引页（三幅作品实时预览入口）
├── bike0931/
│   └── pelican-bike.html       海边的鹈鹕 · 骑单车（单文件 SVG + SMIL）
├── bike1017/
│   ├── pelican-bike.html       骑车的鹈鹕（重绘版，单文件 SVG + SMIL）
│   └── emma-bike.html          艾玛骑车（单文件 SVG + SMIL）
└── README.md
```

## 技术特点

- 动画全部由原生 `<svg>` 与 SMIL（`<animate>` / `<animateTransform>` 等）驱动，画面零外部素材、零构建产物。
- 每幅作品均封装为独立 HTML 文件，可单独复制与离线放映。

## 验证与手动检查

本项目为纯静态 SVG 美术作品，未登记仓库自动化测试。修改或浏览时建议在现代浏览器（Chrome / Edge / Firefox / Safari）中按以下清单手动核对：

1. 打开 `index.html`，确认三张作品卡片预览画框均正常渲染，悬停与键盘聚焦样式清晰。
2. 依次点开三幅独立作品页面，确认 SVG 矢量构图完整、SMIL 动画循环播放流畅且无浏览器控制台报错。
3. 调整浏览器窗口宽度至移动端尺寸（如 390px），检查画廊页单列排版与单幅作品的视口适配效果。
