// Codes d'accès individuels : variable ACCESS_CODES (JSON) sur Vercel, jamais dans le dépôt.
// { "MYSTIC-XXXX": { "me": "Ziter", "teams": ["mystic"], "coach": [], "home": "mystic" }, ... }
module.exports = req => {
  let codes = {}; try { codes = JSON.parse(process.env.ACCESS_CODES || '{}'); } catch {}
  const c = String(req.headers['x-access-code'] || '').trim().toUpperCase();
  const a = c && codes[c];
  return a ? { me: a.me, teams: a.teams || [], coach: a.coach || [], home: a.home || (a.teams || [])[0] } : null;
};
