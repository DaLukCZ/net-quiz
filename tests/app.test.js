// Testy logiky appky. Spuštění: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp, plain, single } = require('./helpers');

const { App } = loadApp();
const { QuizEngine: QE, Questions, SRS } = App;
const normalize = q => Questions.normalizeQuestion({ question: 'x', ...q });

// ── Formát otázek ──────────────────────────────────────────────

test('jednotný tvar: boolean zapsaný přes answers', () => {
  const q = normalize({ type: 'boolean', answers: [{ text: 'Pravda', correct: false }, { text: 'Nepravda', correct: true }] });
  assert.equal(q.correct, false);
});

test('jednotný tvar: text a open jsou vždy pole', () => {
  assert.deepEqual(plain(normalize({ type: 'text', correct: 'dns' }).correct), ['dns']);
  assert.deepEqual(plain(normalize({ type: 'open' }).answer), []);
});

test('vadné otázky se vynechají s důvodem, ostatní zůstanou', () => {
  const { data, skipped } = Questions.normalizeSubject({
    questions: [single('1'), { type: 'single', question: 'bez odpovědí' }, { type: 'nesmysl', question: 'x' },
      single('4', { answers: [{ text: 'a', correct: true }, { text: 'b', correct: true }] })],
  });
  assert.equal(data.questions.length, 1);
  assert.deepEqual(plain(skipped.map(s => s.position)), [2, 3, 4]);
});

test('doplní chybějící id, rozliší duplicitní a přidá neznámou kategorii', () => {
  const { data } = Questions.normalizeSubject({ questions: [single('1'), single('1'), single(undefined)] }, 's');
  assert.equal(new Set(data.questions.map(q => q.id)).size, 3);
  assert.deepEqual(plain(data.categories), [{ id: 'a', label: 'a' }]);
});

// ── Vyhodnocení ────────────────────────────────────────────────

test('single, multi, boolean', () => {
  const multi = normalize({ type: 'multi', answers: [{ text: 'a', correct: true }, { text: 'b' }, { text: 'c', correct: true }] });
  assert.ok(QE.isCorrect(single('1'), 0));
  assert.ok(!QE.isCorrect(single('1'), 1));
  assert.ok(QE.isCorrect(multi, [2, 0]));
  assert.ok(!QE.isCorrect(multi, [0]));
  assert.ok(!QE.isCorrect(multi, [0, 1, 2]));
  assert.equal(QE.scoreQuestion(multi, [0]), 0.5);
  assert.equal(QE.scoreQuestion(multi, [0, 1]), 0);
  assert.equal(QE.scoreQuestion(multi, [0, 2]), 1);
  assert.ok(QE.isCorrect(normalize({ type: 'boolean', correct: false }), 'false'));
});

test('number s tolerancí, nula je platná odpověď', () => {
  assert.ok(QE.isCorrect(normalize({ type: 'number', correct: 10, tolerance: 1 }), '11'));
  assert.ok(!QE.isCorrect(normalize({ type: 'number', correct: 10 }), '11'));
  assert.ok(QE.isCorrect(normalize({ type: 'number', correct: 0 }), '0'));
  assert.ok(!QE.isCorrect(normalize({ type: 'number', correct: 0 }), ''));
});

test('text nerozlišuje velikost písmen, diakritiku a mezery navíc', () => {
  const q = normalize({ type: 'text', correct: ['Síťová vrstva', 'L3'] });
  assert.ok(QE.isCorrect(q, '  sitova  VRSTVA '));
  assert.ok(QE.isCorrect(q, 'l3'));
  assert.ok(!QE.isCorrect(q, 'L2'));
});

test('fillcode dává body za každou mezeru', () => {
  const q = normalize({ type: 'fillcode', code: '___1___ ___2___', blanks: ['a', 'b'], wordbank: ['c'] });
  assert.deepEqual(plain(q.wordbank), ['c', 'a', 'b']);
  assert.ok(QE.isCorrect(q, ['a', 'b']));
  assert.equal(QE.scoreQuestion(q, ['a', 'c']), 0.5);
  assert.ok(!Questions.isAnswerComplete(q, ['a', null]));
});

// ── Průběh testu ───────────────────────────────────────────────

test('nezodpovězené otázky se počítají a snižují skóre', () => {
  QE.start([single('1'), single('2'), single('3'), single('4')], { mode: 'exam' });
  QE.setAnswer(0);
  QE.goTo(1);
  QE.setAnswer(1);
  QE.goTo(2);
  QE.setAnswer(0);
  QE.skip();
  const r = QE.submit();
  assert.deepEqual([r.correct, r.wrong, r.skipped, r.scorePercent], [1, 1, 2, 25]);
  assert.equal(QE.getSession(), null);
});

