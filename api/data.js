// EvAnalyse : données servies derrière le code d'accès.
// Si NOTION_TOKEN est défini (intégration Notion partagée sur Joueurs, Games, Stats, Axes, Matchs et Adversaires), lecture en direct ; sinon instantané du 02/12.
const authOf = require('./_auth');
const DS = {
  players: '42a698f8-388f-81d0-9d00-000b09e41ffd',
  games: '42a698f8-388f-8138-8758-000b600721c4',
  stats: '42a698f8-388f-81ad-b524-000b7343bba4',
  axes: '42a698f8-388f-81a4-b7ea-000ba3dc094b',
  matchs: '368698f8-388f-80d6-9beb-000bb9b06264',
  teams: '75f698f8-388f-83d1-bfe6-0709c8d820cc',
  playersNfn: '42a698f8-388f-81cc-80cf-000be9c86b2a',
  statsNfn: '42a698f8-388f-81f8-a5c8-000b57273da6',
  axesNfn: '42a698f8-388f-815f-9a3c-000b832f0b6d',
  plans: '42c698f8-388f-8142-8c29-000b2e75761d'
};
const STEPS = ['1 · Ban','2 · Ban','3 · Pick','4 · Pick','5 · Ban','6 · Ban','7 · Pick','8 · Pick','9 · Pick'];
/* Données du 02/12 (training Mix G2 01/12), utilisées si Notion n'est pas joignable */
const SNAP = (() => {
  const G = [['Polaris',1,100,71],['Helios',0,82,100],['Atlantis',1,100,42],['Silva',0,41,100],['The Cliff',0,39,100],['Reef Point',0,60,100],['Artefact',0,8,100],['Horizon',1,96,93],['Cérès',1,100,71],['Engine',0,78,100]];
  const S = [
    [['Nelkaa',775,10,8,5],['Ziter',650,7,9,3],['Readz',550,9,9,1],['Ipy',500,7,7,1]],
    [['Nelkaa',650,7,8,0],['Ipy',500,5,8,2],['Ziter',450,7,8,2],['Readz',400,4,9,2]],
    [['Nelkaa',950,13,8,2],['Readz',650,9,4,2],['Elite',600,7,6,2],['Ipy',400,4,6,1]],
    [['Nelkaa',500,8,6,3],['Ipy',375,5,7,2],['Elite',325,6,7,1],['Readz',125,0,8,2]],
    [['Readz',575,6,8,3],['Nelkaa',400,5,8,0],['Ipy',225,1,4,3],['Elite',150,3,8,0]],
    [['Elite',650,8,8,1],['Nelkaa',550,7,10,5],['Ipy',475,6,10,3],['Readz',475,6,10,2]],
    [['Nelkaa',325,5,6,1],['Readz',325,5,7,0],['Elite',225,3,7,1],['Ipy',225,2,7,0]],
    [['Readz',1300,17,16,4],['Ipy',1050,12,14,5],['Nelkaa',900,11,15,4],['Elite',625,7,15,6]],
    [['Nelkaa',1125,14,9,3],['Elite',500,9,5,1],['Readz',500,7,9,5],['Ipy',350,6,5,1]],
    [['Ipy',null,7,7,null],['Readz',null,2,7,null],['Nelkaa',null,2,7,null],['Elite',null,2,7,null]]
  ];
  const players = ['Readz','Ziter','Nelkaa','Ipy','Elite'].map(n => ({id:n, name:n}));
  const games = G.map((g,i) => ({id:'g'+i, title:'Mix G2 01/12 · '+g[0], match:'Mix G2 01/12', map:g[0], win:!!g[1], us:g[2], them:g[3], num:i+1}));
  const stats = [];
  S.forEach((rows,i) => rows.forEach(r => stats.push({player:r[0], game:'g'+i, score:r[1], k:r[2], d:r[3], a:r[4]})));
  return {players, games, stats, axes:[]};
})();

