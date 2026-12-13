// Průběh testu - trénink (hned ukáže řešení) a zkouška (řešení až na konci).
window.App = window.App || {};
App.Views = App.Views || {};

App.Views.Quiz = (() => {
  const U = App.Utils;
  const QE = App.QuizEngine;
  const R = App.Router;

  const LOW_TIME_MS = 60_000;

  let _card;
  let _timer = null;

  function init() {
    _card = App.QuestionView.create('quizQuestion', {
      getAnswer: QE.getAnswer,
      setAnswer: QE.setAnswer,
      onSelect: () => render(),
      onInput: _renderControls,
      onEnter: _primaryAction,
      onFlag: _flag,
    });

    R.register('quiz', { enter: () => (QE.getSession() ? render(true) : R.navigate('quiz-setup')), key: _onKey });
    App.Subjects.onChange(() => { QE.destroy(); _stopTimer(); });

    U.el('prevQuestionBtn').addEventListener('click', () => _goTo(QE.getSession().currentIndex - 1));
    U.el('nextQuestionBtn').addEventListener('click', _next);
    U.el('confirmAnswerBtn').addEventListener('click', _confirm);
    U.el('skipBtn').addEventListener('click', _skip);
    U.el('quizPauseBtn').addEventListener('click', _togglePause);
    U.el('quizResumeBtn').addEventListener('click', _togglePause);
    U.el('quizEndBtn').addEventListener('click', () => _finish(true));
    U.el('quizNavGrid').addEventListener('click', e => {
      const btn = e.target.closest('[data-qi]');
      if (btn) _goTo(Number(btn.dataset.qi));
    });
    window.addEventListener('beforeunload', e => {
      if (QE.getSession() && QE.answeredCount()) e.preventDefault();
    });
  }

  function start(questions, { shuffleAnswers, ...options }) {
    const prepared = shuffleAnswers
      ? questions.map(q => ['single', 'multi', 'image'].includes(q.type) ? { ...q, answers: U.shuffle(q.answers) } : q)
      : questions;
    QE.start(prepared, { ...options, subjectId: App.Subjects.current().id });
    _stopTimer();
    _timer = setInterval(_tick, 500);
    R.navigate('quiz');
  }

  // ── Vykreslení ───────────────────────────────────────────────

  function render(animate = false) {
    const session = QE.getSession();
    const question = QE.getQuestion();
    const answer = QE.getAnswer();
    const revealed = QE.isRevealed();
    _card.render(question, {
      answer, revealed, animate,
      number: session.currentIndex + 1,
      flag: QE.isFlagged(),
      state: revealed ? App.Components.resultState(question, answer) : _savedState(answer),
      score: revealed && question.type !== 'open' ? QE.scoreQuestion(question, answer) : null,
      feedback: revealed ? App.Components.feedback(question, answer) : '',
    });
    U.setText('quizProgressText', `${session.currentIndex + 1} / ${session.questions.length}`);
    U.show('quizPaused', QE.isPaused());
    U.show('quizBody', !QE.isPaused());
    U.setText('quizPauseBtn', QE.isPaused() ? 'Pokračovat' : 'Pauza');
    _renderControls();
    _tick();
  }

  const _savedState = answer => ({
    label: App.Questions.isEmptyAnswer(answer) ? 'Dosud nezodpovězeno' : 'Odpověď uložena', tone: '',
  });

  function _renderControls() {
    const session = QE.getSession();
    const needsConfirm = _needsConfirm();
    U.show('confirmAnswerBtn', needsConfirm);
    U.el('confirmAnswerBtn').disabled = !App.Questions.isAnswerComplete(QE.getQuestion(), QE.getAnswer());
    U.show('nextQuestionBtn', !needsConfirm);
    U.setText('nextQuestionBtn', QE.isLast() ? 'Dokončit pokus…' : 'Další stránka');
    U.el('prevQuestionBtn').disabled = session.currentIndex === 0;
    U.show('skipBtn', !QE.isRevealed());
    U.el('quizProgressBar').style.width = `${(QE.answeredCount() / session.questions.length) * 100}%`;
    U.el('quizNavGrid').innerHTML = session.questions
      .map((_, i) => `<button class="${QE.navStatus(i).map(s => `is-${s}`).join(' ')}" data-qi="${i}" aria-label="Otázka ${i + 1}"><span>${i + 1}</span></button>`).join('');
  }

  // V tréninku se odpověď nejdřív potvrdí, aby se ukázalo řešení.
  const _needsConfirm = () => QE.getSession().mode === 'study' && !QE.isRevealed();

  // ── Čas ──────────────────────────────────────────────────────

  function _stopTimer() { clearInterval(_timer); _timer = null; }

  function _tick() {
    if (!QE.getSession()) { _stopTimer(); return; }
    const remaining = QE.remainingMs();
    const el = U.el('quizTimer');
    // Odpočet se zaokrouhluje nahoru, aby "0:00" znamenalo opravdu konec.
    el.textContent = U.formatTime(remaining === null ? QE.elapsedMs() / 1000 : Math.ceil(remaining / 1000));
    const low = remaining !== null && remaining <= LOW_TIME_MS;
    el.classList.toggle('text-red-600', low);
    if (remaining === 0) {
      _finish(false);
      U.showToast('Čas vypršel, test byl odevzdán.', 'warning', 5000);
    }
  }

  function _togglePause() { QE.togglePause(); render(); }

  // ── Akce ─────────────────────────────────────────────────────

  function _goTo(i) { if (!QE.isPaused() && QE.goTo(i)) render(true); }

  function _next() {
    if (QE.isLast()) _finish(true);
    else _goTo(QE.getSession().currentIndex + 1);
  }

  function _skip() {
    if (QE.isRevealed()) return;
    QE.skip();
    _next();
  }

  function _confirm() {
    const question = QE.getQuestion();
    if (!App.Questions.isAnswerComplete(question, QE.getAnswer())) return;
    QE.reveal();
    render();
  }

  function _primaryAction() {
    if (_needsConfirm()) _confirm();
    else _next();
  }

  function _flag() { QE.toggleFlag(); render(); }

  function _finish(ask) {
    if (ask) {
      const left = QE.getSession().questions.length - QE.answeredCount();
      const ok = confirm(left ? `Bez odpovědi: ${left}. Opravdu ukončit test?` : 'Odevzdat test?');
      // Během dotazu mohl vypršet čas a test už je odevzdaný.
      if (!QE.getSession()) return;
      if (!ok) { render(); return; }
    }
    _stopTimer();
    const result = QE.submit();
    App.DB.saveQuizResult(result);
    App.Views.Results.open(result);
  }

  function _onKey(e) {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === 'p') { _togglePause(); return true; }
    if (QE.isPaused()) return false;
    switch (key) {
      case 'Enter': _primaryAction(); return true;
      case 'ArrowRight': if (!_needsConfirm()) _next(); return true;
      case 'ArrowLeft': _goTo(QE.getSession().currentIndex - 1); return true;
      case 's': _skip(); return true;
      case 'f': _flag(); return true;
      default: return _card.handleKey(e);
    }
  }

  return { init, start };
})();