test('prázdná odpověď není odpověď', () => {
  QE.start([single('1')]);
  for (const empty of ['', '  ', [], [null, null], undefined]) {
    QE.setAnswer(empty);
    assert.equal(QE.answeredCount(), 0);
  }
});

test('po zobrazení řešení už odpověď nejde změnit', () => {
  QE.start([single('1')]);
  QE.setAnswer(1);
  QE.reveal();
  QE.setAnswer(0);
  QE.skip();
  assert.equal(QE.getAnswer(), 1);
});

test('navigace ukazuje odpověď i vlaječku zároveň', () => {
  QE.start([single('1'), single('2')]);
  QE.setAnswer(0);
  QE.toggleFlag();
  assert.deepEqual(plain(QE.navStatus(0)), ['current', 'flagged', 'answered']);
  QE.reveal();
  assert.ok(QE.navStatus(0).includes('correct'));
});

test('ohodnocení otevřené otázky nezvedne skóre na úkor nezodpovězených', () => {
  const open = normalize({ id: 'o', type: 'open', answer: 'x' });
  QE.start([...Array(19)].map((_, i) => single(String(i))).concat(open));
  for (let i = 0; i < 5; i++) { QE.goTo(i); QE.setAnswer(0); }
  QE.goTo(19);
  QE.setAnswer('moje odpověď');
  const r = QE.submit();
  assert.equal(r.scorePercent, 26); // 5 / 19, otevřená zatím bez hodnocení
  assert.equal(QE.grade(r.details, { 19: 0 }).scorePercent, 25); // 5 / 20
  assert.equal(QE.grade(r.details, { 19: 1 }).scorePercent, 30); // 6 / 20
});

test('minimum ke složení zkoušky 10,1 z 20', () => {
  const run = correct => {
    QE.start([...Array(20)].map((_, i) => single(String(i))), { mode: 'exam', passRatio: 10.1 / 20 });
    for (let i = 0; i < correct; i++) { QE.goTo(i); QE.setAnswer(0); }
    return QE.submit().passed;
  };
  assert.equal(run(10), false);
  assert.equal(run(11), true);
});

test('pauza zastaví čas i odpovídání', () => {
  const t0 = QE.start([single('1')], { limitMs: 60_000 }).runningSince;
  QE.togglePause(t0 + 10_000);
  assert.equal(QE.remainingMs(t0 + 50_000), 50_000);
  QE.setAnswer(0);
  assert.equal(QE.answeredCount(), 0);
  QE.togglePause(t0 + 50_000);
  assert.equal(QE.remainingMs(t0 + 55_000), 45_000);
  assert.equal(QE.remainingMs(t0 + 999_000), 0);
});

test('filtr podle kategorie, obtížnosti a výkonu', () => {
  SRS.loadStates([{ ...SRS.getState('2'), timesSeen: 4, timesCorrect: 1, timesWrong: 3 }]);
  const qs = [single('1', { difficulty: 'easy' }), single('2', { difficulty: 'hard' }), single('3', { category: 'b' })];
  const ids = filters => plain(Questions.filter(qs, filters, SRS.getState).map(q => q.id));
  assert.deepEqual(ids({}), ['1', '2', '3']);
  assert.deepEqual(ids({ categories: ['a'] }), ['1', '2']);
  assert.deepEqual(ids({ difficulties: ['hard'] }), ['2', '3']); // bez obtížnosti se neschová
  assert.deepEqual(ids({ performance: ['weak'] }), ['2']);
  assert.deepEqual(ids({ performance: ['unseen'] }), ['1', '3']);
});

// ── Adaptivní učení ────────────────────────────────────────────

test('náhled intervalu odpovídá skutečnému naplánování', () => {
  SRS.loadStates([]);
  for (const rating of [4, 5, 3, 1, 4, 5]) {
    const preview = SRS.previewNextInterval('q', rating);
    assert.equal(SRS.updateAfterRating('q', rating, rating >= 3).intervalDays, preview);
  }
});

// ── Předměty ───────────────────────────────────────────────────

const subject = (title, meta = {}, ids = ['1', '2']) => ({
  meta: { title, ...meta }, categories: [{ id: 'a', label: 'A' }], questions: ids.map(id => single(`${title}-${id}`)),
});

test('předměty se najdou samy podle souborů a seřadí podle order', async () => {
  const { App } = loadApp({ files: { 'z.json': subject('Zet', { order: 1 }), 'novy.json': subject('Nový'), 'b.json': subject('Bé', { order: 2 }) } });
  await App.Subjects.init();
  assert.deepEqual(plain(App.Subjects.list().map(s => s.id)), ['z', 'b', 'novy']);
  assert.equal(App.Subjects.current().id, 'z');
});

