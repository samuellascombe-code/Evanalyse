// Capture d'images de la vidéo, toujours ramenées au repère 1920×1080 (VOD 720p incluses).
const cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080;
const g = cv.getContext('2d', { willReadFrequently: true });
const small = document.createElement('canvas'); small.width = 320; small.height = 180;
const gs = small.getContext('2d', { willReadFrequently: true });

export const grab = v => { g.drawImage(v, 0, 0, 1920, 1080); return g.getImageData(0, 0, 1920, 1080); };
export const grabSmall = v => { gs.drawImage(v, 0, 0, 320, 180); return gs.getImageData(0, 0, 320, 180); };
export const thumb = (v, w = 480) => { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * 9 / 16); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8); };

// Se placer à t et rester en pause (YouTube relance la lecture après un saut).
export const seek = (v, t, settle = 400) => new Promise(res => {
  v.pause();
  const done = () => { v.removeEventListener('seeked', done); v.pause(); setTimeout(res, settle); };
  v.addEventListener('seeked', done); v.currentTime = Math.max(0, t); setTimeout(res, 8000);
});
