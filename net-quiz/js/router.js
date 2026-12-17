// Navigace mezi pohledy a rozesílání klávesových zkratek aktivnímu pohledu.
window.App = window.App || {};

App.Router = (() => {
  const VIEWS = {
    dashboard: 'Přehled předmětu',
    'quiz-setup': 'Nastavit kvíz',
    quiz: 'Kvíz',
    results: 'Výsledky',
    adaptive: 'Adaptivní učení',
    browse: 'Procházet otázky',
    stats: 'Statistiky',
    materials: 'Studijní materiály',
    editor: 'Správa otázek',
    'json-editor': 'JSON editor',
    settings: 'Nastavení',
    subjects: 'Moje předměty',
    'ac-drill': 'Příklady',
    'ac-gates': 'Editor hradel',
    'ac-learn': 'Na naučení',
    'ac-exam': 'Zkouška nanečisto',
  };

  const NAV_ACTIVE = ['bg-orange-50', 'dark:bg-orange-900/20', 'text-orange-700', 'dark:text-orange-300'];
  const NAV_IDLE = ['text-slate-700', 'dark:text-slate-300'];

  const _handlers = {};
  const _listeners = [];
  let _guard = null;
  let _current = null;

  // handler: { enter(params), key(event) → true, když klávesu zpracoval }
  function register(view, handler) { _handlers[view] = handler; }

  // fn(view) se zavolá po každém přepnutí pohledu, ještě před jeho enter().
  function onChange(fn) { _listeners.push(fn); }

  // fn(view) → false, když pohled u aktuálního předmětu není; pak se jde na přehled.
  function setGuard(fn) { _guard = fn; }

  function navigate(view, params) {
    if (!VIEWS[view]) { console.warn('Neznámý pohled:', view); return; }
    if (_guard && !_guard(view)) view = 'dashboard';
    _current = view;

    document.querySelectorAll('.view-section').forEach(s => s.classList.toggle('hidden', s.id !== `view-${view}`));
    App.Utils.setText('breadcrumb', VIEWS[view]);
    document.querySelectorAll('.nav-item').forEach(btn => {
      const active = btn.dataset.view === view;
      NAV_ACTIVE.forEach(c => btn.classList.toggle(c, active));
      NAV_IDLE.forEach(c => btn.classList.toggle(c, !active));
      btn.querySelector('svg')?.classList.toggle('text-orange-500', active);
      if (active) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);

    _listeners.forEach(fn => fn(view));
    _handlers[view]?.enter?.(params);
  }

  function _isTyping(target) {
    return target.matches('textarea, select, [contenteditable]')
      || (target.matches('input') && !['radio', 'checkbox'].includes(target.type));
  }

  function _onKeydown(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    if (_isTyping(e.target)) return;
    if (document.querySelector('[role="dialog"]:not(.hidden)')) return;
    // Tlačítko vybrané klávesnicí se má zmáčknout samo, zkratka by akci spustila podruhé.
    if (e.key === 'Enter' && e.target.closest('button, a')) return;
    if (_handlers[_current]?.key?.(e)) e.preventDefault();
  }

  function init() {
    document.addEventListener('click', e => {
      const link = e.target.closest('[data-view]');
      if (link) { e.preventDefault(); navigate(link.dataset.view); }
      // Po kliknutí myší tlačítko nedrží fokus, aby další Enter patřil zkratkám.
      if (e.detail > 0) e.target.closest('button')?.blur();
    });
    document.addEventListener('keydown', _onKeydown);
  }

  return { init, register, onChange, setGuard, navigate, getCurrent: () => _current };
})();
