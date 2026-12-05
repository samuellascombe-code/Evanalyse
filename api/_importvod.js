// Outil « import-vod » de l'extracteur : crée ou retrouve le match, écrit le pick & ban, crée ou met à jour les games
// (anti-doublons : même VOD, timestamp à ± 30 s) et les stats de nos joueurs. fetch est injecté (tests).
const DS = {
  matchs: '368698f8-388f-80d6-9beb-000bb9b06264',
  games: '42a698f8-388f-8138-8758-000b600721c4',
  players: { mystic: '42a698f8-388f-81d0-9d00-000b09e41ffd', nyffin: '42a698f8-388f-81cc-80cf-000be9c86b2a' },
  stats: { mystic: '42a698f8-388f-81ad-b524-000b7343bba4', nyffin: '42a698f8-388f-81f8-a5c8-000b57273da6' },
};
const TEAM = { Mystic: 'mystic', NYFFIN: 'nyffin' };
const txt = v => [{ text: { content: String(v) } }];
const plain = p => p ? (p.title || p.rich_text || []).map(t => t.plain_text).join('') : '';
const vodKey = u => { const m = String(u || '').match(/^(.*?)[?&]t=(\d+h)?(\d+m)?(\d+)s?$/); if (!m) return null; const t = (parseInt(m[2]) || 0) * 3600 + (parseInt(m[3]) || 0) * 60 + (parseInt(m[4]) || 0); return { base: m[1], t }; };

async function importVod(args, { fetch, token }) {
  const H = { Authorization: `Bearer ${token}`, 'Notion-Version': '2025-09-03', 'Content-Type': 'application/json' };
  const call = async (method, path, body) => {
    const r = await fetch(`https://api.notion.com/v1/${path}`, { method, headers: H, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json(); if (!r.ok) throw new Error(j.message || `notion ${r.status}`); return j;
  };
  const query = async (ds, filter) => { const out = []; let cursor; do { const j = await call('POST', `data_sources/${ds}/query`, { page_size: 100, ...(filter ? { filter } : {}), ...(cursor ? { start_cursor: cursor } : {}) }); out.push(...j.results); cursor = j.has_more ? j.next_cursor : null; } while (cursor); return out; };

  // 1. Match
  let matchId = args.matchId, title = args.newMatch && args.newMatch.title;
  if (!matchId) {
    const nm = args.newMatch || {}, props = { 'Equipe affrontée': { title: txt(nm.title || 'Match') }, 'Espace': { select: { name: args.space } } };
    if (nm.date) props['Date'] = { date: { start: nm.date } };
    if (nm.compet) props['Compétition'] = { select: { name: nm.compet } };
    if (nm.teamA) props['Équipe A'] = { relation: [{ id: nm.teamA }] };
    if (nm.teamB) props['Équipe B'] = { relation: [{ id: nm.teamB }] };
    matchId = (await call('POST', 'pages', { parent: { type: 'data_source_id', data_source_id: DS.matchs }, properties: props })).id;
  }
  // 2. Pick & ban (une case illisible n'est pas écrite)
  if (args.draft) {
    const props = { 'Commence': { select: { name: args.draft.commence } } };
    for (const s of args.draft.steps) if (s.map) props[s.col] = { select: { name: s.map } };
    await call('PATCH', `pages/${matchId}`, { properties: props });
  }
  // 3. Games
  const existing = (await query(DS.games, { property: 'Match', relation: { contains: matchId } }))
    .map(p => ({ id: p.id, key: vodKey(((p.properties['VOD (timestamp)'] || {}).url) || '') })).filter(x => x.key);
  const team = TEAM[args.space];
  const pid = {};
  if (team && args.games.some(g => g.p)) (await query(DS.players[team])).forEach(p => { pid[plain(p.properties['Pseudo'])] = p.id; });
  const res = { match: matchId, created: 0, updated: 0, stats: 0, unknownPlayers: [] }, seen = {};
  for (const g of args.games) {
    seen[g.map] = (seen[g.map] || 0) + 1;
    const props = {
      'Game': { title: txt(`${title || 'Match'} — ${g.map}${seen[g.map] > 1 ? ' #' + seen[g.map] : ''}`) }, 'Match': { relation: [{ id: matchId }] },
      'Map': { select: { name: g.map } }, 'Victoire': { checkbox: g.us > g.them }, '% Nous': { number: g.us }, '% Eux': { number: g.them },
      'N° game': { number: g.n }, 'VOD (timestamp)': { url: g.vod },
    };
    const k = vodKey(g.vod), dup = k && existing.find(e => e.key.base === k.base && Math.abs(e.key.t - k.t) <= 30);
    if (dup) { if (!title) delete props['Game']; await call('PATCH', `pages/${dup.id}`, { properties: props }); res.updated++; continue; }
    const gid = (await call('POST', 'pages', { parent: { type: 'data_source_id', data_source_id: DS.games }, properties: props })).id; res.created++;
    if (!team || !g.p) continue;
    for (const [name, [sc, kk, d, a]] of Object.entries(g.p)) {
      if (!pid[name]) { if (!res.unknownPlayers.includes(name)) res.unknownPlayers.push(name); continue; }
      await call('POST', 'pages', { parent: { type: 'data_source_id', data_source_id: DS.stats[team] }, properties: {
        'Ligne': { title: txt(`${name} · ${title || 'Match'} — ${g.map}`) }, 'Joueur': { relation: [{ id: pid[name] }] }, 'Game': { relation: [{ id: gid }] },
        'Score': { number: sc }, 'Kills': { number: kk }, 'Morts': { number: d }, 'Assists': { number: a } } });
      res.stats++;
    }
  }
  return res;
}
module.exports = { importVod, DS, vodKey };
