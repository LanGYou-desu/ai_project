// Produce a standalone preview without reading the server's wishes or sending requests.
import { readFile, writeFile } from 'node:fs/promises';
const read = (name) => readFile(new URL(name, import.meta.url), 'utf8');
const [html, css, js, icon] = await Promise.all(
  ['index.html', 'assets/css/style.css', 'assets/js/app.js', 'assets/favicon.svg'].map(read)
);
const output = html
  .replace('<body>', '<body data-preview>')
  .replace('assets/favicon.svg', 'data:image/svg+xml,' + encodeURIComponent(icon))
  .replace('<link rel="stylesheet" href="assets/css/style.css">', () => '<style>' + css + '</style>')
  .replace('<script src="assets/js/app.js" defer></script>', () => '<script>' + js + '</script>')
  .replace(/<noscript>[\s\S]*?<\/noscript>/, '<noscript>请启用 JavaScript 体验星图。</noscript>');
if (!output.includes('<body data-preview>') || output.includes('action="/api/wishes"'))
  throw new Error('Preview template changed');
if (!process.argv[2]) throw new Error('Usage: node preview.mjs output.html');
await writeFile(process.argv[2], output, { flag: 'wx' });
