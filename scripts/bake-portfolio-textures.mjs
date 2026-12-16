// Deterministic texture baker for AboutWall02 and LanyardShowcase03.
// Preserves original images in public/work/about/ and public/hero-lanyard/.
// Outputs baked images to public/work/about/performance/ and public/work/performance/.
// Usage: node scripts/bake-portfolio-textures.mjs

import { mkdir, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const aboutSrcDir = join(root, 'public', 'work', 'about');
const aboutOutDir = join(aboutSrcDir, 'performance');
const cardSrc = join(root, 'public', 'hero-lanyard', 'card-bg.jpg');
const cardOutDir = join(root, 'public', 'work', 'performance');
const cardOut = join(cardOutDir, 'card-bg-grained.jpg');

// Deterministic PRNG (Mulberry32) so repeated runs produce byte-identical grain.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function createGrainTile(size, alphaScale, seed) {
  const rand = mulberry32(seed);
  const channels = 4;
  const buf = Buffer.alloc(size * size * channels);
  for (let i = 0; i < size * size; i++) {
    const v = Math.round(rand() * 255);
    const off = i * channels;
    buf[off] = v;
    buf[off + 1] = v;
    buf[off + 2] = v;
    buf[off + 3] = Math.round(255 * alphaScale);
  }
  return sharp(buf, { raw: { width: size, height: size, channels } }).png().toBuffer();
}

// W3C Compositing & Blending Level 1 `color` blend: SetLum(Cs, Lum(Cb)), alpha-blended at 0.55
function lum(r, g, b) {
  return 0.3 * r + 0.59 * g + 0.11 * b;
}
function clipColor(r, g, b) {
  const l = lum(r, g, b);
  const n = Math.min(r, g, b);
  const x = Math.max(r, g, b);
  if (n < 0) {
    r = l + ((r - l) * l) / (l - n);
    g = l + ((g - l) * l) / (l - n);
    b = l + ((b - l) * l) / (l - n);
  }
  if (x > 1) {
    r = l + ((r - l) * (1 - l)) / (x - l);
    g = l + ((g - l) * (1 - l)) / (x - l);
    b = l + ((b - l) * (1 - l)) / (x - l);
  }
  return [r, g, b];
}
function setLum(r, g, b, l) {
  const d = l - lum(r, g, b);
  return clipColor(r + d, g + d, b + d);
}
function applyColorBlend(baseRaw, gradRaw, len, alpha) {
  const out = Buffer.allocUnsafe(len);
  for (let i = 0; i < len; i += 3) {
    const br = baseRaw[i] / 255;
    const bg = baseRaw[i + 1] / 255;
    const bb = baseRaw[i + 2] / 255;
    const sr = gradRaw[i] / 255;
    const sg = gradRaw[i + 1] / 255;
    const sb = gradRaw[i + 2] / 255;
    const [cr, cg, cb] = setLum(sr, sg, sb, lum(br, bg, bb));
    out[i] = Math.round(((1 - alpha) * br + alpha * cr) * 255);
    out[i + 1] = Math.round(((1 - alpha) * bg + alpha * cg) * 255);
    out[i + 2] = Math.round(((1 - alpha) * bb + alpha * cb) * 255);
  }
  return out;
}

function createGradeSvg(w, h) {
  // CSS linear-gradient(185deg, #0b6f86 0%, #1d4d5c 38%, #c9561c 72%, #ff6a1a 100%)
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <defs>
        <linearGradient id="g" x1="54%" y1="0%" x2="46%" y2="100%">
          <stop offset="0%" stop-color="#0b6f86"/>
          <stop offset="38%" stop-color="#1d4d5c"/>
          <stop offset="72%" stop-color="#c9561c"/>
          <stop offset="100%" stop-color="#ff6a1a"/>
        </linearGradient>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#g)"/>
    </svg>`,
  );
}

function createVignetteSvg(w, h) {
  // Approximates radial-gradient(120% 90% at 50% 45%, transparent 50%, rgba(0,0,0,.7) 100%)
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <defs>
        <radialGradient id="v" cx="50%" cy="45%" rx="60%" ry="45%">
          <stop offset="50%" stop-color="#000000" stop-opacity="0"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0.7"/>
        </radialGradient>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#v)"/>
    </svg>`,
  );
}

await mkdir(aboutOutDir, { recursive: true });
await mkdir(cardOutDir, { recursive: true });

const aboutGrain = await createGrainTile(160, 0.35, 1337);
const cardGrain = await createGrainTile(160, 0.22, 4242);

const files = (await readdir(aboutSrcDir)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
for (const file of files) {
  const srcPath = join(aboutSrcDir, file);
  const outPath = join(aboutOutDir, file);
  const meta = await sharp(srcPath).metadata();
  const w = meta.width || 1200;
  const h = meta.height || 800;

  const contrast = 1.22;
  const bias = -(128 * contrast - 128);

  const { data: baseRaw, info } = await sharp(srcPath)
    .modulate({ brightness: 0.9, saturation: 1.2 })
    .linear(contrast, bias)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const gradRaw = await sharp(createGradeSvg(info.width, info.height))
    .removeAlpha()
    .raw()
    .toBuffer();

  const gradedRaw = applyColorBlend(baseRaw, gradRaw, baseRaw.length, 0.55);
  const vigBuf = await sharp(createVignetteSvg(info.width, info.height)).png().toBuffer();

  await sharp(gradedRaw, { raw: { width: info.width, height: info.height, channels: 3 } })
    .composite([
      { input: vigBuf, blend: 'overlay' },
      { input: aboutGrain, blend: 'overlay', tile: true },
    ])
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(outPath);
}

await sharp(cardSrc)
  .composite([{ input: cardGrain, blend: 'overlay', tile: true }])
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile(cardOut);

console.log(`Baked ${files.length} about-wall images -> ${aboutOutDir}`);
console.log(`Baked card-bg -> ${cardOut}`);
