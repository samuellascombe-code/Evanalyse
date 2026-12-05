// À coller dans la console de l'onglet https://evanalyse-zeta.vercel.app (pas YouTube).
// Remplacer CODE par le code d'accès coach de l'équipe (Mystic ou NYFFIN).
// team: 'mystic' ou 'nyffin'. p: { Pseudo: [score, kills, morts, assists] } — pseudo exact de la fiche joueur Notion.
window.__impM = async (D, team = 'mystic', CODE = 'XXXX') => {
  const cnt = {}; const out = [];
  for (let i = 0; i < D.games.length; i++) {
    const g = D.games[i]; cnt[g.map] = (cnt[g.map] || 0) + 1;
    const title = D.title + ' — ' + g.map + (cnt[g.map] > 1 ? ' #' + cnt[g.map] : '');
    const r = await fetch('/api/notion', { method: 'POST', headers: { 'x-access-code': CODE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ tool: 'import-game', args: { team, match: D.match, title, vod: D.vod, n: i + 1, map: g.map, us: g.us, them: g.them, t: g.t, p: g.p } }) });
    out.push(r.status + (r.ok ? '' : ' ' + (await r.text()).slice(0, 80)));
  }
  return out.join(',');
};
// Exemple :
// await __impM({match:'<id page Notion du match>', title:'MTC vs. PAF 30/09', vod:'TFopdTITDaY', games:[
//   {map:'Polaris', us:100, them:4, t:444, p:{Nelkaa:[775,11,5,2], Ipy:[500,6,2,4], Ziter:[400,6,3,0], Readz:[350,4,2,3]}} ]}, 'mystic', 'CODE')
