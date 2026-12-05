// Codes d'accès individuels : variable ACCESS_CODES (JSON) sur Vercel, jamais dans le dépôt.
// { "MYSTIC-XXXX": { "me": "Ziter", "teams": ["mystic"], "coach": [], "home": "mystic" }, ... }
// Une personne qui a un code par équipe (même « me » et coach dans chacune, ex. Zer0) obtient les deux espaces
// avec n'importe lequel de ses codes : le switch Mystic / NYFFIN apparaît dans le menu.
module.exports = req => {
  let codes = {}; try { codes = JSON.parse(process.env.ACCESS_CODES || '{}'); } catch {}
  const c = String(req.headers['x-access-code'] || '').trim().toUpperCase();
  const a = c && codes[c];
  if (!a) return null;
  const teams = new Set(a.teams || []), coach = new Set(a.coach || []);
  const me = String(a.me || '').toLowerCase();
  if (me && (a.coach || []).length) {
    Object.values(codes).forEach(o => {
      if (o !== a && String(o.me || '').toLowerCase() === me && (o.coach || []).length) {
        (o.teams || []).forEach(t => teams.add(t)); (o.coach || []).forEach(t => coach.add(t));
      }
    });
  }
  return { me: a.me, teams: [...teams], coach: [...coach], home: a.home || (a.teams || [])[0] };
};
