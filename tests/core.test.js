// Checks the pure functions of src/ui.html: the code between its "core" and "page" marker lines.
// Run: node tests/core.test.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const assert = require('assert/strict');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'src', 'ui.html'), 'utf8').replace(/\r\n/g, '\n');  // CRLF on a Windows checkout
const from = html.indexOf('// ---------- core (pure: no DOM) ----------');
const to = html.indexOf('// ---------- page ----------');
assert.ok(from > 0 && to > from, 'marker lines not found in src/ui.html');
const ctx = vm.createContext({});
vm.runInContext(html.slice(from, to), ctx);
const get = name => vm.runInContext(name, ctx);

let failed = 0, passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (e) {
    failed++;
    console.log(`FAIL ${name}\n  ${e.message.split('\n').join('\n  ')}`);
  }
}

const WORDS = get('WORDS'), setLanguage = get('setLanguage'), tr = get('tr'), money = get('money');
const RULES = get('BUILTIN_RULES'), RULES_SCHEMA = get('RULES_SCHEMA');
const checkRules = get('checkRules'), usableRules = get('usableRules'), newerRules = get('newerRules'), pickRules = get('pickRules');
const ruleYears = get('ruleYears'), autoYear = get('autoYear');
const parseAmount = get('parseAmount'), parseInputs = get('parseInputs'), inputsString = get('inputsString'), clampInput = get('clampInput');
const rnd = get('rnd'), gradeOf = get('gradeOf'), laborGrade = get('laborGrade');
const weekdayUnits = get('weekdayUnits'), restDayUnits = get('restDayUnits'), holidayUnits = get('holidayUnits'), overtime = get('overtime');
const incomeTax = get('incomeTax'), calc = get('calc'), cards = get('cards'), summaryText = get('summaryText');
const provisionalNotes = get('provisionalNotes');
const plain = v => JSON.parse(JSON.stringify(v));  // objects from the vm compare by value
const clone = v => JSON.parse(JSON.stringify(v));
const Y26 = RULES.years['2026'], Y27 = RULES.years['2027'];
const inputs = o => Object.assign(plain(parseInputs('')), { bonusMonths: 0 }, o);

test('both languages have the same words', () => {
  assert.deepEqual(Object.keys(WORDS['zh-TW']).sort(), Object.keys(WORDS.en).sort());
});

test('every data-t, data-tip and data-ph key exists', () => {
  for (const m of html.matchAll(/data-(?:t|tip|ph)="([^"]+)"/g)) assert.ok(WORDS.en[m[1]] !== undefined, m[1]);
});

test('BUILTIN_RULES is rules.json (node tools/sync-rules.mjs --write)', () => {
  const line = execFileSync(process.execPath, [path.join(root, 'tools', 'sync-rules.mjs')], { encoding: 'utf8' }).trim();
  assert.ok(html.includes('\n' + line + '\n'), 'src/ui.html lacks the BUILTIN_RULES line of rules.json: run node tools/sync-rules.mjs --write');
  assert.deepEqual(plain(RULES), JSON.parse(fs.readFileSync(path.join(root, 'rules.json'), 'utf8')));
});

test('the rules are whole and usable', () => {
  assert.ok(checkRules(RULES) && usableRules(RULES));
  assert.deepEqual(plain(ruleYears(RULES)), [2026, 2027]);
  assert.equal(RULES.schema, RULES_SCHEMA);
});

