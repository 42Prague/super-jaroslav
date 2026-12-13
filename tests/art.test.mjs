// Testy grafiky a textů: sprity mají správné rozměry, písmo umí všechny znaky.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildHero, HERO_W, HERO_H, POSES } from '../src/art/hero.js';
import { buildCar, CAR_KEYS } from '../src/art/cars.js';
import { PORTRAIT } from '../src/art/portrait.js';
import { buildPeople, buildHelpers } from '../src/art/people.js';
import { JACKET } from '../src/art/palette.js';
import { parseColor } from '../src/engine/pixels.js';
import { hasGlyph, HANZI, wrapLines, textWidth } from '../src/engine/font.js';
import { TEXTS } from '../src/texts.js';
import LEVEL from '../src/levels/level.js';
import { CAR_TYPES } from '../src/art/cars.js';

test('všechny snímky Povšíka mají stejnou velikost', () => {
  const hero = buildHero(2026);
  for (const [name, frames] of Object.entries(hero)) {
    assert.equal(frames.length, POSES[name].length, name);
    for (const f of frames) assert.deepEqual([f.w, f.h], [HERO_W, HERO_H], name);
  }
});

test('Povšík na zemi stojí botami na spodním řádku', () => {
  const hero = buildHero(2026);
  const f = hero.idle[0];
  let lowest = -1;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.alpha(x, y)) lowest = y;
  assert.equal(lowest, HERO_H - 1);
});

test('portrét: všechny řádky stejně dlouhé a všechny znaky mají barvu', () => {
  const w = PORTRAIT.rows[0].length;
  for (const r of PORTRAIT.rows) {
    assert.equal(r.length, w);
    for (const ch of r) assert.ok(ch === '.' || PORTRAIT.palette[ch], `znak ${ch}`);
  }
});

test('auta mají snímky pro oba směry a vrak', () => {
  for (const k of CAR_KEYS) {
    const c = buildCar(k);
    assert.equal(c.right.drive.length, 4);
    assert.equal(c.left.drive.length, 4);
    for (const set of [c.right, c.left]) assert.deepEqual([set.wreck.w, set.wreck.h], [c.w, c.h], k);
  }
});

test('Povšík má modrou bundu', () => {
  const f = buildHero(2026).idle[0];
  const blue = parseColor(JACKET.main);
  let n = 0;
  for (let i = 0; i < f.data.length; i += 4) if (f.data[i] === blue[0] && f.data[i + 1] === blue[1] && f.data[i + 2] === blue[2]) n++;
  assert.ok(n > 40, `modrých pixelů bundy: ${n}`);
});

test('kolegové ze Solidarity mají modrou bundu a všechny pózy', () => {
  const blue = parseColor(JACKET.main);
  for (const p of buildHelpers()) {
    for (const pose of ['cheer', 'run0', 'run1']) assert.ok(p[pose], pose);
    const d = p.run0.data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] === blue[0] && d[i + 1] === blue[1] && d[i + 2] === blue[2]) n++;
    assert.ok(n > 20);
  }
});

test('lidé v davu mají všechny pózy', () => {
  for (const p of buildPeople()) for (const pose of ['idle', 'idle2', 'cheer', 'cheer2', 'wave', 'run0', 'run1']) assert.ok(p[pose], pose);
});

test('písmo umí všechny znaky z textů hry', () => {
  const ground = LEVEL.sections.map((s) => s.groundText?.text || '');
  const strings = [...Object.values(TEXTS), LEVEL.year, LEVEL.place, LEVEL.tagline, `„${LEVEL.speech.text}“`, LEVEL.speech.date, ...ground];
  for (const s of strings) for (const ch of s.toUpperCase()) assert.ok(hasGlyph(ch), `chybí znak „${ch}“ v „${s}“`);
  for (const t of Object.values(CAR_TYPES)) for (const ch of t.label) assert.ok(hasGlyph(ch, HANZI), `HANZI: chybí znak ${ch} (auto ${t.label})`);
});

test('zalamování po slovech: žádný řádek není širší, nic se neztratí', () => {
  const text = LEVEL.speech.text.toUpperCase();
  const lines = wrapLines(text, 200);
  assert.ok(lines.length > 1);
  for (const l of lines) assert.ok(textWidth(l) <= 200, l);
  assert.equal(lines.join(' '), text);
});

test('snímky Povšíka mají kolem sebe místo na obrys (nic se neořízne)', () => {
  // na levém, pravém a horním kraji smí být jen obrys (dole stojí boty na zemi)
  const outline = parseColor('#2a1a14');
  for (const [name, frames] of Object.entries(buildHero(2026))) {
    for (const f of frames) for (let y = 0; y < f.h - 1; y++) for (let x = 0; x < f.w; x++) {
      if ((x > 0 && x < f.w - 1 && y > 0) || !f.alpha(x, y)) continue;
      const c = f.get(x, y);
      assert.ok(c[0] === outline[0] && c[1] === outline[1] && c[2] === outline[2], `${name}: bez obrysu na kraji ${x},${y}`);
    }
  }
});
