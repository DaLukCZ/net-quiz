// Adaptivní učení - vybírá otázky podle toho, jak je uživatel umí (viz App.SRS).
window.App = window.App || {};
App.Views = App.Views || {};

App.Views.Adaptive = (() => {
  const U = App.Utils;
  const QE = App.QuizEngine;
  const SRS = App.SRS;
  const R = App.Router;

  const DAY_MS = 86_400_000;
  const MODE_BTN = 'srs-mode-btn px-3 py-1.5 text-sm font-medium transition-colors';
  const RATINGS = ['Neumím', 'Spíš neumím', 'Tak napůl', 'Umím', 'Lehce'];

  let _card;
  let _s = null; // aktuální sezení

  function init() {
    _card = App.QuestionView.create('srsQuestion', {
      getAnswer: () => _s.answer,
      setAnswer: answer => { _s.answer = answer; },
      onSelect: () => _render(),
      onInput: _renderActions,
      onEnter: _reveal,
    });

    R.register('adaptive', { enter: _enter, key: _onKey });
    App.Subjects.onChange(subject => {
      _s = null;
      SRS.loadStates(subject ? App.DB.loadSRSStates(subject.data.questions.map(q => q.id)) : []);
    });

    App.LeakedFilter.onChange(() => {
      if (!_s || _s.finished) return;
      _s.pool = _pool();
      if (R.getCurrent() === 'adaptive') _nextQuestion(); else _s = null;
    });

    document.querySelectorAll('.srs-mode-btn').forEach(btn => btn.addEventListener('click', () => {
      if (_s.finished) _startSession();
      _s.mode = btn.dataset.mode;
      _s.shown.clear();
      _nextQuestion();
    }));
    U.el('srsRatings').addEventListener('click', e => {
      const btn = e.target.closest('[data-rating]');
      if (btn) _rate(Number(btn.dataset.rating));
    });
    U.el('srsConfirmBtn').addEventListener('click', _reveal);
    U.el('adaptiveEndBtn').addEventListener('click', _finish);
    U.el('srsRestartBtn').addEventListener('click', () => { _startSession(); _nextQuestion(); });
  }

  const _pool = () => App.LeakedFilter.apply(App.Subjects.data().questions);

  function _startSession() {
    _s = {
      pool: _pool(), mode: 'adaptive', shown: new Map(),
      question: null, answer: undefined, revealed: false, shownAt: 0,
      count: 0, correct: 0, streak: 0, finished: false,
    };
  }

  // Návrat na stránku pokračuje v rozdělaném sezení.
  function _enter() {
    if (!App.Subjects.data()?.questions.length) {
      U.showToast('Předmět nemá žádné otázky.', 'warning');
      R.navigate('dashboard');
      return;
    }
    if (_s && !_s.finished) { _render(true); return; }
    _startSession();
    _nextQuestion();
  }

  function _nextQuestion() {
    const q = SRS.selectNext(_s.pool, _s.shown, _s.mode);
    _s.question = ['single', 'multi', 'image'].includes(q.type) ? { ...q, answers: U.shuffle(q.answers) } : q;
    _s.answer = undefined;
    _s.revealed = false;
    _s.shownAt = Date.now();
    U.show('srsWarningBanner', false);
    _render(true);
  }

  // ── Vykreslení ───────────────────────────────────────────────

  function _render(animate = false) {
    const { question, answer, revealed, finished } = _s;
    const state = SRS.getState(question.id);
    _card.render(question, {
      answer, revealed, animate,
      number: _s.count + 1,
      state: revealed ? App.Components.resultState(question, answer) : _learningState(state),
      feedback: revealed ? App.Components.feedback(question, answer) : '',
    });

    U.show('srsSession', !finished);
    U.show('adaptiveEndBtn', !finished);
    U.show('srsSessionSummary', finished);
    U.show('srsRatingPanel', revealed);
    _renderActions();
    _renderStats();
    document.querySelectorAll('.srs-mode-btn').forEach(btn => {
      btn.className = `${MODE_BTN} ${btn.dataset.mode === _s.mode ? 'bg-orange-500 text-white' : 'hover:bg-slate-100 dark:hover:bg-gray-800'}`;
    });
  }

  function _renderActions() {
    const open = _s.question.type === 'open';
    U.show('srsActionBar', !_s.revealed);
    const btn = U.el('srsConfirmBtn');
    btn.textContent = open ? 'Ukázat odpověď' : 'Zkontrolovat';
    btn.disabled = !open && !App.Questions.isAnswerComplete(_s.question, _s.answer);
  }

  function _learningState(state) {
    if (!state.timesSeen) return { label: 'Nová otázka', tone: '' };
    if (state.streak >= 4) return { label: 'Zvládnutá', tone: 'ok' };
    if (state.timesWrong > state.timesCorrect) return { label: 'Problematická', tone: 'bad' };
    return { label: `Viděno ${state.timesSeen}×`, tone: '' };
  }

  function _renderStats() {
    const stats = SRS.getStats(_s.pool.map(q => q.id));
    const item = (label, n) => `<span>${label} <strong class="text-slate-800 dark:text-slate-100 tabular-nums">${n}</strong></span>`;
    U.el('srsStatusChips').innerHTML = item('Nové', stats.newCount) + item('K zopakování', stats.dueNow)
      + item('Problematické', stats.struggling) + item('Zvládnuté', stats.mastered);
    U.setText('srsSeenCount', _s.count);
    U.setText('srsCorrectCount', _s.correct);
    U.setText('srsStreakDisplay', _s.streak);
  }

  // ── Odpověď a hodnocení ──────────────────────────────────────

  function _reveal() {
    const { question, answer, revealed } = _s;
    const open = question.type === 'open';
    if (revealed || (!open && !App.Questions.isAnswerComplete(question, answer))) return;
    const answerTime = Date.now() - _s.shownAt;
    _s.revealed = true;
    _render();
    U.el('srsRatings').innerHTML = RATINGS.map((label, i) => `
      <button data-rating="${i + 1}" class="flex flex-col items-center px-2 py-2 rounded-lg border border-slate-300 dark:border-gray-700 hover:border-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors">
        <span class="text-sm font-semibold">${i + 1} · ${label}</span>
        <span class="text-xs text-slate-500 dark:text-slate-400">${_formatInterval(SRS.previewNextInterval(question.id, i + 1))}</span>
      </button>`).join('');
    U.el('srsRatingPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    const state = SRS.getState(question.id);
    const warning = SRS.isSuspiciouslyFast(answerTime) && question.type !== 'boolean'
      ? 'Rychlá odpověď. Ujisti se, že otázku opravdu umíš, a ohodnoť se upřímně.'
      : SRS.isFalseConfidence(state, state.manualRating || 4)
        ? 'Tahle otázka ti dlouhodobě dělá problémy. Zkontroluj si odpověď, než se ohodnotíš.'
        : '';
    U.setText('srsWarningBanner', warning);
    U.show('srsWarningBanner', !!warning);
  }

  function _rate(rating) {
    const { question, answer } = _s;
    const correct = question.type === 'open' ? rating >= 3 : QE.isCorrect(question, answer);
    App.DB.saveSRSState(SRS.updateAfterRating(question.id, rating, correct));
    _s.shown.set(question.id, Date.now());
    _s.count++;
    _s.correct += correct ? 1 : 0;
    _s.streak = correct ? _s.streak + 1 : 0;
    _nextQuestion();
  }

  function _formatInterval(days) {
    if (days === 1) return 'zítra';
    if (days < 14) return U.plural(days, 'den', 'dny', 'dní');
    if (days < 60) return U.plural(Math.round(days / 7), 'týden', 'týdny', 'týdnů');
    return U.plural(Math.round(days / 30), 'měsíc', 'měsíce', 'měsíců');
  }

  function _finish() {
    _s.finished = true;
    U.show('srsWarningBanner', false);
    _render();

    const { count, correct, pool } = _s;
    const pct = count ? Math.round((correct / count) * 100) : 0;
    const now = Date.now();
    const tomorrow = pool.filter(q => {
      const next = SRS.getState(q.id).nextReviewAt;
      return next > now && next <= now + DAY_MS;
    }).length;
    U.el('srsSummaryRows').innerHTML = [
      ['Zodpovězeno', U.questionsCount(count)],
      ['Správně', count ? `${correct} (${pct} %)` : '-'],
      ['Na zítra', `${U.questionsCount(tomorrow)} k zopakování`],
    ].map(([label, value]) => `<tr><th scope="row">${label}</th><td>${value}</td></tr>`).join('');
  }

  function _onKey(e) {
    if (_s.finished) return false;
    if (_s.revealed) {
      if (!/^[1-5]$/.test(e.key)) return false;
      _rate(Number(e.key));
      return true;
    }
    if (e.key === 'Enter') { _reveal(); return true; }
    return _card.handleKey(e);
  }

  return { init };
})();
