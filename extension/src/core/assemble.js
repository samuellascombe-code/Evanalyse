// Regroupement des écrans lus en matchs, charge d'import et décision « import automatique ».

export function vodLink(source, id, t) {
  t = Math.max(0, Math.round(t));
  if (source === 'twitch') {
    const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60, p = n => String(n).padStart(2, '0');
    return `https://www.twitch.tv/videos/${id}?t=${h}h${p(m)}m${p(s)}s`;
  }
  return `https://youtu.be/${id}?t=${t}`;
}

const sameTeams = (a, b) => a && b && a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');

// items triés par t : écrans de fin { t, tags, ... } et écrans de pick & ban { pickban: true, t, pb }.
// Un nouveau match commence à chaque pick & ban ou quand les tags d'équipe changent.
export function groupMatches(items) {
  const out = []; let cur = null;
  for (const it of [...items].sort((a, b) => a.t - b.t)) {
    if (it.pickban) { cur = { teams: null, games: [], pickban: it.pb, pbT: it.t }; out.push(cur); continue; }
    if (!cur || (cur.teams && it.tags && it.tags.length && !sameTeams(cur.teams, it.tags))) { cur = { teams: null, games: [] }; out.push(cur); }
    if (!cur.teams && it.tags && it.tags.length) cur.teams = it.tags;
    cur.games.push(it);
  }
  return out.filter(m => m.games.length);
}

// ctx = { space: 'Mystic'|'NYFFIN'|'Scouting', source, vid, matchId?, date?, compet?, teamA?, teamB?, title? }
export function toPayload(m, ctx) {
  const ours = ctx.space !== 'Scouting';
  return {
    space: ctx.space,
    ...(ctx.matchId ? { matchId: ctx.matchId } : { newMatch: { title: ctx.title || (m.teams || []).join(' vs. '), date: ctx.date || null, compet: ctx.compet || null, teamA: ctx.teamA || null, teamB: ctx.teamB || null } }),
    ...(m.draft ? { draft: m.draft } : {}),
    games: m.games.map((g, i) => ({
      map: g.map, us: g.us, them: g.them, t: Math.round(g.t), n: i + 1, vod: vodLink(ctx.source, ctx.vid, g.t),
      ...(ours && g.players ? { p: Object.fromEntries(g.players.map(([name, s, k, d, a]) => [name, [s, k, d, a]])) } : {}),
    })),
  };
}

const MAX_MAPS = { BO3: 3, BO5: 5 };

// Import sans validation seulement si tout est sûr : chaque game sûre, équipes reconnues, nombre de maps cohérent avec le format.
export function isSure(m) {
  if (!m.teamsKnown || !m.games.length) return false;
  if (m.format && m.games.length > MAX_MAPS[m.format]) return false;
  return m.games.every(g => g.sure);
}
