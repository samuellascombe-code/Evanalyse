// Écran de validation : tout est modifiable, les valeurs douteuses sont surlignées. Rien ne part sans « Importer ».
import { MAPS } from '../core/maps.js';
import { stepsFor } from '../core/pickban.js';
import { vodLink } from '../core/assemble.js';

const css = `#evx{position:fixed;inset:4vh 4vw;z-index:2147483647;background:#0e1110;color:#e8efe9;font:13px system-ui;border:1px solid #2c3a31;border-radius:12px;overflow:auto;padding:18px;box-shadow:0 10px 50px #000c}
#evx h2{margin:0 0 10px;font-size:18px}#evx h3{margin:16px 0 8px;font-size:15px;color:#3ddc84}#evx .m{border:1px solid #2c3a31;border-radius:10px;padding:12px;margin:12px 0}
#evx select,#evx input{background:#18201b;color:#e8efe9;border:1px solid #2c3a31;border-radius:5px;padding:4px 6px;margin:2px}#evx input[type=number]{width:60px}
#evx .doubt{border-color:#ffcf40!important;box-shadow:0 0 0 1px #ffcf40}#evx table{border-collapse:collapse}#evx td{padding:3px 4px;vertical-align:top}
#evx img.t{width:200px;border-radius:6px;cursor:pointer}#evx .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}#evx button{padding:9px 14px;border:0;border-radius:7px;font-weight:700;cursor:pointer}
#evx .go{background:#3ddc84;color:#08110b}#evx .x{background:#2c3a31;color:#e8efe9;float:right}#evx .sub{color:#9fb3a6}`;

const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v); } kids.flat().forEach(k => k != null && e.append(k)); return e; };
const sel = (opts, val, doubt) => { const s = h('select', { class: doubt ? 'doubt' : '' }, h('option', { value: '' }, '—'), ...opts.map(([v, l]) => h('option', { value: v, selected: v === val }, l))); return s; };
const num = (v, doubt) => h('input', { type: 'number', value: v ?? '', class: doubt || v == null ? 'doubt' : '' });

export function toast(msg, err) {
  let t = document.getElementById('evx-toast');
  if (!t) { t = h('div', { id: 'evx-toast' }); t.style.cssText = 'position:fixed;right:16px;bottom:64px;z-index:2147483647;max-width:360px;padding:10px 12px;border-radius:8px;font:13px system-ui;background:#18201b;color:#e8efe9;border:1px solid #2c3a31'; document.body.appendChild(t); }
  t.style.borderColor = err ? '#ff5d73' : '#2c3a31'; t.textContent = msg;
}

