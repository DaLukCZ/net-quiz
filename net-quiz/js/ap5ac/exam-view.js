// AP5AC - Zkouška nanečisto ve formátu papíru: 4 příklady po 3 b a 4 teoretické otázky z leaků po 2 b.
// Příklady se vyhodnotí po odevzdání (poměr správných řádků × 3 b), teorii si student ohodnotí sám.
window.App = window.App || {};
App.Views = App.Views || {};

App.Views.ACExam = (() => {
  const U = App.Utils;
  const L = App.AC.Logic;
  const BTN = App.AC.Exercise.BTN;
  const PRIMARY = 'bg-orange-500 hover:bg-orange-600 text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors';
  // Jeden příklad z každé skupiny, jako 1.–4. otázka na papíře.
  const SLOTS = [['zen', 'lim', 'par'], ['se', 'ser', 'sc'], ['ad', 'dmx', 'hs', 'mux', 'fa'], ['cnt', 'rek', 'kmap']];

  let _root = null;
  let _exam = null; // { examples: [{ key, ctl }], theory: [{ question, model }], ratings, startedAt, timer, submitted, finishedAt }
  let _useTimer = false;

  function init() {
    _root = U.el('acExamRoot');
    App.Router.register('ac-exam', { enter: () => { if (!_exam) _renderIntro(); } });
    App.Subjects.onChange(() => { _stopTimer(); _exam = null; });
    _root.addEventListener('click', _onClick);
  }

  function _renderIntro() {
    const E = L.EXAM;
    _root.innerHTML = `
      <section class="bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-lg p-5 max-w-2xl">
        <h2 class="font-semibold text-lg mb-2">Jak to probíhá</h2>
        <ul class="list-disc ml-5 text-sm space-y-1 mb-4">
          <li>${E.examples} příklady po ${E.examplePoints} b (diody, tranzistor, A/D nebo číslicovka, čítač / rekodér / K-mapa) a ${E.theory} teoretické otázky z leaků po ${E.theoryPoints} b, celkem ${E.max} b.</li>
          <li>Příklady se vyhodnotí až po odevzdání, každý řádek jen jednou. Body = podíl správných řádků × ${E.examplePoints}.</li>
          <li>Teorii napiš vlastními slovy, po odevzdání ji porovnej se vzorovou odpovědí a ohodnoť 0 / 1 / 2 b.</li>
          <li>Hodnocení: A 20–18, B 17–16, C 15–14, D 13–11, E 10–7, F 6–0. Na E je potřeba aspoň ${E.minTotal} b celkem a z toho aspoň ${E.minExamples} b z příkladů.</li>
        </ul>
        <label class="flex items-center gap-2 text-sm mb-4"><input type="checkbox" data-timer ${_useTimer ? 'checked' : ''}> Stopky (měří, jak dlouho ti to trvá)</label>
        <button type="button" class="${PRIMARY}" data-act="start">Začít zkoušku</button>
      </section>`;
  }

  // ── Průběh ────────────────────────────────────────────────────

  function _start() {
    _stopTimer();
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const examples = SLOTS.map(slot => ({ key: pick(slot) }));
    _exam = { examples, theory: _pickTheory(), ratings: {}, startedAt: Date.now(), submitted: false };

    _root.innerHTML = `
      <div class="flex justify-end -mt-12 mb-6 ${_useTimer ? '' : 'hidden'}">
        <span class="text-sm font-semibold tabular-nums" title="Stopky" data-clock>0:00</span>
      </div>
      <div data-summary></div>
      ${examples.map((_, i) => `<section class="ac-panel" data-example="${i}"></section>`).join('')}
      <h3 class="font-semibold text-lg mt-6 mb-2">Teorie (${L.EXAM.theory} × ${L.EXAM.theoryPoints} b)</h3>
      ${_exam.theory.map(_theoryHtml).join('')}
      <div class="flex flex-wrap gap-2 mt-4" data-actions>
        <button type="button" class="${PRIMARY}" data-act="submit">Odevzdat</button>
      </div>`;
    examples.forEach((ex, i) => {
      const box = _root.querySelector(`[data-example="${i}"]`);
      ex.ctl = App.AC.Exercise.create(box, { key: ex.key, gen: App.AC.Generators.GEN[ex.key](), exam: true });
      box.querySelector('h3').insertAdjacentHTML('afterbegin', `<span class="ac-num mr-2">${i + 1}</span>`);
    });
    if (_useTimer) {
      const clock = _root.querySelector('[data-clock]');
      _exam.timer = setInterval(() => { clock.textContent = U.formatTime((Date.now() - _exam.startedAt) / 1000); }, 1000);
    }
    window.scrollTo(0, 0);
  }

  // 4 různé teoretické otázky přesně ve znění z leaků.
  function _pickTheory() {
    const questions = App.Subjects.data().questions;
    const byNumber = new Map(questions.filter(q => q.learn).map(q => [q.learn.n, q]));
    const pool = U.shuffle(questions.filter(q => q.leakOf && byNumber.has(q.leakOf)));
    const used = new Set();
    const picked = [];
    for (const q of pool) {
      if (used.has(q.leakOf)) continue;
      used.add(q.leakOf);
      picked.push({ question: q, model: byNumber.get(q.leakOf) });
      if (picked.length === L.EXAM.theory) break;
    }
    return picked;
  }

  function _theoryHtml({ question }, i) {
    return `
      <section class="ac-panel" data-theory="${i}">
        <div class="flex flex-wrap items-baseline gap-2 mb-2">
          <span class="ac-num">${L.EXAM.examples + i + 1}</span>
          <span class="flex-1 font-semibold">${U.escapeHtml(question.question)}</span>
        </div>
        <textarea rows="4" class="ac-input w-full" aria-label="Tvoje odpověď" placeholder="Napiš stručnou odpověď (na papíře i s obrázkem)…"></textarea>
        <div data-model class="hidden"></div>
      </section>`;
  }

  function _submit() {
    if (!_exam || _exam.submitted) return;
    _exam.submitted = true;
    _exam.finishedAt = new Date().toISOString();
    _stopTimer();
    _exam.examples.forEach(ex => { ex.result = ex.ctl.submit(); });
    _exam.theory.forEach((t, i) => {
      const box = _root.querySelector(`[data-theory="${i}"]`);
      box.querySelector('textarea').disabled = true;
      const model = box.querySelector('[data-model]');
      model.innerHTML = _modelHtml(t.model, i);
      model.classList.remove('hidden');
    });
    _root.querySelector('[data-actions]').innerHTML = `
      <button type="button" class="${PRIMARY}" data-act="start">Nová zkouška</button>
      <button type="button" class="${BTN}" data-view="ac-drill">Procvičit příklady</button>`;
    App.DB.saveQuizResult({ subjectId: App.Subjects.current().id, mode: 'exam', ..._score(), durationMs: Date.now() - _exam.startedAt, finishedAt: _exam.finishedAt });
    _renderSummary();
    window.scrollTo(0, 0);
  }

  // Vzorová odpověď z Na naučení a tlačítka pro vlastní hodnocení.
  function _modelHtml(q, i) {
    const x = q.learn;
    const rich = s => U.escapeHtml(s ?? '').replace(/&lt;(\/?)(b|i|sub|sup|br)&gt;/g, '<$1$2>');
    return `
      <div class="ac-sol mt-2">
        <b>Vzorová odpověď</b> (otázka ${x.n} ze seznamu):
        <p class="mt-1">${rich(x.a)}</p>
        ${x.extra ? `<p class="mt-1">${rich(x.extra)}</p>` : ''}
        ${x.draw ? `<p class="mt-1"><b>Nakresli:</b> ${rich(x.draw)}</p>` : ''}
        ${(q.answerImages || []).map(src => `<img class="ac-learn-img" src="${U.escapeHtml(src)}" alt="Obrázek k odpovědi" loading="lazy">`).join('')}
        ${x.video ? App.Views.ACLearn.videoHtml(x.video) : ''}
      </div>
      <div class="flex flex-wrap items-center gap-2 mt-2" data-rating="${i}">
        <span class="text-sm">Kolik bys dostal?</span>
        ${[0, 1, 2].map(p => `<button type="button" class="${BTN}" data-rate="${p}" data-index="${i}">${p} b</button>`).join('')}
      </div>`;
  }

  function _rate(btn) {
    const i = Number(btn.dataset.index);
    _exam.ratings[i] = Number(btn.dataset.rate);
    btn.closest('[data-rating]').querySelectorAll('[data-rate]').forEach(b => b.classList.toggle('is-on', b === btn));
    App.DB.updateQuizResult(_exam.finishedAt, { scorePercent: _score().scorePercent, passed: _score().passed });
    _renderSummary();
  }

  // ── Hodnocení ─────────────────────────────────────────────────

  function _points() {
    const E = L.EXAM;
    const examples = _exam.examples.map(ex => ex.result.total ? ex.result.got / ex.result.total * E.examplePoints : 0);
    const theory = _exam.theory.map((_, i) => _exam.ratings[i] ?? null);
    const exSum = examples.reduce((a, b) => a + b, 0);
    const thSum = theory.reduce((a, b) => a + (b ?? 0), 0);
    return { examples, theory, exSum, thSum, total: exSum + thSum, rated: theory.every(t => t !== null) };
  }

  // Souhrn pro historii testů (Přehled a Statistiky).
  function _score() {
    const p = _points();
    const E = L.EXAM;
    const full = p.examples.filter(x => x >= E.examplePoints - 1e-9).length + p.theory.filter(t => t === E.theoryPoints).length;
    return {
      totalQuestions: E.examples + E.theory,
      scorePercent: Math.round(p.total / E.max * 100),
      correct: full,
      wrong: E.examples + E.theory - full,
      skipped: 0,
      passed: L.examGrade(p.total, p.exSum) !== 'F',
    };
  }

  function _renderSummary() {
    const p = _points();
    const E = L.EXAM;
    const num = n => n.toLocaleString('cs', { maximumFractionDigits: 1 });
    const grade = L.examGrade(p.total, p.exSum);
    const pass = grade !== 'F';
    const why = pass ? '' : p.exSum < E.minExamples
      ? ` (z příkladů máš ${num(p.exSum)} b, potřeba je aspoň ${E.minExamples})`
      : ` (celkem ${num(p.total)} b, potřeba je aspoň ${E.minTotal})`;
    const rows = [
      ['Příklady', `${p.examples.map(num).join(' + ')} = <strong>${num(p.exSum)} / ${E.examples * E.examplePoints} b</strong>`],
      ['Teorie', p.rated
        ? `${p.theory.join(' + ')} = <strong>${p.thSum} / ${E.theory * E.theoryPoints} b</strong>`
        : `<strong>${p.thSum} / ${E.theory * E.theoryPoints} b</strong>, ohodnoť ještě ${p.theory.filter(t => t === null).length} ${p.theory.filter(t => t === null).length === 1 ? 'otázku' : 'otázky'} dole`],
      ['Celkem', `<strong>${num(p.total)} / ${E.max} b</strong>`],
      ['Známka', `<strong>${grade}</strong> · <strong class="${pass ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}">${pass ? 'Stačí na E' : 'Nestačí na E'}</strong>${why}`],
      ['Délka', U.formatTime((new Date(_exam.finishedAt) - _exam.startedAt) / 1000)],
    ];
    _root.querySelector('[data-summary]').innerHTML = `
      <h3 class="font-semibold text-lg mb-2">Výsledek</h3>
      <table class="summary mb-6"><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;
  }

  function _stopTimer() {
    if (_exam?.timer) clearInterval(_exam.timer);
  }

  function _onClick(e) {
    const t = e.target;
    if (t.matches('[data-timer]')) { _useTimer = t.checked; return; }
    const b = t.closest('button');
    if (!b) return;
    if (b.dataset.act === 'start') _start();
    if (b.dataset.act === 'submit') {
      if (confirm('Odevzdat zkoušku? Odpovědi už nepůjde změnit.')) _submit();
    }
    if (b.dataset.rate !== undefined && _exam?.submitted) _rate(b);
  }

  return { init };
})();
