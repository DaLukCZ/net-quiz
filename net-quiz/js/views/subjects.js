// Úvodní stránka s předměty, přepínač v menu, přidání a smazání vlastního předmětu.
window.App = window.App || {};
App.Views = App.Views || {};

App.Views.Subjects = (() => {
  const U = App.Utils;
  const R = App.Router;
  const S = App.Subjects;

  // Barvy pruhu na kartách, přiřazují se podle pořadí předmětu.
  const COLORS = ['#d9480f', '#0f6cbf', '#2b7a4b', '#7a3e9d', '#b02a5b', '#3d5a80'];

  function init() {
    R.register('subjects', { enter: render });
    S.onChange(_renderSwitcher);

    ['subjectsGrid', 'subjectSwitchList'].forEach(id => U.el(id).addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (btn) ACTIONS[btn.dataset.action](btn.dataset.subject);
    }));
    U.el('subjectSwitchBtn').addEventListener('click', () => {
      _toggleSwitcher(U.el('subjectSwitchList').classList.contains('hidden'));
    });

    U.el('createSubjectBtn').addEventListener('click', () => {
      U.el('createSubjectForm').classList.toggle('hidden');
      U.show('createSubjectError', false);
      U.el('newSubjectTitle').focus();
    });
    U.el('createSubjectCancel').addEventListener('click', _closeForm);
    U.el('newSubjectFile').addEventListener('change', _showFileName);
    U.el('createSubjectForm').addEventListener('submit', e => { e.preventDefault(); _create(); });
  }

  const ACTIONS = {
    select(id) {
      if (id !== S.current()?.id) {
        if (App.QuizEngine.getSession() && !confirm('Máš rozdělaný test. Přepnutím předmětu ho zahodíš. Pokračovat?')) return;
        S.select(id);
        U.showToast('Předmět přepnut', 'success');
      }
      _toggleSwitcher(false);
      R.navigate('dashboard');
    },
    remove(id) {
      if (!confirm(`Smazat předmět "${S.get(id).data.meta.title}" i s otázkami? Akce je nevratná.`)) return;
      if (S.remove(id)) { render(); U.showToast('Předmět smazán', 'success'); }
    },
    reset(id) {
      if (!confirm('Zahodit všechny tvoje úpravy a vrátit otázky ze souboru?')) return;
      if (S.resetEdits(id)) { render(); U.showToast('Vráceny původní otázky', 'success'); }
    },
  };

  // ── Přepínač v menu ──────────────────────────────────────────

  function _toggleSwitcher(open) {
    U.show('subjectSwitchList', open);
    U.el('subjectSwitchBtn').setAttribute('aria-expanded', String(open));
    U.el('subjectSwitchIcon').classList.toggle('rotate-180', open);
  }

  function _renderSwitcher() {
    const currentId = S.current()?.id;
    U.el('subjectSwitchList').innerHTML = S.list().map((s, i) => {
      const active = s.id === currentId;
      return `
        <button data-action="select" data-subject="${U.escapeHtml(s.id)}" ${active ? 'aria-current="true"' : ''}
          class="w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-sm transition-colors ${active
            ? 'bg-orange-50 dark:bg-orange-900/20 font-semibold' : 'hover:bg-slate-100 dark:hover:bg-gray-800'}">
          <span class="w-2.5 h-2.5 rounded-sm shrink-0" style="background:${COLORS[i % COLORS.length]}"></span>
          <span class="flex-1 min-w-0">${U.escapeHtml(s.data.meta.title)}</span>
          ${active ? '<span class="text-orange-600 dark:text-orange-400" aria-hidden="true">✓</span>' : ''}
        </button>`;
    }).join('');
  }

  // ── Úvodní stránka ───────────────────────────────────────────

  function render() {
    const currentId = S.current()?.id;
    U.el('subjectsGrid').innerHTML = S.list().map((s, i) => _card(s, COLORS[i % COLORS.length], s.id === currentId)).join('')
      || '<p class="text-slate-500 text-sm col-span-full text-center py-12">Žádný předmět. Přidej soubor do složky json/ nebo vytvoř nový.</p>';
    _renderSwitcher();
  }

  function _progress({ id, data }) {
    const states = App.DB.loadSRSStates(data.questions.map(q => q.id));
    const results = App.DB.getQuizResults(id);
    return {
      seen: states.length,
      due: states.filter(s => s.nextReviewAt <= Date.now()).length,
      best: results.length ? Math.max(...results.map(r => r.scorePercent)) : null,
    };
  }

  function _card(subject, color, active) {
    const { meta, questions } = subject.data;
    const { seen, due, best } = _progress(subject);
    const id = U.escapeHtml(subject.id);
    const edited = S.isEdited(subject);
    const link = (action, label) => `<button data-action="${action}" data-subject="${id}" class="text-orange-600 dark:text-orange-400 hover:underline">${label}</button>`;
    const note = subject.custom ? ['Vlastní předmět', link('remove', 'Smazat')]
      : edited ? ['Máš v něm vlastní úpravy', link('reset', 'Zahodit úpravy')] : null;
    return `
      <div class="flex flex-col overflow-hidden rounded-lg border bg-white dark:bg-gray-900 transition-colors ${active
        ? 'border-orange-500' : 'border-slate-200 dark:border-gray-800 hover:border-slate-400 dark:hover:border-gray-600'}">
        <button data-action="select" data-subject="${id}" class="group flex-1 flex flex-col text-left">
          <span class="subject-band w-full flex items-start justify-end p-3" style="background-color:${color}">
            ${active ? '<span class="text-xs font-semibold bg-white text-slate-900 px-2 py-0.5 rounded">Naposledy vybraný</span>' : ''}
          </span>
          <span class="flex-1 flex flex-col w-full p-4">
            <span class="font-bold text-lg leading-snug group-hover:underline">${U.escapeHtml(meta.title)}</span>
            <span class="text-sm text-slate-500 dark:text-slate-400 mt-1">${U.questionsCount(questions.length)}${best === null ? '' : ` · nejlepší test ${best} %`}</span>
            <span class="mt-auto pt-4 w-full">
              <span class="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                <span>Vyzkoušeno ${seen} z ${questions.length}</span>
                ${due ? `<span class="font-semibold text-orange-600 dark:text-orange-400">${due} k zopakování</span>` : ''}
              </span>
              <span class="block h-1.5 rounded-full overflow-hidden bg-slate-200 dark:bg-gray-700">
                <span class="block h-full bg-orange-500" style="width:${questions.length ? (seen / questions.length) * 100 : 0}%"></span>
              </span>
            </span>
          </span>
        </button>
        ${note ? `<div class="flex items-center justify-between gap-2 px-4 py-2.5 text-xs border-t border-slate-200 dark:border-gray-800"><span class="text-slate-500 dark:text-slate-400">${note[0]}</span>${note[1]}</div>` : ''}
      </div>`;
  }

  // ── Nový předmět ─────────────────────────────────────────────

  function _showFileName() {
    U.setText('newSubjectFileName', U.el('newSubjectFile').files[0]?.name || 'Vybrat soubor…');
  }

  function _closeForm() {
    U.el('createSubjectForm').reset();
    _showFileName();
    U.show('createSubjectForm', false);
  }

  function _showError(message) {
    U.setText('createSubjectError', message);
    U.show('createSubjectError', true);
  }

  async function _create() {
    U.show('createSubjectError', false);
    const file = U.el('newSubjectFile').files[0];
    try {
      const raw = file ? JSON.parse(await file.text()) : null;
      const title = U.el('newSubjectTitle').value.trim() || raw?.meta?.title;
      if (!title) { _showError('Zadej název předmětu.'); return; }
      const subject = S.create(title, raw);
      if (!subject) { _showError('Předmět se nevešel do úložiště prohlížeče. Ulož soubor do složky json/ a obnov stránku.'); return; }
      _closeForm();
      R.navigate('dashboard');
      U.showToast(`Předmět "${title}" přidán`, 'success');
    } catch (e) {
      _showError('Soubor nejde použít: ' + e.message);
    }
  }

  return { init };
})();
