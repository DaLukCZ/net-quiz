// Statistiky aktuálního předmětu - výsledky testů a úspěšnost v adaptivním učení.
window.App = window.App || {};

App.Stats = (() => {
  const U = App.Utils;

  const NO_DATA = '<p class="text-slate-400 text-sm">Zatím žádná data.</p>';
  const GOOD = { text: 'text-emerald-600 dark:text-emerald-400', bar: 'bg-emerald-500' };
  const OK = { text: 'text-orange-600 dark:text-orange-400', bar: 'bg-orange-500' };
  const BAD = { text: 'text-red-600 dark:text-red-400', bar: 'bg-red-500' };
  const _level = pct => pct >= 75 ? GOOD : pct >= 50 ? OK : BAD;

  function init() {
    App.Router.register('stats', { enter: render });
    U.el('clearHistoryBtn').addEventListener('click', () => {
      const subject = App.Subjects.current();
      if (!confirm(`Smazat výsledky testů a pokrok v učení pro "${subject.data.meta.title}"? Akce je nevratná.`)) return;
      App.DB.clearQuizResults(subject.id);
      App.DB.clearSRSStates(subject.data.questions.map(q => q.id));
      App.SRS.loadStates([]);
      render();
      U.showToast('Statistiky předmětu smazány', 'info');
    });
  }

  function render() {
    const subject = App.Subjects.current();
    if (!subject) { App.Router.navigate('subjects'); return; }
    const results = App.DB.getQuizResults(subject.id);
    const sum = key => results.reduce((total, r) => total + (r[key] || 0), 0);
    const answered = sum('correct') + sum('wrong');

    U.setText('statsSubject', subject.data.meta.title);
    U.setText('statsAttempts', results.length);
    U.setText('statsAvgScore', results.length ? Math.round(sum('scorePercent') / results.length) + '%' : '-');
    U.setText('statsTotalAnswered', answered);
    U.setText('statsAccuracy', answered ? Math.round((sum('correct') / answered) * 100) + '%' : '-');
    U.el('statsHistory').innerHTML = results.length ? results.slice(0, 20).map(resultRow).join('') : NO_DATA;
    U.el('statsCategoryBreakdown').innerHTML = _categoryBreakdown(subject.data) || NO_DATA;
  }

  function _categoryBreakdown({ categories, questions }) {
    const stats = new Map(categories.map(c => [c.id, { label: c.label, correct: 0, total: 0, unseen: 0, count: 0 }]));
    questions.forEach(q => {
      const c = stats.get(q.category);
      const s = App.SRS.getState(q.id);
      c.count++;
      c.correct += s.timesCorrect;
      c.total += s.timesSeen;
      if (!s.timesSeen) c.unseen++;
    });

    return [...stats.values()].filter(c => c.count).sort((a, b) => b.total - a.total).map(c => {
      const pct = c.total ? Math.round((c.correct / c.total) * 100) : 0;
      const level = _level(pct);
      return `
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <span class="text-sm font-medium">${U.escapeHtml(c.label)}</span>
            ${c.total ? `<span class="text-sm font-semibold ${level.text}">${pct}%</span>` : '<span class="text-sm text-slate-400">nevyzkoušeno</span>'}
          </div>
          <div class="h-2 bg-slate-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <div class="progress-fill h-full ${level.bar} rounded-full" style="width:${pct}%"></div>
          </div>
          ${c.total ? `<div class="text-xs text-slate-400 mt-1">${c.correct} / ${c.total} správně · nových zbývá ${c.unseen}</div>` : ''}
        </div>`;
    }).join('');
  }

  // Řádek s výsledkem testu (používá ho i dashboard).
  function resultRow(r) {
    const level = _level(r.scorePercent);
    const date = new Date(r.finishedAt).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const mode = r.mode === 'exam'
      ? '<span class="text-xs bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 px-2 py-0.5 rounded-full font-medium">Zkouška</span>'
      : '<span class="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full font-medium">Trénink</span>';
    const passed = r.passed === undefined ? '' : `<span class="text-xs font-semibold ${r.passed ? GOOD.text : BAD.text}">${r.passed ? 'splněno' : 'nesplněno'}</span>`;
    return `
      <div class="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-gray-800 transition-colors">
        <div class="w-14 h-12 rounded-xl bg-slate-100 dark:bg-gray-800 flex items-center justify-center shrink-0">
          <span class="text-lg font-black ${level.text}">${r.scorePercent}%</span>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 mb-0.5 flex-wrap">${mode}${passed}<span class="text-xs text-slate-400">${date}</span></div>
          <div class="text-sm text-slate-600 dark:text-slate-400">${r.correct} správně · ${r.wrong} špatně · ${U.questionsCount(r.totalQuestions)}</div>
        </div>
      </div>`;
  }

  return { init, resultRow };
})();
