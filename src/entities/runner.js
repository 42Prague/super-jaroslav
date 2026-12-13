// Autopilot pro titulní obrazovku: Povšík sám běží doprava a přeskakuje díry, bloky
// a kužely. Řídí skutečnou postavu (Hero) přes autoDir/autoJump, takže fyzika i animace
// jsou stejné jako ve hře. Nezávislé na prohlížeči (testuje se v Node: tests/runner.test.mjs).
import { TILE, PHYS } from '../config.js';
import { moveAndCollide } from '../engine/physics.js';
import { CONE_W, CONE_H } from '../art/props.js';

const LOOK_AHEAD = 12; // px před špičkou, kde se na zemi hledá díra, zeď nebo kužel
const DOUBLE_JUMP_WAIT = 4; // snímků – dvojskok co nejpozději (nižší a přirozenější let)
const DT = 1 / 60;

export class Autopilot {
  /** cones = kužely z mapy ({ x, y } = levý horní roh dlaždice). */
  constructor(map, cones) {
    this.map = map;
    // kužel stojí uprostřed dlaždice, spodní hranou na zemi
    this.cones = cones.map((c) => ({ x0: c.x + (TILE - CONE_W) / 2, x1: c.x + (TILE + CONE_W) / 2, top: c.y + TILE - CONE_H }));
    this.groundY = 0; // výška země, ze které naposled vyskočil
  }

  /** Je ve sloupci dlaždic tx od řádku ty dolů nějaká zem? (ne = díra) */
  hasGround(tx, ty) {
    for (let y = ty; y < this.map.rows; y++) if (this.map.solid(tx, y) || this.map.oneWay(tx, y)) return true;
    return false;
  }

  hitsCone(b) {
    return this.cones.some((c) => b.x < c.x1 && b.x + b.w > c.x0 && b.y + b.h > c.top + 1);
  }

  /**
   * Postaví postavu na zem ve sloupci s hranou x (nebo v nejbližším dalším vpravo, když je tam díra
   * nebo kužel). Stojí na vrcholu sloupce pevných dlaždic, který vede až ke spodku mapy.
   */
  place(hero, x) {
    const map = this.map;
    for (let tx = Math.max(0, Math.floor(x / TILE)); tx < map.cols; tx++) {
      if (!map.solid(tx, map.rows - 1)) continue;
      if (this.cones.some((c) => c.x0 < (tx + 1) * TILE && c.x1 > tx * TILE)) continue;
      let ty = map.rows - 1;
      while (ty > 0 && map.solid(tx, ty - 1)) ty--;
      hero.x = tx * TILE + (TILE - hero.w) / 2;
      hero.y = ty * TILE - hero.h;
      hero.px = hero.x;
      hero.py = hero.y;
      hero.vx = PHYS.runSpeed; // přibíhá už rozběhnutý
      hero.vy = 0;
      hero.onGround = true;
      this.groundY = hero.bottom;
      return;
    }
  }

  /**
   * Dopadne let bezpečně (ne do díry a ne přes kužel)? Rychlá simulace stejné fyziky jako ve hře.
   * doubleJumpAt = za kolik snímků se odrazí ve vzduchu (-1 = vůbec).
   */
  landsSafely(hero, doubleJumpAt = -1) {
    const b = { x: hero.x, y: hero.y, w: hero.w, h: hero.h, vx: PHYS.runSpeed, vy: hero.vy };
    for (let i = 0; i < 180; i++) {
      if (i === doubleJumpAt) b.vy = -PHYS.doubleJumpVel;
      let g = PHYS.gravity;
      if (b.vy > 0) g *= PHYS.fallGravityMul;
      else if (Math.abs(b.vy) < PHYS.apexSpeed) g *= PHYS.apexGravityMul;
      b.vy = Math.min(b.vy + g * DT, PHYS.maxFall);
      b.vx = PHYS.runSpeed;
      const info = moveAndCollide(b, this.map, DT);
      if (this.hitsCone(b)) return false;
      if (info.down) return true;
      if (b.y > this.map.height) return false;
    }
    return false;
  }

  /** Jeden krok: nastaví postavě směr a případně skok (ve vzduchu = dvojskok). */
  steer(hero) {
    const map = this.map;
    hero.autoDir = 1;
    hero.autoJumpHeld = true; // vždy plný skok
    if (hero.onGround) {
      this.groundY = hero.bottom;
      const front = hero.x + hero.w;
      const tx = Math.floor((front + LOOK_AHEAD) / TILE);
      const feetRow = Math.round(hero.bottom / TILE); // řádek dlaždic pod nohama
      const gap = !this.hasGround(tx, feetRow);
      let wall = false;
      for (let ty = Math.floor(hero.y / TILE); ty < feetRow; ty++) if (map.solid(tx, ty)) wall = true;
      const cone = this.cones.some((c) => c.x1 > front && c.x0 < front + LOOK_AHEAD && Math.abs(c.top + CONE_H - hero.bottom) < 4);
      if (gap || wall || cone) hero.autoJump = true;
    } else if (hero.airJumps > 0 && hero.vy > -PHYS.apexSpeed && !this.landsSafely(hero)) {
      // takhle by dopadl špatně → dvojskok, ale až když by za chvíli už nepomohl
      // (nebo na úplně poslední chvíli, když nepomůže nic)
      const now = this.landsSafely(hero, 0);
      const later = this.landsSafely(hero, DOUBLE_JUMP_WAIT);
      const lastChance = hero.bottom > this.groundY - 4;
      if ((now && !later) || (!now && !later && lastChance)) hero.autoJump = true;
    }
  }
}
