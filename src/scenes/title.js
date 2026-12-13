// Titulní obrazovka: logo, portrét, gratulace a Povšík, který běží levelem a sám
// přeskakuje díry, bloky a kužely (autopilot v src/entities/runner.js).
import { HILLS_FACTOR, FAR_FACTOR, NEAR_FACTOR, drawChimneyGlow } from '../art/backdrops.js';
import { TileMap } from '../engine/physics.js';
import { Particles } from '../engine/particles.js';
import { Hero } from '../entities/hero.js';
import { Autopilot } from '../entities/runner.js';
import { AnimatedTiles } from '../entities/tile-props.js';
import { TEXTS } from '../texts.js';

const CAM_SPEED = 22; // px/s – jak rychle ubíhá město
const CAM_START = 900; // px – odkud v levelu titulka začíná
const CAM_Y = 2; // mapa je o 2 px vyšší než obrazovka: spodní řádek země se nevejde

export class TitleScene {
  constructor(game) {
    this.game = game;
    this.t = 0;
    this.cam = CAM_START;
    this.camX = CAM_START;
    const { parsed, gfx } = game.levelData();
    this.gfx = gfx;
    this.map = new TileMap(parsed);
    this.tiles = new AnimatedTiles(parsed);
    this.particles = new Particles();
    this.pilot = new Autopilot(this.map, parsed.decor.filter((d) => d.kind === 'cone'));
    this.hero = new Hero(0, 0);
    this.hero.control = false;
    // svět pro postavu: na titulce se nic nesbírá a nic nezní, bedny a pneumatiky jen poskočí
    this.world = {
      map: this.map,
      platforms: [],
      particles: this.particles,
      input: game.input,
      audio: { sfx() {} },
      bumpTile: (tx, ty) => {
        const crate = this.tiles.crateAt(tx, ty);
        if (crate) this.tiles.bump(crate);
      },
      bounceTires: (tx, ty) => this.tiles.squashTires(tx, ty),
    };
    this.resetHero();
    game.input.controlsEnabled = false;
    game.input.uiZones = [];
    game.audio.playSong('title');
  }

  /** Povšík přiběhne zleva zpoza okraje obrazovky. */
  resetHero() {
    this.pilot.place(this.hero, this.camX - 40);
  }

  update(dt) {
    this.t += dt;
    const W = this.game.renderer.viewW;
    this.cam += dt * CAM_SPEED;
    const camX = this.cam % Math.max(1, this.map.width - W);
    const wrapped = camX < this.camX;
    this.camX = camX;

    const hero = this.hero;
    hero.px = hero.x;
    hero.py = hero.y;
    this.pilot.steer(hero);
    hero.update(this.world, dt);
    const gone = hero.x - camX > W + 40 || hero.y > this.map.height || hero.x + hero.w >= this.map.width - 4;
    if (wrapped || gone) this.resetHero();
    this.tiles.update(dt);
    this.particles.update(dt);

    const input = this.game.input;
    if (input.pressed('mute')) this.game.toggleMute();
    if (this.t > 0.4 && input.confirmed()) {
      this.game.audio.sfx('click');
      this.game.startLevel();
    }
  }

  render(alpha) {
    const r = this.game.renderer;
    const W = r.viewW, H = r.viewH;
    const a = this.game.assets;
    const b = this.gfx.backdrop;
    const cam = this.camX;
    r.image(b.skyDay, 0, 0);
    r.tiled(b.hills, cam * HILLS_FACTOR, 0);
    r.layer(b.far, cam * FAR_FACTOR, 0);
    r.layer(b.near, cam * NEAR_FACTOR, 0);
    drawChimneyGlow(r, b, cam, 0, this.t);
    r.layer(this.gfx.tiles, cam, -CAM_Y);
    r.camX = cam;
    r.camY = CAM_Y;
    this.tiles.draw(r, a, this.t);
    r.rect(0, 0, W, H, '#0d0b10', 0.3);
    r.rect(0, 0, W, 112, '#0d0b10', 0.25);
    // Povšík běží a skáče přes překážky (za logem a portrétem, ale přes ztmavení)
    this.hero.draw(r, alpha, a);
    this.particles.draw(r, alpha);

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
    // výzva a věnování
    const touch = this.game.input.touchMode;
    if (Math.floor(this.t * 2) % 2 === 0) {
      r.text(touch ? TEXTS.tapToStartTouch : TEXTS.tapToStart, W / 2, 228, '#ffffff', { align: 'center' });
    }
    r.text(TEXTS.gift, W / 2, H - 22, '#ffd547', { align: 'center' });
  }
}
