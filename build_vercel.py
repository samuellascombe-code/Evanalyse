# Construit evvercel/index.html à partir de evapp/index.html (source unique) : couche données via /api/*
import re
def r(s,o,n,c=1):
    assert s.count(o)==c,(o[:80],s.count(o)); return s.replace(o,n)
s=open('evapp/index.html',encoding='utf-8').read()
s=r(s,"let data = SNAP, live = false, team = 'mystic', mcp = null, compare = [];",
"""let data = {players:[], games:[], stats:[], axes:[]}, live = false, team = 'mystic', compare = [];
/* ---------- Données : API Vercel protégée par code (remplace le connecteur Notion de l'artefact) ---------- */
let code = ''; try { code = localStorage.getItem('evanalyse-code') || ''; } catch {}
const mcp = {callTool: async (server, tool, args) => {
  const r = await fetch('/api/notion', {method:'POST', headers:{'x-access-code':code, 'Content-Type':'application/json'}, body:JSON.stringify({tool, args})});
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || ('serveur ' + r.status)); return {payload:j};
}};""")
a=s.index("async function loadNotion() {"); b=s.index("function setStatus(")
s=s[:a]+"""async function loadNotion() {
  if (!code) { setStatus('Code d\\'accès requis', false); render(); return; }
  setStatus('Chargement…', false);
  try {
    const r = await fetch('/api/data', {headers:{'x-access-code':code}});
    if (r.status === 401) { code = ''; try { localStorage.removeItem('evanalyse-code'); } catch {} setStatus('Code incorrect', false); render(); return; }
    const d = await r.json();
    data = d; live = d.source === 'notion';
    setStatus((live ? 'Notion en direct · ' : 'Données du ' + (d.asOf || '02/12') + ' · ') + d.games.length + ' games · ' + new Date().toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'}), live);
  } catch (e) { setStatus('Serveur injoignable', false); }
  render();
}
function vLogin() {
  return `<div style="display:flex;flex-direction:column;gap:14px;padding-top:30px;max-width:420px">
    <h1>${claw()}Accès équipe</h1>
    <div class="sub">EvAnalyse est réservé au staff et aux joueurs. Entre le code d'accès qu'on t'a transmis.</div>
    <form id="login" style="display:flex;flex-direction:column;gap:10px">
      <label for="codeIn" class="lbl">CODE D'ACCÈS</label>
      <input id="codeIn" class="inp" autocomplete="off" style="padding:12px;font-size:16px">
      <button class="btn on" type="submit">Entrer</button>
    </form></div>`;
}
"""+s[b:]
s=r(s,"(await mcp.callTool('Notion', 'notion-create-pages'","(await mcp.callTool('Notion', 'notion-create-pages'")  # sanity
s=s.replace("if (!mcp) mcp = await claude.use('mcp'); if (!mcp) throw new Error('connecteur Notion indisponible');","")
s=r(s,"""    <div class="sub">EvAnalyse · premier jet du 02/12/2026. Source : base Matchs unique + Games, Stats et Axes (Notion).</div>`;""",
"""    <div class="sub">EvAnalyse · version en ligne. Source : Notion (Matchs, Games, Stats, Axes, Préparations).</div>
    <button class="btn" id="logout">Se déconnecter</button>`;""")
s=r(s,"const t = e.target.closest('[data-close],[data-me],[data-team],#coachSw,#refreshM'); if (!t) return;",
"""const t = e.target.closest('[data-close],[data-me],[data-team],#coachSw,#refreshM,#logout'); if (!t) return;
  if (t.id === 'logout') { code = ''; try { localStorage.removeItem('evanalyse-code'); } catch {} data = {players:[], games:[], stats:[], axes:[]}; openMenu(false); setStatus('Déconnecté', false); render(); return; }""")
s=r(s,"""function render() {
""","""function render() {
  if (!code) { view.innerHTML = vLogin(); return; }
""")
s=r(s,"window.addEventListener('hashchange',","""view.addEventListener('submit', e => {
  if (e.target.id !== 'login') return; e.preventDefault();
  code = document.getElementById('codeIn').value.trim(); try { localStorage.setItem('evanalyse-code', code); } catch {}
  loadNotion();
});
window.addEventListener('hashchange',""")
# --- Comptes individuels (codes MYSTIC-xxxx / NYFFIN-xxxx) ---
s=r(s,"const isCoach = () => COACHES[team].includes(prefs.me);\nconst canNyffin = () => ROSTER.nyffin.some(x => x[0] === prefs.me);",
"let AUTH = null;\nconst isCoach = () => !!(AUTH && AUTH.coach.includes(team));\nconst canNyffin = () => !!(AUTH && AUTH.teams.includes('nyffin'));")
s=r(s,"  if (t === 'nyffin' && !canNyffin()) t = 'mystic';","  if (AUTH && !AUTH.teams.includes(t)) t = AUTH.home || AUTH.teams[0];")
_a=s.index('    <div class="lbl">MON COMPTE</div>'); _b=s.index("    ${prefs.me && ROSTER[team].some(x => x[0] === prefs.me)")
s=s[:_a]+"    <div class=\"lbl\">MON COMPTE</div>\n    <div class=\"opt\" style=\"cursor:default\"><img src=\"${photo(prefs.me)}\" alt=\"\"><span><b>${esc(prefs.me || '—')}</b><br><span class=\"sub\">${esc((ROSTER[team].find(x => x[0] === prefs.me) || [, ''])[1])}${isCoach() ? ' · accès coach' : ''}</span></span></div>\n"+s[_b:]
s=r(s,"    ${canNyffin() ? `<div class=\"lbl\">ESPACE</div>","    ${AUTH && AUTH.teams.length > 1 ? `<div class=\"lbl\">ESPACE</div>")
s=r(s,"    data = d; live = d.source === 'notion';","    data = d; live = d.source === 'notion';\n    AUTH = d.auth || null;\n    if (AUTH) { prefs.me = AUTH.me; if (!isCoach()) prefs.coach = false; savePrefs(); if (!AUTH.teams.includes(team)) { setTeam(AUTH.home || AUTH.teams[0]); } else updateMe(); }")
s=r(s,"if (t.id === 'logout') { code = '';","if (t.id === 'logout') { code = ''; AUTH = null;")
s=r(s,"Entre le code d'accès qu'on t'a transmis.","Entre ton code personnel (MYSTIC-xxxx ou NYFFIN-xxxx).")
s=r(s,'<input id="codeIn" class="inp" autocomplete="off" style="padding:12px;font-size:16px">','<input id="codeIn" class="inp" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="MYSTIC-XXXX" style="padding:12px;font-size:16px;text-transform:uppercase;letter-spacing:.06em">')
s=r(s,"code = document.getElementById('codeIn').value.trim();","code = document.getElementById('codeIn').value.trim().toUpperCase();")

assert 'claude.use' not in s, [m.start() for m in re.finditer('claude.use', s)]
open('evvercel/index.html','w',encoding='utf-8').write(s)
print('built', len(s))
