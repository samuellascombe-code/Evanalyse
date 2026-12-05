// Appels à EvAnalyse (CORS autorisé pour YouTube et Twitch ; le code coach vient des options de l'extension).
const opts = () => new Promise(r => chrome.storage.local.get({ api: 'https://evanalyse-zeta.vercel.app', code: '' }, r));
export async function getData() {
  const o = await opts(); if (!o.code) throw new Error('Code coach manquant : ouvre les options de l’extension.');
  const r = await fetch(`${o.api}/api/data`, { headers: { 'x-access-code': o.code } }); if (!r.ok) throw new Error('EvAnalyse ' + r.status); return r.json();
}
export async function importVod(args) {
  const o = await opts();
  const r = await fetch(`${o.api}/api/notion`, { method: 'POST', headers: { 'x-access-code': o.code, 'Content-Type': 'application/json' }, body: JSON.stringify({ tool: 'import-vod', args }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'import ' + r.status); return j;
}
// Références apprises (pseudos, maps, tags, cartes de pick & ban) : mémorisées localement quand Zer0 confirme une valeur.
export const getLearned = () => new Promise(r => chrome.storage.local.get({ learned: { names: {}, maps: {}, tags: {}, cards: {}, pb: [] } }, x => r(x.learned)));
export const setLearned = l => new Promise(r => chrome.storage.local.set({ learned: l }, r));
