// Métadonnées d'un match tirées de la VOD : adversaire et date depuis le titre (ou la date de publication),
// équipe A = l'équipe en haut à gauche sur l'écran de fin, titre au format Notion « MTC vs. WTX 02/12/26 ».
export const OUR = { mystic: '42a698f8388f810ba1c0e42cd2f5be19', nyffin: '42a698f8388f8153a84fedd0a3c69671' };
const PREFIX = { Mystic: 'MTC', NYFFIN: 'NFN' };
const OUR_WORDS = /^(MTC|MCT|MYSTICS?|DVG|DIVERGENTES?|NFN|NYFFIN)$/i;
const pad = n => String(n).padStart(2, '0');

export function parseVideoTitle(title, refYear) {
  const t = String(title || '');
  let date = null;
  const d = t.match(/(\d{1,2})[\s/.\-](\d{1,2})(?:[\s/.\-](\d{2,4}))?(?!\d)/);
  if (d && +d[1] <= 31 && +d[2] <= 12) { const y = d[3] ? (d[3].length === 2 ? 2000 + +d[3] : +d[3]) : refYear; date = `${y}-${pad(d[2])}-${pad(d[1])}`; }
  const head = (d ? t.slice(0, d.index) : t).replace(/[-–|·]+$/, '').trim();
  const vs = head.split(/\s+vs\.?\s+/i);
  if (vs.length < 2) return { opp: null, date };
  const side = vs.map(s => s.trim().split(/\s+/).filter(w => !/^(LIEGE|LIÈGE|NOC|NOCTURNE|ROTA)$/i.test(w)).join(' ').trim());
  const opp = OUR_WORDS.test(side[0].split(/\s+/).pop() || '') ? side[1] : side[0];
  return { opp: opp || null, date };
}

// Tags appris des matchs déjà dans Notion : le mot après « vs. » dans le titre → l'équipe adverse reliée ; plus le nom complet.
export function tagMap(matchs, teams) {
  const out = {};
  (matchs || []).forEach(m => {
    const opp = [...(m.a || []), ...(m.b || [])].find(id => !Object.values(OUR).includes(id)); if (!opp) return;
    const p = parseVideoTitle(String(m.title || '').replace(/\s+\d{1,2}\/\d{1,2}(\/\d{2,4})?\s*$/, ''), 2026);
    if (p.opp && !out[p.opp.toUpperCase()]) out[p.opp.toUpperCase()] = opp;
    if (teams[opp]) out[teams[opp].toUpperCase()] = opp;
  });
  return out;
}

export function buildMeta({ videoTitle, publishDate, space, firstSide, data }) {
  const year = publishDate ? +publishDate.slice(0, 4) : new Date().getFullYear();
  const p = parseVideoTitle(videoTitle, year);
  const date = p.date || publishDate || null;
  const tags = tagMap(data.matchs, data.teams || {});
  const oppId = p.opp ? tags[p.opp.toUpperCase()] || null : null;
  const us = space === 'NYFFIN' ? OUR.nyffin : space === 'Mystic' ? OUR.mystic : null;
  const oppLabel = p.opp ? (Object.entries(tags).find(([k, v]) => v === oppId && k.length <= 5)?.[0] || p.opp) : 'XXX';
  const title = `${PREFIX[space] || 'Scouting'} vs. ${oppLabel}${date ? ' ' + date.slice(8, 10) + '/' + date.slice(5, 7) + '/' + date.slice(2, 4) : ''}`;
  const [teamA, teamB] = firstSide === 'bot' ? [oppId, us] : [us, oppId];
  return { title, date, teamA, teamB, oppKnown: !!oppId };
}
