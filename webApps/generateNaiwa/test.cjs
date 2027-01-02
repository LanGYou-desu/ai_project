// Run with node test.cjs. No installed packages or network connection needed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const api = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'morph.js'), 'utf8'), api);

// 1. Verify exact RGB <-> HSV and RGB <-> HSL round-trip across diverse colors.
for (let r = 0; r <= 255; r += 17) {
  for (let g = 0; g <= 255; g += 17) {
    for (let b = 0; b <= 255; b += 17) {
      const [hv, sv, v] = api.rgbToHsv(r, g, b);
      assert.deepEqual(Array.from(api.hsvToRgb(hv, sv, v)), [r, g, b]);
      const [hl, sl, l] = api.rgbToHsl(r, g, b);
      assert.deepEqual(Array.from(api.hslToRgb(hl, sl, l)), [r, g, b]);
    }
  }
}

// 2. Verify serialized worker code has no missing helper references.
const workerApi = {};
vm.runInNewContext(
  api.colorHelpersSource() + api.arrangePixels.toString() + api.remap.toString(),
  workerApi,
);
assert.equal(typeof workerApi.arrangePixels, 'function');
assert.equal(typeof workerApi.remap, 'function');

// Channel previews must show HSV/HSL values rather than masking RGB bytes.
// For (204,102,51), HSV saturation and value are .75 and .8, while HSL
// saturation and lightness are .6 and .5. Hue is the same in both models.
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'motion.js'), 'utf8'), api);
for (const [mode, saturation, level] of [
  ['hsv', 191, 204],
  ['hsl', 153, 128],
]) {
  const expected = [
    [255, 85, 0],
    [saturation, saturation, saturation],
    [level, level, level],
  ];
  for (let c = 0; c < 3; c++) {
    const tint = api.hsxTint(mode, c);
    const rgba = Uint8ClampedArray.of(204, 102, 51, 137);
    const data = api.particles({ width: 1, height: 1, rgba, map: [0], tint }, 1);
    assert.deepEqual(Array.from(new Uint8Array(data.buffer, 28, 4)), [...expected[c], 137]);
  }
}

let cases = 0;
const guide = Uint8ClampedArray.from([
  255, 255, 255, 255, 231, 166, 47, 255, 255, 255, 255, 255, 212, 133, 12, 255, 32, 78, 105, 255, 255, 255,
  255, 255, 120, 80, 5, 255, 255, 255, 255, 255, 160, 108, 22, 255,
]);

for (const [width, height] of [
  [1, 1],
  [1, 19],
  [16, 1],
  [17, 31],
  [320, 177],
  [124, 124],
]) {
  const n = width * height;
  for (const channels of [false, true, 'whole', 'rgb', 'hsv', 'hsl']) {
    const expectedMode = channels === true ? 'rgb' : channels || 'whole';
    const isSplit = expectedMode !== 'whole';
    for (const solid of [false, true]) {
      const rgba = Uint8ClampedArray.from({ length: 4 * n }, (_, i) =>
        solid ? 200 : (i * i + (i % 11) * 131 + Math.floor(i / 7)) % 256,
      );
      const saved = rgba.slice();
      const { map, mode, same } = api.arrangePixels({ rgba, width, height, guide, gw: 3, gh: 3, channels });
      assert.equal(mode, expectedMode);
      assert.equal(same, solid || n === 1);
      assert.equal(map.length, isSplit ? 3 * n : n);
      for (let base = 0; base < map.length; base += n) {
        const used = new Set(map.subarray(base, base + n));
        assert.equal(used.size, n);
        for (const j of used) assert(j < n);
      }
      const result = api.remap(rgba, map, mode);
      assert.deepEqual(rgba, saved);
      assert.equal(result.length, rgba.length);
      if (mode === 'whole' || mode === 'rgb') {
        for (let i = 0; i < n; i++) {
          for (let c = 0; c < 4; c++) {
            const offset = mode === 'rgb' ? (c === 3 ? 1 : c) * n : 0;
            assert.equal(result[4 * map[offset + i] + c], saved[4 * i + c]);
          }
        }
      } else {
        if (solid) assert.deepEqual(Uint8ClampedArray.from(result), saved);
        for (let i = 0; i < n; i++) {
          assert.equal(result[4 * map[2 * n + i] + 3], saved[4 * i + 3]);
        }
        // Verify worker-serialized arrangePixels and remap agree on sample output.
        const workerOut = workerApi.remap(rgba, map, mode);
        assert.deepEqual(Uint8ClampedArray.from(workerOut), Uint8ClampedArray.from(result));
      }
      cases++;
    }
  }
}
console.log(
  cases + ' cases passed. Every index has one destination and every channel sample is preserved.',
);
