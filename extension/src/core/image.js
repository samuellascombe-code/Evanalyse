// Outils d'image purs. Une image = { width, height, data } au format RGBA d'ImageData.

export const scaleRect = (r, width) => {
  const k = width / 1920;
  return { x: Math.round(r.x * k), y: Math.round(r.y * k), w: Math.round(r.w * k), h: Math.round(r.h * k) };
};

export function crop(img, r) {
  const out = new Uint8ClampedArray(r.w * r.h * 4);
  for (let y = 0; y < r.h; y++) {
    const s = ((r.y + y) * img.width + r.x) * 4;
    out.set(img.data.subarray(s, s + r.w * 4), y * r.w * 4);
  }
  return { width: r.w, height: r.h, data: out };
}

export function toGray(img) {
  const g = new Uint8Array(img.width * img.height);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (img.data[i] * 299 + img.data[i + 1] * 587 + img.data[i + 2] * 114) / 1000;
  return g;
}

export const binarize = (gray, threshold = 128) => Uint8Array.from(gray, v => (v >= threshold ? 1 : 0));

export function colorCount(img, r, pred) {
  let n = 0;
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
    const i = (y * img.width + x) * 4;
    if (pred(img.data[i], img.data[i + 1], img.data[i + 2])) n++;
  }
  return n;
}
