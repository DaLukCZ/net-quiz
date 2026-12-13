// Nastavení appky a JSON editor předmětu.
window.App = window.App || {};
App.Views = App.Views || {};

App.Views.Settings = (() => {
  const U = App.Utils;
  const R = App.Router;
  const St = App.State;

  const BADGE = 'text-xs px-2.5 py-1 rounded-full font-semibold border';
  const BADGE_OK = 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
  const BADGE_BAD = 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800';

  function init() {
    R.register('settings', { enter: _renderSettings });
    R.register('json-editor', { enter: _renderJson });

    U.el('default-count').addEventListener('change', e => {
      const n = Math.min(200, Math.max(1, Math.round(Number(e.target.value)) || 20));
      e.target.value = n;
      St.setSetting('defaultCount', n);
    });
    U.el('settings-random-toggle').addEventListener('click', function () {
      const on = !U.getToggle(this);
      U.setToggle(this, on);
      St.setSetting('randomize', on);
    });
    U.el('settings-dark-toggle').addEventListener('click', toggleDarkMode);
    U.el('darkModeToggle').addEventListener('click', toggleDarkMode);

    U.el('exportDataBtn').addEventListener('click', exportSubject);
    U.el('clearStatsBtn').addEventListener('click', () => {
      if (!confirm('Smazat výsledky testů a pokrok v učení u všech předmětů? Akce je nevratná.')) return;
      App.DB.clearQuizResults();
      App.DB.clearSRSStates();
      App.SRS.loadStates([]);
      U.showToast('Historie a pokrok smazány', 'info');
    });

    const area = U.el('jsonEditorArea');
    area.addEventListener('input', U.debounce(_checkJson, 300));
    U.el('jsonFormatBtn').addEventListener('click', () => _reformat(2));
    U.el('jsonMinifyBtn').addEventListener('click', () => _reformat(0));
    U.el('jsonApplyBtn').addEventListener('click', _applyJson);
  }

  function _renderSettings() {
    U.el('default-count').value = St.getSetting('defaultCount');
    U.setToggle(U.el('settings-random-toggle'), St.getSetting('randomize'));
    applyDarkMode();
  }

  function applyDarkMode() {
    const dark = St.getSetting('darkMode');
    document.documentElement.classList.toggle('dark', dark);
    U.show('darkIcon', dark);
    U.show('lightIcon', !dark);
    U.setToggle(U.el('settings-dark-toggle'), dark);
  }

  function toggleDarkMode() {
    St.setSetting('darkMode', !St.getSetting('darkMode'));
    applyDarkMode();
  }

  // Export má stejný formát jako soubory v json/, takže ho tam jde rovnou uložit.
  function exportSubject() {
    const subject = App.Subjects.current();
    if (subject) U.downloadJSON(subject.data, `${U.slugify(subject.id.replace('custom:', ''))}.json`);
  }

  // ── JSON editor ──────────────────────────────────────────────

  function _renderJson() {
    if (!App.Subjects.data()) { R.navigate('subjects'); return; }
    U.el('jsonEditorArea').value = JSON.stringify(App.Subjects.data(), null, 2);
    _checkJson();
  }

  function _parseJson() {
    try { return { value: JSON.parse(U.el('jsonEditorArea').value) }; } catch (e) { return { error: e.message }; }
  }

  function _checkJson() {
    const { error } = _parseJson();
    const badge = U.el('jsonValidBadge');
    badge.className = `${BADGE} ${error ? BADGE_BAD : BADGE_OK}`;
    badge.textContent = error ? '✗ Chyba v JSON' : '✓ Validní JSON';
    badge.title = error || '';
    U.setText('jsonCharCount', `${U.el('jsonEditorArea').value.length.toLocaleString('cs')} znaků`);
  }

  function _reformat(indent) {
    const { value, error } = _parseJson();
    if (error) { U.showToast('Chyba v JSON: ' + error, 'error', 6000); return; }
    U.el('jsonEditorArea').value = JSON.stringify(value, null, indent);
    _checkJson();
  }

  function _applyJson() {
    const { value, error } = _parseJson();
    if (error) { U.showToast('Chyba v JSON: ' + error, 'error', 6000); return; }
    try {
      const count = App.Subjects.replaceFromRaw(value);
      if (count === null) return;
      _renderJson();
      U.showToast(`Uloženo: ${U.questionsCount(count)}`, 'success');
    } catch (e) {
      U.showToast('Data nejdou použít: ' + e.message, 'error', 6000);
    }
  }

  return { init, applyDarkMode, exportSubject };
})();
