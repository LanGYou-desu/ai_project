# 奶蛙工坊

<!-- archive-nav -->
[总目录](../../README.md)　[网页应用](../README.md)　[创作与工作台](https://langyousaikyo.top/?category=apps&section=%E5%88%9B%E4%BD%9C%E4%B8%8E%E5%B7%A5%E4%BD%9C%E5%8F%B0#works)　[作品页](https://langyousaikyo.top/#work/generateNaiwa)　[在线体验](https://play.langyousaikyo.top/generateNaiwa/)

**本地入口**　`index.html`
<!-- /archive-nav -->

双击 [index.html](index.html) 即可离线使用。选择、拖入或粘贴图片，选择重排方式和时长，点击「开始变身」。未选图片时，播放键会使用向日葵示例。支持暂停、拖动时间轴、循环和全屏。

| 模式 | 如何重排 | 动画示例 |
| --- | --- | --- |
| 整像素重排 | 每个像素的 RGBA 一起移动，输出和输入的颜色、透明度组合及各自出现次数完全一致。 | [向日葵整像素动画](examples/whole.gif) |
| RGB 分通道 | 红、绿、蓝分别重排，透明度跟随绿色通道。每个通道的数值和出现次数保持一致，合成后能产生新颜色。 | [向日葵分通道动画](examples/rgb.gif) |
| HSV 分通道 | 将像素拆为色相（H）、饱和度（S）、明度（V）三个通道分别重排后再合成，透明度跟随 V 通道。 | [向日葵 HSV 动画](examples/hsv.gif) |
| HSL 分通道 | 将像素拆为色相（H）、饱和度（S）、亮度（L）三个通道分别重排后再合成，透明度跟随 L 通道。 | [向日葵 HSL 动画](examples/hsl.gif) |

## 图片与导出

图片和导出结果只在当前页面处理。清空或离开页面会停止处理、释放临时图片和下载链接。切换标签页可继续使用，已下载的文件与本地原图不受影响。

- 本地处理，无服务器、账号或构建步骤。支持浏览器可解码的图片，最多 3200 万像素。超出上限会提示，不会自动缩小输入。动图取静态画面。
- 使用完整的 [2352 × 2880 奶蛙参考图](assets/naiwa.jpg) 排列位置，等比例适配输入尺寸。参考图只影响排序，不提供成品像素。原图亮度、色彩和可见像素数量决定最终效果，单色图片无法凭空产生细节。
- 「无损重排图」导出原尺寸 8 位 RGBA PNG。像素守恒针对解码后的图像数据。普通 8 位 RGBA PNG 直接读取通道以保留透明像素的隐藏颜色。其他格式以浏览器解码、处理方向与颜色空间后的像素为准。
- 大图实时预览会抽样显示移动轨迹。动画过程中像素会交叠或暂时露出背景。PNG 成品始终使用全量的一对一重排。
- GIF 以每秒 25 帧导出，长边最多 600 或 320 像素。GIF 每帧最多 256 色，透明区域以白底显示。需要逐像素核对时请使用 PNG。
- 动画与导出均可离线运行。大图需要更多内存，分通道模式需保存三套位置映射。

## 实现与验证

- `morph.js` 在 Web Worker 中用计数排序建立位置映射。整像素模式按冷暖、亮度和透明度分配主体及周边像素，再按明暗和空间位置细排。RGB 分通道模式将每个来源通道的有序索引与参考图对应通道和明暗共同确定的目标顺序配对。HSV 与 HSL 分通道模式分别对色相（按与奶蛙暖黄的环向色相距离并分带平滑排序）、饱和度与明度/亮度建立三套独立映射再重组。
- `motion.js` 优先使用 WebGL 绘制粒子，无法使用时切换到 Canvas 2D。三种分通道动画共用布局、时间轴和粒子运动规则。RGB 分离红、绿、蓝并加色合成。HSV 和 HSL 的上方是色相图，无色相像素显示为中灰色。左下显示饱和度，右下显示 V 明度或 L 亮度，均以灰度表示。重叠时按各自的颜色模型合成。
- `app.js` 处理导入、播放、切换模式和导出。根目录执行 `node test.cjs` 可检查映射是否一一对应、像素值是否完整保留，无需安装依赖。

## 素材与依赖

奶蛙来自[讯连科技介绍页](https://tw.cyberlink.com/blog/ai-image-generator/5592/nailong-meme)的[全身图](https://dl-file.cyberlink.com/web/content/nai_long_frog_beff1a0fe4.jpg)。示例照片来自 Unsplash 的[橘猫](https://images.unsplash.com/photo-1573865526739-10659fec78a5)、[小狗](https://images.unsplash.com/photo-1561037404-61cd46aa615b)、[向日葵](https://images.unsplash.com/photo-1597848212624-a19eb35e2651)和[雪山](https://images.unsplash.com/photo-1506905925346-21bda4d32df4)。为允许浏览器从本地文件读取像素，图片数据已嵌入 `assets/examples.js`。

标题使用 Noto Sans SC 字体子集。PNG 使用 fast-png、fflate 和 iobuffer，GIF 使用 gifenc。对应许可文件保存在 `assets` 下。
