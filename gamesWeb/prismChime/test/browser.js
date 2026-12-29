'use strict';
const { chromium } = require('playwright-core');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({
    channel: 'msedge',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const page = await browser.newPage({
      offline: true,
      reducedMotion: 'reduce',
      hasTouch: true,
      viewport: { width: 1280, height: 720 },
    });
    page.setDefaultTimeout(45000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => {
      if (/^https?:/.test(r.url())) errors.push('external:' + r.url());
    });

    await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href);

    // 1. Chapter I initially unsolved; rotate twice (+30 deg from 15 -> 45) to harmonize
    assert.equal(await page.evaluate(() => window.__prism.trace.solved), false);
    await page.click('#btnRotR');
    await page.click('#btnRotR');
    assert.equal(await page.evaluate(() => window.__prism.trace.solved), true);
    assert.equal(await page.locator('#btnSolvedNext').isVisible(), true);

    // 2. Undo & Redo work accurately
    await page.click('#btnUndo');
    assert.equal(await page.evaluate(() => window.__prism.trace.solved), false);
    await page.click('#btnRedo');
    assert.equal(await page.evaluate(() => window.__prism.trace.solved), true);

    // 3. Advance to Chapter II (Dispersion) and solve via keyboard
    await page.click('#btnSolvedNext');
    assert.equal(await page.evaluate(() => window.__prism.state.levelIdx), 1);
    for (let i = 0; i < 4; i++) await page.keyboard.press('q');
    assert.equal(await page.evaluate(() => window.__prism.trace.solved), true);

    // 4. Reload persists solved progress
    await page.reload();
    assert.deepEqual(await page.evaluate(() => window.__prism.save.solved.slice(0, 2)), [true, true]);

    // 5. Sandbox mode: switch, add piece, toggle clockwork spin, switch preset & theme
    await page.click('#modeSandbox');
    const beforeCount = await page.evaluate(() => window.__prism.state.pieces.length);
    await page.click('[data-add="mirror"]');
    assert.equal(await page.evaluate(() => window.__prism.state.pieces.length), beforeCount + 1);
    await page.click('#btnSpin');
    assert.notEqual(await page.evaluate(() => {
      const s = window.__prism.state;
      return s.pieces.find(p => p.id === s.selectedId).speed;
    }), 0);
    await page.click('#btnPresetNext');
    assert.equal(await page.evaluate(() => window.__prism.state.presetIdx), 1);
    await page.click('#btnTheme');

    // 6. Pure view hide & restore
    await page.click('#btnHide');
    assert.equal(await page.evaluate(() => window.__prism.state.clean), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => window.__prism.state.clean), false);

    // 7. Mobile viewport (390x844): zero horizontal overflow and zero occluded controls
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert.equal(overflow, false, '移动端存在横向溢出');
    for (const sel of ['#modePuzzle', '#modeSandbox', '#btnSave', '#btnTheme', '#btnPresetNext', '#btnPlay']) {
      const ok = await page.locator(sel).evaluate(el => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
      assert.ok(ok, sel + ' 被遮挡或不可见');
    }

    // 8. Export 4K portrait PNG download
    const dlPromise = page.waitForEvent('download');
    await page.tap('#btnSave');
    const file = await (await dlPromise).path();
    const buf = fs.readFileSync(file);
    assert.equal(buf.readUInt32BE(16), 2160);
    assert.equal(buf.readUInt32BE(20), 3840);
    assert.ok(buf.length > 100000);

    assert.deepEqual(errors, []);
    console.log('离线加载、谜题调谐、撤销重做、存档恢复、自由音匣发条、移动端布局与 4K 留影导出全部通过');
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
