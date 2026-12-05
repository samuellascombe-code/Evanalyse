import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wordSignature, matchSignature, packSig, SW, SH } from '../../extension/src/core/signature.js';

function word(cols, h = 20, pad = 6) { // cols : motif de colonnes allumées (1) / éteintes (0)
  const w = cols.length + 2 * pad, data = new Uint8ClampedArray(w * (h + 2 * pad) * 4);
  for (let i = 0; i < data.length; i += 4) data.set([20, 20, 20, 255], i);
  cols.forEach((c, x) => { if (c) for (let y = 0; y < h; y++) data.set([235, 235, 235, 255], ((y + pad) * w + x + pad) * 4); });
  return { width: w, height: h + 2 * pad, data };
}
const A = [1,1,0,1,0,0,1,1,1,0,1,0,1,1,0,0,1,1,1,1,0,1], B = [1,0,0,0,1,1,0,1,0,1,1,1,0,0,1,0,1,0,0,1,1,1];

test('wordSignature a une taille fixe et ignore la position du mot', () => {
  const s = wordSignature(word(A));
  assert.equal(s.length, SW * SH);
  assert.deepEqual([...wordSignature(word(A, 20, 12))], [...s]);
});
test('matchSignature reconnaît le bon mot et donne une confiance', () => {
  const refs = { NELKAA: [packSig(wordSignature(word(A)))], READZ: [packSig(wordSignature(word(B)))] };
  const r = matchSignature(wordSignature(word(A)), refs);
  assert.equal(r.label, 'NELKAA'); assert.ok(r.conf > 0.99);
});
test('matchSignature sur un champ vide renvoie label null', () => {
  const empty = { width: 30, height: 20, data: new Uint8ClampedArray(30 * 20 * 4).fill(20) };
  assert.equal(matchSignature(wordSignature(empty), { X: [packSig(wordSignature(word(A)))] }).label, null);
});
import { binarizeLocal } from '../../extension/src/core/signature.js';
test('binarizeLocal isole un texte gris clair sur un fond clair (nom de map)', () => {
  const w = 40, h = 20, data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const txt = y >= 6 && y < 14 && x % 6 < 2; const v = txt ? 215 : 160; data.set([v, v, v, 255], (y * w + x) * 4); }
  const b = binarizeLocal({ width: w, height: h, data });
  assert.equal(b.b[10 * w + 6], 1); assert.equal(b.b[10 * w + 3], 0); assert.equal(b.b[2 * w + 6], 0);
});