test('the 2026 and 2027 tables (BLI, NHI, MOF)', () => {
  // Labor insurance: 11 grades from the minimum wage 29,500 in 2026; 30,900 (30,300 dropped) in 2027.
  assert.deepEqual(plain(Y26.labor.grades), [29500, 30300, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800]);
  assert.deepEqual(plain(Y27.labor.grades), [30900, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800]);
  assert.equal(Y26.labor.ordinary + Y26.labor.employment, 0.125);
  assert.equal(Y27.labor.ordinary + Y27.labor.employment, 0.13);
  assert.equal(Y26.labor.partTime[0], 11100);
  assert.equal(Y27.labor.partTime[Y27.labor.partTime.length - 1], 29500);
  // Health insurance: 58 grades 29,500 to 313,000 in 2026, 57 from 30,900 in 2027.
  assert.equal(Y26.health.grades.length, 58);
  assert.equal(Y27.health.grades.length, 57);
  assert.equal(Y26.health.grades[57], 313000);
  assert.equal(Y27.health.grades[0], 30900);
  assert.ok(!Y27.health.grades.includes(30300) && !Y27.health.grades.includes(29500));
  // Pension: 62 grades, 1,500 to 150,000.
  assert.equal(Y26.pension.grades.length, 62);
  assert.equal(Y27.pension.grades.length, 62);
  assert.equal(Y26.pension.grades[61], 150000);
  assert.ok(Y27.pension.grades.includes(30900) && !Y27.pension.grades.includes(30300));
  // Income tax of 2026 (filed in 2027) and 2027: the same amounts.
  for (const y of [Y26, Y27]) {
    assert.deepEqual(plain(y.tax), {
      exemption: 101000, standard: 136000, standardMarried: 272000, salaryDeduction: 227000, basicLiving: 220000,
      brackets: [[610000, 0.05], [1380000, 0.12], [2770000, 0.2], [5190000, 0.3], [null, 0.4]],
    });
  }
  assert.deepEqual(plain(Y26.provisional), []);
  assert.deepEqual(plain(Y27.provisional), ['healthGrades', 'basicLiving']);
});

test('checking rules', () => {
  assert.ok(!checkRules(null) && !checkRules({}) && !checkRules({ schema: 1, updated: '2026-12-17', years: {} }));
  const bad = (f) => { const r = clone(RULES); f(r); return checkRules(r); };
  assert.ok(!bad(r => { r.updated = '17/12/2026'; }));
  assert.ok(!bad(r => { r.years['2026'].labor.grades = [30300, 29500]; }));
  assert.ok(!bad(r => { r.years['2026'].health.rate = 5.17; }));
  assert.ok(!bad(r => { r.years['2026'].labor.partTime = [11100, 30000]; }));
  assert.ok(!bad(r => { r.years['2026'].tax.brackets = [[610000, 0.05], [500000, 0.12], [null, 0.4]]; }));
  assert.ok(!bad(r => { r.years['2026'].tax.brackets[4][0] = 9999999; }));
  assert.ok(!bad(r => { delete r.years['2026'].tax.exemption; }));
  assert.ok(!bad(r => { r.years['26'] = r.years['2026']; }));
  assert.ok(bad(r => { delete r.years['2027']; }));
  const future = clone(RULES);
  future.schema = RULES_SCHEMA + 1;
  assert.ok(checkRules(future) && !usableRules(future));
});

test('choosing between rules', () => {
  const later = clone(RULES), more = clone(RULES), future = clone(RULES);
  later.updated = '2027-01-05';
  delete later.years['2027'];
  more.years['2028'] = clone(RULES.years['2027']);
  future.updated = '2099-01-01';
  future.schema = 9;
  assert.ok(newerRules(later, RULES) && newerRules(more, RULES) && !newerRules(RULES, more));
  assert.equal(pickRules([RULES, later]).updated, '2027-01-05');
  assert.equal(ruleYears(pickRules([RULES, more])).length, 3);
  assert.equal(pickRules([RULES, future, null, { schema: 1 }]), RULES);
  assert.equal(pickRules([null]), null);
  assert.equal(autoYear(RULES, 2026), 2026);
  assert.equal(autoYear(RULES, 2027), 2027);
  assert.equal(autoYear(RULES, 2030), 2027);
  assert.equal(autoYear(RULES, 2020), 2026);
});

