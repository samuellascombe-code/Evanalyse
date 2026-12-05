// Twitch : pas de storyboard exploitable → parcours par sauts. Passe grossière (pas de 10 s, écran de fin affiché ≥ 15 s),
// puis recul seconde par seconde pour trouver le début de l'écran. Écrans de pick & ban repérés par signature.
import { isEnd, frameSignature, similarity } from '../core/detect.js';
import { grabSmall, seek } from './frames.js';

export const videoId = () => (location.pathname.match(/videos\/(\d+)/) || [])[1];

export async function scanTwitch(video, pbRefs = [], onProgress = () => {}, step = 10) {
  const dur = video.duration, ends = [], pbs = [];
  let lastEnd = -999, lastPb = -999;
  for (let t = 5; t < dur; t += step) {
    await seek(video, t, 150); const img = grabSmall(video);
    if (isEnd(img)) { if (t - lastEnd > 60) { let s = t; for (let b = t - 1; b > t - step; b--) { await seek(video, b, 150); if (isEnd(grabSmall(video))) s = b; else break; } ends.push(s); } lastEnd = t; }
    else if (pbRefs.length && t - lastPb > 120) { const sig = frameSignature(img); if (pbRefs.some(r => similarity(sig, r.sig) > 0.85)) { pbs.push(t); lastPb = t; } }
    if (Math.round(t / step) % 20 === 0) onProgress({ phase: 'parcours', done: Math.round(t), total: Math.round(dur) });
  }
  return { ends, pbs };
}
