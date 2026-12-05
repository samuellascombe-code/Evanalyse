import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const aliasesOf = createRequire(import.meta.url)('../../api/_aliases.js');
const P = (pseudo, surnoms) => ({ properties: { Pseudo: { title: [{ plain_text: pseudo }] }, Surnoms: { rich_text: surnoms ? [{ plain_text: surnoms }] : [] } } });

test('aliasesOf : pseudo et surnoms (séparés par des virgules) en majuscules → pseudo', () => {
  assert.deepEqual(aliasesOf([P('Nelkaa', 'CHEVALIERNOIR'), P('Ipy', 'FAZEXIPY, dvgxipy'), P('Elite', '')]),
    { NELKAA: 'Nelkaa', CHEVALIERNOIR: 'Nelkaa', IPY: 'Ipy', FAZEXIPY: 'Ipy', DVGXIPY: 'Ipy', ELITE: 'Elite' });
});
test('aliasesOf inclut aussi la colonne « Pseudo en jeu »', () => {
  const p = P('Readz', ''); p.properties['Pseudo en jeu'] = { rich_text: [{ plain_text: 'DVGXREADZ' }] };
  assert.equal(aliasesOf([p]).DVGXREADZ, 'Readz');
});