async function queryAll(id, token) {
  const out = []; let cursor;
  do {
    const r = await fetch(`https://api.notion.com/v1/data_sources/${id}/query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Notion-Version': '2025-09-03', 'Content-Type': 'application/json' },
      body: JSON.stringify(cursor ? { page_size: 100, start_cursor: cursor } : { page_size: 100 })
    });
    if (!r.ok) throw new Error('notion ' + r.status);
    const j = await r.json(); out.push(...j.results); cursor = j.has_more ? j.next_cursor : null;
  } while (cursor);
  return out;
}
const txt = p => p ? (p.title || p.rich_text || []).map(t => t.plain_text).join('') : '';
const num = p => p && typeof p.number === 'number' ? p.number : null;
const sel = p => p && p.select ? p.select.name : null;
const rel = p => p && p.relation ? p.relation.map(r => r.id.replace(/-/g, '')) : [];
const nid = id => id.replace(/-/g, '');
const ms = p => p && p.multi_select ? p.multi_select.map(o => o.name) : [];
const wlOf = p => !p ? '' : p.formula ? (p.formula.string || String(p.formula.number ?? '')) : txt(p);

async function fromNotion(token, auth) {
  const opt = id => queryAll(id, token).catch(() => []);
  const [P1, G, S1, A1, M, T, P2, S2, A2, PL] = await Promise.all([queryAll(DS.players, token), queryAll(DS.games, token), queryAll(DS.stats, token), queryAll(DS.axes, token),
    opt(DS.matchs), opt(DS.teams), opt(DS.playersNfn), opt(DS.statsNfn), opt(DS.axesNfn), opt(DS.plans)]);
  const P = [...P1, ...P2], S = [...S1, ...S2];
  const dt = p => p && p.date ? p.date.start : null;
  const teams = {}, levels = {}; T.forEach(t => { teams[nid(t.id)] = txt(t.properties['Name']); const dv = ((t.properties['Division'] || {}).multi_select || []).map(o => o.name); if (dv.length) levels[nid(t.id)] = dv; });
  const matchs = M.map(m => { const p = m.properties, c = sel(p['Commence']); return { id: nid(m.id), title: txt(p['Equipe affrontée']), space: sel(p['Espace']), date: p['Date'] && p['Date'].date ? p['Date'].date.start : null, a: rel(p['Équipe A']), b: rel(p['Équipe B']), start: c === 'Équipe A' ? 'A' : c === 'Équipe B' ? 'B' : null, seq: STEPS.map(k => sel(p[k])), vod: (p['URL'] && p['URL'].url) || '', wl: wlOf(p['W - L']), winA: ms(p['Maps win A']), winB: ms(p['Maps win B']), type: sel(p['Type']) || '', comp: sel(p['Compétition']) || '', event: sel(p['Événement']) || '' }; });
  const mById = {}; matchs.forEach(m => mById[m.id] = m);
  const pname = {}; P.forEach(p => pname[nid(p.id)] = txt(p.properties['Pseudo']));
  /* Joueurs « Masqué dans l'app » (ex. remplaçants de l'académie) : stats gardées dans Notion, ignorées ici */
  const hidden = new Set(P.filter(p => (p.properties["Masqué dans l'app"] || {}).checkbox).map(p => nid(p.id)));
  const games = G.map(g => { const t = txt(g.properties['Game']); const mt = mById[rel(g.properties['Match'])[0]]; return { id: nid(g.id), matchId: mt ? mt.id : '', vod: (g.properties['VOD (timestamp)'] && g.properties['VOD (timestamp)'].url) || '', title: t, match: mt ? mt.title : t.split(' · ')[0], space: mt && mt.space, date: mt && mt.date, map: sel(g.properties['Map']), win: !!(g.properties['Victoire'] || {}).checkbox, us: num(g.properties['% Nous']), them: num(g.properties['% Eux']), num: num(g.properties['N° game']) || 0 }; });
  /* Une game où a joué un joueur masqué (hors roster actuel) est retirée en entier : on ne garde que les games du roster actuel */
  /* … sauf si le match a la case « Garder avec remplaçant » cochée (ex. NFN vs NC2A avec Joshbot) */
  const keepM = new Set(M.filter(m => (m.properties['Garder avec remplaçant'] || {}).checkbox).map(m => nid(m.id)));
  const gMatch = {}; G.forEach(g => gMatch[nid(g.id)] = rel(g.properties['Match'])[0]);
  const hiddenGames = new Set(S.filter(s => hidden.has(rel(s.properties['Joueur'])[0])).map(s => rel(s.properties['Game'])[0]).filter(g => !keepM.has(gMatch[g])));
  /* Les mix ne comptent jamais dans les stats : toute game d'un match dont le titre contient « Mix » / « Mixte » est écartée */
  const mixM = new Set(M.filter(m => /\bmix(te)?\b/i.test(txt(m.properties['Equipe affrontée']))).map(m => nid(m.id)));
  G.forEach(g => { if (mixM.has(nid(rel(g.properties['Match'])[0] || ''))) hiddenGames.add(nid(g.id)); });
  const stats = S.filter(s => !hiddenGames.has(rel(s.properties['Game'])[0]) && !hidden.has(rel(s.properties['Joueur'])[0])).map(s => ({ player: pname[rel(s.properties['Joueur'])[0]], game: rel(s.properties['Game'])[0], score: num(s.properties['Score']), k: num(s.properties['Kills']) || 0, d: num(s.properties['Morts']) || 0, a: num(s.properties['Assists']) })).filter(s => s.player && s.game);
  const axOf = (a, space) => { const p = a.properties; return { id: nid(a.id), space, player: pname[rel(p['Joueur'])[0]], type: sel(p['Type']) || "Piste d'amélioration", title: txt(p['Axe']), text: txt(p['Texte pour le joueur']),
    ind: txt(p['Objectif mesurable']) || txt(p['Indicateur']), status: sel(p['Statut']) || 'En cours', engaged: !!(p['Engagé'] || {}).checkbox, engDate: dt(p['Engagé le']), valDate: dt(p['Validé le']), order: num(p['Ordre']) }; };
  const axes = [...A1.map(a => axOf(a, 'mystic')), ...A2.map(a => axOf(a, 'nyffin'))].filter(a => a.player);
  const pid = { mystic: {}, nyffin: {} }; P1.forEach(p => pid.mystic[txt(p.properties['Pseudo'])] = nid(p.id)); P2.forEach(p => pid.nyffin[txt(p.properties['Pseudo'])] = nid(p.id));
  const players = [...new Set(Object.values(pname))].filter(n => stats.some(s => s.player === n)).map(n => ({ id: n, name: n }));
  const plans = PL.map(x => { const p = x.properties; return { id: nid(x.id), name: txt(p['Nom']), space: sel(p['Espace']) || 'Mystic', opp: txt(p['Adversaire']), date: dt(p['Date du match']),
    bans: [1,2,3].map(i => sel(p['Ban ' + i]) || ''), picks: [1,2,3,4,5].map(i => sel(p['Pick ' + i]) || ''), format: sel(p['Format']) || 'BO3', pub: !!(p['Publié'] || {}).checkbox, pubDate: dt(p['Publié le']), notes: txt(p['Notes']), likes: [0,1,2].map(i => (txt(p['Maps préférées adv']).split(',')[i] || '').trim()), dislikes: [0,1,2].map(i => (txt(p['Maps évitées adv']).split(',')[i] || '').trim()), pred: txt(p['Prédiction']), style: txt(p['Style de jeu']), by: txt(p['Préparé par']), edited: x.last_edited_time }; });
  /* Espaces étanches : on ne renvoie que les données des espaces du code d'accès */
  const SP = { mystic: 'Mystic', nyffin: 'NYFFIN' };
  const ok = t => auth.teams.includes(t), coach = t => auth.coach.includes(t);
  const gameSpace = g => (g.space === 'NYFFIN' ? 'nyffin' : 'mystic');
  const gamesF = games.filter(g => ok(gameSpace(g)) && !hiddenGames.has(g.id));
  const gIds = new Set(gamesF.map(g => g.id));
  const P1n = new Set(P1.map(p => txt(p.properties['Pseudo']))), P2n = new Set(P2.map(p => txt(p.properties['Pseudo'])));
  const statsF = stats.filter(s => gIds.has(s.game));
  const axesF = axes.filter(a => ok(a.space) && (coach(a.space) || a.status !== 'Brouillon (non publié)'));
  const plansF = plans.filter(pl => { const t = pl.space === 'NYFFIN' ? 'nyffin' : 'mystic'; return ok(t) && (coach(t) || pl.pub); });
  const pidF = { mystic: ok('mystic') ? pid.mystic : {}, nyffin: ok('nyffin') ? pid.nyffin : {} };
  const playersF = players.filter(p => (ok('mystic') && P1n.has(p.name)) || (ok('nyffin') && P2n.has(p.name)));
  const aliases = { ...(ok('mystic') ? require('./_aliases')(P1) : {}), ...(ok('nyffin') ? require('./_aliases')(P2) : {}) };
  return { source: 'notion', auth, aliases, players: playersF, games: gamesF, stats: statsF, axes: axesF, matchs, teams, levels, plans: plansF, pid: pidF };
}

module.exports = async (req, res) => {
  if (require('./_cors')(req, res)) return;
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const auth = authOf(req);
  if (!auth) { res.statusCode = 401; return res.end(JSON.stringify({ error: 'code' })); }
  const snap = extra => auth.teams.includes('mystic') ? { ...SNAP, ...extra, auth, source: 'snapshot', asOf: '02/12' } : { players: [], games: [], stats: [], axes: [], auth, source: 'snapshot', asOf: '—', ...extra };
  if (process.env.NOTION_TOKEN) {
    try { return res.end(JSON.stringify(await fromNotion(process.env.NOTION_TOKEN, auth))); }
    catch (e) { return res.end(JSON.stringify(snap({ error: String(e.message) }))); }
  }
  res.end(JSON.stringify(snap({})));
};
