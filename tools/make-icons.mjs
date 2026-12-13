// Vygeneruje icon.png (ikona na plochu) a og.png (náhled při sdílení odkazu).
// Použití: node tools/make-icons.mjs
import { PixelBuffer, fromRows } from '../src/engine/pixels.js';
import { drawText, textWidth, textHeight } from '../src/engine/font.js';
import { TEXTS } from '../src/texts.js';
import { PORTRAIT } from '../src/art/portrait.js';
import { buildLogo } from '../src/art/logo.js';
import { buildSky, buildHills } from '../src/art/backdrops.js';
import { writePng } from './png.mjs';

const portrait = fromRows(PORTRAIT.rows, PORTRAIT.palette);

// Ikona 96×96 (uloží se 2× = 192×192)
const icon = new PixelBuffer(96, 96);
icon.fillRect(0, 0, 96, 96, '#ffd547');
icon.fillRect(3, 3, 90, 90, '#1c1630');
icon.fillRect(3, 60, 90, 33, '#2f5fb0');
icon.blit(portrait, Math.round(48 - portrait.w / 2), 96 - 3 - portrait.h);
writePng('icon.png', 96, 96, icon.data, 2);

// Náhled pro sdílení 600×315 (uloží se 2× = 1200×630)
const W = 600, H = 315;
const og = new PixelBuffer(W, H);
const sky = buildSky('day', W);
og.blit(sky, 0, 0);
const hills = buildHills(512);
og.blit(hills, 0, H - 270);
og.blit(hills, 512, H - 270);
const logo = buildLogo();
const nx = 300 - Math.round(logo.name.w / 2);
og.blit(logo.super, nx + 6, 34);
og.blit(logo.name, nx, 64);
og.fillRect(300 - portrait.w / 2 - 4, 132, portrait.w + 8, portrait.h + 8, '#ffd547');
og.fillRect(300 - portrait.w / 2 - 2, 134, portrait.w + 4, portrait.h + 4, '#1c1630');
og.blit(portrait, 300 - portrait.w / 2, 136);
// věnování pod portrétem: dvojnásobné světlé písmo s tmavým obrysem
const small = new PixelBuffer(textWidth(TEXTS.gift) + 1, textHeight(TEXTS.gift) + 1);
drawText(small, TEXTS.gift, 0, 0, '#ffd547');
const gift = new PixelBuffer(small.w * 2 + 4, small.h * 2 + 4);
for (let y = 0; y < small.h; y++) for (let x = 0; x < small.w; x++) if (small.alpha(x, y)) gift.fillRect(2 + x * 2, 2 + y * 2, 2, 2, '#ffd547');
gift.outline('#1a1220');
og.blit(gift, 300 - Math.round(gift.w / 2), 222);
writePng('og.png', W, H, og.data, 2);
console.log('icon.png, og.png');
