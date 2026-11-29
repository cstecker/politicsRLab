import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { minimumScore, constructIndex, scoreIndexItem, INDEX_CONSTRUCTS, INDEX_SCALES, toCSV, dotPlot, distributionPlot, VIEWS } = require('../site/app.js');
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(app, 'site/study-data.js'), 'utf8'), context);
const d = context.window.AFD_STUDY;
assert.equal(d.meta.recruited, 18561);
assert.equal(d.meta.source_md5, '3972e80cecc842933fc157ae63590d83');
assert.equal(d.prevalence.length, 42);
assert.equal(d.distributions.length, 70);
assert.equal(d.pooled.length, 10);
assert.equal(d.coefficients.length, 8);
for (const [measure, expectedN, high] of [['populism', 10618, 19.4], ['nativism', 18070, 28.8]]) {
  const rows = d.pooled.filter(r => r.measure === measure);
  assert.deepEqual(Array.from(rows, r => r.level), [1, 2, 3, 4, 5]);
  assert.ok(Math.abs(rows.reduce((sum, r) => sum + r.estimate, 0) - 1) < 1e-9);
  assert.equal(Number((rows.slice(3).reduce((s, r) => s + r.estimate, 0) * 100).toFixed(1)), high);
  for (const row of rows) {
    const regions = d.distributions.filter(r => r.level === row.level && r.measure === measure);
    const weights = regions.reduce((sum, r) => sum + r.weighted_base, 0);
    const sum = regions.reduce((total, r) => total + r.weighted_base * r.estimate, 0);
    assert.ok(Math.abs(row.estimate - sum / weights) < 1e-9);
    assert.equal(row.n, expectedN);
    assert.ok(row.lower < row.estimate && row.estimate < row.upper);
  }
}
assert.deepEqual(Array.from(d.coefficients.filter(r => r.model === 'M3'), r => +r.estimate.toFixed(2)), [.99, 3.36, .92, 3.60]);
assert.equal(d.ames.length, 8);
assert.equal(d.predictions.length, 8);
assert.deepEqual(Array.from(d.flow, r => r.continuous_models), [7192, 1500]);
assert.deepEqual(Array.from(d.flow, r => r.valid_vote), [8074, 1685]);
const expectedHigh = { 'West/populism': 18, 'Ost/populism': 26, 'West/nativism': 28, 'Ost/nativism': 35 };
for (const r of d.prevalence) {
  assert.ok(r.n > 30 && r.lower <= r.estimate && r.upper >= r.estimate);
  assert.ok(r.estimate >= 0 && r.estimate <= 1);
  if (r.age_group === 'all' && expectedHigh[r.region + '/' + r.measure]) assert.equal(Math.round(r.estimate * 100), expectedHigh[r.region + '/' + r.measure]);
}
for (const region of ['West', 'Ost']) for (const measure of new Set(d.distributions.map(r => r.measure))) {
  const sum = d.distributions.filter(r => r.region === region && r.measure === measure).reduce((a, b) => a + b.estimate, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
}
for (const r of d.ames) {
  assert.ok(Number.isFinite(r.estimate) && r.lower <= r.estimate && r.upper >= r.estimate);
  assert.equal(r.n, r.region === 'West' ? 7192 : 1500);
}
const main = (measure, region) => d.ames.find(r => r.model === 'M3' && r.measure === measure && r.region === region);
assert.ok(Math.abs(main('nativism', 'Ost').estimate - .48) < .006);
assert.ok(Math.abs(main('nativism', 'West').estimate - .33) < .006);
assert.ok(d.differences.find(r => r.measure === 'nativism').lower > 0);
for (const region of ['West', 'Ost']) {
  const pop1 = d.ames.find(r => r.model === 'M1' && r.region === region);
  assert.ok(main('populism', region).estimate < pop1.estimate / 2);
  assert.ok(main('nativism', region).estimate > main('populism', region).estimate);
}
assert.deepEqual(Array.from(d.predictions, r => Math.round(r.estimate * 100)), [6, 10, 22, 27, 9, 12, 28, 34]);
assert.equal(minimumScore([5, 5, 2]), 2);
assert.equal(minimumScore([1, 5, 5]), 1);
assert.throws(() => minimumScore([NaN, 3, 4]));
const popItems = INDEX_CONSTRUCTS.populism.items;
const natItems = INDEX_CONSTRUCTS.nativism.items;
assert.equal(popItems.length, 9);
assert.equal(natItems.length, 7);
assert.equal(popItems.map(item => item.code).join(''), 'ABCDEFGHI');
assert.equal(new Set([...popItems, ...natItems].map(item => item.key)).size, 16);
assert.deepEqual(INDEX_CONSTRUCTS.populism.dimensions.map(key => popItems.filter(item => item.dimension === key).length), [3, 3, 3]);
assert.deepEqual(INDEX_CONSTRUCTS.nativism.dimensions.map(key => natItems.filter(item => item.dimension === key).length), [3, 4]);
const antiPositive = popItems.find(item => item.key === 'anti3');
const islamPositive = natItems.find(item => item.key === 'isl_passt');
assert.equal(scoreIndexItem(antiPositive, 5), 1);
assert.equal(scoreIndexItem(antiPositive, 1), 5);
assert.equal(scoreIndexItem(islamPositive, 5), 1);
const immigration = natItems.find(item => item.key === 'ego_zuz');
const assimilation = natItems.find(item => item.key === 'ego_int');
assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(value => scoreIndexItem(immigration, value)), [1, 2, 3, 3, 3, 4, 5]);
assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(value => scoreIndexItem(assimilation, value)), [5, 4, 3, 3, 3, 2, 1]);
assert.equal(scoreIndexItem(antiPositive, ''), null);
assert.equal(scoreIndexItem(antiPositive, null), null);
assert.throws(() => scoreIndexItem(antiPositive, 0), RangeError);
assert.throws(() => scoreIndexItem(antiPositive, 1.5), RangeError);
assert.throws(() => scoreIndexItem(immigration, 8), RangeError);
for (const key of Object.keys(INDEX_CONSTRUCTS)) {
  const items = INDEX_CONSTRUCTS[key].items;
  const blank = constructIndex(key, {});
  assert.equal(blank.minimum, null);
  assert.equal(blank.normalized, null);
  assert.equal(blank.answered, 0);
  const strongest = Object.fromEntries(items.map(item => [item.key, item.reverse ? 1 : INDEX_SCALES[item.scale].max]));
  const weakest = Object.fromEntries(items.map(item => [item.key, item.reverse ? INDEX_SCALES[item.scale].max : 1]));
  assert.equal(constructIndex(key, strongest).minimum, 5);
  assert.equal(constructIndex(key, strongest).normalized, 1);
  assert.equal(constructIndex(key, weakest).minimum, 1);
  assert.equal(constructIndex(key, weakest).normalized, 0);
  const midpoint = Object.fromEntries(items.map(item => [item.key, (INDEX_SCALES[item.scale].max + 1) / 2]));
  assert.equal(constructIndex(key, midpoint).minimum, 3);
  assert.equal(constructIndex(key, midpoint).normalized, .5);
}
const mixedPop = { anti1: 1, anti2: 3, anti3: 1, homo1: 5, homo2: 5, homo3: 5, sov1: 4, sov2: 4, sov3: 4 };
const mixedResult = constructIndex('populism', mixedPop);
assert.deepEqual(mixedResult.dimensions.map(part => part.mean), [3, 4, 5]);
assert.equal(mixedResult.minimum, 3, 'Minimum der Teilskalen statt Mittel über alle Items');
assert.equal(mixedResult.normalized, .5);
const incomplete = constructIndex('populism', { ...mixedPop, anti3: '' });
assert.equal(incomplete.minimum, null, 'Übungsindex erst nach vollständigen Antworten');
assert.equal(incomplete.answered, 8);
assert.equal(incomplete.dimensions[0].mean, null);
assert.equal(incomplete.dimensions[1].mean, 4);
const mixedNat = { ethn1_1: 3, ethn1_2: 3, ethn1_3: 3, ego_zuz: 7, ego_int: 1, isl_einsch: 5, isl_passt: 1 };
assert.deepEqual(constructIndex('nativism', mixedNat).dimensions.map(part => part.mean), [3, 5]);
assert.equal(constructIndex('nativism', mixedNat).minimum, 3);
const fractionalNat = { ethn1_1: 5, ethn1_2: 4, ethn1_3: 3, ego_zuz: 6, ego_int: 7, isl_einsch: 5, isl_passt: 2 };
assert.deepEqual(constructIndex('nativism', fractionalNat).dimensions.map(part => part.mean), [4, 3.5]);
assert.equal(constructIndex('nativism', fractionalNat).normalized, .625);
assert.ok(toCSV([{ a: 'ä;"x"', b: null }]).includes('"ä;""x"""'));
assert.ok(toCSV([{ estimate: .25 }]).includes('"0,25"'), 'Deutsches CSV: Dezimalkomma mit Semikolon');
for (const width of [260, 540, 850]) {
  assert.ok(!/NaN|Infinity/.test(dotPlot(d.prevalence.slice(0, 2).map(r => ({ ...r, label: r.measure })), width)));
  const svg = distributionPlot(d.distributions.filter(r => r.measure === 'populism'), width, 'populism');
  assert.ok(svg.includes('100</text>') && svg.includes('role="img"'));
}
const html = fs.readFileSync(path.join(app, 'site/index.html'), 'utf8');
assert.deepEqual(Array.from(html.matchAll(/<article[^>]+data-view="([^"]+)"/g), match => match[1]), VIEWS);
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
assert.equal(new Set(ids).size, ids.length);
const js = fs.readFileSync(path.join(app, 'site/app.js'), 'utf8');
assert.ok(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/.test(js));
const serialized = JSON.stringify(d);
assert.ok(!/"(wahl8|wafd8|ResponseId|homo1|anti1|person_id)"\s*:/.test(serialized));
console.log('OK: 16 Originalitems, Umpolungen, 7→5-Rekodierung, additive Teilskalen, Minimum, 0–1-Umrechnung, Missing-Regel sowie bisherige Studien- und Aggregatprüfungen.');
