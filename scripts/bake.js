/**
 * By Mist Undone — pre-baked "ink on paper" portraits
 * The CSS version stacks a filter and several blend modes on every portrait, which Firefox redraws
 * whenever anything on screen changes. Here the same look is computed once per image on a canvas
 * (same maths as the CSS: greyscale → brightness 1.3 → contrast 1.3 → multiply onto the paper
 * gradient → paper fibre multiplied at 40%), and the card shows the plain result.
 */
const SIZE = 384;                         // baked portraits are 384 × 384 (cards show them at ~100–250 px)
const cache = new Map();                  // key -> object URL, or null if the image can't be baked
const pending = new Map();                // key -> Promise
let texture = null;

const keyOf = (src, ratio) => `${src}|${ratio.toFixed(2)}`;

/** Baked URL for this image if it is ready, else undefined (not tried) or null (can't bake). */
export function bakedFor(src, ratio) {
  return cache.get(keyOf(src, ratio));
}

/** Bake in the background; resolves true when a new baked image became available. */
export function requestBake(src, ratio, textureUrl) {
  const key = keyOf(src, ratio);
  if (cache.has(key)) return Promise.resolve(false);
  if (pending.has(key)) return pending.get(key);
  const p = bake(src, ratio, textureUrl)
    .then(url => { cache.set(key, url); return true; })
    .catch(err => { console.warn("by-mist-undone-landing | couldn't pre-bake portrait, using the live finish", src, err); cache.set(key, null); return false; })
    .finally(() => pending.delete(key));
  pending.set(key, p);
  return p;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image failed to load"));
    img.src = src;
  });
}

async function bake(src, ratio, textureUrl) {
  const [img, tex] = await Promise.all([loadImage(src), texture ??= loadImage(textureUrl)]);
  const S = SIZE;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d", { willReadFrequently: true });

  // 1. paper: radial-gradient(ellipse at 45% 40%, #f5e2a8, #e6c983 70%, #d4b06a 100%)
  const cx = S * .45, cy = S * .40;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(S - cx, S - cy));
  g.addColorStop(0, "#f5e2a8"); g.addColorStop(.7, "#e6c983"); g.addColorStop(1, "#d4b06a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  const paper = ctx.getImageData(0, 0, S, S);

  // 2. the art, cropped square from the centre (object-fit: cover)
  ctx.clearRect(0, 0, S, S);
  const w = img.naturalWidth, h = img.naturalHeight, side = Math.min(w, h);
  ctx.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, S, S);
  const art = ctx.getImageData(0, 0, S, S);          // throws if the image is from another site

  // 3. paper fibre, tiled like background-size: (card width × .9) relative to the portrait
  ctx.clearRect(0, 0, S, S);
  const tileW = S * ratio, k = tileW / tex.naturalWidth;
  const pat = ctx.createPattern(tex, "repeat");
  pat.setTransform?.(new DOMMatrix().scale(k, k));
  ctx.fillStyle = pat; ctx.fillRect(0, 0, S, S);
  const fibre = ctx.getImageData(0, 0, S, S);

  const P = paper.data, A = art.data, F = fibre.data, out = ctx.createImageData(S, S), O = out.data;
  const tone = v => Math.min(1, Math.max(0, (Math.min(1, v * 1.3) - .5) * 1.3 + .5));   // brightness 1.3, contrast 1.3
  for (let i = 0; i < O.length; i += 4) {
    const a = A[i + 3] / 255;
    const lum = tone((A[i] * .2126 + A[i + 1] * .7152 + A[i + 2] * .0722) / 255);       // grayscale(1)
    const ink = 1 - a + a * lum;                                                        // multiply, respecting transparency
    for (let ch = 0; ch < 3; ch++) {
      const base = P[i + ch] * ink;
      const fib = F[i + 3] ? F[i + ch] / 255 : 1;
      O[i + ch] = base * (.6 + .4 * fib);                                               // multiply at 40%
    }
    O[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  const blob = await new Promise(r => c.toBlob(r, "image/webp", .9));
  if (!blob) throw new Error("canvas export failed");
  return URL.createObjectURL(blob);
}
