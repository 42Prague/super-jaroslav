// Titulní obrazovka: Povšík na autopilota přeskakuje díry, bloky a kužely.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import LEVEL from '../src/levels/level.js';
import { parseLevel } from '../src/levels/parse.js';
import { TileMap } from '../src/engine/physics.js';
import { Hero } from '../src/entities/hero.js';
import { Autopilot } from '../src/entities/runner.js';
import { CONE_W, CONE_H } from '../src/art/props.js';
import { TILE } from '../src/config.js';

const parsed = parseLevel(LEVEL);
const map = new TileMap(parsed);
const cones = parsed.decor.filter((d) => d.kind === 'cone');
const world = {
  map,
  platforms: [],
  particles: { dust() {}, puff() {}, add() {} },
  audio: { sfx() {} },
  bumpTile() {},
  bounceTires() {},
};

/** Proběhne úsek od x po dobu `seconds`. Vrací, kam doběhl. */
function run(x, seconds) {
  const hero = new Hero(0, 0);
  hero.control = false;
  const pilot = new Autopilot(map, cones);
  pilot.place(hero, x);
  for (let i = 0; i < seconds * 60 && hero.x + hero.w < map.width - TILE; i++) {
    pilot.steer(hero);
    hero.update(world, 1 / 60);
    assert.ok(hero.bottom <= map.height - 2 * TILE, `spadl do díry u x=${Math.round(hero.x)} (start ${x})`);
    for (const c of cones) {
      const x0 = c.x + (TILE - CONE_W) / 2, x1 = x0 + CONE_W;
      if (hero.x < x1 && hero.x + hero.w > x0) assert.ok(hero.bottom <= c.y + TILE - CONE_H + 2, `proběhl kuželem u x=${c.x} (start ${x})`);
    }
  }
  return hero.x;
}

test('autopilot proběhne celý level od startu až do cíle', () => {
  const end = run(parsed.start.x, 120);
  assert.ok(end > map.width - 3 * TILE, `doběhl jen na x=${Math.round(end)}`);
});

test('autopilot nespadne, ať ho titulka vypustí kdekoli', () => {
  for (let x = 0; x < map.width - 200; x += 23) run(x, 5);
});
