// Extracteur EvAnalyse : bouton sur la page vidéo → parcours → lecture → regroupement → import automatique si tout est sûr, sinon validation.
import { readRow, ROWS, looksRead } from './core/endscreen.js';
import { crop } from './core/image.js';
import { unpackTemplates } from './core/glyphs.js';
import { wordSignature, matchSignature, packSig } from './core/signature.js';
import { groupMatches, toPayload, isSure } from './core/assemble.js';
import { unpackGray } from './core/detect.js';
import { pickSide, majoritySide } from './core/side.js';
import { buildMeta } from './core/meta.js';
import { grab, seek, thumb } from './sources/frames.js';
import * as YT from './sources/youtube.js';
import * as TW from './sources/twitch.js';
import { getData, importVod, getLearned, setLearned } from './api.js';
import { openPanel, toast } from './ui/panel.js';

const SURE = 0.9;
const TAG = { top: { x: 20, y: 392, w: 220, h: 36 }, bot: { x: 20, y: 742, w: 220, h: 36 } };
const MAPRECT = { x: 1660, y: 50, w: 255, h: 36 };
const merge = (a, b) => { const o = { ...a }; for (const [k, l] of Object.entries(b || {})) o[k] = [...(o[k] || []), ...l]; return o; };

export function boot() {
  if (document.getElementById('evx-btn')) return;
  const b = document.createElement('button'); b.id = 'evx-btn'; b.textContent = 'EvAnalyse · analyser la VOD';
  b.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483646;padding:10px 14px;border:0;border-radius:8px;background:#3ddc84;color:#08110b;font:700 13px system-ui;cursor:pointer;box-shadow:0 4px 16px #0008';
  b.onclick = () => run().catch(e => toast('Erreur : ' + e.message, true));
  document.body.appendChild(b);
}

// Une map où personne n'est reconnu prend le côté majoritaire du match ; elle reste « pas sûre » (validation).
const withSide = (g, side) => ({ ...g, side, players: g.both[side], us: g.pcts[side], them: g.pcts[side === 'top' ? 'bot' : 'top'], sure: false });

