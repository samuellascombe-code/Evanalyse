// EvAnalyse : écritures Notion (préparations de pick & ban, axes de progression), même format que le connecteur Notion de l'artefact.
const authOf = require('./_auth');
const PLANS = '42c698f8-388f-8142-8c29-000b2e75761d', AX = { '42a698f8-388f-81a4-b7ea-000ba3dc094b': 'mystic', '42a698f8-388f-815f-9a3c-000b832f0b6d': 'nyffin' };
const PLAYERS = { mystic: '42a698f8-388f-81d0-9d00-000b09e41ffd', nyffin: '42a698f8-388f-81cc-80cf-000be9c86b2a' };
const ENGAGE_KEYS = ['Engagé', 'date:Engagé le:start', 'date:Engagé le:is_datetime'];
const plain = p => p ? (p.title || p.rich_text || []).map(t => t.plain_text).join('') : '';
async function playerPageId(team, me, H) {
  const r = await fetch(`https://api.notion.com/v1/data_sources/${PLAYERS[team]}/query`, { method: 'POST', headers: H, body: JSON.stringify({ page_size: 100 }) });
  const j = await r.json(); const p = (j.results || []).find(x => plain(x.properties['Pseudo']) === me); return p ? p.id.replace(/-/g, '') : null;
}
const ALLOWED_DS = ['42c698f8-388f-8142-8c29-000b2e75761d', '42a698f8-388f-81a4-b7ea-000ba3dc094b', '42a698f8-388f-815f-9a3c-000b832f0b6d'];
const T = {
  title: ['Nom', 'Axe'],
  text: ['Adversaire', 'Notes', 'Préparé par', 'Texte pour le joueur', 'Objectif mesurable', 'Maps préférées adv', 'Maps évitées adv', 'Prédiction', 'Style de jeu'],
  select: ['Espace', 'Format', 'Ban 1', 'Ban 2', 'Ban 3', 'Pick 1', 'Pick 2', 'Pick 3', 'Pick 4', 'Pick 5', 'Type', 'Statut'],
  checkbox: ['Publié', 'Engagé'],
  number: ['Ordre'],
  relation: ['Joueur'],
  date: ['Date du match', 'Publié le', 'Engagé le', 'Validé le', 'Depuis le']
};
const kind = k => Object.keys(T).find(t => T[t].includes(k));
const uuid = s => { const h = String(s || '').replace(/-/g, '').match(/[0-9a-f]{32}/i); if (!h) return null; const x = h[0]; return `${x.slice(0,8)}-${x.slice(8,12)}-${x.slice(12,16)}-${x.slice(16,20)}-${x.slice(20)}`; };
function toRest(flat) {
  const out = {};
  for (const [k, v] of Object.entries(flat || {})) {
    const d = k.match(/^date:(.+):(start|is_datetime|end)$/);
    if (d) { if (!T.date.includes(d[1])) throw new Error('champ refusé : ' + d[1]); if (d[2] === 'start') out[d[1]] = { date: v ? { start: String(v).slice(0, 10) } : null }; continue; }
    const t = kind(k); if (!t) throw new Error('champ refusé : ' + k);
    if (t === 'title') out[k] = { title: [{ text: { content: String(v || '').slice(0, 2000) } }] };
    else if (t === 'text') out[k] = { rich_text: v ? [{ text: { content: String(v).slice(0, 2000) } }] : [] };
    else if (t === 'select') out[k] = { select: v ? { name: String(v) } : null };
    else if (t === 'checkbox') out[k] = { checkbox: v === '__YES__' || v === true };
    else if (t === 'number') out[k] = { number: v == null ? null : Number(v) };
    else if (t === 'relation') out[k] = { relation: (v || []).map(uuid).filter(Boolean).map(id => ({ id })) };
  }
  return out;
}
module.exports = async (req, res) => {
  if (require('./_cors')(req, res)) return;
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const auth = authOf(req);
  if (!auth) { res.statusCode = 401; return res.end('{"error":"code"}'); }
  const token = process.env.NOTION_TOKEN;
  if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"error":"méthode"}'); }
  if (!token) { res.statusCode = 503; return res.end(JSON.stringify({ error: 'écriture indisponible : NOTION_TOKEN non configuré sur Vercel' })); }
  let body; try { body = typeof req.body === 'object' && req.body ? req.body : JSON.parse(req.body || '{}'); } catch { res.statusCode = 400; return res.end('{"error":"json"}'); }
  const { tool, args = {} } = body;
  const H = { Authorization: `Bearer ${token}`, 'Notion-Version': '2025-09-03', 'Content-Type': 'application/json' };
  try {
    if (tool === 'notion-update-page') {
      const id = uuid(args.page_id); if (!id) throw new Error('page invalide');
      const pg = await fetch(`https://api.notion.com/v1/pages/${id}`, { headers: H }).then(r => r.json());
      const ds = uuid(pg.parent && pg.parent.data_source_id);
      let team = AX[ds] || (ds === PLANS ? (((pg.properties['Espace'] || {}).select || {}).name === 'NYFFIN' ? 'nyffin' : 'mystic') : null);
      if (!team || !auth.teams.includes(team)) { res.statusCode = 403; return res.end('{"error":"page hors de ton espace"}'); }
      if (!auth.coach.includes(team)) {
        const keys = Object.keys(args.properties || {});
        const pidMe = AX[ds] ? await playerPageId(team, auth.me, H) : null;
        const own = AX[ds] && pidMe && ((pg.properties['Joueur'] || {}).relation || []).some(x => x.id.replace(/-/g, '') === pidMe);
        if (!(AX[ds] && keys.every(k => ENGAGE_KEYS.includes(k)) && own)) { res.statusCode = 403; return res.end('{"error":"réservé aux coachs"}'); }
      }
      const r = await fetch(`https://api.notion.com/v1/pages/${id}`, { method: 'PATCH', headers: H, body: JSON.stringify({ properties: toRest(args.properties) }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || 'notion ' + r.status);
      return res.end(JSON.stringify({ page_id: j.id }));
    }
    if (tool === 'notion-create-pages') {
      const ds = uuid(args.parent && args.parent.data_source_id); if (!ALLOWED_DS.includes(ds)) throw new Error('base refusée');
      const sp = ds === PLANS ? (((args.pages || [])[0] || {}).properties || {})['Espace'] : null;
      const team = AX[ds] || (sp === 'NYFFIN' ? 'nyffin' : 'mystic');
      if (!auth.teams.includes(team) || !auth.coach.includes(team)) { res.statusCode = 403; return res.end('{"error":"réservé aux coachs"}'); }
      const pages = [];
      for (const pg of (args.pages || []).slice(0, 5)) {
        const r = await fetch('https://api.notion.com/v1/pages', { method: 'POST', headers: H, body: JSON.stringify({ parent: { type: 'data_source_id', data_source_id: ds }, properties: toRest(pg.properties) }) });
        const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || 'notion ' + r.status);
        pages.push({ id: j.id });
      }
      return res.end(JSON.stringify({ pages }));
    }
    if (tool === 'import-vod') {
      /* Extracteur de VOD : match + pick & ban + games (anti-doublons) + stats. Mystic / NYFFIN : coach de l'équipe ; Scouting : tout coach. */
      const team = { Mystic: 'mystic', NYFFIN: 'nyffin' }[args.space];
      if (!(team ? auth.coach.includes(team) : args.space === 'Scouting' && auth.coach.length)) { res.statusCode = 403; return res.end('{"error":"réservé aux coachs"}'); }
      return res.end(JSON.stringify(await require('./_importvod').importVod(args, { fetch, token })));
    }
    if (tool === 'import-game') {
      /* Saisie d'une game lue sur une VOD : la game (base Games, reliée au match) + une ligne de stats par joueur. Coach de l'équipe uniquement. */
      const { match, title, vod, n, map, us, them, t, p = {}, team: tm = 'nyffin' } = args;
      if (!PLAYERS[tm] || !auth.coach.includes(tm)) { res.statusCode = 403; return res.end('{"error":"réservé aux coachs de l\'équipe"}'); }
      const GAMES = '42a698f8-388f-8138-8758-000b600721c4', STATS = tm === 'mystic' ? '42a698f8-388f-81ad-b524-000b7343bba4' : '42a698f8-388f-81f8-a5c8-000b57273da6';
      const pl = await fetch(`https://api.notion.com/v1/data_sources/${PLAYERS[tm]}/query`, { method: 'POST', headers: H, body: JSON.stringify({ page_size: 100 }) }).then(r => r.json());
      const pid = {}; (pl.results || []).forEach(x => pid[plain(x.properties['Pseudo'])] = x.id);
      const miss = Object.keys(p).filter(k => !pid[k]); if (miss.length) throw new Error('joueur inconnu : ' + miss.join(', '));
      const txt = v => [{ text: { content: String(v) } }];
      const gr = await fetch('https://api.notion.com/v1/pages', { method: 'POST', headers: H, body: JSON.stringify({ parent: { type: 'data_source_id', data_source_id: GAMES }, properties: {
        'Game': { title: txt(title) }, 'Match': { relation: [{ id: uuid(match) }] }, 'Map': { select: { name: map } }, 'Victoire': { checkbox: us > them },
        '% Nous': { number: us }, '% Eux': { number: them }, 'N° game': { number: n }, 'VOD (timestamp)': { url: `https://youtu.be/${vod}?t=${t}` } } }) });
      const gj = await gr.json(); if (!gr.ok) throw new Error(gj.message || 'notion ' + gr.status);
      const ids = [];
      for (const [name, [sc, k, d, a]] of Object.entries(p)) {
        const r = await fetch('https://api.notion.com/v1/pages', { method: 'POST', headers: H, body: JSON.stringify({ parent: { type: 'data_source_id', data_source_id: STATS }, properties: {
          'Ligne': { title: txt(`${name} · ${title}`) }, 'Joueur': { relation: [{ id: pid[name] }] }, 'Game': { relation: [{ id: gj.id }] },
          'Score': { number: sc }, 'Kills': { number: k }, 'Morts': { number: d }, 'Assists': { number: a } } }) });
        const j = await r.json(); if (!r.ok) throw new Error(j.message || 'notion ' + r.status); ids.push(j.id);
      }
      return res.end(JSON.stringify({ game: gj.id, stats: ids.length }));
    }
    throw new Error('outil refusé');
  } catch (e) { res.statusCode = 502; res.end(JSON.stringify({ error: String(e.message || e) })); }
};
