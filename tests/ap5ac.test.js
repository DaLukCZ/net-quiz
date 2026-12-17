// AP5AC - generátory příkladů, minimalizace, parser výrazů, editor hradel a data předmětu.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { ROOT, loadApp } = require('./helpers');

// Moduly AP5AC bez stránky (generátory a logika na DOM nesahají).
function loadAC() {
  const sandbox = { console };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const name of ['logic', 'svg', 'generators', 'gates']) {
    const file = path.join(ROOT, 'net-quiz', 'js', 'ap5ac', `${name}.js`);
    vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
  }
  return sandbox.App.AC;
}

const AC = loadAC();
const { Logic, Generators, Gates } = AC;
const RUNS = 300;

// Pravdivostní tabulka funkce z parseF (X3 je nejvyšší bit).
const table = fn => [...Array(16).keys()].map(v => fn([8, 4, 2, 1].map(b => !!(v & b))) ? 1 : 0);

test('každý generátor 300× bez chyby, NaN, undefined a Infinity, zadání s desetinnou čárkou', () => {
  for (const [key, gen] of Object.entries(Generators.GEN)) {
    for (let i = 0; i < RUNS; i++) {
      const g = gen();
      const data = JSON.stringify({ t: g.t, src: g.src, txt: g.txt, rows: g.rows, teach: g.teach, sol: g.sol });
      for (const bad of ['NaN', 'undefined', 'Infinity', 'null']) {
        assert.ok(!data.includes(bad), `${key}: v datech je ${bad}\n${data}`);
      }
      assert.ok(g.rows.length > 0, `${key}: žádné řádky`);
      // Desetinná tečka mezi číslicemi = číslo bez převodu na čárku (mimo SVG a HTML atributy).
      const plain = g.txt.replace(/<[^>]+>/g, ' ');
      assert.ok(!/\d\.\d/.test(plain), `${key}: zadání má desetinnou tečku: ${plain}`);
      for (const [label, , ans, , type] of g.rows) {
        if ((type ?? 'n') === 'n') assert.ok(Number.isFinite(ans), `${key}: řádek ${label} nemá číselnou odpověď`);
      }
    }
  }
});

test('u výběru (o) je správná odpověď mezi možnostmi', () => {
  for (const [key, gen] of Object.entries(Generators.GEN)) {
    for (let i = 0; i < RUNS; i++) {
      for (const [label, , ans, , type, opts] of gen().rows) {
        if (type === 'o') assert.ok(opts.includes(String(ans)), `${key}: ${label} = ${ans} chybí v ${opts}`);
      }
    }
  }
});

test('A/D převodník: U_i není blíž než 0,3 V k prahu komparátoru', () => {
  for (let i = 0; i < 2000; i++) {
    const { Ur, Ui, th } = Generators.GEN.ad().params;
    assert.deepEqual([...th], [Ur / 4, Ur / 2, 3 * Ur / 4]);
    for (const t of th) assert.ok(Math.abs(Ui - t) >= 0.3, `U_i = ${Ui} je u prahu ${t}`);
  }
});

test('qm se zakázanými stavy sedí na všech definovaných řádcích (400 náhodných map)', () => {
  for (let i = 0; i < 400; i++) {
    const ones = [], dc = [];
    for (let v = 0; v < 16; v++) {
      const r = Math.random();
      if (r < 0.35) ones.push(v); else if (r < 0.5) dc.push(v);
    }
    const { e } = Logic.qm(ones, dc);
    const got = table(Logic.parseF(e));
    for (let v = 0; v < 16; v++) {
      if (dc.includes(v)) continue;
      assert.equal(got[v], ones.includes(v) ? 1 : 0, `ones=${ones} dc=${dc} → ${e}, řádek ${v}`);
    }
  }
});

test('qm: segment S_b z tabule vyjde X1·X0 + ¬X2', () => {
  const { e, g } = Logic.qm([0, 1, 2, 3, 7, 8, 9], [10, 11, 12, 13, 14, 15]);
  assert.deepEqual([...g].sort(), ['X1·X0', '¬X2'].sort(), e);
});

