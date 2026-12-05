import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseVideoTitle, tagMap, buildMeta, OUR } from '../../extension/src/core/meta.js';

test('parseVideoTitle : « MTC VS WTX 02 12 26 » → adversaire WTX, date 2026-12-02', () => {
  assert.deepEqual(parseVideoTitle('MTC VS WTX 02 12 26', 2026), { opp: 'WTX', date: '2026-12-02' });
});
test('parseVideoTitle : formats variés (slash, nom long, adversaire en premier)', () => {
  assert.deepEqual(parseVideoTitle('MTC VS SOLARY 11 08 2026', 2026), { opp: 'SOLARY', date: '2026-08-11' });
  assert.deepEqual(parseVideoTitle('G2 vs Mystic 19/07', 2026), { opp: 'G2', date: '2026-07-19' });
  assert.deepEqual(parseVideoTitle('EVA PANAME LEAGUE - DIV 4', 2026), { opp: null, date: null });
});
test('tagMap : apprend les tags depuis les titres Notion « MTC vs. WTX 02/12/26 » et la relation adversaire', () => {
  const matchs = [{ title: 'MTC vs. WTX 02/12/26', a: [OUR.mystic], b: ['w1'] }, { title: 'NFN vs. Palm', a: [OUR.nyffin], b: ['p1'] }];
  assert.deepEqual(tagMap(matchs, { w1: 'Warthox', p1: 'Palm' }), { WTX: 'w1', WARTHOX: 'w1', PALM: 'p1' });
});
test('buildMeta : équipe A = celle du haut sur le premier écran de fin, titre au format Notion', () => {
  const data = { teams: { w1: 'Warthox', [OUR.mystic]: 'Mystic' }, matchs: [{ title: 'MTC vs. WTX 02/12/26', a: [OUR.mystic], b: ['w1'] }] };
  const top = buildMeta({ videoTitle: 'MTC VS WTX 05 12 26', publishDate: '2026-12-05', space: 'Mystic', firstSide: 'top', data });
  assert.deepEqual(top, { title: 'MTC vs. WTX 05/12/26', date: '2026-12-05', teamA: OUR.mystic, teamB: 'w1', oppKnown: true });
  const bot = buildMeta({ videoTitle: 'MTC VS WTX 05 12 26', publishDate: '2026-12-05', space: 'Mystic', firstSide: 'bot', data });
  assert.equal(bot.teamA, 'w1'); assert.equal(bot.teamB, OUR.mystic);
});
test('buildMeta : sans date dans le titre, prend la date de publication ; adversaire inconnu → non sûr', () => {
  const m = buildMeta({ videoTitle: 'MTC VS ZORG', publishDate: '2026-11-30', space: 'Mystic', firstSide: 'top', data: { teams: {}, matchs: [] } });
  assert.equal(m.date, '2026-11-30'); assert.equal(m.teamB, null); assert.equal(m.oppKnown, false); assert.equal(m.title, 'MTC vs. ZORG 30/11/26');
});
