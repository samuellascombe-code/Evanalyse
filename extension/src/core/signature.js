// Signature d'un mot (pseudo, nom de map, tag d'équipe) : le texte binarisé, recadré sur sa boîte, ramené à SW×SH.
// Sert à reconnaître des mots connus par comparaison (pas d'OCR), et à en apprendre de nouveaux quand Zer0 confirme.
import { binarizeField, mainBand } from './glyphs.js';

export const SW = 48, SH = 10;

// Texte gris clair sur fond clair (nom de map en haut à droite) : pixel plus clair que son voisinage (±6 px) d'au moins 22.
export function binarizeLocal(img, R = 6, delta = 22, floor = 140) {
  const { width: w, height: h, data: d } = img, n = w * h, gr = new Float32Array(n), out = new Uint8Array(n);
  for (let i = 0; i < n; i++) gr[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3;
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) I[(y + 1) * (w + 1) + x + 1] = gr[y * w + x] + I[y * (w + 1) + x + 1] + I[(y + 1) * (w + 1) + x] - I[y * (w + 1) + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.max(0, x - R), x1 = Math.min(w - 1, x + R) + 1, y0 = Math.max(0, y - R), y1 = Math.min(h - 1, y + R) + 1;
    const m = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
    out[y * w + x] = gr[y * w + x] - m > delta && gr[y * w + x] > floor ? 1 : 0;
  }
  return { w, h, b: out };
}

export function wordSignature(img, local = false) {
  const bin = local ? binarizeLocal(img) : binarizeField(img), [ya, yb] = mainBand(bin), out = new Uint8Array(SW * SH);
  if (yb < ya) return out;
  let xa = bin.w, xb = -1;
  for (let y = ya; y <= yb; y++) for (let x = 0; x < bin.w; x++) if (bin.b[y * bin.w + x]) { if (x < xa) xa = x; if (x > xb) xb = x; }
  if (xb < xa) return out;
  const bw = xb - xa + 1, bh = yb - ya + 1;
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) out[y * SW + x] = bin.b[(ya + Math.floor(y * bh / SH)) * bin.w + xa + Math.floor(x * bw / SW)];
  return out;
}

export const packSig = s => Array.from({ length: s.length / 4 }, (_, i) => ((s[i * 4] << 3) | (s[i * 4 + 1] << 2) | (s[i * 4 + 2] << 1) | s[i * 4 + 3]).toString(16)).join('');
export const unpackSig = h => { const s = new Uint8Array(h.length * 4); for (let i = 0; i < h.length; i++) { const v = parseInt(h[i], 16); s[i * 4] = v >> 3 & 1; s[i * 4 + 1] = v >> 2 & 1; s[i * 4 + 2] = v >> 1 & 1; s[i * 4 + 3] = v & 1; } return s; };

// refs = { label: [hex, ...] }
export function matchSignature(sig, refs) {
  if (!sig.some(Boolean)) return { label: null, conf: 0 };
  let best = null, bd = Infinity;
  for (const [label, list] of Object.entries(refs)) for (const h of list) {
    const r = unpackSig(h); let d = 0; for (let i = 0; i < sig.length; i++) d += sig[i] !== r[i];
    if (d < bd) { bd = d; best = label; }
  }
  return { label: best, conf: best == null ? 0 : 1 - bd / sig.length };
}
