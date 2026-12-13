// Kontrola levelu: platná mapa, start, cíl, dav a přesně 42 penízků.
// Použití: node tools/validate-levels.mjs
import LEVEL from '../src/levels/level.js';
import { checkLevel, parseLevel } from '../src/levels/parse.js';
import { COINS_PER_LEVEL } from '../src/config.js';

const problems = checkLevel(LEVEL, COINS_PER_LEVEL);
if (problems.length) {
  console.log(`✗  ${LEVEL.id}:`);
  for (const p of problems) console.log(`     ${p}`);
  process.exit(1);
}
const p = parseLevel(LEVEL);
const cars = p.spawns.filter((s) => s.type === 'car').length;
console.log(`✓  ${LEVEL.id}: ${p.cols} dlaždic, ${p.coinTotal} penízků, ${cars} aut, ${p.sections.length} úseků`);
