// Run with Node and Edge. Optionally pass the deployed play URL as the first argument.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const entry = new URL('../../webApps/generateNaiwa/', import.meta.url);
const browser = await chromium.launch({ channel: 'msedge' });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const entryURL = process.argv[2] || new URL('index.html', entry).href;
  let offline = false;
  page.on('request', r => {
    // Cloudflare adds a page-load timing beacon on the public host.
    const url = new URL(r.url());
    if (!offline && url.origin === new URL(entryURL).origin && url.pathname === '/cdn-cgi/rum'
        && r.method() === 'POST' && r.postDataBuffer()?.length < 4096
        && typeof r.postDataJSON()?.firstPaint === 'number') return;
    if (offline && /^https?:$/.test(url.protocol)) errors.push(url.pathname);
    if (r.method() !== 'GET' || r.postDataBuffer()) errors.push(r.method());
  });
  await page.addInitScript(() => {
    const urls = new Set(), workers = new Set();
    const { createObjectURL, revokeObjectURL } = URL;
    URL.createObjectURL = data => {
      const url = createObjectURL(data);
      urls.add(url);
      return url;
    };
    URL.revokeObjectURL = url => {
      urls.delete(url);
      revokeObjectURL(url);
    };
    window.Worker = class extends Worker {
      constructor(...args) { super(...args); workers.add(this); }
      terminate() { workers.delete(this); super.terminate(); }
    };
    window.resourceCounts = () => [urls.size, workers.size];
  });
  await page.goto(entryURL, { waitUntil: 'networkidle' });
  await page.evaluate(() => assetsReady.then(() => document.fonts.ready).then(() => true));
  await page.context().setOffline(true);
  offline = true;
  const file = { name: 'local.jpg', mimeType: 'image/jpeg',
    buffer: await readFile(new URL('assets/naiwa.jpg', entry)) };
  const upload = () => page.setInputFiles('#file', file);
  const ready = () => page.waitForSelector('#save:enabled', { timeout: 30000 });
  const checkEmpty = async () => {
    assert.deepEqual(await page.evaluate(() => [
      ...window.resourceCounts(), !!source, !!selectedFile, !!renderer, !!animation,
      canvas.width, canvas.height, $('file').files.length, $('thumb').hasAttribute('src'),
      $('progress').open, !!$('cancel').onclick,
    ]), [0, 0, false, false, false, false, 0, 0, 0, false, false, false]);
  };
  await upload();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await checkEmpty();
  await upload();
  await ready();
  await page.evaluate(() => { $('result').click(); $('clear').click(); });
  await checkEmpty();
  await page.click('[data-key=flower]');
  await ready();
  await page.click('#rgb');
  await ready();
  const png = page.waitForEvent('download');
  await page.evaluate(() => $('result').click());
  const download = await png;
  assert.match(download.suggestedFilename(), /分通道.*png$/);
  assert.equal(await download.failure(), null);
  await download.delete();
  await page.click('#clear');
  await checkEmpty();
  await upload();
  await ready();
  const active = await page.evaluate(() => {
    $('compact').click();
    const counts = window.resourceCounts();
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    return counts;
  });
  assert.deepEqual(active, [1, 1]);
  await checkEmpty();
  await page.click('[data-key=cat]');
  await ready();
  await page.click('#start');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
  await checkEmpty();
  assert.deepEqual(errors, []);
  console.log('Naiwa import, cancellation, PNG, GIF interruption, reuse and pagehide passed');
} finally {
  await browser.close();
}
