// Karta před hrou: rok na tachometru, název a jedna věta. Mezitím se připraví grafika levelu.
// Karta zůstane INTRO_TIME sekund (ať si to každý stihne přečíst), mezerník nebo ťuknutí ji zkrátí.
import { INTRO_TIME } from '../config.js';
import { TEXTS } from '../texts.js';
import { textWidth } from '../engine/font.js';

/** Počítadlo jako tachometr: číslice se z nul dotočí na rok. */
class Odometer {
  constructor(from, to) {
    this.pos = [...from].map(Number);
    this.target = [...to].map(Number);
  }

  update(dt) {
    this.pos = this.pos.map((p, i) => p + (this.target[i] - p) * Math.min(1, dt * 4));
  }

  draw(r, cx, y) {
    const cw = 14, ch = 20, n = this.pos.length;
    const x0 = Math.round(cx - ((cw + 2) * n) / 2);
    r.rect(x0 - 4, y - 4, (cw + 2) * n + 6, ch + 8, '#c8ced6');
    r.rect(x0 - 2, y - 2, (cw + 2) * n + 2, ch + 4, '#14101c');
    const digit = (v) => String(((v % 10) + 10) % 10);
    const { ctx } = r;
    this.pos.forEach((p, i) => {
      const x = x0 + i * (cw + 2);
      r.rect(x, y, cw, ch, i % 2 ? '#2a2238' : '#241d30');
      const base = Math.floor(p), frac = p - base;
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.snap(x), r.snap(y), cw, ch);
      ctx.clip();
      r.text(digit(base), x + cw / 2, y + 1 - frac * ch, '#ffffff', { align: 'center', outline: null });
      r.text(digit(base + 1), x + cw / 2, y + 1 + (1 - frac) * ch, '#ffffff', { align: 'center', outline: null });
      ctx.restore();
    });
    r.rect(x0 - 2, y + ch / 2, (cw + 2) * n + 2, 1, '#00000055');
  }
}

/** Dlouhou větu zalomí na dva řádky (u čárky, jinak u mezery nejblíž středu). */
function wrap(text, maxW) {
  if (textWidth(text) <= maxW) return text;
  const comma = text.indexOf(', ');
  if (comma > 0) return `${text.slice(0, comma + 1)}\n${text.slice(comma + 2)}`;
  const mid = text.length / 2;
  let best = -1;
  for (let i = 0; i < text.length; i++) if (text[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? text : `${text.slice(0, best)}\n${text.slice(best + 1)}`;
}

export class IntroScene {
  constructor(game) {
    this.game = game;
    this.level = game.level;
    this.t = 0;
    this.odo = new Odometer('0'.repeat(this.level.year.length), this.level.year);
    this.ready = false;
    game.input.controlsEnabled = false;
    game.input.uiZones = [];
  }

  update(dt) {
    this.t += dt;
    if (!this.ready && this.t > 0.05) {
      this.game.levelData(); // postaví grafiku (jen poprvé)
      this.ready = true;
    }
    this.odo.update(dt);
    const skip = this.t > 0.5 && this.game.input.confirmed();
    if (this.ready && (this.t > INTRO_TIME || skip || this.game.params.fast)) this.game.playLevel();
  }

  render() {
    const r = this.game.renderer;
    const W = r.viewW, H = r.viewH;
    const touch = this.game.input.touchMode;
    r.rect(0, 0, W, H, '#0d0b10');
    const k = Math.min(1, this.t / 0.4);
    this.odo.draw(r, W / 2, 60);
    r.text(this.level.place.toUpperCase(), W / 2, 102, '#ffd547', { align: 'center', scale: 2, alpha: k });
    r.text(wrap(this.level.tagline.toUpperCase(), W - 40), W / 2, 136, '#ffffff', { align: 'center', alpha: k });
    if (!touch) r.text(TEXTS.controlsDesktop, W / 2, H - 70, '#9a90b0', { align: 'center', alpha: k });
    // kolik ještě zbývá, než hra začne sama
    r.text(touch ? TEXTS.introSkipTouch : TEXTS.introSkip, W / 2, H - 44, '#cfc6b6', { align: 'center', alpha: k });
    const bw = 120, bx = Math.round(W / 2 - bw / 2), by = H - 22;
    r.rect(bx - 1, by - 1, bw + 2, 5, '#3a3248', k);
    r.rect(bx, by, Math.round(bw * Math.min(1, this.t / INTRO_TIME)), 3, '#ffd547', k);
  }
}
