// CORS pour l'extracteur de VOD : seules les pages YouTube et Twitch peuvent appeler l'API (le code d'accès reste exigé).
const ALLOWED = ['https://www.youtube.com', 'https://www.twitch.tv'];
module.exports = (req, res) => {
  const o = (req.headers || {}).origin;
  if (ALLOWED.includes(o)) {
    res.setHeader('Access-Control-Allow-Origin', o);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'x-access-code, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  }
  if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return true; }
  return false;
};
