# 听鲤 · Koi Melody

<!-- archive-nav -->
[总目录](../../README.md)　[生成艺术](../README.md)　[动画与声音](https://langyousaikyo.top/?category=art&section=%E5%8A%A8%E7%94%BB%E4%B8%8E%E5%A3%B0%E9%9F%B3#works)　[作品页](https://langyousaikyo.top/#work/koiMelody)　[在线体验](https://play.langyousaikyo.top/koiMelody/)

**本地入口**　`index.html`
<!-- /archive-nav -->

轻划一池水，听七尾锦鲤游过的声音。

![听鲤晴昼池景](preview.jpg)

## 快速开始

- **直接打开**：保持 `assets/`、`css/`、`js/` 与 [index.html](index.html) 位于同一目录，双击 `index.html` 即可离线运行，无需启动服务器或安装依赖。
- **本地静态服务（可选）**：
  ```bash
  python -m http.server 8000
  # 浏览器访问 http://127.0.0.1:8000
  ```

首次进入后点击或轻划水面即可解锁浏览器音频并开始演奏。

## 演奏与交互

- **划水发声与锦鲤追随**：从水面左侧向右轻划，音高逐级上升；池面上方音量较响、下方较轻。落指激起涟漪时，最近的两尾锦鲤会游来追随水纹。
- **音色与池景**：右下角可在**古筝**、**水滴**与**风铃**之间切换；左下角提供**晴昼**、**晚霞**与**月夜**三种池景；右上角问号菜单内可暂停鱼群游动。
- **示范曲与跟弹**：点击曲名选择《荷风入弦》《石上清泉》或《月落满池》，按播放键后可随伴奏弹奏；切换音色仅影响个人演奏与录音回放。
- **录制与 WAV 导出**：点击录制按钮后，自第一音落下开始计时，再次点击结束，录音自动加入曲目列表（录制时停止伴奏，单次上限 45 秒或 600 音；切到后台会自动暂停播放或结束录制）。在曲目列表中选中录音可试听或更换音色，点击下载键可离线渲染并导出 `44.1 kHz` 立体声 WAV（保留尾音余韵；下载示范曲则导出原曲）。

| 快捷键 | 功能 |
| --- | --- |
| `A S D F G H J K L` | 演奏中间九个音区 |
| `Space` | 水面聚焦时播放或暂停 |
| `R` | 开始或结束录制 |
| `M` | 静音或恢复声音 |
| `Esc` | 收起菜单、关闭指南或退出全屏 |

> 录音仅保存落指时间、归一化位置与音色数据，不需要麦克风权限。当前浏览器的 `localStorage` 最多保存 8 首录音，存满后需在曲目菜单中手动删除（不会自动覆盖）。无痕模式、清理浏览数据、禁用本地存储或移动文件均可能影响读取，重要作品请及时导出 WAV。

## 目录结构

```text
koiMelody/
├── index.html          页面结构与交互入口
├── preview.jpg         README 预览图
├── css/
│   └── style.css       横竖屏布局、控件与三时段池景配色
├── js/
│   ├── shoal.js        鱼群转向、避让、追逐与屏幕坐标变换
│   ├── koi.js          由脊线切向生成鱼身曲线，绘制鳞片、花纹与鱼鳍
│   ├── pond.js         荷叶遮挡、水面光斑、涟漪与画布缩放
│   ├── music.js        音频采样、实时播放、录音校验、离线渲染与 WAV 编码
│   └── app.js          输入处理、选曲、录制、回放与本地存储
├── assets/
│   ├── pond.png        池景静态背景图
│   ├── samples.js      内嵌三种单音采样与三首示范器乐曲
│   └── seal.svg        手绘路径印章
└── test/
    ├── run.js          零依赖 Node 单元测试
    └── browser.js      Playwright 离线端到端测试
```

## 测试与验证

单元测试仅依赖 Node.js 内置模块：

```bash
# 本目录运行单元测试
node test/run.js

# 仓库根目录运行测试
npm test -- koiMelody
```

可选的离线交互测试使用 `playwright-core` 与本机 Edge，覆盖六种视口、触屏与鼠标输入、录制、重载、回放、删除及 WAV 下载：

```bash
# 如尚未安装 playwright-core
npm install --no-save --no-package-lock playwright-core

# 运行浏览器端到端测试（使用其他 Chromium 内核浏览器时可设置 BROWSER_PATH）
node test/browser.js
```

## 素材说明

- `assets/samples.js` 内嵌 Sound 生成的三种单音采样与三首器乐曲，经裁剪、电平调整与 MP3 编码后本地内联，便于从 `file://` 直接打开；曲目列表波形取自解码后的实际音频。
- `assets/seal.svg` 为手绘路径印章；锦鲤与动态水纹全部由 Canvas 2D 实时绘制。
- `assets/pond.png` 为内置图像模型生成的静态背景，生成提示词如下：

> Use case: illustration-story. A sumptuous hand-painted cinematic environment background for a serene interactive art piece. 16:9 wide landscape. Perfectly vertical overhead view straight down into a deep clear jade teal lotus pond. Edge to edge water. No fish at all, no animals, no people, no text, no interface. Preserve a huge beautiful open quiet expanse of luminous petrol-teal water occupying 80 percent of the frame, gently mottled depth with a few blurry submerged stones, subtle light caustics and soft broken reflections of leafy trees. A diagonal shaft of dappled warm afternoon sunlight catches the turquoise water from the upper left. Near the top RIGHT edge and lower LEFT edge only, two asymmetrical groups of exquisite round olive, chartreuse and dark jade lily pads of various sizes with delicate veins and dewdrops, casting translucent underwater shadows, one or two elegant pale blush pink water lilies on each group in full bloom, peach-gold heart. A few loose pink petals. Frame corners softly dark and shaded. Upper left and lower right open dark water. Rich color depth, immersive, magical summer quiet, fine textured painterly gouache brushwork with a little Japanese print graphic clarity and masterful animated film background art direction. No shoreline, no horizon, no rocks above water, no large ripples, no white border.
