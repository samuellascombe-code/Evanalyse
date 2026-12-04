// EvAnalyse : écritures Notion (préparations de pick & ban, axes de progression), même format que le connecteur Notion de l'artefact.
const ACCESS = process.env.ACCESS_CODE || 'mystic-7Q4K';
const ALLOWED_DS = ['42c698f8-388f-8142-8c29-000b2e75761d', '42a698f8-388f-81a4-b7ea-000ba3dc094b', '42a698f8-388f-815f-9a3c-000b832f0b6d'];
const T = {
  title: ['Nom', 'Axe'],
  text: ['Adversaire', 'Notes', 'Préparé par', 'Texte pour le joueur', 'Objectif mesurable'],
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
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if ((req.headers['x-access-code'] || '') !== ACCESS) { res.statusCode = 401; return res.end('{"error":"code"}'); }
  const token = process.env.NOTION_TOKEN;
  if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"error":"méthode"}'); }
  if (!token) { res.statusCode = 503; return res.end(JSON.stringify({ error: 'écriture indisponible : NOTION_TOKEN non configuré sur Vercel' })); }
  let body; try { body = typeof req.body === 'object' && req.body ? req.body : JSON.parse(req.body || '{}'); } catch { res.statusCode = 400; return res.end('{"error":"json"}'); }
  const { tool, args = {} } = body;
  const H = { Authorization: `Bearer ${token}`, 'Notion-Version': '2025-09-03', 'Content-Type': 'application/json' };
  try {
    if (tool === 'notion-update-page') {
      const id = uuid(args.page_id); if (!id) throw new Error('page invalide');
      const r = await fetch(`https://api.notion.com/v1/pages/${id}`, { method: 'PATCH', headers: H, body: JSON.stringify({ properties: toRest(args.properties) }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || 'notion ' + r.status);
      return res.end(JSON.stringify({ page_id: j.id }));
    }
    if (tool === 'notion-create-pages') {
      const ds = uuid(args.parent && args.parent.data_source_id); if (!ALLOWED_DS.includes(ds)) throw new Error('base refusée');
      const pages = [];
      for (const pg of (args.pages || []).slice(0, 5)) {
        const r = await fetch('https://api.notion.com/v1/pages', { method: 'POST', headers: H, body: JSON.stringify({ parent: { type: 'data_source_id', data_source_id: ds }, properties: toRest(pg.properties) }) });
        const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || 'notion ' + r.status);
        pages.push({ id: j.id });
      }
      return res.end(JSON.stringify({ pages }));
    }
    throw new Error('outil refusé');
  } catch (e) { res.statusCode = 502; res.end(JSON.stringify({ error: String(e.message || e) })); }
};
