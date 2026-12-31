// Run with node test.cjs. No installed packages or network connection needed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const api = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'morph.js'), 'utf8'), api);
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
  for (const channels of [false, true]) {
    for (const solid of [false, true]) {
      const rgba = Uint8ClampedArray.from({ length: 4 * n }, (_, i) =>
        solid ? 200 : (i * i + (i % 11) * 131 + Math.floor(i / 7)) % 256,
      );
      const saved = rgba.slice();
      const { map, same } = api.arrangePixels({ rgba, width, height, guide, gw: 3, gh: 3, channels });
      assert.equal(same, solid || n === 1);
      assert.equal(map.length, channels ? 3 * n : n);
      for (let base = 0; base < map.length; base += n) {
        const used = new Set(map.subarray(base, base + n));
        assert.equal(used.size, n);
        for (const j of used) assert(j < n);
      }
      const result = api.remap(rgba, map);
      assert.deepEqual(rgba, saved);
      assert.equal(result.length, rgba.length);
      for (let i = 0; i < n; i++) {
        for (let c = 0; c < 4; c++) {
          const offset = channels ? (c === 3 ? 1 : c) * n : 0;
          assert.equal(result[4 * map[offset + i] + c], saved[4 * i + c]);
        }
      }
      cases++;
    }
  }
}
console.log(
  cases + ' cases passed. Every index has one destination and every channel sample is preserved.',
);
