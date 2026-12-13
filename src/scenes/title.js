// Titulní obrazovka: logo, portrét Povšíka a pomalu ubíhající Mladá Boleslav.
import { HILLS_FACTOR, FAR_FACTOR, NEAR_FACTOR, drawChimneyGlow } from '../art/backdrops.js';
import { HERO_H } from '../art/hero.js';
import { TEXTS } from '../texts.js';

export class TitleScene {
  constructor(game) {
    this.game = game;
    this.t = 0;
    this.cam = 900;
    this.heroX = -40;
    const { gfx } = game.levelData();
    this.gfx = gfx;
    game.input.controlsEnabled = false;
    game.input.uiZones = [];
    game.audio.playSong('title');
  }

  update(dt) {
    this.t += dt;
    this.cam += dt * 22;
    this.heroX += dt * 70;
    if (this.heroX > this.game.renderer.viewW + 40) this.heroX = -60;
    const input = this.game.input;
    if (input.pressed('mute')) this.game.toggleMute();
    if (this.t > 0.4 && input.confirmed()) {
      this.game.audio.sfx('click');
      this.game.startLevel();
    }
  }

  render() {
    const r = this.game.renderer;
    const W = r.viewW, H = r.viewH;
    const b = this.gfx.backdrop;
    const maxCam = this.gfx.tiles.width - W;
    const cam = this.cam % Math.max(1, maxCam);
    r.image(b.skyDay, 0, 0);
    r.tiled(b.hills, cam * HILLS_FACTOR, 0);
    r.layer(b.far, cam * FAR_FACTOR, 0);
    r.layer(b.near, cam * NEAR_FACTOR, 0);
    drawChimneyGlow(r, b, cam, 0, this.t);
    r.layer(this.gfx.tiles, cam, -2);
    r.rect(0, 0, W, H, '#0d0b10', 0.3);
    r.rect(0, 0, W, 116, '#0d0b10', 0.25);

    const a = this.game.assets;
    // logo: SUPER nad začátkem jména
    const bob = Math.round(Math.sin(this.t * 2) * 2);
    const name = a.logo.name;
    const nx = Math.round(W / 2 - name.width / 2), ny = 38 + bob;
    r.image(a.logo.super, nx + 6, 8 + bob);
    r.image(name, nx, ny);
    // odlesk přes logo (jen přes písmena)
    const sweep = ((this.t * 0.45) % 1.8) - 0.2;
    if (sweep > 0 && sweep < 1) {
      const bandX = Math.round(sweep * name.width);
      const { ctx } = r;
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.snap(nx + bandX), 0, 14, r.viewH);
      ctx.clip();
      r.image(a.logoShine, nx, ny, { alpha: 0.45 });
      ctx.restore();
    }
    r.text(TEXTS.credit, W / 2, 94, '#ffffff', { align: 'center' });
    // portrét v rámu
    const p = a.portrait;
    const px = Math.round(W / 2 - p.width / 2), py = 116;
    r.rect(px - 4, py - 4, p.width + 8, p.height + 8, '#ffd547');
    r.rect(px - 2, py - 2, p.width + 4, p.height + 4, '#1c1630');
    r.image(p, px, py);
    // Povšík běží po spodku obrazovky
    const frames = a.hero.run;
    r.image(frames[Math.floor(this.t * 12) % frames.length], this.heroX, 222 - HERO_H);
    // výzva a věnování
    const touch = this.game.input.touchMode;
    if (Math.floor(this.t * 2) % 2 === 0) {
      r.text(touch ? TEXTS.tapToStartTouch : TEXTS.tapToStart, W / 2, 228, '#ffffff', { align: 'center' });
    }
    r.text(TEXTS.gift, W / 2, H - 22, '#ffd547', { align: 'center' });
  }
}