test('inputs', () => {
  assert.equal(parseAmount('40,000'), 40000);
  assert.equal(parseAmount(' NT$1,234 '), 1234);
  assert.equal(parseAmount('45000元'), 45000);
  assert.equal(parseAmount('1.5'), 1.5);
  assert.equal(parseAmount('.5'), 0.5);
  assert.ok(Number.isNaN(parseAmount('4萬')) && Number.isNaN(parseAmount('-3')) && Number.isNaN(parseAmount('')) && Number.isNaN(parseAmount('1.2.3')));
  const d = plain(parseInputs(''));
  assert.deepEqual(d, { salary: 40000, insured: 0, deps: 0, self: 0, bonusMonths: 1, bonusOther: 0, wdH: 0, wdN: 0, rdH: 0, rdN: 0, hoH: 0, hoN: 0, married: 0, family: 0 });
  const o = plain(parseInputs('52000,45800,2,6,1.5,30000,2,8,8,1,8,1,1,2'));
  assert.deepEqual(o, { salary: 52000, insured: 45800, deps: 2, self: 6, bonusMonths: 1.5, bonusOther: 30000, wdH: 2, wdN: 8, rdH: 8, rdN: 1, hoH: 8, hoN: 1, married: 1, family: 2 });
  assert.equal(inputsString(o), '52000,45800,2,6,1.5,30000,2,8,8,1,8,1,1,2');
  // Out of range: clamped; not a number: the default.
  const c = plain(parseInputs('99999999,x,99,7,30,1,9'));
  assert.equal(c.salary, 9999999);
  assert.equal(c.insured, 0);
  assert.equal(c.deps, 10);
  assert.equal(c.self, 6);
  assert.equal(c.bonusMonths, 24);
  assert.equal(c.wdH, 4);
  assert.equal(clampInput('bonusMonths', 1.234), 1.23);
  assert.equal(clampInput('deps', 2.6), 3);
  assert.equal(inputsString(parseInputs('')), '40000,0,0,0,1,0,0,0,0,0,0,0,0,0');
});

test('grades', () => {
  assert.equal(rnd(29500 * 0.115 * 0.2), 679);  // 678.5 up, though the float is a hair below
  assert.equal(rnd(2.5), 3);
  assert.equal(rnd(2.4999), 2);
  assert.equal(gradeOf(Y26.health.grades, 30000), 30300);
  assert.equal(gradeOf(Y26.health.grades, 30300), 30300);
  assert.equal(gradeOf(Y26.health.grades, 1), 29500);
  assert.equal(gradeOf(Y26.health.grades, 500000), 313000);
  assert.equal(laborGrade(Y26, 100000), 45800);
  assert.equal(laborGrade(Y26, 29500), 29500);
  assert.equal(laborGrade(Y26, 12000), 12540);   // part-time
  assert.equal(laborGrade(Y26, 5000), 11100);
  assert.equal(laborGrade(Y26, 29000), 29500);   // above the top part-time grade 28,590
  assert.equal(laborGrade(Y27, 30000), 30900);
  assert.equal(laborGrade(Y27, 29000), 29500);
  assert.equal(gradeOf(Y26.pension.grades, 1000), 1500);
  assert.equal(gradeOf(Y27.pension.grades, 30000), 30900);
});

test('premiums match the official share tables', () => {
  // BLI 2026 share table: 29,500 → worker 679 + 59, employer 2,375 + 207; 36,300 → 835 + 73;
  // 45,800 → 1,053 + 92, employer 3,687 + 321; part-time 11,100 → 255 + 22.
  let c = calc(Y26, inputs({ salary: 29500 }));
  assert.deepEqual(plain(c.labor), { ordinary: 679, employment: 59, total: 738 });
  assert.equal(c.employer.labor, 2375 + 207);
  assert.equal(calc(Y26, inputs({ salary: 36000 })).labor.total, 835 + 73);
  c = calc(Y26, inputs({ salary: 80000 }));
  assert.deepEqual(plain(c.labor), { ordinary: 1053, employment: 92, total: 1145 });
  assert.equal(c.employer.labor, 3687 + 321);
  c = calc(Y26, inputs({ salary: 10000 }));
  assert.equal(c.lg, 11100);
  assert.deepEqual(plain(c.labor), { ordinary: 255, employment: 22, total: 277 });
  assert.ok(c.partTime);
  // NHI 2026 table: 30,300 → insured 470, employer 1,466; 29,500 → 458 a person.
  c = calc(Y26, inputs({ salary: 30300 }));
  assert.equal(c.health.perPerson, 470);
  assert.equal(c.employer.health, 1466);
  c = calc(Y26, inputs({ salary: 29500, deps: 5 }));
  assert.deepEqual(plain(c.health), { perPerson: 458, people: 4, total: 1832 });  // at most 3 dependents
  // 2027: 13% (12% + 1%) on 30,900 → 742 + 62.
  c = calc(Y27, inputs({ salary: 30900 }));
  assert.deepEqual(plain(c.labor), { ordinary: 742, employment: 62, total: 804 });
  // Pension: 6% of the pension wage, the worker's own 0-6% on top.
  c = calc(Y26, inputs({ salary: 29500, self: 6 }));
  assert.equal(c.employer.pension, 1770);
  assert.equal(c.self, 1770);
  assert.equal(c.employer.fund, 7);  // 29,500 × 0.025%
});

