// Nastavení kvízu - režim, filtry, počet otázek a časový limit.
window.App = window.App || {};
App.Views = App.Views || {};

App.Views.QuizSetup = (() => {
  const U = App.Utils;
  const R = App.Router;
  const St = App.State;

  const START_LABEL = { browse: 'Procházet →', study: 'Začít trénink →', exam: 'Spustit zkoušku →' };
  const CARD = 'mode-card border-2 rounded-xl p-3 h-full transition-all';
  const CARD_ACTIVE = 'border-orange-500 bg-orange-50 dark:bg-orange-900/20';
  const CARD_IDLE = 'border-slate-200 dark:border-gray-700';

  // Kolik otázek uživatel chce. Posuvník může ukazovat míň, když filtr víc nenabízí.
  let _wantedCount = null;
  let _pool = [];

  const _checked = cls => [...document.querySelectorAll(`.${cls}:checked`)].map(c => c.value).filter(Boolean);
  const _mode = () => document.querySelector('input[name="quizMode"]:checked').value;

  function init() {
    R.register('quiz-setup', { enter: render });
    App.Subjects.onChange(() => { _wantedCount = null; });
    App.LeakedFilter.onChange(() => { if (R.getCurrent() === 'quiz-setup') _refresh(); });

    document.querySelectorAll('input[name="quizMode"]').forEach(r => r.addEventListener('change', () => {
      if (_mode() === 'exam') _applyExamPreset();
      _refresh();
    }));
    document.querySelectorAll('.diff-filter, .srs-filter').forEach(cb => cb.addEventListener('change', _refresh));

    const count = U.el('setup-count');
    count.addEventListener('input', () => { _wantedCount = Number(count.value); _refresh(); });

    U.el('setup-categories').addEventListener('change', e => {
      // "Vše" a konkrétní kategorie se navzájem vylučují.
      const all = U.el('cat-all');
      if (e.target === all) document.querySelectorAll('.cat-filter').forEach(cb => { cb.checked = cb === all; });
      else all.checked = !_checked('cat-filter').length;
      _refresh();
    });

    U.el('toggle-randomize').addEventListener('click', function () { U.setToggle(this, !U.getToggle(this)); });
    U.el('examPresetBtn').addEventListener('click', () => { _applyExamPreset(); _refresh(); });
    U.el('startQuizBtn').addEventListener('click', _start);
  }

  function render() {
    const data = App.Subjects.data();
    if (!data) { R.navigate('subjects'); return; }
    if (_wantedCount === null) _wantedCount = St.getSetting('defaultCount');
    U.setToggle(U.el('toggle-randomize'), St.getSetting('randomize'));

    const chip = (id, value, label, checked) => `<label class="cursor-pointer"><input type="checkbox" ${id} class="peer sr-only cat-filter" value="${U.escapeHtml(value)}" ${checked ? 'checked' : ''}><span class="inline-block px-3 py-1.5 rounded-full text-sm border-2 transition-all border-slate-200 dark:border-gray-700 text-slate-600 dark:text-slate-400 peer-checked:border-orange-500 peer-checked:bg-orange-50 dark:peer-checked:bg-orange-900/20 peer-checked:text-orange-700 dark:peer-checked:text-orange-300 peer-checked:font-medium peer-focus-visible:ring-2 peer-focus-visible:ring-orange-300">${U.escapeHtml(label)}</span></label>`;
    U.el('setup-categories').innerHTML = chip('id="cat-all"', '', 'Vše', true)
      + data.categories.map(c => chip('', c.id, c.label, false)).join('');

    const exam = data.meta.exam;
    U.show('examPresetBtn', !!exam);
    if (exam) U.setText('examPresetBtn', `Jako u zkoušky: ${U.questionsCount(exam.questions)}, ${exam.minutes} min`);
    if (_mode() === 'exam') _applyExamPreset();
    _refresh();
  }

  function _applyExamPreset() {
    const exam = App.Subjects.data().meta.exam;
    U.el('setup-minutes').value = exam?.minutes ?? 0;
    if (exam) _wantedCount = exam.questions;
  }

  function _refresh() {
    const mode = _mode();
    document.querySelectorAll('.mode-option').forEach(option => {
      const active = option.querySelector('input').checked;
      option.querySelector('.mode-card').className = `${CARD} ${active ? CARD_ACTIVE : CARD_IDLE}`;
    });
    U.show('setup-count-section', mode !== 'browse');
    U.show('setup-exam-section', mode === 'exam');
    U.show('setup-randomize-section', mode !== 'browse');

    document.querySelectorAll('.diff-filter, .srs-filter').forEach(cb => {
      cb.nextElementSibling.style.opacity = cb.checked ? '1' : '0.45';
    });

    _pool = App.Questions.filter(App.LeakedFilter.apply(App.Subjects.data().questions), {
      categories: _checked('cat-filter'),
      difficulties: _checked('diff-filter'),
      performance: _checked('srs-filter'),
    }, App.SRS.getState);

    const slider = U.el('setup-count');
    const used = Math.min(_wantedCount, _pool.length);
    slider.max = Math.max(1, _pool.length);
    slider.value = used;
    U.setText('setup-count-display', used);

    const start = U.el('startQuizBtn');
    start.textContent = START_LABEL[mode];
    start.disabled = !_pool.length;
    U.setText('filterCountDisplay', !_pool.length ? 'Žádné otázky neodpovídají filtru'
      : mode === 'browse' ? U.questionsCount(_pool.length) : `${used} z ${_pool.length} otázek`);
    U.el('filterCountDisplay').classList.toggle('text-red-500', !_pool.length);
  }

  function _start() {
    const mode = _mode();
    const { meta, categories } = App.Subjects.data();
    if (mode === 'browse') {
      App.Views.Browse.open({ questions: App.Questions.sortByCategory(_pool, categories) });
      return;
    }

    const randomize = U.getToggle(U.el('toggle-randomize'));
    const questions = (randomize ? U.shuffle(_pool) : _pool).slice(0, _wantedCount);
    const minutes = mode === 'exam' ? Math.max(0, Number(U.el('setup-minutes').value) || 0) : 0;
    const exam = meta.exam;
    App.Views.Quiz.start(questions, {
      mode,
      shuffleAnswers: randomize,
      limitMs: minutes * 60_000,
      passRatio: mode === 'exam' && exam?.minPoints ? exam.minPoints / exam.questions : undefined,
    });
  }

  return { init };
})();
