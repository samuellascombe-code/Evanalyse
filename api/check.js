// Diagnostic : quelles bases Notion l'intégration voit (protégé par le code d'accès)
const ACCESS = process.env.ACCESS_CODE || 'mystic-7Q4K';
const DS = { joueurs: '42a698f8-388f-81d0-9d00-000b09e41ffd', games: '42a698f8-388f-8138-8758-000b600721c4', stats: '42a698f8-388f-81ad-b524-000b7343bba4', axes: '42a698f8-388f-81a4-b7ea-000ba3dc094b',
  matchs: '368698f8-388f-80d6-9beb-000bb9b06264', adversaires: '75f698f8-388f-83d1-bfe6-0709c8d820cc', joueursNfn: '42a698f8-388f-81cc-80cf-000be9c86b2a', statsNfn: '42a698f8-388f-81f8-a5c8-000b57273da6',
  axesNfn: '42a698f8-388f-815f-9a3c-000b832f0b6d', preparations: '42c698f8-388f-8142-8c29-000b2e75761d' };
module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
  if ((req.headers['x-access-code'] || '') !== ACCESS) { res.statusCode = 401; return res.end('{"error":"code"}'); }
  const token = process.env.NOTION_TOKEN; if (!token) return res.end('{"token":false}');
  const H = { Authorization: `Bearer ${token}`, 'Notion-Version': '2025-09-03', 'Content-Type': 'application/json' };
  const me = await fetch('https://api.notion.com/v1/users/me', { headers: H }).then(r => r.json()).catch(e => ({ error: String(e) }));
  const out = { token: true, bot: me.name || me.message, workspace: me.bot && me.bot.workspace_name, bases: {} };
  await Promise.all(Object.entries(DS).map(async ([k, id]) => {
    const r = await fetch(`https://api.notion.com/v1/data_sources/${id}/query`, { method: 'POST', headers: H, body: JSON.stringify({ page_size: 1 }) });
    out.bases[k] = r.ok ? r.status : r.status + ' ' + ((await r.json().catch(() => ({}))).message || '');
  }));
  const sr = await fetch('https://api.notion.com/v1/search', { method: 'POST', headers: H, body: JSON.stringify({ page_size: 10 }) }).then(r => r.json()).catch(() => ({}));
  out.visible = (sr.results || []).map(x => x.object + ' ' + x.id + ' ' + ((x.title || [])[0] || {}).plain_text);
  res.end(JSON.stringify(out));
};
