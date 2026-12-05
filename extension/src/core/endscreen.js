// Lecture de l'écran de fin de map du jeu (même gabarit dans tous les formats), repère 1920×1080.
import { crop } from './image.js';
import { binarizeField, segment, normalize, classify, MIN_CONF } from './glyphs.js';

// Rangées (y) mesurées le 05/12 sur scrims et Challenger League : nom, score, K/D/A, pourcentage.
export const ROWS = {
  top: { name: 388, score: 445, kda: 525, pct: 420 },
  bot: { name: 848, score: 905, kda: 986, pct: 615 },
};
export const BAND = { x: 380, w: 1270, h: 31 };
export const KDA_OFFSETS = [-74, -2, 61];   // décalage des chiffres K, D, A par rapport au centre du score
const SPACING = 247;                         // écart entre deux colonnes de joueurs

// Colonnes horizontales de texte d'une bande binarisée (écart > 14 px = nouveau bloc).
export function runsOf(bin, x0 = 0, gapMax = 14) {
  const col = new Array(bin.w).fill(0);
  for (let y = 0; y < bin.h; y++) for (let x = 0; x < bin.w; x++) col[x] += bin.b[y * bin.w + x];
  const r = []; let s = -1, gap = 0;
  for (let x = 0; x < bin.w; x++) {
    if (col[x]) { if (s < 0) s = x; gap = 0; }
    else if (s >= 0 && ++gap > gapMax) { r.push([s + x0, x - gap + x0]); s = -1; gap = 0; }
  }
  if (s >= 0) r.push([s + x0, bin.w - 1 + x0]);
  return r;
}

// Garde les blocs de la largeur d'un score (12 à 140 px), puis ceux qui s'alignent sur la grille des colonnes.
export function pickColumns(runs) {
  const c = runs.filter(([a, b]) => b - a >= 12 && b - a <= 140).map(([a, b]) => (a + b) / 2);
  if (c.length <= 1) return c;
  let best = [];
  for (const anchor of c) {
    const keep = c.filter(x => { const k = Math.round((x - anchor) / SPACING); return Math.abs(x - anchor - k * SPACING) < 40; });
    if (keep.length > best.length) best = keep;
  }
  return best.slice(0, 4);
}

// Blocs de texte de la bande K/D/A d'un joueur → [K, D, A] (null si absent), au plus proche des positions attendues.
export function assignKda(runs, c) {
  return KDA_OFFSETS.map(o => {
    let best = null, bd = 30;
    for (const r of runs) { const d = Math.abs((r[0] + r[1]) / 2 - (c + o)); if (d < bd) { bd = d; best = r; } }
    return best;
  });
}

export function pctFromLabels(labels) {
  const i = labels.indexOf('%'), digits = (i < 0 ? labels : labels.slice(0, i)).filter(l => /\d/.test(l));
  if (!digits.length) return null;
  const v = Number(digits.join(''));
  return v >= 0 && v <= 100 ? v : null;
}

const fieldGlyphs = (frame, r, templates) => {
  const bin = binarizeField(crop(frame, r));
  return segment(bin).map(k => classify(normalize(bin, k), templates));
};
const toNumber = gs => {
  const d = gs.filter(g => /\d/.test(g.label));
  if (!d.length) return { value: null, conf: 0 };
  const conf = Math.min(...d.map(g => g.conf));
  return { value: conf < MIN_CONF ? null : Number(d.map(g => g.label).join('')), conf };
};

export function readRow(frame, rk, templates) {
  const R = ROWS[rk];
  const cols = pickColumns(runsOf(binarizeField(crop(frame, { x: BAND.x, y: R.score, w: BAND.w, h: BAND.h })), BAND.x));
  const players = cols.map(c => {
    const x0 = Math.round(c - 110), kdaRuns = runsOf(binarizeField(crop(frame, { x: x0, y: R.kda, w: 215, h: BAND.h })), x0, 8);
    const score = toNumber(fieldGlyphs(frame, { x: Math.round(c - 62), y: R.score, w: 124, h: BAND.h }, templates));
    const [k, d, a] = assignKda(kdaRuns, c).map(r => r ? toNumber(fieldGlyphs(frame, { x: r[0] - 3, y: R.kda, w: r[1] - r[0] + 7, h: BAND.h }, templates)) : { value: null, conf: 0 });
    return { c, score, k, d, a, conf: Math.min(score.conf, k.conf, d.conf, a.conf) };
  }).filter(p => p.k.value !== null || p.d.value !== null || p.a.value !== null);
  const pg = fieldGlyphs(frame, { x: 20, y: R.pct, w: 360, h: 150 }, templates);
  const pct = pctFromLabels(pg.map(g => g.label));
  return { players, pct, pctConf: pg.length ? Math.min(...pg.map(g => g.conf)) : 0 };
}

export const isValidScore = (a, b) => a !== null && b !== null && !(a === 0 && b === 0);

export function readEndScreen(frame, templates) {
  const top = readRow(frame, 'top', templates), bot = readRow(frame, 'bot', templates);
  const valid = top.players.length >= 3 && bot.players.length >= 3 && isValidScore(top.pct, bot.pct);
  return { valid, top, bot };
}

// Garde-fou contre les faux positifs (plans caméra aux couleurs proches) : il faut des colonnes joueurs en haut et en bas.
export const looksRead = (top, bot) => top.players.length >= 3 && bot.players.length >= 3;
