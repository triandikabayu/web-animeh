// Generator loading.gif beranimasi (spinner berputar)
// Run: node scripts/make-loading-gif.mjs
import gifenc from "gifenc";
const { GIFEncoder, quantize, applyPalette } = gifenc;
import fs from "node:fs";

const W = 320;
const H = 180;
const N = 24; // frame
const DELAY = 40; // ms per frame

function frameSVG(angle) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">` +
      `<rect width="100%" height="100%" fill="#0a0a0f"/>` +
      `<g transform="rotate(${angle} 160 70)">` +
      `<circle cx="160" cy="70" r="26" fill="none" stroke="#33334d" stroke-width="6"/>` +
      `<path d="M 160 44 A 26 26 0 0 1 186 70" fill="none" stroke="#e63946" stroke-width="6" stroke-linecap="round"/>` +
      `</g>` +
      `<text x="160" y="130" fill="#e63946" font-size="16" text-anchor="middle" font-family="sans-serif" font-weight="bold">LOADING…</text>` +
      `</svg>`
  );
}

const gif = GIFEncoder();
for (let i = 0; i < N; i++) {
  const angle = (i / N) * 360;
  const png = await sharp2png(frameSVG(angle));
  const { data, width, height } = await rgba(png);
  const palette = quantize(data, 256);
  const index = applyPalette(data, palette);
  gif.writeFrame(index, width, height, { palette, delay: DELAY });
}
gif.finish();
fs.writeFileSync("public/loading.gif", gif.bytes());
console.log("public/loading.gif dibuat:", N, "frame,", fs.statSync("public/loading.gif").size, "bytes");

// --- helpers: SVG string → PNG buffer → RGBA raw ---
import sharp from "sharp";
async function sharp2png(svg) {
  return sharp(svg).png().toBuffer();
}
async function rgba(png) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}
