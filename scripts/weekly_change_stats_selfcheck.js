// Self-check for the weekly averages on the Price changes tab (weeklyChangeStats).
// Pins: +50% and -50% average to 50%; blocked and after-a-gap weeks are left out.
// Run: node scripts/weekly_change_stats_selfcheck.js   (add --print for the live figures)
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'docs', 'scrape-log.html'), 'utf8');
function ex(name) {
  const at = src.indexOf('function ' + name + '(');
  assert(at !== -1, name + ' not found');
  let depth = 0;
  for (let j = src.indexOf('{', at); j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}' && --depth === 0) return src.slice(at, j + 1);
  }
}
eval(['localDay', 'mergeDayStore', 'weeklyChangeStats'].map(ex).join('\n'));

const run = (day, ww, coles, wwGot = 100, coGot = 100) => ({ date: day + 'T12:00:00', ww, coles, checked: { ww: [wwGot, 100], coles: [coGot, 100] } });
const mv = (item, old, now) => ({ item, old, new: now });
const good = [run('2026-08-03', [], []), run('2026-08-05', [mv('a', 10, 15), mv('b', 10, 5)], [mv('a', 10, 9)])];
let s = weeklyChangeStats(good, 10);
assert.deepStrictEqual(s.days, ['2026-08-05']);
assert.strictEqual(s.ww.share, 2); assert.strictEqual(s.ww.size, 50);
assert.strictEqual(s.coles.share, 1); assert.strictEqual(Math.round(s.coles.size), 10);
assert.strictEqual(s.both.share, 1.5);
// Woolworths offline: the week must not count as "0% changed"
s = weeklyChangeStats([...good, run('2026-08-12', [], [mv('a', 1, 2)], 0)], 10);
assert.deepStrictEqual(s.days, ['2026-08-05']);
// First good scrape after a three-week gap bundles several repricings: left out too
s = weeklyChangeStats([...good, run('2026-08-26', [mv('a', 1, 2)], [])], 10);
assert.deepStrictEqual(s.days, ['2026-08-05']);
// Coles blocked on Wednesday while a small archived pass worked: Friday's leftovers must not stand in
const small = { ...run('2026-08-12', [], []), checked: { ww: [20, 20], coles: [20, 20] } };
s = weeklyChangeStats([...good, run('2026-08-12', [], [], 100, 5), small, run('2026-08-14', [mv('a', 1, 2)], [])], 10);
assert.deepStrictEqual(s.days, ['2026-08-05']);
// Only the newest `want` weeks
s = weeklyChangeStats([...good, run('2026-08-12', [], []), run('2026-08-19', [], [])], 2);
assert.deepStrictEqual(s.days, ['2026-08-12', '2026-08-19']);
if (process.argv.includes('--print')) {
  const a = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'data', 'price_changes.json'), 'utf8'));
  console.log(JSON.stringify(weeklyChangeStats(a, 10), null, 1));
}
console.log('weekly change stats OK');
