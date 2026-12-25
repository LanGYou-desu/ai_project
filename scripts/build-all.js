'use strict';

/* 统一构建所有带 build 脚本的前端项目，并额外验证 .NET 桌面项目。
 * 依赖仍由每个项目自己管理，这个入口只负责发现、调用与汇总结果。 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SKIP = new Set(['node_modules', '.git', '.preview-test', '.deploy', 'storage']);

function discover(dir, depth, result) {
  if (depth > 3) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name) || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (!entry.isDirectory()) continue;
    const manifest = path.join(full, 'package.json');
    if (fs.existsSync(manifest)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
        if (pkg.scripts && pkg.scripts.build) result.push({ dir: full, id: path.relative(ROOT, full), command: 'npm run build' });
      } catch (error) {
        result.push({ dir: full, id: path.relative(ROOT, full), error: 'package.json 无法解析：' + error.message });
      }
      continue;
    }
    discover(full, depth + 1, result);
  }
}

function run(item) {
  if (item.error) return { ...item, ok: false, output: item.error, ms: 0 };
  const started = Date.now();
  const result = spawnSync('npm run build', {
    cwd: item.dir,
    shell: true,
    encoding: 'utf8',
    timeout: 300000,
    maxBuffer: 32 * 1024 * 1024,
  });
  return {
    ...item,
    ok: result.status === 0,
    ms: Date.now() - started,
    output: (result.stdout || '') + (result.stderr || '') + (result.error ? '\n' + result.error.message : ''),
    timedOut: result.error && result.error.code === 'ETIMEDOUT',
  };
}

const projects = [];
discover(ROOT, 0, projects);
// PukeyPilot has no package.json, but its main property is a Windows desktop app.
if (fs.existsSync(path.join(ROOT, 'gamesDesktop/pukeyPilot/PukeyPilot.csproj'))) projects.push({
  id: 'gamesDesktop/pukeyPilot',
  dir: path.join(ROOT, 'gamesDesktop', 'pukeyPilot'),
  command: 'dotnet build PukeyPilot.csproj --no-restore --nologo',
  dotnet: true,
});

console.log('\n  AI Project 合集 · 全项目构建\n');
const results = projects.sort((a, b) => a.id.localeCompare(b.id)).map((item) => {
  if (item.dotnet) {
    const started = Date.now();
    const result = spawnSync('dotnet', ['build', 'PukeyPilot.csproj', '--no-restore', '--nologo'], {
      cwd: item.dir, shell: false, encoding: 'utf8', timeout: 300000, maxBuffer: 32 * 1024 * 1024,
    });
    return { ...item, ok: result.status === 0, ms: Date.now() - started, output: (result.stdout || '') + (result.stderr || '') };
  }
  return run(item);
});

for (const result of results) {
  console.log('  ' + (result.ok ? '✓' : '✗') + ' ' + result.id + '  ' + (result.ms / 1000).toFixed(1) + 's');
  if (!result.ok) {
    const tail = result.output.trim().split(/\r?\n/).slice(-8).join('\n        ');
    console.log('        ' + tail);
  }
}
const failed = results.filter((result) => !result.ok);
console.log('\n  构建结果：' + (results.length - failed.length) + '/' + results.length + ' 通过\n');
if (failed.length) process.exitCode = 1;
