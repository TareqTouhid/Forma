// Run: node test_forma_ai.js   (no dependencies)
const A = require('./forma-ai.js'); const fs = require('fs');
let pass = 0, fail = 0; const failures = [];
const ok = (c, m) => { if (c) pass++; else { fail++; failures.push(m); console.log('FAIL', m); } };
// 1. Reproduce the app's known split award: RFQ-0042 -> SAR 87,500
const rfq = { city: 'Riyadh', items: [{ name: '27" monitor', qty: 100 }, { name: 'Keyboard', qty: 50 }] };
const offers = [{ supplier: 'Atlas Technology', qty: [100, 0], price: [850, 0], days: 3, warranty: 24, verified: true },
  { supplier: 'Nexa Supply Co.', qty: [60, 50], price: [800, 120], days: 5, warranty: 12, verified: true },
  { supplier: 'Meridian Systems', qty: [100, 50], price: [880, 110], days: 7, verified: true }];
const c = A.compareQuotes(rfq, offers);
ok(c.split.total === 87500, 'split award equals SAR 87,500 (got ' + c.split.total + ')');
ok(c.split.feasible, 'split feasible');
ok(c.rows.some(r => r.supplier === 'Meridian Systems' && r.flags.some(f => f.type === 'missing' && /Warranty/.test(f.text))), 'missing warranty flagged');
ok(c.rows.some(r => r.supplier === 'Atlas Technology' && !r.fullCoverage), 'partial coverage detected');
ok(/Decision support only/.test(c.note) && c.mode === 'simulated', 'labelled simulated / suggestion only');
const low = A.compareQuotes(rfq, [{ supplier: 'Nexa Supply Co.', qty: [100, 50], price: [300, 110], days: 5, warranty: 12, verified: true }, offers[2]]);
ok(low.rows.some(r => r.flags.some(f => f.type === 'anomaly')), 'abnormally low price flagged');
const unv = A.compareQuotes(rfq, [Object.assign({}, offers[1], { verified: false }), offers[2]]);
ok(unv.split.allocation.every(a => a.parts.every(p => p.supplier !== 'Nexa Supply Co.')), 'unverified supplier excluded from split');
// 2. Extraction known answers
const e = A.extractRFQ('٥٠ جهاز لابتوب\n10 cartons x 12 units A4 paper\nDeliver to Jeddah within 14 days');
ok(e.items[0].qty === 50 && e.items[1].qty === 120, 'Arabic digits + carton normalisation');
ok(e.meta.city === 'Jeddah' && e.meta.deliveryDays === 14, 'city + lead time');
ok(e.missing.includes('warranty period'), 'missing warranty flagged, not invented');
ok(A.extractRFQ('Thanks, see you soon').items.length === 0, 'no items hallucinated from chit-chat');
// 3. Matching
const m = A.matchSuppliers({ category: 'Industrial supplies', city: 'Jubail', items: [{ name: 'valve', qty: 40 }] });
ok(m.matches[0].supplier.cats.includes('Industrial supplies'), 'top match serves the category');
ok(m.matches.every((x, i, a) => !i || a[i - 1].score >= x.score), 'matches sorted');
ok(m.matches[0].reasons.length > 0, 'explanations present');
// 4. Recommend + analytics
const r = A.recommend(); ok(r.recommendations.length >= 3, 'recommendations produced');
const an = A.analytics(); ok(an.totals.spend > 0 && an.forecast.length === 3 && an.byCategory.length === 5, 'analytics shape');
// 5. Evaluation suite over Saudi extraction cases
const cases = JSON.parse(fs.readFileSync('./eval-saudi-extraction.json', 'utf8'));
const byCat = {}; let cp = 0, critical = 0;
for (const t of cases.cases) {
  const out = A.extractRFQ(t.input); const got = out.items.map(i => [i.qty, i.unitPrice]);
  const exp = t.expected.items; let good = exp.length === got.length && exp.every((x, i) => got[i] && got[i][0] === x.qty && (x.unitPrice === undefined || got[i][1] === x.unitPrice));
  if (t.expected.city !== undefined) good = good && out.meta.city === t.expected.city;
  const cat = t.category; byCat[cat] = byCat[cat] || { n: 0, pass: 0 }; byCat[cat].n++; if (good) { byCat[cat].pass++; cp++; } else if (t.critical) critical++;
}
const results = { generated: new Date().toISOString().slice(0, 10), datasetVersion: cases.version, mode: 'simulated rule engine', cases: cases.cases.length, passed: cp, passRate: Math.round(cp / cases.cases.length * 1000) / 10, criticalFailures: critical, byCategory: byCat,
  caveat: 'Synthetic cases written by the build team and not independently reviewed by procurement experts. The 12 hand-written hard cases were used while tuning the rules, so this pass rate is NOT a measure of accuracy on unseen real documents. A held-out, expert-labelled set is still required.' };
fs.writeFileSync('./eval-results.json', JSON.stringify(results, null, 2)); fs.writeFileSync('./eval-results.js', 'window.FORMA_EVAL=' + JSON.stringify(results) + ';');
ok(critical === 0, 'zero critical failures in Saudi extraction suite');
ok(results.passRate >= 90, 'extraction pass rate >= 90% (got ' + results.passRate + '%)');
console.log(`unit checks: ${pass} passed, ${fail} failed`); console.log(JSON.stringify(results, null, 1));
process.exit(fail ? 1 : 0);