test('rozbitý soubor neshodí ostatní předměty', async () => {
  const { App, toasts } = loadApp({ files: { 'bad.json': { nic: 1 }, 'ok.json': subject('Ok') } });
  await App.Subjects.init();
  assert.equal(App.Subjects.list().length, 1);
  assert.match(toasts[0], /bad\.json/);
});

test('úpravy vestavěného předmětu přežijí obnovení i novou verzi souboru', async () => {
  const first = loadApp({ files: { 's.json': subject('S') } });
  await first.App.Subjects.init();
  const S = first.App.Subjects;
  S.upsertQuestion({ ...plain(S.data().questions[0]), question: 'Upravená' });
  S.deleteQuestions(['S-2']);
  S.upsertQuestion(single(undefined, { question: 'Moje' }));
  const edits = first.stored('nq_subject_edits');

  const next = loadApp({ files: { 's.json': subject('S', {}, ['1', '2', '3']) }, storage: { nq_subject_edits: edits } });
  await next.App.Subjects.init();
  assert.deepEqual(plain(next.App.Subjects.data().questions.map(q => q.question)), ['Upravená', 'Otázka S-3', 'Moje']);

  next.App.Subjects.resetEdits('s');
  assert.equal(next.App.Subjects.data().questions[0].question, 'Otázka S-1');
  assert.equal(next.App.Subjects.isEdited(next.App.Subjects.current()), false);
  assert.deepEqual(next.stored('nq_subject_edits'), {});
});

test('vlastní předmět: vytvoření, úprava, obnovení, smazání', async () => {
  const files = { 's.json': subject('S') };
  const first = loadApp({ files });
  await first.App.Subjects.init();
  const created = first.App.Subjects.create('S', null);
  const category = first.App.Subjects.addCategory('První téma');
  first.App.Subjects.upsertQuestion(single('x', { category }));

  const storage = { nq_custom_subjects: first.stored('nq_custom_subjects'), nq_settings: first.stored('nq_settings') };
  const { App } = loadApp({ files, storage });
  await App.Subjects.init();
  assert.equal(App.Subjects.current().id, created.id);
  assert.equal(App.Subjects.data().questions.length, 1);
  App.Subjects.remove(created.id);
  assert.equal(App.Subjects.current().id, 's');
});

test('vlastní předmět ze starší verze nepřekryje vestavěný', async () => {
  const { App } = loadApp({
    files: { 'ap5pw.json': subject('Nový') },
    storage: { nq_custom_subjects: [{ id: 'ap5pw', label: 'Můj', data: subject('Můj') }], nq_settings: { defaultSubject: 'ap5pw' } },
  });
  await App.Subjects.init();
  assert.deepEqual(plain(App.Subjects.list().map(s => s.id)), ['ap5pw', 'custom:ap5pw']);
  assert.equal(App.Subjects.current().id, 'custom:ap5pw');
});

test('plné úložiště: změna se neprovede a uživatel se to dozví', async () => {
  const { App, sandbox, toasts } = loadApp({ files: { 's.json': subject('S') } });
  await App.Subjects.init();
  sandbox.storageFull = true;
  assert.equal(App.Subjects.deleteQuestions(['S-1']), false);
  assert.equal(App.Subjects.data().questions.length, 2);
  assert.equal(toasts.length, 1);
});

test('filtr leaknutých platí jen u předmětu s částí označených otázek', async () => {
  const mixed = subject('M');
  mixed.questions[0].leaked = true;
  const { App } = loadApp({ files: { 'm.json': mixed, 'n.json': subject('N') } });
  await App.Subjects.init();
  App.State.setSetting('onlyLeaked', true);
  const ids = () => plain(App.LeakedFilter.apply(App.Subjects.data().questions).map(q => q.id));
  assert.deepEqual(ids(), ['M-1']);
  App.Subjects.select('n');
  assert.deepEqual(ids(), ['N-1', 'N-2']);
});

// ── Výsledky ───────────────────────────────────────────────────

test('staré výsledky se zmenší a přiřadí k předmětu', async () => {
  const { App, stored } = loadApp({
    files: { 's.json': subject('S'), 't.json': subject('T') },
    storage: { nq_quiz_results: [{ scorePercent: 50, finishedAt: 1, details: [{ question: single('T-1') }] }] },
  });
  await App.Subjects.init();
  assert.equal(stored('nq_quiz_results')[0].details, undefined);
  assert.equal(App.DB.getQuizResults('t').length, 1);
  assert.equal(App.DB.getQuizResults('s').length, 0);
});

test('ukládá se jen souhrn testu', () => {
  QE.start([single('1')], { subjectId: 's' });
  const { App, stored } = loadApp();
  App.DB.saveQuizResult(QE.submit());
  assert.equal(stored('nq_quiz_results')[0].details, undefined);
  assert.equal(stored('nq_quiz_results')[0].subjectId, 's');
});
