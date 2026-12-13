// Kvíz - stav testu, čas, navigace a vyhodnocení. Nesahá na stránku.
// Očekává otázky v jednotném tvaru z App.Questions.
window.App = window.App || {};

App.QuizEngine = (() => {
  const { isEmptyAnswer } = App.Questions;

  let _session = null;

  // ── Vyhodnocení ──────────────────────────────────────────────

  // U psaných odpovědí nerozhoduje velikost písmen, diakritika ani mezery navíc.
  function _plain(text) {
    return String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function isCorrect(question, answer) {
    if (isEmptyAnswer(answer)) return false;
    switch (question.type) {
      case 'single':
      case 'image':
        return !!question.answers[answer]?.correct;
      case 'multi':
        return question.answers.every((a, i) => !!a.correct === answer.includes(i));
      case 'boolean':
        return String(answer) === String(question.correct);
      case 'number':
        return Math.abs(Number(answer) - question.correct) <= (question.tolerance || 0);
      case 'text':
        return question.correct.some(c => _plain(c) === _plain(answer));
      case 'fillcode':
        return question.blanks.every((blank, i) => answer[i] === blank);
      case 'open':
        return true; // hodnotí se sám
      default:
        return false;
    }
  }

  // Body 0-1. U multi se za špatně zaškrtnutou odpověď strhává půl bodu.
  function scoreQuestion(question, answer) {
    if (isEmptyAnswer(answer) || question.type === 'open') return 0;
    if (question.type === 'multi') {
      const correct = question.answers.filter(a => a.correct).length;
      const score = answer.reduce((sum, i) => sum + (question.answers[i]?.correct ? 1 / correct : -0.5), 0);
      return Math.max(0, Math.min(1, score));
    }
    if (question.type === 'fillcode') {
      return question.blanks.filter((blank, i) => answer[i] === blank).length / question.blanks.length;
    }
    return isCorrect(question, answer) ? 1 : 0;
  }

  // ── Průběh ───────────────────────────────────────────────────

  // options: mode 'study' | 'exam', subjectId, limitMs (0 = bez limitu), passRatio (0-1)
  function start(questions, options = {}) {
    _session = {
      mode: options.mode || 'study',
      subjectId: options.subjectId,
      limitMs: options.limitMs || 0,
      passRatio: options.passRatio,
      questions,
      currentIndex: 0,
      answers: {},
      revealed: {},
      flagged: new Set(),
      elapsedMs: 0,
      runningSince: Date.now(), // null = pauza
    };
    return _session;
  }

  const getSession = () => _session;
  const getQuestion = () => _session?.questions[_session.currentIndex] || null;
  const getAnswer = () => _session?.answers[_session.currentIndex];
  const isRevealed = () => !!_session?.revealed[_session.currentIndex];
  const isPaused = () => !!_session && _session.runningSince === null;
  const isLast = () => _session.currentIndex === _session.questions.length - 1;
  const answeredCount = () => Object.keys(_session.answers).length;

  function setAnswer(answer) {
    if (!_session || isPaused() || isRevealed()) return;
    const i = _session.currentIndex;
    if (isEmptyAnswer(answer)) delete _session.answers[i];
    else _session.answers[i] = answer;
  }

  function reveal() { _session.revealed[_session.currentIndex] = true; }

  function skip() {
    if (!isRevealed()) delete _session.answers[_session.currentIndex];
  }

  function toggleFlag() {
    const i = _session.currentIndex;
    if (!_session.flagged.delete(i)) _session.flagged.add(i);
    return _session.flagged.has(i);
  }

  const isFlagged = () => !!_session?.flagged.has(_session.currentIndex);

  function goTo(i) {
    if (!_session || i < 0 || i >= _session.questions.length) return false;
    _session.currentIndex = i;
    return true;
  }

  // ── Čas ──────────────────────────────────────────────────────

  function elapsedMs(now = Date.now()) {
    return _session.elapsedMs + (isPaused() ? 0 : now - _session.runningSince);
  }

  function remainingMs(now = Date.now()) {
    return _session.limitMs ? Math.max(0, _session.limitMs - elapsedMs(now)) : null;
  }

  function togglePause(now = Date.now()) {
    if (isPaused()) _session.runningSince = now;
    else { _session.elapsedMs = elapsedMs(now); _session.runningSince = null; }
    return isPaused();
  }

  // ── Výsledek ─────────────────────────────────────────────────

  // Vlaječka, aktuální otázka a stav odpovědi platí zároveň, proto seznam.
  function navStatus(i) {
    const status = [];
    if (i === _session.currentIndex) status.push('current');
    if (_session.flagged.has(i)) status.push('flagged');
    if (_session.answers[i] !== undefined) {
      const question = _session.questions[i];
      status.push(!_session.revealed[i] || question.type === 'open' ? 'answered'
        : isCorrect(question, _session.answers[i]) ? 'correct' : 'wrong');
    }
    return status;
  }

  function submit(now = Date.now()) {
    if (!_session) return null;
    const { questions, answers, mode, subjectId, passRatio } = _session;

    const details = questions.map((question, index) => {
      const answer = answers[index];
      const answered = answer !== undefined;
      return {
        question, answer, index, answered,
        correct: answered && question.type !== 'open' ? isCorrect(question, answer) : null,
        score: scoreQuestion(question, answer),
      };
    });

    const result = {
      subjectId, mode, passRatio, details,
      totalQuestions: questions.length,
      correct: details.filter(d => d.correct === true).length,
      wrong: details.filter(d => d.correct === false).length,
      skipped: details.filter(d => !d.answered).length,
      durationMs: elapsedMs(now),
      finishedAt: now,
      ...grade(details, {}, passRatio),
    };
    _session = null;
    return result;
  }

  // ratings: { index otevřené otázky: body 0-1 }. Neohodnocená zodpovězená otevřená otázka se
  // do skóre nepočítá, nezodpovězená je za 0 bodů jako každá jiná.
  function grade(details, ratings, passRatio) {
    const counted = details.filter(d => d.question.type !== 'open' || !d.answered || ratings[d.index] !== undefined);
    const totalScore = counted.reduce((sum, d) => sum + (ratings[d.index] ?? d.score), 0);
    const ratio = counted.length ? totalScore / counted.length : 0;
    return {
      totalScore,
      maxScore: counted.length,
      scorePercent: Math.round(ratio * 100),
      // Tolerance kvůli zaokrouhlování desetinných čísel.
      passed: passRatio === undefined ? undefined : ratio + 1e-9 >= passRatio,
    };
  }

  function destroy() { _session = null; }

  return {
    isCorrect, scoreQuestion, start, grade,
    getSession, getQuestion, getAnswer, isRevealed, isPaused, isLast, answeredCount,
    setAnswer, reveal, skip, toggleFlag, isFlagged, goTo,
    elapsedMs, remainingMs, togglePause,
    navStatus, submit, destroy,
  };
})();
