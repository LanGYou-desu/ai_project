// Produce a standalone preview without reading the server's wishes or sending requests.
import { readFile, writeFile } from 'node:fs/promises';
const read = name => readFile(new URL(name, import.meta.url), 'utf8');
const [html, css, js, icon] = await Promise.all(
  ['index.html','assets/css/style.css','assets/js/app.js','assets/favicon.svg'].map(read)
);
const output = html.replace('<body>', '<body data-preview>')
  .replace('assets/favicon.svg', 'data:image/svg+xml,' + encodeURIComponent(icon))
  .replace('<link rel="stylesheet" href="assets/css/style.css">', () => '<style>' + css + '</style>')
  .replace('<script src="assets/js/app.js" defer></script>', () => '<script>' + js + '</script>')
  .replace('鼠标靠近时星星会让开，点开别人的星，能读到他们没说完的心事。', '点亮一颗星，再看看我们留在星图里的三封示例星信。')
  .replace('不用注册，不留名字。它会被存进这台机器上的一个 JSON 文件，等下一个路过的人读。', '这是体验版。星信只在当前页面显示，刷新或关闭后清空。')
  .replace('同一网络每 12 秒可投递一次；内容是公开的，别写隐私信息。', '体验版不会发送你的星信。下载完整版可在本地运行共享星图。')
  .replace('method="post" action="/api/wishes"', 'action="#post"')
  .replace('name="text"', '')
  .replace('数据就躺在文件夹里', '在本地建一座邮局')
  .replace('投递内容写进', '下载并启动完整版后，投递内容会写进')
  .replace('愿望在这里以光速存档','体验版 · 刷新后清空')
  .replaceAll('<!--WISH_COUNT-->', '3');
if (!output.includes('<body data-preview>') || output.includes('action="/api/wishes"')) throw new Error('Preview template changed');
if (!process.argv[2]) throw new Error('Usage: node preview.mjs output.html');
await writeFile(process.argv[2], output, {flag:'wx'});
