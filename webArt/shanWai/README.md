# 山外 · Shanwai

<!-- archive-nav -->
[总目录](../../README.md)　[生成艺术](../README.md)　[风景与文字](https://langyousaikyo.top/?category=art&section=%E9%A3%8E%E6%99%AF%E4%B8%8E%E6%96%87%E5%AD%97#works)　[作品页](https://langyousaikyo.top/#work/shanWai)　[在线体验](https://play.langyousaikyo.top/shanWai/)

**本地入口**　`index.html`
<!-- /archive-nav -->

一幅可以移动落日的生成式山水画。

![青岚设色的《云岫归帆》](preview.jpg)

## 快速开始

- **直接打开**：保持同级 `assets/`、`css/`、`js/` 目录完整，双击 [index.html](index.html) 即可离线运行，无需安装依赖、启动服务器或登录。
- **本地静态服务（可选）**：
  ```bash
  python -m http.server 8000
  # 浏览器访问 http://127.0.0.1:8000
  ```

## 操作与交互

1. **移动日月**：拖动太阳观察湖面光带的变化；把太阳拖入山后，再轻点天空即可让它重新升起。
2. **设色与调景**：切换五套传统设色（如选择「丹霞」并打开「调景」调低云雾、提高山势，再切到「月白」让同一片山水入夜）。
3. **湖面与换景**：轻点湖面荡开水波涟漪；点击爱心收藏当前构图，再点「换一幅」欣赏不同的山脊与松林。
4. **收藏与导出**：在「我的收藏」中随时重新打开旧作；点击「导出画作」可选择是否保留画名、印章与题诗，输出长边固定为 `3840` 像素的高清 PNG（横屏适合桌面壁纸，竖屏适合手机壁纸；导出采用打开预览时的舟鸟姿态，不含临时涟漪与界面控件）。

| 快捷键 | 功能 |
| --- | --- |
| `Space` | 焦点在画面时换一幅 |
| `F` / `Esc` | 进入或退出沉浸欣赏 |
| `P` | 暂停或继续动态 |
| 方向键 | 聚焦日月后微调位置 |

## 景号、分享与存储

- 每个景号对应一组确定性的山脊、松林与船位。
- 地址栏末尾的哈希参数（例如 `#217-0-55-52-65-61-30`）依次记录**景号、设色、山势、云雾、松林、日月横坐标与纵坐标**。将同一段参数附在另一份 `index.html` 地址后即可还原完全相同的设色与取景配置（横竖屏切换时会重新构图）。
- 收藏保存在当前浏览器的 `localStorage` 中；移动文件位置、清除站点数据、无痕浏览或禁用本地存储均可能影响收藏读取，重要画作建议导出 PNG 留存。

## 目录结构

```text
shanWai/
├── index.html          页面结构与入口
├── preview.jpg         README 预览图
├── css/
│   └── style.css       横竖屏布局、控件与减少动态效果适配
├── js/
│   ├── landscape.js    五套设色、题诗、种子随机数、构图与地址参数校验
│   ├── painting.js     多尺度噪声绘制六层山脊、逐行采样水面倒影与静动态双层缓存
│   └── app.js          键鼠与触屏交互、历史、收藏、PNG 导出及窗口响应
├── assets/
│   ├── mark.svg        原创印章图标
│   ├── title.woff2     Noto Serif SC 本地字形子集（标题）
│   ├── verse.woff2     Noto Serif SC 本地字形子集（题诗）
│   └── OFL.txt         字体开源许可
└── test/
    ├── run.js          零依赖 Node 单元测试
    └── browser.js      Playwright 端到端浏览器测试
```

静态山水层单独缓存，动态画布仅重绘帆船、飞鸟、水光与涟漪；系统启用减少动态效果（`prefers-reduced-motion`）时画面默认暂停。字体许可见 [assets/OFL.txt](assets/OFL.txt)。

## 测试与验证

单元测试仅依赖 Node.js 内置模块，验证景号往返、输入校验、设色与多种屏幕比例：

```bash
# 本目录运行单元测试
node test/run.js

# 仓库根目录运行测试
npm test -- shanWai
```

可选的浏览器端到端测试使用 `playwright-core` 与本机 Edge，覆盖离线加载、调景、拖动、收藏恢复、浏览器导航、导出图片尺寸与五种视口的控件可用性：

```bash
# 如尚未安装 playwright-core
npm install --no-save --no-package-lock playwright-core

# 运行浏览器端到端测试（使用其他 Chromium 内核浏览器时可设置 BROWSER_PATH）
node test/browser.js
```
