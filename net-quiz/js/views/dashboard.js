// Dashboard - přehled předmětu: témata, pokrok v učení a poslední testy.
window.App = window.App || {};
App.Views = App.Views || {};

App.Views.Dashboard = (() => {
  const U = App.Utils;
  const R = App.Router;

  function init() {
    R.register('dashboard', { enter: render });
    U.el('categoryGrid').addEventListener('click', e => {
      const chip = e.target.closest('[data-cat]');
      if (!chip) return;
      // Předmět bez procházení otázek (AP5AC) má teorii v „Na naučení“.
      if (App.Features.isHidden('browse')) R.navigate(App.Features.has('learn') ? 'ac-learn' : 'dashboard');
      else App.Views.Browse.open({ categoryId: chip.dataset.cat });
    });
  }

  function render() {
    const subject = App.Subjects.current();
    if (!subject) { R.navigate('subjects'); return; }
    const { meta, questions, categories } = subject.data;
    const results = App.DB.getQuizResults(subject.id);

    U.setText('dashboardTitle', meta.title);
    U.show('resumeQuizBtn', !!App.QuizEngine.getSession());

    const exam = meta.exam;
    U.setText('dashboardExam', exam && [
      `Zkouška: ${U.questionsCount(exam.questions)} za ${exam.minutes} minut`,
      exam.minPoints && `minimum ${exam.minPoints.toLocaleString('cs')} bodu`,
    ].filter(Boolean).join(', '));
    U.show('dashboardExam', !!exam);

    const progress = App.SRS.getStats(questions.map(q => q.id));
    U.setText('progressSeen', `${progress.seen} z ${progress.total}`);
    U.el('progressBar').style.width = `${progress.total ? (progress.seen / progress.total) * 100 : 0}%`;
    U.setText('statDue', progress.dueNow);
    U.setText('statMastered', progress.mastered);
    U.setText('statAttempts', results.length);
    U.setText('statBestScore', results.length ? Math.max(...results.map(r => r.scorePercent)) + ' %' : '-');

    U.el('categoryGrid').innerHTML = categories.map(c => _topic(c, questions.filter(q => q.category === c.id))).join('')
      || '<p class="text-sm text-slate-500 p-4">Předmět zatím nemá žádné otázky. Přidej je ve Správě otázek.</p>';
    U.el('recentResults').innerHTML = results.slice(0, 5).map(App.Stats.resultRow).join('')
      || '<p class="text-sm text-slate-500 dark:text-slate-400 px-2">Zatím žádný. Výsledky testů se ukážou tady.</p>';
  }

  function _topic(category, questions) {
    if (!questions.length) return '';
    const { seen, total } = App.SRS.getStats(questions.map(q => q.id));
    return `
      <button type="button" data-cat="${U.escapeHtml(category.id)}" class="w-full flex items-center gap-4 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-gray-800 transition-colors">
        <span class="flex-1 min-w-0 font-medium text-orange-600 dark:text-orange-400">${U.escapeHtml(category.label)}</span>
        <span class="hidden sm:block w-24 h-1.5 bg-slate-200 dark:bg-gray-700 rounded-full overflow-hidden" title="Vyzkoušeno ${seen} z ${total}">
          <span class="block h-full bg-orange-500" style="width:${(seen / total) * 100}%"></span>
        </span>
        <span class="w-20 text-right text-sm text-slate-500 dark:text-slate-400 tabular-nums">${U.questionsCount(total)}</span>
      </button>`;
  }

  return { init };
})();
