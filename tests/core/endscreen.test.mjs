import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickColumns, pctFromLabels } from '../../extension/src/core/endscreen.js';

test('pickColumns garde les colonnes de score réelles et écarte le bruit', () => {
  // 4 scores espacés d'environ 247 px + une tache étroite + un bloc trop large
  const runs = [[486, 537], [600, 603], [733, 784], [981, 1032], [1100, 1400], [1237, 1270]];
  assert.deepEqual(pickColumns(runs).map(Math.round), [512, 759, 1007, 1254]);
});
test('pickColumns gère un 3 contre 3', () => {
  assert.equal(pickColumns([[486, 537], [733, 784], [981, 1032]]).length, 3);
});
test('pctFromLabels lit 100 puis s’arrête au signe %', () => {
  assert.equal(pctFromLabels(['1', '0', '0', '%']), 100);
  assert.equal(pctFromLabels(['8', '0', '%', '3']), 80);
});
test('pctFromLabels refuse une valeur hors 0-100', () => {
  assert.equal(pctFromLabels(['8', '0', '0', '%']), null);
  assert.equal(pctFromLabels([]), null);
});
import { isValidScore } from '../../extension/src/core/endscreen.js';
test('isValidScore : map finie au temps (47-57) valide, map annulée (0-0) rejetée', () => {
  assert.equal(isValidScore(47, 57), true);
  assert.equal(isValidScore(100, 12), true);
  assert.equal(isValidScore(0, 0), false);
  assert.equal(isValidScore(null, 100), false);
});
import { assignKda } from '../../extension/src/core/endscreen.js';
test('assignKda range les blocs K, D, A d’après leur position, même à deux chiffres', () => {
  const c = 760; // centre du score
  assert.deepEqual(assignKda([[672, 702], [750, 766], [812, 828]], c), [[672, 702], [750, 766], [812, 828]]);
  // A manquant (illisible) : la case reste vide
  assert.deepEqual(assignKda([[676, 693], [749, 764]], c), [[676, 693], [749, 764], null]);
});
import { looksRead } from '../../extension/src/core/endscreen.js';
test('looksRead : un plan caméra (faux positif couleur) sans colonnes joueurs est écarté', () => {
  const row = n => ({ players: Array.from({ length: n }, () => ({})), pct: null });
  assert.equal(looksRead(row(4), row(4)), true);
  assert.equal(looksRead(row(3), row(5)), true);
  assert.equal(looksRead(row(0), row(1)), false);
  assert.equal(looksRead(row(4), row(1)), false);
});
