import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unpackTemplates, classify } from '../../extension/src/core/glyphs.js';
import { MAPS } from '../../extension/src/core/maps.js';
const tpl = JSON.parse(readFileSync(new URL('../../extension/src/core/templates.json', import.meta.url)));

test('templates.json : les 10 chiffres et le signe % sont présents', () => {
  assert.deepEqual(Object.keys(tpl.digits).sort(), ['%', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
});
test('chaque modèle de chiffre se reconnaît lui-même (aucun doublon ambigu entre classes)', () => {
  const T = unpackTemplates(tpl.digits);
  for (const [l, L] of Object.entries(T)) for (const b of L) assert.equal(classify(b, T).label, l);
});
test('templates.json : les 12 maps et les 6 joueurs Mystic calibrés', () => {
  assert.deepEqual(Object.keys(tpl.maps).sort(), [...MAPS].sort());
  assert.deepEqual(Object.keys(tpl.names).sort(), ['Elite', 'Ipy', 'Nelkaa', 'Paascool', 'Readz', 'Ziter']);
});
import { unpackGray } from '../../extension/src/core/detect.js';
test('templates.json : références pick & ban Paname + Challenger, signatures 32×18', async () => {
  const t = JSON.parse((await import('node:fs')).readFileSync(new URL('../../extension/src/core/templates.json', import.meta.url)));
  assert.ok(t.pb.some(r => r.format === 'ligue-paname') && t.pb.some(r => r.format === 'challenger'));
  t.pb.forEach(r => assert.equal(unpackGray(r.sig).length, 576));
});
