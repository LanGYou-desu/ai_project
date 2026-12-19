import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('.', import.meta.url);
const [template, css, js] = await Promise.all([
  readFile(new URL('index.html',root), 'utf8'),
  readFile(new URL('styles.css',root), 'utf8'),
  build({
    absWorkingDir: fileURLToPath(root), entryPoints: ['src/main.js'],
    bundle: true, minify: true, format: 'esm', legalComments: 'inline',
    alias: { three: './vendor/three.module.js' }, write: false
  })
]);
const html = template
  .replace(/ *<script type="importmap">[\s\S]*?<\/script>/, '')
  .replace('<link rel="stylesheet" href="./styles.css" />', () => '<style>' + css + '</style>')
  .replace('<script type="module" src="./src/main.js"></script>', () =>
    '<script type="module">' + js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '</script>');
if (html.includes('src="./src/main.js"') || !html.includes('<style>')) throw new Error('Unexpected HTML template');
await writeFile(new URL('start.html',root),html);
