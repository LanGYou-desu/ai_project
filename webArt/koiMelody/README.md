# KOI MELODY · 听鲤

<!-- archive-nav -->
[总目录](../../README.md)　[生成艺术](../README.md)　[动画与声音](https://langyousaikyo.top/?category=art&section=%E5%8A%A8%E7%94%BB%E4%B8%8E%E5%A3%B0%E9%9F%B3#works)　[作品页](https://langyousaikyo.top/#work/koiMelody)　[在线体验](https://play.langyousaikyo.top/koiMelody/)

**本地入口**　`index.html`
<!-- /archive-nav -->

轻划一池水，听七尾锦鲤游过的声音。

![听鲤晴昼池景](preview.jpg)

双击 [index.html](index.html) 即可打开。保持 `assets/`、`js/` 和 `css/` 在同一级目录，可离线运行，无需启动服务器或安装依赖。

## 第一次演奏

- 从水面左侧向右划，音高逐级上升。上方响、下方轻。落指时最近的两尾锦鲤会追随水纹。
- 右下角可在古筝、水滴和风铃间切换。左下角有晴昼、晚霞和月夜三种池景。右上角的问号里可以暂停鱼群游动。
- 点曲名选择《荷风入弦》《石上清泉》或《月落满池》。按播放键后可以随曲弹奏。切换音色只影响自己的演奏和录音回放。
- 点录制，第一音落下开始计时。再点一次结束，录音自动出现在曲目列表。录制时停止伴奏，每次最多 45 秒或 600 音。切到后台时，正在播放的曲目会暂停，正在录制的曲目会结束。
- 在曲目列表中选中录音，试听或更换音色。点下载键，导出当前曲目的 44.1 kHz 立体声 WAV，保留最后一音的余韵。下载示范曲时只导出原曲。

| 快捷键 | 功能 |
| --- | --- |
| A S D F G H J K L | 演奏中间的九个音区 |
| 空格 | 水面聚焦时播放或暂停 |
| R | 开始或结束录制 |
| M | 静音或恢复声音 |
| Esc | 收起菜单、关闭指南或退出全屏 |

录音只保存落指时间、归一化位置和音色等数据，无需麦克风。当前浏览器的 `localStorage` 最多保存八首。存满后可从曲目菜单手动删除，系统不会自动覆盖。无痕模式、清理浏览数据、禁用本地存储或移动文件可能影响读取。请及时下载想保留的曲目。

## 项目结构

| 文件 | 职责 |
| --- | --- |
| `js/shoal.js` | 鱼群转向、避让、追逐和屏幕坐标变换 |
| `js/koi.js` | 由脊线切向生成鱼身曲线，绘制鳞片、花纹和鱼鳍 |
| `js/pond.js` | 荷叶遮挡、水面光斑、涟漪和画布缩放 |
| `js/music.js` | 音频采样、实时播放、录音校验、离线渲染和 WAV 编码 |
| `js/app.js` | 输入、选曲、录制、回放和本机存储 |
| `css/style.css` | 横竖屏布局、控件与时段配色 |
| `assets/` | 池景、印章、音色采样和三首配乐 |

## 测试

在本目录运行 `node test/run.js`，或在仓库根目录运行 `npm test -- koiMelody`。单元测试只使用 Node.js 内置模块。

可选的离线交互测试使用 Playwright Core 和本机 Edge。在本目录执行 `npm install --no-save --no-package-lock playwright-core` 后运行 `node test/browser.js`。使用其他 Chromium 浏览器时，设置 `BROWSER_PATH` 指向其可执行文件。测试覆盖六种视口、触屏和鼠标输入、录制、重载、回放、删除和 WAV 下载。

## 素材

- `assets/samples.js` 内嵌 Sound 生成的三种单音采样和三首器乐曲。素材经裁剪、调整电平与 MP3 编码，保存在本地以便从文件直接打开。曲目列表的波形取自解码后的实际音频。
- `assets/seal.svg` 是手绘路径印章。锦鲤与动态效果由 Canvas 2D 绘制。
- `assets/pond.png` 是内置 imagegen 生成的静态背景。生成时使用了以下提示词。

> Use case: illustration-story. A sumptuous hand-painted cinematic environment background for a serene interactive art piece. 16:9 wide landscape. Perfectly vertical overhead view straight down into a deep clear jade teal lotus pond. Edge to edge water. No fish at all, no animals, no people, no text, no interface. Preserve a huge beautiful open quiet expanse of luminous petrol-teal water occupying 80 percent of the frame, gently mottled depth with a few blurry submerged stones, subtle light caustics and soft broken reflections of leafy trees. A diagonal shaft of dappled warm afternoon sunlight catches the turquoise water from the upper left. Near the top RIGHT edge and lower LEFT edge only, two asymmetrical groups of exquisite round olive, chartreuse and dark jade lily pads of various sizes with delicate veins and dewdrops, casting translucent underwater shadows, one or two elegant pale blush pink water lilies on each group in full bloom, peach-gold heart. A few loose pink petals. Frame corners softly dark and shaded. Upper left and lower right open dark water. Rich color depth, immersive, magical summer quiet, fine textured painterly gouache brushwork with a little Japanese print graphic clarity and masterful animated film background art direction. No shoreline, no horizon, no rocks above water, no large ripples, no white border.
