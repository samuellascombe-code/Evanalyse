import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isEnd, looksLikeEnd, frameSignature, similarity } from '../../extension/src/core/detect.js';
const img = f => { const w = 320, h = 180, data = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set([...f(x, y), 255], (y * w + x) * 4); return { width: w, height: h, data }; };
const endFrame = (top) => img((x, y) => x >= 10 && x < 60 && y >= 64 && y < 72 ? top : x >= 10 && x < 60 && y >= 99 && y < 108 ? [40, 140, 240] : [20, 20, 30]);

test('isEnd : orange (scrim) ou jaune (diffusion) en haut, bleu en bas', () => {
  assert.equal(isEnd(endFrame([240, 120, 30])), true);
  assert.equal(isEnd(endFrame([245, 210, 40])), true);
  assert.equal(looksLikeEnd(endFrame([245, 210, 40])), true);
});
test('isEnd : image de jeu sans bandeaux → faux', () => {
  assert.equal(isEnd(img(() => [90, 90, 90])), false);
});
test('similarity : même écran ≈ 1, écran différent nettement plus bas', () => {
  const a = frameSignature(img((x, y) => [x % 64 < 32 ? 200 : 30, 60, y]));
  const b = frameSignature(img((x, y) => [y % 40 < 20 ? 200 : 30, 60, x % 90]));
  assert.ok(similarity(a, a) > 0.99); assert.ok(similarity(a, b) < 0.5);
});
import { packGray, unpackGray } from '../../extension/src/core/detect.js';
test('packGray / unpackGray : aller-retour base64 des signatures 32×18', () => {
  const s = Uint8Array.from({ length: 576 }, (_, i) => (i * 37) % 256);
  assert.deepEqual([...unpackGray(packGray(s))], [...s]);
});
