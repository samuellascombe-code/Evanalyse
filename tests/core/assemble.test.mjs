import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vodLink, groupMatches, toPayload, isSure } from '../../extension/src/core/assemble.js';

test('vodLink Twitch au format ?t=1h02m03s', () => {
  assert.equal(vodLink('twitch', '2945443265', 3723), 'https://www.twitch.tv/videos/2945443265?t=1h02m03s');
});
test('vodLink YouTube au format youtu.be/<id>?t=<s>', () => {
  assert.equal(vodLink('youtube', 'abc', 61), 'https://youtu.be/abc?t=61');
});

const game = (t, tags, extra = {}) => ({ t, tags, map: 'Silva', us: 100, them: 40, side: 'bot', sure: true, ...extra });
test('groupMatches sépare deux matchs d’une même diffusion (équipes différentes ou nouveau pick & ban)', () => {
  const ms = groupMatches([game(100, ['OBS', 'PAF']), game(700, ['OBS', 'PAF']), { pickban: true, t: 900, pb: {} }, game(1500, ['DVG', 'VS']), game(2100, ['DVG', 'VS'])]);
  assert.equal(ms.length, 2);
  assert.equal(ms[1].games.length, 2);
  assert.ok(ms[1].pickban);
});

test('toPayload : une game de scouting n’a pas de stats joueurs', () => {
  const m = { teams: ['OBS', 'PAF'], games: [game(100, ['OBS', 'PAF'], { players: [['X', 500, 5, 5, 1]] })] };
  const p = toPayload(m, { space: 'Scouting', source: 'youtube', vid: 'abc', date: '2026-10-13', compet: 'Challenger League' });
  assert.equal(p.space, 'Scouting');
  assert.equal(p.games[0].p, undefined);
  assert.equal(p.games[0].vod, 'https://youtu.be/abc?t=100');
});
test('toPayload : nos joueurs sont exportés en { Pseudo: [score, k, d, a] }', () => {
  const m = { teams: ['MTC', 'PSR'], games: [game(100, ['MTC', 'PSR'], { players: [['Nelkaa', 500, 5, 4, 1]] })] };
  assert.deepEqual(toPayload(m, { space: 'Mystic', source: 'youtube', vid: 'abc' }).games[0].p, { Nelkaa: [500, 5, 4, 1] });
});

test('isSure : vrai sur un match parfait, faux si doute', () => {
  const ok = { format: 'BO3', teamsKnown: true, games: [game(1, []), game(2, [])] };
  assert.equal(isSure(ok), true);
  assert.equal(isSure({ ...ok, games: [game(1, [], { sure: false })] }), false);
  assert.equal(isSure({ ...ok, teamsKnown: false }), false);
  assert.equal(isSure({ ...ok, games: [1, 2, 3, 4].map(t => game(t, [])) }), false, 'un BO3 ne peut pas avoir 4 maps');
});