test('insured salary different from the salary', () => {
  const c = calc(Y26, inputs({ salary: 60000, insured: 45800 }));
  assert.equal(c.lg, 45800);
  assert.equal(c.hg, 45800);
  assert.equal(c.pg, 45800);
  assert.equal(calc(Y26, inputs({ salary: 60000 })).hg, 60800);
});

test('overtime pay', () => {
  assert.equal(weekdayUnits(2), 8 / 3);
  assert.equal(weekdayUnits(4), 8 / 3 + 10 / 3);
  assert.equal(weekdayUnits(6), weekdayUnits(4));
  assert.equal(restDayUnits(8), 8 / 3 + 10);
  assert.equal(restDayUnits(12), 8 / 3 + 10 + 32 / 3);
  assert.equal(holidayUnits(0), 0);
  assert.equal(holidayUnits(3), 8);
  assert.equal(holidayUnits(10), 8 + 8 / 3);
  // 48,000 a month → 200 an hour.
  const o = overtime(48000, { wdH: 3, wdN: 10, rdH: 10, rdN: 1, hoH: 8, hoN: 1 });
  assert.equal(o.hourly, 200);
  assert.equal(o.weekday, 8667);   // (2×4/3 + 5/3) × 200 × 10
  assert.equal(o.rest, 3600);      // (2×4/3 + 6×5/3 + 2×8/3) × 200
  assert.equal(o.holiday, 1600);
  assert.equal(o.total, 8667 + 3600 + 1600);
  assert.equal(o.hours, 40);
  assert.equal(overtime(48000, { wdH: 2, wdN: 20, rdH: 8, rdN: 1, hoH: 10, hoN: 1 }).hours, 50);
});

test('income tax', () => {
  const t = Y26.tax;
  // 50,000 a month, single: 600,000 − 227,000 − 101,000 − 136,000 = 136,000 at 5%.
  let x = incomeTax(t, 600000, 0, 0);
  assert.deepEqual(plain(x), { persons: 1, special: 227000, exempt: 101000, std: 136000, basic: 0, net: 136000, tax: 6800, rate: 0.05 });
  // No tax up to 464,000 a year for a single person.
  assert.equal(incomeTax(t, 464000, 0, 0).tax, 0);
  assert.equal(incomeTax(t, 464000, 0, 0).rate, 0);
  assert.equal(incomeTax(t, 100000, 0, 0).special, 100000);
  // Net 1,000,000: 610,000 × 5% + 390,000 × 12%.
  x = incomeTax(t, 1000000 + 227000 + 101000 + 136000, 0, 0);
  assert.equal(x.net, 1000000);
  assert.equal(x.tax, 30500 + 46800);
  assert.equal(x.rate, 0.12);
  // Net 6,000,000: every bracket.
  x = incomeTax(t, 6000000 + 464000, 0, 0);
  assert.equal(x.tax, 30500 + 770000 * 0.12 + 1390000 * 0.2 + 2420000 * 0.3 + 810000 * 0.4);
  assert.equal(x.rate, 0.4);
  // Married with two dependents: 4 × 220,000 − (4 × 101,000 + 272,000) = 204,000 more off.
  x = incomeTax(t, 1500000, 1, 2);
  assert.equal(x.persons, 4);
  assert.equal(x.basic, 204000);
  assert.equal(x.net, 1500000 - 227000 - 404000 - 272000 - 204000);
});

