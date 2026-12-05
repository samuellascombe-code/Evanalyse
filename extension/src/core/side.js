// Quelle ligne de l'écran de fin est la nôtre ? Un seul joueur reconnu suffit si l'autre ligne n'en a pas
// (les pseudos fun comme BUISSONAUCHOMAGE ne sont reconnus qu'après une première validation).
export const SIDE_CONF = 0.85;
export function pickSide(rows, isOurs) {
  const score = rk => { const hits = rows[rk].filter(p => p.label && p.conf >= SIDE_CONF && isOurs(p.label)); return [hits.length, hits.reduce((s, p) => s + p.conf, 0)]; };
  const [nt, st] = score('top'), [nb, sb] = score('bot');
  if (nt > nb) return 'top'; if (nb > nt) return 'bot';
  if (!nt) return null;
  return Math.abs(st - sb) >= 0.05 ? (st > sb ? 'top' : 'bot') : null;
}
export function majoritySide(sides) {
  const c = { top: 0, bot: 0 }; sides.forEach(s => { if (s) c[s]++; });
  return c.top > c.bot ? 'top' : c.bot > c.top ? 'bot' : null;
}
