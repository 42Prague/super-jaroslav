// Testy levelů: mapy jdou načíst a hotové levely splňují pravidla hry.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import LEVEL from '../src/levels/level.js';
import { parseLevel, checkLevel, LevelError, LEVEL_ROWS } from '../src/levels/parse.js';
import { COINS_PER_LEVEL } from '../src/config.js';

test('level je v pořádku (42 penízků, start, cíl, dav)', () => {
  assert.deepEqual(checkLevel(LEVEL, COINS_PER_LEVEL), []);
});

test('level má úseky v pořadí Praha → D10 → Boleslav → Škoda → KOVO', () => {
  const p = parseLevel(LEVEL);
  assert.deepEqual(p.sections.map((s) => s.backdrop), ['praha', 'd10', 'mb', 'skoda', 'kovo']);
  assert.equal(p.rows, LEVEL_ROWS);
  assert.ok(p.spawns.filter((s) => s.type === 'car').length >= 8);
});

test('level má údaje pro kartu před hrou a citát s datem pro finále', () => {
  for (const key of ['id', 'year', 'place', 'tagline']) assert.ok(LEVEL[key], key);
  assert.ok(LEVEL.speech.text && LEVEL.speech.date);
});

test('nápis od studentů je vyrytý na startu i v cíli', () => {
  const p = parseLevel(LEVEL);
  assert.equal(p.groundTexts.length, 2);
  assert.equal(p.groundTexts[0].text, p.groundTexts[1].text);
  const last = p.sections[p.sections.length - 1];
  assert.ok(p.groundTexts[1].col >= last.col0, 'druhý nápis je v posledním úseku');
});

const tiny = (rows) => ({ id: 'test', sections: [{ name: 'a', theme: 'park', backdrop: 'praha', rows }] });
const blank = () => Array.from({ length: LEVEL_ROWS }, () => '....');

test('neznámý znak v mapě = srozumitelná chyba', () => {
  const rows = blank();
  rows[3] = '..Q.';
  assert.throws(() => parseLevel(tiny(rows)), (e) => e instanceof LevelError && /neznámý znak „Q“/.test(e.message));
});

test('řádek jiné délky = srozumitelná chyba', () => {
  const rows = blank();
  rows[5] = '.....';
  assert.throws(() => parseLevel(tiny(rows)), /řádek 5/);
});

test('penízky v bednách se počítají do 42', () => {
  const rows = blank();
  rows[10] = '$o..';
  assert.equal(parseLevel(tiny(rows)).coinTotal, 2);
});