test('a whole year', () => {
  // 50,000 a month, 2 months' bonus and 50,000 more, 6% of my own pension.
  const I = inputs({ salary: 50000, bonusMonths: 2, bonusOther: 50000, self: 6 });
  const c = calc(Y26, I);
  assert.equal(c.lg, 45800);
  assert.equal(c.hg, 50600);
  assert.equal(c.pg, 50600);
  assert.equal(c.labor.total, 1145);
  assert.equal(c.health.total, 785);    // 50,600 × 5.17% × 30% = 784.8
  assert.equal(c.self, 3036);           // 50,600 × 6%
  assert.equal(c.netMonth, 50000 - 1145 - 785 - 3036);
  assert.equal(c.bonus, 150000);
  assert.equal(c.supplement, 0);        // under 4 × 50,600
  assert.equal(c.salaryIncome, 600000 + 150000 - 12 * 3036);
  assert.equal(c.tax.tax, rnd((c.salaryIncome - 227000 - 101000 - 136000) * 0.05));
  assert.equal(c.taxSaved, rnd(12 * 3036 * 0.05));
  assert.equal(c.netYear, 12 * c.netMonth + 150000 - c.tax.tax);
  assert.equal(c.pensionYear, 12 * (3036 + 3036));
  // A bonus above 4 × the health grade pays the supplementary premium on the rest.
  const big = calc(Y26, inputs({ salary: 50000, bonusMonths: 4, bonusOther: 50000 }));
  assert.equal(big.supplementBase, 202400);
  assert.equal(big.supplement, 1004);   // (250,000 − 202,400) × 2.11% = 1,004.36
});

test('words in Chinese', () => {
  setLanguage('zh-TW');
  assert.equal(money(40000), '40,000 元');
  const I = inputs({ salary: 50000, bonusMonths: 2, self: 6, wdH: 2, wdN: 4 });
  const c = calc(Y26, I);
  const cs = cards(Y26, 2026, I, c);
  assert.deepEqual(plain(cs.map(x => x.id)), ['month', 'year', 'tax', 'employer', 'overtime']);
  assert.deepEqual(plain(cs[0].rows[2]), ['勞保', 1145, '-', '普通事故 1,053＋就業保險 92']);
  assert.equal(cs[0].rows[4][0], '勞退自提（6%）');
  assert.equal(cs[2].notes[1], '115 年度所得，2027 年 5 月申報；只算薪資、用標準扣除額。法定時數內的加班費免稅。每月預扣的稅可能不同，報稅時多退少補。');
  assert.equal(cs[2].rows[cs[2].rows.length - 1][0], '應納稅額（5% 級距）');
  const text = summaryText(Y26, 2026, I, c);
  assert.ok(text.startsWith('薪資試算（2026 年費率）\n每月實領：' + money(c.netMonth) + '\n全年實領：'));
  assert.ok(text.includes('\n勞保：−1,145 元\n'));
  assert.deepEqual(plain(provisionalNotes(Y27, 2027)), ['2027 年的健保級距用衛福部預告的草案，正式公告後更新。', '116 年度的基本生活費還沒公告，暫用前一年度的金額。']);
  setLanguage('en');
});

test('words in English', () => {
  setLanguage('en');
  assert.equal(money(1234567), 'NT$1,234,567');
  assert.equal(tr('nope'), 'nope');
  const I = inputs({ salary: 29500 });
  const c = calc(Y26, I);
  const cs = cards(Y26, 2026, I, c);
  assert.equal(cs[0].notes[0], 'Insured at 29,500 for labor and 29,500 for health insurance; pension wage 29,500.');
  assert.equal(cs[4].notes[0], 'Fill in overtime on the left to see it here.');
  const text = summaryText(Y26, 2026, I, c);
  assert.ok(!text.includes('Overtime pay a month'));
  assert.ok(text.includes('\nHealth insurance: −NT$458\n'));
  assert.ok(text.includes('\nIncome tax (estimate): NT$0\n'));  // no minus on nothing
  assert.equal(cs[2].rows[cs[2].rows.length - 1][0], 'Tax');
  assert.equal(cs[1].notes[1], 'Your employer puts NT$21,240 a year in your pension account.');
  assert.deepEqual(plain(provisionalNotes(Y27, 2027)), ["The 2027 health-insurance grades are the Ministry of Health's draft until they are final.",
    'The basic living expense for 2027 income is that of the year before until the new one is announced.']);
  const over = inputs({ salary: 48000, wdH: 4, wdN: 12 });
  const oc = cards(Y26, 2026, over, calc(Y26, over))[4];
  assert.ok(oc.notes.includes('!More than the 46 hours of overtime a month the law allows.'));
  assert.deepEqual(plain(provisionalNotes(Y26, 2026)), []);
});

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
