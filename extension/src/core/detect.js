// Détection d'un écran de fin sur une image 320×180 (masques repris de tools/vod-extract.js v2) :
// équipe du haut orange (scrims) ou jaune (diffusions), équipe du bas bleue, à gauche de l'écran.
import { colorCount } from './image.js';
export const TOP = (r, g, b) => r > 170 && g > 60 && b < 110;
export const BOTTOM = (r, g, b) => b > 160 && r < 130 && g > 70 && g < 220;
export const endScore = img => [colorCount(img, { x: 5, y: 62, w: 70, h: 13 }, TOP), colorCount(img, { x: 5, y: 97, w: 70, h: 13 }, BOTTOM)];
export const looksLikeEnd = img => { const [o, b] = endScore(img); return o >= 2 && b >= 8; };          // tri grossier (vignettes)
export const isEnd = img => { const [o, b] = endScore(img); return (o > 5 && b > 20) || (o > 20 && b > 5); }; // confirmation

// Écran de pick & ban : signature 32×18 en niveaux de gris comparée à des références par format.
export function frameSignature(img) {
  const out = new Uint8Array(32 * 18), sx = img.width / 32, sy = img.height / 18;
  for (let y = 0; y < 18; y++) for (let x = 0; x < 32; x++) {
    const i = (Math.floor(y * sy + sy / 2) * img.width + Math.floor(x * sx + sx / 2)) * 4;
    out[y * 32 + x] = (img.data[i] * 3 + img.data[i + 1] * 6 + img.data[i + 2]) / 10;
  }
  return out;
}
export function similarity(a, b) { // 1 = identique ; corrélation des niveaux de gris centrés
  const n = a.length; let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
  let num = 0, da = 0, db = 0; for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; num += x * y; da += x * x; db += y * y; }
  return da && db ? num / Math.sqrt(da * db) : 0;
}

// Signatures d'écran stockées en base64 (Node et navigateur).
export const packGray = s => (typeof btoa === 'function' ? btoa(String.fromCharCode(...s)) : Buffer.from(s).toString('base64'));
export const unpackGray = b => Uint8Array.from(typeof atob === 'function' ? atob(b) : Buffer.from(b, 'base64').toString('binary'), c => c.charCodeAt(0));
