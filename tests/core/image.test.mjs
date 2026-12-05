import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crop, scaleRect, toGray, binarize, colorCount } from '../../extension/src/core/image.js';

const mk = (w, h, f) => { const data = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, b] = f(x, y); const i = (y * w + x) * 4; data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255; } return { width: w, height: h, data }; };

test('scaleRect met à l’échelle une zone 1920 vers 1280 (VOD 720p)', () => {
  assert.deepEqual(scaleRect({ x: 380, y: 370, w: 1540, h: 215 }, 1280), { x: 253, y: 247, w: 1027, h: 143 });
});
test('crop renvoie les bons pixels', () => {
  const img = mk(4, 4, (x, y) => [x * 10, y * 10, 0]);
  const c = crop(img, { x: 1, y: 2, w: 2, h: 1 });
  assert.equal(c.width, 2); assert.equal(c.height, 1);
  assert.deepEqual([...c.data], [10, 20, 0, 255, 20, 20, 0, 255]);
});
test('colorCount compte les pixels orange', () => {
  const img = mk(10, 10, (x) => x < 3 ? [230, 120, 30] : [20, 20, 20]);
  assert.equal(colorCount(img, { x: 0, y: 0, w: 10, h: 10 }, (r, g, b) => r > 190 && g > 70 && b < 80), 30);
});
test('toGray puis binarize', () => {
  const img = mk(2, 1, (x) => x ? [255, 255, 255] : [0, 0, 0]);
  assert.deepEqual([...binarize(toGray(img))], [0, 1]);
});
