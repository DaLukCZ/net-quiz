// Studijní materiály - PDF ze složky pdf/ a soubory přidané na jedno sezení.
window.App = window.App || {};
App.Views = App.Views || {};

App.Views.Materials = (() => {
  const U = App.Utils;
  const FOLDER = '../pdf/';
  const TAB = 'mat-tab shrink-0 px-4 py-2.5 text-sm font-semibold rounded-t-lg border-b-2 -mb-px transition-colors';
  const TAB_ON = 'border-orange-500 text-orange-600 dark:text-orange-400 bg-white dark:bg-gray-900';
  const TAB_OFF = 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:border-slate-300';

  let _files = null;     // PDF ve složce, načtou se až při prvním otevření
  const _uploaded = [];  // { name, url }
  let _tabs = [];
  let _activeUrl = null;

  function init() {
    App.Router.register('materials', { enter: render });
    App.Subjects.onChange(() => { _activeUrl = null; });
    U.el('mat-tabs').addEventListener('click', e => {
      const tab = e.target.closest('[data-tab]');
      if (tab) _open(_tabs[Number(tab.dataset.tab)].url);
    });
    U.el('mat-file-input').addEventListener('change', e => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      const url = URL.createObjectURL(file);
      _uploaded.push({ name: file.name.replace(/\.pdf$/i, ''), url });
      _activeUrl = url;
      render();
    });
  }

  async function render() {
    if (!_files) {
      try {
        _files = await U.listFolder(FOLDER, 'pdf');
      } catch (e) {
        console.error('Nelze načíst složku pdf/:', e);
        U.showToast('Nepodařilo se načíst složku pdf/.', 'error');
      }
    }
    _tabs = [
      ..._filesForSubject().map(f => ({ name: f.replace(/\.pdf$/i, ''), url: FOLDER + encodeURIComponent(f) })),
      ..._uploaded,
    ];
    _open(_tabs.some(t => t.url === _activeUrl) ? _activeUrl : _tabs[0]?.url);
  }

  // Nejdřív PDF aktuálního předmětu, pak ta, která si nepřivlastnil žádný předmět.
  function _filesForSubject() {
    const materialsOf = s => (s?.data.meta.materials || []).map(f => f.normalize('NFC'));
    const claimed = new Set(App.Subjects.list().flatMap(materialsOf));
    const files = _files || [];
    return [...materialsOf(App.Subjects.current()).filter(f => files.includes(f)), ...files.filter(f => !claimed.has(f))];
  }

  function _open(url) {
    _activeUrl = url || null;
    U.el('mat-tabs').innerHTML = _tabs.map((t, i) =>
      `<button class="${TAB} ${t.url === url ? TAB_ON : TAB_OFF}" data-tab="${i}">📄 ${U.escapeHtml(t.name)}</button>`).join('');
    U.show('mat-empty', !url);
    U.show('mat-frame', !!url);
    U.show('mat-open-btn', !!url);
    if (!url) return;
    const frame = U.el('mat-frame');
    if (frame.getAttribute('src') !== url) frame.src = url;
    U.el('mat-open-btn').href = url;
  }

  return { init };
})();
