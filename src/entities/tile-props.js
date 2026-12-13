// Dlaždice, které nejsou v předkreslené vrstvě levelu a kreslí se každý snímek zvlášť:
// bedny (blikají a po nárazu poskočí), pneumatiky (zmáčknou se) a montážní pásy (jedou).
// Používá je hra i titulní obrazovka.
import { TILE } from '../config.js';
import { TILE_CRATE, TILE_TIRES, TILE_CONVEYOR_R, TILE_CONVEYOR_L } from '../levels/legend.js';

const BUMP_TIME = 0.16;
const SQUASH_TIME = 0.18;

export class AnimatedTiles {
  constructor(parsed) {
    this.cols = parsed.cols;
    this.list = [];
    this.crates = new Map(); // index dlaždice → { content, used, bumpT }
    this.squash = new Map(); // index pneumatik → zbývající čas zmáčknutí
    parsed.grid.forEach((t, idx) => {
      if (t === TILE_CRATE || t === TILE_TIRES || t === TILE_CONVEYOR_R || t === TILE_CONVEYOR_L) {
        this.list.push({ idx, t, x: (idx % parsed.cols) * TILE, y: Math.floor(idx / parsed.cols) * TILE });
      }
    });
    for (const [idx, content] of parsed.crates) this.crates.set(idx, { content, used: false, bumpT: 0 });
  }

  /** Bedna na dlaždici (nebo undefined). */
  crateAt(tx, ty) {
    return this.crates.get(ty * this.cols + tx);
  }

  /** Bedna poskočí. Co z ní vypadne, řeší hra. */
  bump(crate) {
    crate.bumpT = BUMP_TIME;
  }

  squashTires(tx, ty) {
    this.squash.set(ty * this.cols + tx, SQUASH_TIME);
  }

  update(dt) {
    for (const c of this.crates.values()) if (c.bumpT > 0) c.bumpT -= dt;
    for (const [k, v] of this.squash) {
      if (v - dt <= 0) this.squash.delete(k);
      else this.squash.set(k, v - dt);
    }
  }

  draw(r, assets, t) {
    const x0 = r.camX - TILE, x1 = r.camX + r.viewW + TILE;
    for (const tile of this.list) {
      if (tile.x < x0 || tile.x > x1) continue;
      if (tile.t === TILE_CRATE) {
        const c = this.crates.get(tile.idx);
        const lift = c.bumpT > 0 ? Math.sin((c.bumpT / BUMP_TIME) * Math.PI) * 5 : 0;
        const img = c.used ? assets.crateUsed : assets.crate[Math.floor(t * 6) % assets.crate.length];
        r.sprite(img, tile.x, tile.y - lift);
      } else if (tile.t === TILE_TIRES) {
        r.sprite(assets.tires[this.squash.has(tile.idx) ? 1 : 0], tile.x, tile.y);
      } else {
        const n = assets.conveyor.length, f = Math.floor(t * 12) % n;
        r.sprite(assets.conveyor[tile.t === TILE_CONVEYOR_R ? f : n - 1 - f], tile.x, tile.y);
      }
    }
  }
}
