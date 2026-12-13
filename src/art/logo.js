// Logo SUPER JAROSLAV (bez prohlížeče – dá se vyrenderovat i v Node náhledu).
import { PixelBuffer } from '../engine/pixels.js';
import { drawText, textWidth, FONT } from '../engine/font.js';
import { drawGear } from './items.js';
import { KOVO_BLUE } from './palette.js';

export const LOGO_NAME = 'JAROSLAV';
const GEAR_LETTER = LOGO_NAME.indexOf('O'); // tohle „O“ nahradí ozubené kolo s 42
const NAME_SCALE = 6;

/** Ořízne prázdné řádky nahoře (místo pro háčky, když je text nemá). */
function trimTop(buf) {
  let top = 0;
  while (top < buf.h - 1 && ![...Array(buf.w).keys()].some((x) => buf.alpha(x, top))) top++;
  const out = new PixelBuffer(buf.w, buf.h - top);
  out.blit(buf, 0, -top);
  return out;
}

/** Logo: kovová písmena, „O“ ve jméně je modré ozubené kolo (znak KOVO) s „42“. */
export function buildLogo() {
  const metal = (rows, bottom) => (y, h) => {
    const t = y / (h - 1);
    for (let i = 1; i < rows.length; i++) if (t <= rows[i][0]) return rows[i - 1][1];
    return bottom;
  };
  const big = (text, scale, colorAt, outline) => {
    const w = textWidth(text) + 1, h = 11;
    const mask = new PixelBuffer(w, h);
    drawText(mask, text, 0, 0, '#ffffff');
    const out = new PixelBuffer(w * scale + 6, h * scale + 6);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!mask.alpha(x, y)) continue;
      for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) {
        const py = y * scale + sy;
        out.set(x * scale + sx + 3, py + 3, colorAt(py, h * scale));
      }
    }
    // stín a obrys
    const res = new PixelBuffer(out.w, out.h);
    for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) if (out.alpha(x, y)) res.set(x + 2, y + 2, '#2a1a10');
    res.blit(out);
    res.outline(outline);
    return res;
  };
  const gold = metal([[0, '#fff6c0'], [0.3, '#ffd84a'], [0.55, '#f0a020'], [0.8, '#c06a10'], [1, '#8a4a10']], '#8a4a10');
  const chrome = metal([[0, '#ffffff'], [0.35, '#dfe8f2'], [0.5, '#8ea4bc'], [0.75, '#c8d6e4'], [1, '#6a7e96']], '#6a7e96');
  const superTxt = big('SUPER', 3, chrome, '#1a1220');
  const name = big(LOGO_NAME, NAME_SCALE, gold, '#1a1220');

  // ozubené kolo místo „O“: vymazat písmeno i se stínem (posun 2 px) a obrysem, pak nakreslit kolo
  const S = NAME_SCALE;
  const ox = 3 + (textWidth(LOGO_NAME.slice(0, GEAR_LETTER)) + FONT.spacing) * S, oy = 3 + FONT.top * S;
  const gw = 5 * S, gh = 7 * S;
  for (let y = oy - 2; y < oy + gh + 3; y++) for (let x = ox - 2; x < ox + gw + 3; x++) name.clear(x, y);
  const cx = ox + gw / 2 - 0.5, cy = oy + gh / 2 - 0.5;
  drawGear(name, cx, cy, {
    teeth: 10, rOuter: 21, rRoot: 17.5, rHole: 0,
    colors: { light: KOVO_BLUE.light, mid: KOVO_BLUE.mid, dark: KOVO_BLUE.main, outline: '#1a1220' },
  });
  // tmavý střed s „42“
  for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) {
    const d = Math.hypot(x, y);
    if (d <= 13.4) name.set(Math.round(cx + x), Math.round(cy + y), d > 12.2 ? KOVO_BLUE.dark : '#0c1040');
  }
  const tiny = new PixelBuffer(12, 10);
  drawText(tiny, '42', 0, 0, '#ffffff');
  for (let y = 3; y < 10; y++) for (let x = 0; x < 12; x++) {
    if (tiny.alpha(x, y)) name.fillRect(Math.round(cx - 11 + x * 2), Math.round(cy - 7 + (y - 3) * 2), 2, 2, y < 6 ? '#ffffff' : '#ffe9a8');
  }
  return { super: trimTop(superTxt), name: trimTop(name) };
}
