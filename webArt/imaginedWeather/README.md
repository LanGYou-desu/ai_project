# 臆候局 · The Bureau of Imagined Weather

<!-- archive-nav -->
[总目录](../../README.md)　[生成艺术](../README.md)　[风景与文字](https://langyousaikyo.top/?category=art&section=%E9%A3%8E%E6%99%AF%E4%B8%8E%E6%96%87%E5%AD%97#works)　[作品页](https://langyousaikyo.top/#work/imaginedWeather)　[在线体验](https://play.langyousaikyo.top/imaginedWeather/)

**本地入口**　`npm start`
<!-- /archive-nav -->

把一句心情变成一场山湖天气。点选七种天气，看天光、山脊、针叶林、湖水和小屋在晨昼暮夜里的变化。温度等数据是虚构的艺术设定。

![山湖观测站](assets/preview.png)

## 观测与收藏

直接打开 [index.html](index.html) 即可运行，也可以执行 `npm start` 后访问 [本地观测站](http://127.0.0.1:4173/)。

- 点击天气按钮预览。写下感受并生成，关键词决定天气，没有匹配时采用当前类型。留空会随机选取一句。
- 点击湖面激起水纹，点击时段切换光线与读数。声场默认关闭，可手动开启。
- 「档案」可以重新打开收藏。勾选两份记录，拖动滑杆决定第二份的比例，点击「交汇并收藏」生成新的色彩和读数。占比高的一方决定粒子类型。
- 「保存卡片」导出 1200 × 1600 PNG，包含输入的句子，分享前请确认内容。

![臆象档案](assets/preview-archive.png)

档案保存在当前浏览器的本地存储，沿用原有记录格式。不同浏览器、域名、端口与文件入口之间不共享数据。清除站点数据会删除收藏。

## 开发

`data.js` 提供天气词库，`weather.js` 绘制山湖并控制声音，`app.js` 负责生成、交汇、存档与导出。运行 `npm run check` 检查脚本语法。
