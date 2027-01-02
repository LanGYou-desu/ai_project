import { readFile, writeFile } from 'node:fs/promises';
const file = (name) => new URL(name, import.meta.url);
const [html, js] = await Promise.all(['ride.html', 'ride.js'].map((n) => readFile(file(n), 'utf8')));
const entries = [
  'index.html',
  'bike0931/pelican-bike.html',
  'bike1017/pelican-bike.html',
  'bike1017/emma-bike.html',
];
for (const [i, path] of entries.entries()) {
  const page = html
    .replace('data-route="0"', 'data-route="' + Math.max(i - 1, 0) + '"')
    .replace(
      '<script src="ride.js"></script>',
      () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>'
    );
  await writeFile(file(path), page);
}
