import { test } from 'node:test';
import assert from 'node:assert/strict';
import { binarizeField, segment, normalize, readNumber, buildTemplates } from '../../extension/src/core/glyphs.js';

// Dessine des « chiffres » synthétiques blancs sur fond sombre : 1 = barre, 0 = cadre, 7 = barre haute + diagonale.
const SHAPES = {
  '1': (x, y) => x >= 4 && x <= 6,
  '0': (x, y) => x <= 1 || x >= 9 || y <= 1 || y >= 14,
  '7': (x, y) => y <= 1 || Math.abs(x - (10 - y * 0.6)) < 1.5,
};
function draw(text, noise = 0) {
  const gw = 11, gh = 16, gap = 4, w = 8 + text.length * (gw + gap), h = 24;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) { const v = 30 + (noise ? (i * 7919) % noise : 0); data.set([v, v, v, 255], i * 4); }
  [...text].forEach((c, k) => { for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (SHAPES[c](x, y)) data.set([240, 240, 240, 255], ((y + 4) * w + 4 + k * (gw + gap) + x) * 4); });
  return { width: w, height: h, data };
}
const tpl = buildTemplates(['1', '0', '7'].map(c => { const b = binarizeField(draw(c)); const [box] = segment(b); return [c, normalize(b, box)]; }));

test('segment trouve un glyphe par chiffre', () => {
  assert.equal(segment(binarizeField(draw('107'))).length, 3);
});
test('readNumber lit 107 et 70', () => {
  assert.deepEqual(readNumber(draw('107'), tpl).value, 107);
  assert.deepEqual(readNumber(draw('70'), tpl).value, 70);
});
test('readNumber renvoie null sur un champ vide, jamais une valeur inventée', () => {
  assert.equal(readNumber(draw(''), tpl).value, null);
});
test('readNumber renvoie null si un glyphe ne ressemble à aucun modèle', () => {
  const img = draw('1'); for (let y = 4; y < 20; y++) for (let x = 4; x < 15; x++) img.data.set([240, 240, 240, 255], (y * img.width + x) * 4); // bloc plein, ne ressemble à aucun chiffre
  const r = readNumber(img, tpl); assert.equal(r.value, null);
});
