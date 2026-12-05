// Lecture des chiffres et lettres par comparaison avec des modèles (sans IA).
// Un champ = petite image RGBA autour d'un nombre ou d'un mot.

export const GW = 12, GH = 16, GN = GW * GH;

// Texte clair (blanc, ou orange/bleu pour le MVP) sur fond variable : seuil adaptatif sur le canal le plus fort.
export function binarizeField(img) {
  const n = img.width * img.height, m = new Float32Array(n);
  let s = 0, s2 = 0;
  for (let i = 0, j = 0; j < n; i += 4, j++) { const v = Math.max(img.data[i], img.data[i + 1], img.data[i + 2]); m[j] = v; s += v; s2 += v * v; }
  const mu = s / n, sd = Math.sqrt(Math.max(0, s2 / n - mu * mu)), th = Math.max(150, mu + 1.2 * sd);
  return { w: img.width, h: img.height, b: Uint8Array.from(m, v => (v >= th ? 1 : 0)) };
}

// Glyphes = colonnes contiguës contenant du texte, bornées en hauteur. Les miettes (< 30 % de la hauteur max) sont ignorées.
// Bande de texte principale : la plus haute suite de lignes contenant du texte (écarte étiquettes et bruit au-dessus / au-dessous).
export function mainBand({ w, h, b }) {
  let best = [0, -1], s = -1;
  for (let y = 0; y <= h; y++) {
    let n = 0; if (y < h) for (let x = 0; x < w; x++) n += b[y * w + x];
    if (n && s < 0) s = y;
    if (!n && s >= 0) { if (y - s > best[1] - best[0] + 1) best = [s, y - 1]; s = -1; }
  }
  return best;
}

export function segment(bin) {
  const { w, h } = bin, [ya, yb] = mainBand(bin), b = new Uint8Array(bin.b.length);
  for (let y = ya; y <= yb; y++) for (let x = 0; x < w; x++) b[y * w + x] = bin.b[y * w + x];
  const col = new Array(w).fill(0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) col[x] += b[y * w + x];
  const boxes = [];
  for (let x = 0; x < w; x++) {
    if (!col[x]) continue;
    const x0 = x; while (x < w && col[x]) x++;
    let y0 = h, y1 = -1;
    for (let y = 0; y < h; y++) for (let xx = x0; xx < x; xx++) if (b[y * w + xx]) { if (y < y0) y0 = y; if (y > y1) y1 = y; }
    boxes.push({ x0, x1: x - 1, y0, y1 });
  }
  const H = Math.max(0, ...boxes.map(k => k.y1 - k.y0 + 1));
  return boxes.filter(k => k.y1 - k.y0 + 1 >= 0.3 * H && H >= 6);
}

// Ramène un glyphe à 12×16 (plus proche voisin). Les glyphes très étroits (« 1 ») gardent leur rapport largeur/hauteur, centrés.
export function normalize({ w, b }, k) {
  const bw = k.x1 - k.x0 + 1, bh = k.y1 - k.y0 + 1, out = new Uint8Array(GN);
  const tw = Math.max(1, Math.min(GW, Math.round(GW * Math.min(1, (bw / bh) / (GW / GH))))), ox = Math.floor((GW - tw) / 2);
  for (let y = 0; y < GH; y++) for (let x = 0; x < tw; x++) {
    const sx = k.x0 + Math.floor(x * bw / tw), sy = k.y0 + Math.floor(y * bh / GH);
    out[y * GW + ox + x] = b[sy * w + sx];
  }
  return out;
}

// templates = { label: [Uint8Array, ...] }
export function buildTemplates(pairs) {
  const t = {};
  for (const [label, bits] of pairs) (t[label] = t[label] || []).push(bits);
  return t;
}

export function classify(bits, templates) {
  let best = null, bd = Infinity;
  for (const [label, list] of Object.entries(templates)) for (const t of list) {
    let d = 0; for (let i = 0; i < GN; i++) d += bits[i] !== t[i];
    if (d < bd) { bd = d; best = label; }
  }
  return { label: best, conf: best == null ? 0 : 1 - bd / GN };
}

export const MIN_CONF = 0.8;

// Lit un nombre ; value = null si le champ est vide ou si un glyphe est trop éloigné de tout modèle.
export function readGlyphs(img, templates) {
  const bin = binarizeField(img);
  return segment(bin).map(k => classify(normalize(bin, k), templates));
}

export function readNumber(img, templates) {
  const gs = readGlyphs(img, templates).filter(g => /\d/.test(g.label));
  if (!gs.length) return { value: null, confidence: 0 };
  const confidence = Math.min(...gs.map(g => g.conf));
  if (confidence < MIN_CONF) return { value: null, confidence };
  return { value: Number(gs.map(g => g.label).join('')), confidence };
}

export function readWord(img, templates) {
  const gs = readGlyphs(img, templates);
  return { text: gs.map(g => g.label).join(''), confidence: gs.length ? Math.min(...gs.map(g => g.conf)) : 0 };
}

// Sérialisation compacte des modèles : { label: ["hex", ...] }
export const packTemplates = t => Object.fromEntries(Object.entries(t).map(([k, l]) => [k, l.map(bits => { let h = ''; for (let i = 0; i < GN; i += 4) h += ((bits[i] << 3) | (bits[i + 1] << 2) | (bits[i + 2] << 1) | bits[i + 3]).toString(16); return h; })]));
export const unpackTemplates = p => Object.fromEntries(Object.entries(p).map(([k, l]) => [k, l.map(h => { const b = new Uint8Array(GN); for (let i = 0; i < h.length; i++) { const v = parseInt(h[i], 16); b[i * 4] = v >> 3 & 1; b[i * 4 + 1] = v >> 2 & 1; b[i * 4 + 2] = v >> 1 & 1; b[i * 4 + 3] = v & 1; } return b; })]));
