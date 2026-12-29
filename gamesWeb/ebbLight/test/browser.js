'use strict';
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname + '/../../../website', __dirname] }),
);
const { pathToFileURL } = require('node:url'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    ...(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : { channel: 'msedge' }),
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } }),
      errors = [];
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e);
    });
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    const click = (id) =>
      p
        .locator('[data-do="' + id + '"]:visible')
        .first()
        .click({ timeout: 12000 });
    const shot = async (n) => {
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + n + '.jpg', quality: 94 });
    };
    await p.goto(pathToFileURL(__dirname + '/../index.html').href);
    assert.ok(await p.evaluate(() => Array.from(document.images).every((img) => img.naturalWidth > 0)));
    const photo = async (action, name) => {
      const [file] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), action()]);
      assert.ok(file.suggestedFilename().startsWith('北岬-' + name + '-'));
      const png = require('node:fs').readFileSync(await file.path());
      assert.equal(png.toString('ascii', 1, 4), 'PNG');
      assert.equal(png.readUInt32BE(16), await p.evaluate(() => $('sea').width));
      assert.ok(png.length > 30000, 'empty screenshot');
    };

    const { runSearch, runLeg } = require('./helm');
    await p.addScriptTag({ content: runLeg.toString() + '\n' + runSearch.toString() });
    await click('voyages');
    await click('sail0');
    await click('launch0');
    await photo(() => click('photo'), '航线1');
    await p.keyboard.down('w');
    await p.waitForFunction(() => pilot.speed > 1);
    await p.keyboard.up('w');
    await p.keyboard.press('p');
    await click('mooring');
    await click('sail0');
    await click('launch0');
    assert.ok(await p.evaluate(() => pilot.time > 0));
    await p.evaluate(() => {
      const playRoute = () => {
        const v = pilot;
        runSearch(
          Pilot,
          Nav,
          v,
          (keys, dt) => {
            world.player.keys = keys;
            drive(dt);
          },
          (event) => {
            act('action');
            if (event === 'lift') {
              if (modal !== 'pickup') throw Error('missing pickup');
              act('back');
            } else if (modal !== 'landed') throw Error('missing arrival');
          },
        );
        act('mooring');
      };
      window.playRoute = playRoute;
      playRoute();
      for (let i = 1; i < 6; i++) {
        act('sail' + i);
        act('launch' + i);
        playRoute();
      }
    });
    assert.equal(await p.evaluate(() => Object.keys(logbook().best).length), 6);
    assert.equal(await p.evaluate(() => localStorage.getItem(key)), null);
    await click('back');
    await click('start');
    await click('enter');
    await p.waitForTimeout(500);
    await shot('deck');
    await p.evaluate(() => {
      for (const q of [0.55, 0.8, 1]) {
        world.resize(q);
        world.update(0, true);
        if ($('sea').width !== Math.floor(innerWidth * q)) throw Error('wrong resolution');
      }
    });
    await photo(() => p.keyboard.press('c'), '值夜1');
    await p.keyboard.press('r');
    await shot('radio');
    await p.locator('#dial').fill('434');
    await p.keyboard.press('Enter');
    await click('back');
    await p.keyboard.press('f');
    await shot('scope');
    await p.keyboard.press('e');
    await click('copy');
    await shot('lamp');
    for (let k of ['d', 'd', 'a']) await p.keyboard.press(k);
    assert.equal(await p.evaluate(() => s.i), 1);
    await p.reload();
    await click('start');
    assert.equal(await p.evaluate(() => s.i), 1);
    await p.setViewportSize({ width: 390, height: 760 });
    await shot('narrow');
    await p.setViewportSize({ width: 960, height: 600 });
    // Aim each scope from the moving ship state. Use the normal interaction handlers
    // and check every transition including a hidden channel, chart and decision.
    for (let n = 0; n < 12; n++) {
      const phase = await p.evaluate((n) => {
        if (modal === 'brief') act('enter');
        if (n !== s.n) throw Error('wrong watch');
        act('radio');
        act('switch');
        tune(dialTarget());
        act('receive');
        act('back');
        for (let i = s.i; i < 3; i++) {
          act('radio');
          tune(dialTarget());
          act('receive');
          act('back');
          if (!world.player.zoom) act('zoom');
          world.update(0.04, true);
          let f = world.fleet[i];
          world.player.yaw = f.angle;
          world.player.pitch = f.pitch;
          act('action');
          if (modal !== 'lantern') throw Error('no contact ' + i);
          for (let c of reply().code) act(c === '·' ? 'short' : 'long');
        }
        if (s.phase === 'repair') {
          const j = Repairs.job(n),
            p = world.player;
          if (proximity().near) p.yaw += 180;
          act('action');
          if (modal === 'inspect') throw Error('inspection at distance');
          const a = Math.atan2(j.x, -j.z);
          // Walk a clear lane between the lamp plinth and the radio table.
          function walkTo(x, z) {
            p.keys.KeyW = true;
            for (let k = 0; k < 75; k++) {
              const dx = x - p.x,
                dz = z - p.z;
              if (Math.hypot(dx, dz) < 0.054) break;
              p.yaw = Nav.mod((Math.atan2(dx, -dz) * 180) / Math.PI, 360);
              world.move(0.025);
            }
            p.keys.KeyW = false;
          }
          const from = Math.atan2(p.x, -p.z);
          for (let k = 0; k <= 32; k++) {
            const angle = from + ((a - from) * k) / 32;
            walkTo(2.72 * Math.sin(angle), -2.72 * Math.cos(angle));
          }
          if (n === 11) walkTo(3.6 * Math.sin(a), -3.6 * Math.cos(a));
          p.yaw = Nav.mod((Math.atan2(j.x - p.x, p.z - j.z) * 180) / Math.PI, 360);
          act('action');
          if (modal !== 'inspect') throw Error('missing equipment');
          for (let i of j.solve(s.gear)) act('fix' + i);
        }
        return s.phase;
      }, n);
      assert.equal(phase, 'chart');
      if (n === 2 || n === 5) {
        await p.waitForTimeout(450);
        await shot('watch' + n);
      }
      await p.evaluate(() => act('action'));
      if (n === 9) await shot('chart');
      await p.evaluate(() => {
        for (const dir of Nav.solve(chart, chart.start)) step(dir);
        if (modal !== 'decision') throw Error('incomplete route');

        if (s.n === 0) {
          const before = JSON.stringify(s);
          act('sail0');
          act('launch0');
          act('pause');
          act('mooring');
          if (modal !== 'decision' || before !== JSON.stringify(s))
            throw Error('watch state changed by voyage');
        }
        act('left');
        act('next');
      });
    }
    assert.equal(await p.locator('h2').textContent(), '万家灯火');
    await click('home');
    await p.setViewportSize({ width: 390, height: 760 });
    await shot('menuSm');
    assert.deepEqual(errors, []);
    console.log('Offline playthrough passed, 6 voyages, 12 watches, save reload and narrow viewport.');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
