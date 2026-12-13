// Výsledek testu, přehled odpovědí a vlastní hodnocení otevřených otázek.
window.App = window.App || {};
App.Views = App.Views || {};

App.Views.Results = (() => {
  const U = App.Utils;
  const R = App.Router;

  let _result = null;
  let _ratings = {}; // index otázky → body 0-1

  function init() {
    R.register('results', { enter: () => { if (!_result) R.navigate('dashboard'); } });
    App.Subjects.onChange(() => { _result = null; });

    U.el('resultReview').addEventListener('click', e => {
      const btn = e.target.closest('[data-rate]');
      if (btn) _rate(btn);
    });
    U.el('retryBtn').addEventListener('click', () => R.navigate('quiz-setup'));
    U.el('retryWrongBtn').addEventListener('click', () => {
      const wrong = _result.details.filter(d => d.correct === false || !d.answered).map(d => d.question);
      App.Views.Quiz.start(wrong, { mode: 'study', shuffleAnswers: App.State.getSetting('randomize') });
    });
  }

  function open(result) {
    _result = result;
    _ratings = {};
    U.el('resultReview').innerHTML = result.details.map(App.Components.review).join('');
    U.show('retryWrongBtn', result.wrong + result.skipped > 0);
    _renderScore();
    R.navigate('results');
  }

  // Souhrnná tabulka jako po odevzdání testu v Moodlu.
  function _renderScore() {
    const r = _result;
    const num = n => n.toLocaleString('cs', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const minimum = r.passRatio === undefined ? '' : `, minimum je ${num(r.passRatio * r.maxScore)}`;
    const badge = (text, ok) => `<strong class="${ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}">${text}</strong>`;
    const rows = [
      ['Dokončeno', new Date(r.finishedAt).toLocaleString('cs-CZ', { dateStyle: 'long', timeStyle: 'short' })],
      ['Délka pokusu', U.formatTime(r.durationMs / 1000)],
      ['Body', `${num(r.totalScore)} / ${num(r.maxScore)}${minimum}`],
      ['Hodnocení', `<strong>${r.scorePercent} %</strong>${r.passed === undefined ? '' : ` · ${badge(r.passed ? 'Splněno' : 'Nesplněno', r.passed)}`}`],
      ['Odpovědi', `${r.correct} správně, ${r.wrong} chybně nebo částečně, ${r.skipped} bez odpovědi`],
    ];
    U.setText('resultTitle', r.mode === 'exam' ? 'Výsledek zkoušky' : 'Výsledek tréninku');
    U.el('resultSummary').innerHTML = rows.map(([label, value]) => `<tr><th scope="row">${label}</th><td>${value}</td></tr>`).join('');
  }

  function _rate(btn) {
    _ratings[Number(btn.dataset.index)] = Number(btn.dataset.rate);
    btn.closest('[data-rating-group]').querySelectorAll('[data-rate]').forEach(b => b.classList.toggle('is-on', b === btn));
    Object.assign(_result, App.QuizEngine.grade(_result.details, _ratings, _result.passRatio));
    App.DB.updateQuizResult(_result.finishedAt, { scorePercent: _result.scorePercent, passed: _result.passed });
    _renderScore();
  }

  return { init, open };
})();