test("parseF přijme X1X0+X2' i ¬(¬(X1·X0)·X2) a dají stejnou tabulku", () => {
  const a = table(Logic.parseF("X1X0+X2'"));
  const b = table(Logic.parseF('¬(¬(X1·X0)·X2)'));
  assert.deepEqual(a, b);
  assert.deepEqual(a, table(Logic.parseF('X1·X0 + ¬X2')));
  assert.throws(() => Logic.parseF('X1 +'));
  assert.throws(() => Logic.parseF('(X1'));
});

test('parseV: proměnné úlohy (A1, B1, C1) a stejné výsledky jako zadání', () => {
  const T = Gates.TASKS.find(t => t.outs.includes('C2'));
  const fn = Logic.parseV('A1B1 + A1·C1 + B1C1', T.ins);
  for (const env of Gates.envs(T)) assert.equal(!!fn(env), !!T.f(env).C2);
});

test('editor hradel: ukázkové řešení každé úlohy projde kontrolou schématu', () => {
  for (const T of Gates.TASKS) {
    if (T.free) continue;
    const res = Gates.check(T, Gates.solution(T));
    assert.ok(res.ok, `${T.t}: řešení nesedí`);
  }
});

test('editor hradel: prázdné schéma a jiná hradla než NAND neprojdou', () => {
  const half = Gates.TASKS[0];
  assert.equal(Gates.check(half, { g: [], w: [] }).ok, false);
  const withAnd = Gates.solution(half);
  withAnd.g.push({ t: 'AND', x: 0, y: 0 });
  const res = Gates.check(half, withAnd);
  assert.equal(res.ok, false);
  assert.equal(res.wrongTypes, 1);
});

test('hodnocení zkoušky podle papíru, na E aspoň 7 b a z toho 6 z příkladů', () => {
  assert.equal(Logic.examGrade(20, 12), 'A');
  assert.equal(Logic.examGrade(18, 12), 'A');
  assert.equal(Logic.examGrade(17, 12), 'B');
  assert.equal(Logic.examGrade(14, 10), 'C');
  assert.equal(Logic.examGrade(11, 9), 'D');
  assert.equal(Logic.examGrade(7, 6), 'E');
  assert.equal(Logic.examGrade(6.5, 6), 'F');
  assert.equal(Logic.examGrade(10, 5.5), 'F');
});

test('json/ap5ac.json: projde normalizeSubject, leaky ve znění učitele, teorie pro Na naučení', () => {
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'json', 'ap5ac.json'), 'utf8'));
  const { App } = loadApp();
  const { data, skipped } = App.Questions.normalizeSubject(raw, 'ap5ac');
  assert.equal(skipped.length, 0, JSON.stringify(skipped));
  assert.deepEqual([...data.meta.features].sort(), ['drill', 'gateEditor', 'learn', 'paperExam']);
  assert.deepEqual([...data.meta.hideViews].sort(), ['adaptive', 'browse', 'quiz', 'quiz-setup']);

  const learn = raw.questions.filter(q => q.learn);
  assert.equal(learn.length, 40);
  assert.deepEqual(learn.map(q => q.learn.n), [...Array(40).keys()].map(i => i + 1));

  for (const leak of raw.meta.leaks) {
    const q = raw.questions.find(x => x.question === leak.text && x.leakOf === leak.n);
    assert.ok(q, `chybí leak „${leak.text}“`);
    assert.equal(q.leaked, true);
  }
  // Videa u otázek i příkladů musí existovat.
  const videos = [...learn.map(q => q.learn.video), ...Object.values(Generators.VIDEOS)].filter(Boolean);
  assert.ok(videos.length > 0);
  for (const v of videos) assert.ok(fs.existsSync(path.join(ROOT, 'net-quiz', v)), `chybí video ${v}`);
  // Teorie pro zkoušku: aspoň 4 různé leaknuté otázky.
  assert.ok(new Set(raw.questions.filter(q => q.leakOf).map(q => q.leakOf)).size >= 4);
});
