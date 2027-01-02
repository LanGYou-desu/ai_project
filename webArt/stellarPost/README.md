# 星海邮局 · Stellar Post

<!-- archive-nav -->
[总目录](../../README.md)　[生成艺术](../README.md)　[风景与文字](https://langyousaikyo.top/?category=art&section=%E9%A3%8E%E6%99%AF%E4%B8%8E%E6%96%87%E5%AD%97#works)　[作品页](https://langyousaikyo.top/#work/stellarPost)　[在线体验](https://play.langyousaikyo.top/stellarPost/)

**本地入口**　`node server.js`
<!-- /archive-nav -->

写一封不超过 80 字的信，让它在星图上亮起来。点击星星读信，方向键前后切换。「自动巡游」每六秒换一封，「星信簿」可以按文字或当前编号检索。新信排在最前，编号随投递更新。

## 两种打开方式

- 直接打开 [index.html](index.html) 进入体验模式。七封示例信随页面载入，新信只出现在当前页面，刷新即清空。
- 使用 Node.js 18 或更高版本，运行 `node server.js` 或双击 `start.bat` 启动本机服务。默认地址为 [本机邮局](http://127.0.0.1:5177/)，端口占用时以终端输出为准。可加 `--no-open` 禁止自动启动浏览器，用 `--port 8080` 指定端口。

## 本机档案

运行服务后，浏览器访问同一邮局即可阅读投递内容。请勿写入隐私信息。每个来源地址每 12 秒可成功投递一次。沿用 `data/wishes.json` 存储最近 400 封，数据读取失败时停止写入。服务默认绑定回环地址。

- `GET /api/wishes` 返回最近 120 封。使用 `?scope=all` 获取当前保留的全部星信。
- `POST /api/wishes` 支持 JSON 或表单字段 `text`。提交 JSON 成功返回 201，文本不合规返回 400，触发频率限制返回 429，档案不可读写返回 503。

## 生成单文件体验页

运行 `node preview.mjs preview.html`。输出路径必须尚不存在。生成器只读取模板、图标、样式和前端脚本，不会读取本机信件。
