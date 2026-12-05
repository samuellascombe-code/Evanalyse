import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { importVod, DS } = createRequire(import.meta.url)('../../api/_importvod.js');

// Faux Notion en mémoire : pages par data source, requêtes filtrées par relation Match.
function fakeNotion(seed = {}) {
  const pages = { ...seed }; let n = 0; const calls = [];
  const fetch = async (url, o = {}) => {
    const body = o.body ? JSON.parse(o.body) : {}; calls.push([o.method, url]);
    const ok = j => ({ ok: true, json: async () => j });
    let m;
    if (o.method === 'POST' && url.endsWith('/v1/pages')) { const id = `p${++n}`; pages[id] = { id, ds: body.parent.data_source_id, properties: body.properties }; return ok({ id }); }
    if (o.method === 'PATCH' && (m = url.match(/pages\/(\w+)$/))) { Object.assign(pages[m[1]].properties, body.properties); return ok({ id: m[1] }); }
    if (o.method === 'POST' && (m = url.match(/data_sources\/([\w-]+)\/query$/))) {
      let res = Object.values(pages).filter(p => p.ds === m[1]);
      const f = body.filter; if (f && f.relation) res = res.filter(p => (p.properties[f.property].relation || []).some(r => r.id === f.relation.contains));
      return ok({ results: res.map(p => ({ id: p.id, properties: p.properties })), has_more: false });
    }
    throw new Error('appel inattendu ' + o.method + ' ' + url);
  };
  return { fetch, pages, calls };
}
const players = { a: { id: 'a', ds: DS.players.mystic, properties: { Pseudo: { title: [{ plain_text: 'Nelkaa' }] } } } };
const args = (over = {}) => ({ space: 'Mystic', newMatch: { title: 'MTC vs. PSR', date: '2026-10-14', compet: null }, draft: { commence: 'Équipe A', steps: [{ col: '1 · Ban', map: 'Silva' }, { col: '3 · Pick', map: null }] },
  games: [{ map: 'Polaris', us: 100, them: 70, t: 4453, n: 1, vod: 'https://youtu.be/h2Y?t=4453', p: { Nelkaa: [650, 8, 9, 2] } }], ...over });

test('crée le match (Espace, draft) puis la game et la ligne de stats', async () => {
  const N = fakeNotion(players); const r = await importVod(args(), { fetch: N.fetch, token: 't' });
  assert.deepEqual([r.created, r.updated, r.stats], [1, 0, 1]);
  const match = Object.values(N.pages).find(p => p.ds === DS.matchs);
  assert.equal(match.properties['Espace'].select.name, 'Mystic');
  assert.equal(match.properties['Commence'].select.name, 'Équipe A');
  assert.equal(match.properties['1 · Ban'].select.name, 'Silva');
  assert.equal(match.properties['3 · Pick'], undefined, 'une case de draft vide n’est pas écrite');
  const game = Object.values(N.pages).find(p => p.ds === DS.games);
  assert.equal(game.properties['Victoire'].checkbox, true);
});

test('relancer la même VOD met à jour la game (± 30 s) au lieu d’en créer une', async () => {
  const N = fakeNotion(players); const r1 = await importVod(args(), { fetch: N.fetch, token: 't' });
  const again = args({ matchId: r1.match, newMatch: undefined, games: [{ ...args().games[0], t: 4470, vod: 'https://youtu.be/h2Y?t=4470', us: 100, them: 71 }] });
  const r2 = await importVod(again, { fetch: N.fetch, token: 't' });
  assert.deepEqual([r2.created, r2.updated, r2.stats], [0, 1, 0]);
  assert.equal(Object.values(N.pages).filter(p => p.ds === DS.games).length, 1);
});

test('Scouting : aucune ligne de stats', async () => {
  const N = fakeNotion(players);
  const r = await importVod(args({ space: 'Scouting', draft: undefined, games: [{ map: 'Silva', us: 53, them: 100, t: 10, n: 1, vod: 'https://youtu.be/x?t=10' }] }), { fetch: N.fetch, token: 't' });
  assert.equal(r.stats, 0);
  assert.equal(Object.values(N.pages).filter(p => p.ds === DS.stats.mystic).length, 0);
});

test('un pseudo sans fiche est signalé et ses stats ne sont pas importées', async () => {
  const N = fakeNotion(players);
  const r = await importVod(args({ games: [{ ...args().games[0], p: { Nelkaa: [650, 8, 9, 2], SIIXIOZ: [400, 3, 5, 2] } }] }), { fetch: N.fetch, token: 't' });
  assert.equal(r.stats, 1); assert.deepEqual(r.unknownPlayers, ['SIIXIOZ']);
});