async function run() {
  const isYT = location.hostname.includes('youtube'), source = isYT ? 'youtube' : 'twitch';
  const video = document.querySelector('video'), vid = isYT ? YT.videoId() : TW.videoId();
  const videoTitle = document.title.replace(/\s*-\s*YouTube\s*$|\s*-\s*Twitch\s*$/i, '').replace(/^\(\d+\)\s*/, '').trim();
  const publishDate = (document.querySelector('meta[itemprop="datePublished"], meta[itemprop="uploadDate"]') || {}).content?.slice(0, 10) || null;
  // Les mix ne comptent jamais dans les stats : on ne les analyse pas.
  if (/\bmix(te)?\b/i.test(videoTitle)) return toast('Mix : jamais compté dans les stats, rien à importer.');
  if (!video || !vid) throw new Error('aucune vidéo sur cette page');
  toast('Chargement des données…');
  const [data, learned, bundled] = await Promise.all([getData(), getLearned(), fetch(chrome.runtime.getURL('src/core/templates.json')).then(r => r.json())]);
  const T = unpackTemplates(bundled.digits), names = merge(bundled.names, learned.names), maps = merge(bundled.maps, learned.maps), tags = learned.tags || {};
  const pbRefs = [...(bundled.pb || []), ...(learned.pb || [])].map(r => ({ ...r, sig: unpackGray(r.sig) }));
  const prog = p => toast(`Analyse : ${p.phase} ${p.done}/${p.total}`);
  const { ends, pbs } = isYT ? await YT.scanYouTube(video, pbRefs, prog) : await TW.scanTwitch(video, pbRefs, prog);
  const teamOf = { ...Object.fromEntries(Object.keys(data.pid.mystic || {}).map(n => [n, 'Mystic'])), ...Object.fromEntries(Object.keys(data.pid.nyffin || {}).map(n => [n, 'NYFFIN'])) };

  const items = [];
  for (const [i, t] of ends.entries()) {
    toast(`Lecture des écrans de fin ${i + 1}/${ends.length}`);
    await seek(video, t + 1, 500); const f = grab(video);
    const rows = { top: readRow(f, 'top', T), bot: readRow(f, 'bot', T) };
    if (!looksRead(rows.top, rows.bot)) continue; // plan caméra, pas un écran de fin
    const mapSig = wordSignature(crop(f, MAPRECT), true), map = matchSignature(mapSig, maps);
    for (const rk of ['top', 'bot']) rows[rk].players.forEach(p => { p.sig = wordSignature(crop(f, { x: Math.round(p.c - 115), y: ROWS[rk].name, w: 230, h: 36 })); p.who = matchSignature(p.sig, names); });
    const side = pickSide({ top: rows.top.players.map(p => p.who), bot: rows.bot.players.map(p => p.who) }, l => !!teamOf[l]), other = side === 'top' ? 'bot' : 'top';
    const space = side ? teamOf[rows[side].players.filter(p => teamOf[p.who.label]).sort((a, b) => b.who.conf - a.who.conf)[0].who.label] : 'Scouting';
    const tagSig = rk => wordSignature(crop(f, TAG[rk])), tagIds = ['top', 'bot'].map(rk => { const m = matchSignature(tagSig(rk), tags); return m.conf >= SURE ? m.label : null; });
    const S = side || 'top', O = side ? other : 'bot';
    const rowPlayers = rk => rows[rk].players.map(p => [p.who.conf >= SURE && teamOf[p.who.label] ? p.who.label : null, p.score.value, p.k.value, p.d.value, p.a.value, p]);
    const both = { top: rowPlayers('top'), bot: rowPlayers('bot') }, pcts = { top: rows.top.pct, bot: rows.bot.pct };
    const players = side ? both[side] : null;
    const sure = map.conf >= SURE && rows[S].pct !== null && rows[O].pct !== null && (!players || players.every(p => p[0] && p.slice(1, 5).every(x => x !== null) && p[5].conf >= SURE));
    items.push({ both, pcts, t, map: map.conf >= SURE ? map.label : null, mapSig, us: rows[S].pct, them: rows[O].pct, side, space, players, sure, tags: tagIds.every(Boolean) ? tagIds : null, tagSigs: ['top', 'bot'].map(tagSig), img: thumb(video) });
  }
  for (const t of pbs) { await seek(video, t + 1, 500); items.push({ pickban: true, t, pb: { img: thumb(video, 960) } }); }

  const matches = groupMatches(items).map(m => {
    let space = (m.games.find(g => g.space !== 'Scouting') || m.games[0]).space;
    const existing = (data.matchs || []).find(x => String(x.vod || '').includes(vid) && (space === 'Scouting' || x.space === space));
    if (existing && existing.space) space = existing.space; // le match existe déjà dans Notion : son espace fait foi
    const ms = majoritySide(m.games.map(g => g.side));
    const games = space === 'Scouting' ? m.games : m.games.map(g => g.side || !ms ? g : withSide(g, ms));
    const meta = existing ? null : buildMeta({ videoTitle, publishDate, space, firstSide: (games.find(g => g.side) || {}).side || 'top', data });
    return { ...m, games, space, meta, matchId: existing ? existing.id : null, teamsKnown: !!existing || !!m.teams || !!(meta && meta.oppKnown), format: m.games.length > 3 ? 'BO5' : 'BO3', source, vid };
  });
  // Import direct si tout est sûr : match déjà dans Notion, ou nouveau match dont l'adversaire et la date sont connus (un seul match par VOD).
  const auto = matches.length && matches.every(m => isSure(m) && !m.pickban && (m.matchId || (matches.length === 1 && m.meta && m.meta.oppKnown && m.meta.date)));
  if (auto) {
    for (const m of matches) await importVod(toPayload(m, { space: m.space, source, vid, matchId: m.matchId, ...(m.meta || {}) }));
    return toast(`Importé automatiquement : ${matches.reduce((n, m) => n + m.games.length, 0)} maps dans ${matches.length} match(s).`);
  }
  openPanel({ matches, data, source, vid, onImport: async (edited, newLearned) => {
    const l = await getLearned();
    for (const [k, v] of Object.entries(newLearned)) for (const [label, sigs] of Object.entries(v)) (l[k][label] = l[k][label] || []).push(...sigs.map(packSig));
    await setLearned(l);
    const out = []; for (const m of edited) out.push(await importVod(m)); return out;
  } });
}
