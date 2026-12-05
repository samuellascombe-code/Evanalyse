// YouTube : premier tri sur les vignettes du storyboard (1 toutes les ~10 s), puis confirmation sur la vidéo.
import { looksLikeEnd, isEnd, frameSignature, similarity } from '../core/detect.js';
import { grabSmall, seek } from './frames.js';

export const videoId = () => new URL(location.href).searchParams.get('v');

async function storyboard() {
  const html = await (await fetch(location.href, { credentials: 'include' })).text();
  const m = html.match(/"playerStoryboardSpecRenderer":\{"spec":"([^"]+)"/);
  if (!m) return null;
  const spec = JSON.parse(`"${m[1]}"`).split('|'), L = spec[spec.length - 1].split('#');
  // dernier niveau = le plus fin ; on vise le niveau 3 (1 vignette ~10 s) s'il existe
  const lvl = Math.min(3, spec.length - 2), parts = spec[lvl + 1].split('#');
  return { base: spec[0].replace('$L', String(lvl)), n: +parts[2], cols: +parts[3], rows: +parts[4], sigh: parts[7] || L[7] };
}

const loadImg = src => new Promise(r => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => r(im); im.onerror = () => r(null); im.src = src; });

export async function scanYouTube(video, pbRefs = [], onProgress = () => {}) {
  const dur = video.duration, sb = await storyboard(), cand = [], pbs = [];
  if (sb) {
    const per = sb.cols * sb.rows, sheets = Math.ceil(sb.n / per), step = dur / sb.n;
    const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d', { willReadFrequently: true });
    for (let s = 0; s < sheets; s++) {
      const im = await loadImg(sb.base.replace('$N', 'M' + s) + '&sigh=' + sb.sigh); if (!im) continue;
      const tw = im.width / sb.cols, th = im.height / sb.rows;
      for (let k = 0; k < per && s * per + k < sb.n; k++) {
        g.drawImage(im, (k % sb.cols) * tw, Math.floor(k / sb.cols) * th, tw, th, 0, 0, 320, 180);
        const img = g.getImageData(0, 0, 320, 180), t = (s * per + k) * step;
        if (looksLikeEnd(img)) cand.push(t);
        else if (pbRefs.length && (!pbs.length || t - pbs[pbs.length - 1] > 120) && pbRefs.some(r => similarity(frameSignature(img), r.sig) > 0.85)) pbs.push(t);
      }
      onProgress({ phase: 'vignettes', done: s + 1, total: sheets });
    }
  }
  const ends = [];
  for (const [i, t] of cand.filter((t, i, a) => !i || t - a[i - 1] > 60).entries()) {
    for (const d of [0, 3, -3, 6, -6, 9, -9, 12, -12, 15, 18, -15, 21, 24]) {
      await seek(video, t + d, 300); if (isEnd(grabSmall(video))) { ends.push(t + d); break; }
    }
    onProgress({ phase: 'confirmation', done: i + 1, total: cand.length });
  }
  return { ends, pbs };
}