export function openPanel({ matches, data, source, vid, onImport }) {
  document.getElementById('evx')?.remove();
  if (!document.getElementById('evx-css')) document.head.appendChild(h('style', { id: 'evx-css' }, css));
  const teams = Object.entries(data.teams || {}).sort((a, b) => a[1].localeCompare(b[1]));
  const roster = { Mystic: Object.keys(data.pid.mystic || {}), NYFFIN: Object.keys(data.pid.nyffin || {}) };
  const ui = [];
  const root = h('div', { id: 'evx' }, h('button', { class: 'x', onclick: () => root.remove() }, 'Fermer'), h('h2', {}, 'EvAnalyse · validation'),
    h('div', { class: 'sub' }, 'Les cases surlignées sont douteuses. Corrige si besoin, décoche ce qui ne doit pas partir, puis importe.'));
  matches.forEach((m, mi) => {
    const S = { m };
    S.space = sel([['Mystic', 'Mystic'], ['NYFFIN', 'NYFFIN'], ['Scouting', 'Scouting']], m.space, false);
    const opts = (data.matchs || []).filter(x => x.date).sort((a, b) => b.date.localeCompare(a.date)).map(x => [x.id, `${x.date} · ${x.title}`]);
    S.match = sel([['__new', '➕ Nouveau match'], ...opts], m.matchId || '__new', !m.matchId);
    S.title = h('input', { placeholder: 'Titre du match', value: (m.meta && m.meta.title) || (m.teams || []).join(' vs. ') }); S.date = h('input', { type: 'date', value: (m.meta && m.meta.date) || '' }); S.compet = h('input', { placeholder: 'Compétition (ex. Challenger League)' });
    S.teamA = sel(teams, m.meta && m.meta.teamA, !(m.meta && m.meta.teamA)); S.teamB = sel(teams, m.meta && m.meta.teamB, !(m.meta && m.meta.teamB));
    const box = h('div', { class: 'm' }, h('h3', {}, `Match ${mi + 1} · ${m.games.length} map(s)`),
      h('div', { class: 'row' }, 'Espace', S.space, 'Match', S.match), h('div', { class: 'row' }, S.title, S.date, S.compet, 'Équipe A (haut / gauche)', S.teamA, 'Équipe B', S.teamB));
    if (m.pickban) {
      S.format = sel([['BO3', 'BO3'], ['BO5', 'BO5']], m.format);
      S.steps = stepsFor('BO5').map((col, i) => [col, sel(MAPS.map(x => [x, x]), null, true), i % 2 ? 'B' : 'A']);
      box.append(h('h3', {}, 'Pick & ban (l’équipe A commence)'), h('div', { class: 'row' }, h('img', { class: 't', src: m.pickban.img || '', style: 'width:420px' }), h('div', {}, 'Format ', S.format, ...S.steps.map(([c, s, t]) => h('div', {}, `${c} (${t}) `, s)))));
    }
    S.games = m.games.map(g => {
      const G = { g, on: h('input', { type: 'checkbox', checked: true }), map: sel(MAPS.map(x => [x, x]), g.map, !g.map), us: num(g.us), them: num(g.them), players: [] };
      // « Notre ligne » : quelle ligne de l'écran de fin est la nôtre (haut / bas). Changer l'espace ou la ligne refait le tableau.
      G.row = sel([['top', 'Notre ligne : haut'], ['bot', 'Notre ligne : bas']], g.side || 'top', !g.side);
      const holder = h('div', {});
      const draw = () => {
        const space = S.space.value, rk = G.row.value || 'top', list = space === 'Scouting' ? [] : (g.both ? g.both[rk] : g.players || []);
        if (g.pcts && space !== 'Scouting') { G.us.value = g.pcts[rk] ?? ''; G.them.value = g.pcts[rk === 'top' ? 'bot' : 'top'] ?? ''; }
        G.players = list.map(p => ({ p, who: sel([...(roster[space] || []).map(x => [x, x])], p[0], !p[0]), v: [1, 2, 3, 4].map(j => num(p[j], p[5] && p[5].conf < 0.9)) }));
        G.row.style.display = space === 'Scouting' || !g.both ? 'none' : '';
        holder.replaceChildren(G.players.length ? h('table', {}, ...G.players.map(P => h('tr', {}, h('td', {}, P.who), ...P.v.map(x => h('td', {}, x))))) : h('span', { class: 'sub' }, 'Scouting : maps seulement'));
      };
      G.row.addEventListener('change', draw); S.space.addEventListener('change', draw); draw();
      box.append(h('div', { class: 'row', style: 'margin-top:8px' }, G.on, h('a', { href: vodLink(source, vid, g.t), target: '_blank' }, h('img', { class: 't', src: g.img })), h('div', {}, G.map, ' Nous ', G.us, ' Eux ', G.them, ' ', G.row, holder)));
      return G;
    });
    root.append(box); ui.push(S);
  });
  const go = h('button', { class: 'go' }, 'Importer'), out = h('div', { class: 'sub' });
  go.onclick = async () => {
    go.disabled = true; out.textContent = 'Import en cours…';
    const learned = { names: {}, maps: {}, tags: {} }, add = (k, label, sig) => { if (label && sig) (learned[k][label] = learned[k][label] || []).push(sig); };
    const payloads = ui.map(S => {
      const space = S.space.value, isNew = S.match.value === '__new';
      const games = S.games.filter(G => G.on.checked).map((G, i) => {
        if (!G.g.map && G.map.value) add('maps', G.map.value, G.g.mapSig);
        const p = {}; G.players.forEach(P => { const who = P.who.value; if (!who) return; if (P.p[0] !== who) add('names', who, P.p[5] && P.p[5].sig); p[who] = P.v.map(x => x.value === '' ? null : +x.value); });
        return { map: G.map.value, us: +G.us.value, them: +G.them.value, t: Math.round(G.g.t), n: i + 1, vod: vodLink(source, vid, G.g.t), ...(space !== 'Scouting' && Object.keys(p).length ? { p } : {}) };
      });
      const tagSigs = S.games[0] && S.games[0].g.tagSigs; if (isNew && tagSigs) { add('tags', S.teamA.value, tagSigs[0]); add('tags', S.teamB.value, tagSigs[1]); }
      const draft = S.steps ? { commence: 'Équipe A', steps: S.steps.slice(0, S.format.value === 'BO5' ? 9 : 7).map(([col, s]) => ({ col, map: s.value || null })) } : undefined;
      return { space, ...(isNew ? { newMatch: { title: S.title.value, date: S.date.value || null, compet: S.compet.value || null, teamA: S.teamA.value || null, teamB: S.teamB.value || null } } : { matchId: S.match.value }), ...(draft ? { draft } : {}), games };
    });
    try { const r = await onImport(payloads, learned); out.textContent = `Importé : ${r.reduce((n, x) => n + x.created, 0)} créée(s), ${r.reduce((n, x) => n + x.updated, 0)} mise(s) à jour, ${r.reduce((n, x) => n + x.stats, 0)} ligne(s) de stats.` + (r.some(x => x.unknownPlayers && x.unknownPlayers.length) ? ' Sans fiche : ' + [...new Set(r.flatMap(x => x.unknownPlayers))].join(', ') : ''); }
    catch (e) { out.textContent = 'Erreur : ' + e.message; go.disabled = false; }
  };
  root.append(go, out); document.body.appendChild(root);
}
