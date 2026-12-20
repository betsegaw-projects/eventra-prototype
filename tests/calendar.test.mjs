// Verifies shared/calendar.js against the runtime ICU for every day 1900-2100, both directions, plus validity and month-name checks.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const cal = require('../shared/calendar.js');
const dump = JSON.parse(execFileSync('node', ['../../tools/calendar/icu_dump.mjs'], { maxBuffer: 1 << 28, encoding: 'utf8' }));
let bad = 0, n = 0;
for (const [iso, y, m, d] of dump.days) {
  const [gy, gm, gd] = iso.split('-').map(Number);
  const e = cal.gregToEth(gy, gm, gd); n++;
  if (e.y !== y || e.m !== m || e.d !== d) { if (bad++ < 5) console.log('G->E mismatch', iso, e, [y, m, d]); }
  const g = cal.ethToGreg(y, m, d);
  if (g.y !== gy || g.m !== gm || g.d !== gd) { if (bad++ < 5) console.log('E->G mismatch', iso, g); }
}
const neg = [[2017,13,6],[2016,13,6],[2018,0,1],[2018,14,1],[2018,1,31]].filter(a => cal.validEth(...a));
const gneg = [[2025,2,29],[2026,4,31],[2026,13,1]].filter(a => cal.validGreg(...a));
const ok = [[2015,13,6],[2019,13,6],[2018,13,5]].every(a => cal.validEth(...a));
const names = cal.ethMonthNames('am'), en = cal.ethMonthNames('en');
console.log(`days checked: ${n} both ways, mismatches: ${bad}; ICU ${dump.icu} CLDR ${dump.cldr}`);
console.log('invalid accepted (must be 0):', neg.length + gneg.length, '| valid leap/pagume ok:', ok);
console.log('am months:', names.join(' '), '| en:', en.join(' '));
console.log('weekday 2026-01-01 (Thu=4):', cal.weekday(2026,1,1));
process.exit(bad || neg.length || gneg.length || !ok || names.length !== 13 ? 1 : 0);
