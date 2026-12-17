// Funkce navíc, které má jen některý předmět (meta.features v jeho JSON).
// Položky menu s data-feature="…" se ukážou jen u předmětu, který tu funkci má.
// Nástroje se navíc nabízí v pravém panelu „Témata“ (Procházet otázky), který
// se při otevření nástroje přestěhuje k němu, takže rozložení zůstane stejné.
window.App = window.App || {};

App.Features = (() => {
  const U = App.Utils;

  // Pohled → funkce, kterou potřebuje.
  const VIEWS = { 'ac-drill': 'drill', 'ac-gates': 'gateEditor', 'ac-learn': 'learn', 'ac-exam': 'paperExam' };

  // Nástroje v panelu, v tomto pořadí.
  // step = pořadí přípravy, text = popis na dlaždici v přehledu předmětu.
  const TOOLS = [
    { view: 'ac-drill', label: 'Příklady', hint: 'Generované příklady s kontrolou', step: 1,
      text: 'Hlavní příprava. Náhodné příklady jako ze zkoušky, kontrola hned, nápověda a výklad.' },
    { view: 'ac-gates', label: 'Editor hradel', hint: 'Tabulka, K-mapa, funkce, obvod', step: 1,
      text: 'Úlohy z hradel krok za krokem: tabulka, K-mapa, funkce a stavba obvodu.' },
    { view: 'ac-learn', label: 'Na naučení', hint: 'Teorie, co padá u zkoušky', step: 2,
      text: '40 teoretických otázek jako kartičky, nahoře přesná znění z leaků.' },
    { view: 'ac-exam', label: 'Zkouška nanečisto', hint: 'Celý papír na 20 bodů', step: 3,
      text: '4 příklady a 4 otázky z leaků, na konci známka a jestli to stačí na E.' },
  ];

  const has = name => (App.Subjects.data()?.meta.features || []).includes(name);
  // Běžné pohledy, které předmět vypíná (meta.hideViews), např. test u AP5AC.
  const isHidden = view => (App.Subjects.data()?.meta.hideViews || []).includes(view);
  const _tools = () => TOOLS.filter(t => has(VIEWS[t.view]));

  // <option> pro výběr tématu na mobilu (hodnota „view:…“ otevře nástroj).
  function toolOptions() {
    const tools = _tools();
    if (!tools.length) return '';
    return `<optgroup label="Procvičování">${tools.map(t =>
      `<option value="view:${t.view}">${U.escapeHtml(t.label)}</option>`).join('')}</optgroup>`;
  }

  function _renderTools(current) {
    const tools = _tools();
    U.el('courseTopicsBox').classList.toggle('hidden', isHidden('browse'));
    U.el('courseToolsBox').classList.toggle('hidden', !tools.length);
    U.el('courseTools').innerHTML = tools.map(t => `
      <button type="button" data-view="${t.view}" class="w-full text-left px-2 py-2 rounded-lg text-sm transition-colors ${t.view === current ? 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300 font-semibold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-gray-800'}">
        <div class="leading-snug">${U.escapeHtml(t.label)}</div>
        <div class="text-xs text-slate-500 dark:text-slate-400 font-normal">${U.escapeHtml(t.hint)}</div>
      </button>`).join('');
  }

  // Velké dlaždice v přehledu předmětu, u AP5AC jsou to hlavní vstupy.
  function _renderDashboard() {
    const tools = _tools();
    const box = U.el('dashTools');
    box.classList.toggle('hidden', !tools.length);
    box.innerHTML = tools.map((t, i) => `
      <button type="button" data-view="${t.view}" class="flex flex-col justify-start text-left rounded-xl p-4 border-2 transition-colors ${i === 0
        ? 'bg-orange-500 hover:bg-orange-600 border-orange-500 hover:border-orange-600 text-white'
        : 'bg-white dark:bg-gray-900 border-slate-200 dark:border-gray-700 hover:border-orange-400 dark:hover:border-orange-500'}">
        <div class="text-xs font-semibold uppercase tracking-wide ${i === 0 ? 'text-orange-100' : 'text-orange-600 dark:text-orange-400'}">Krok ${t.step}</div>
        <div class="text-lg font-bold mt-0.5">${U.escapeHtml(t.label)} →</div>
        <div class="text-sm mt-1 ${i === 0 ? 'text-orange-50' : 'text-slate-500 dark:text-slate-400'}">${U.escapeHtml(t.text)}</div>
      </button>`).join('');
  }

  // Přestěhuje panel do pohledu, který se právě otevírá.
  function _onNavigate(view) {
    if (view !== 'browse' && !VIEWS[view]) return;
    const slot = U.el(`view-${view}`).querySelector('[data-course-slot]');
    const aside = U.el('courseAside');
    if (slot && aside.parentElement !== slot) slot.appendChild(aside);
    _renderTools(view);
    if (VIEWS[view] && !isHidden('browse')) App.Views.Browse.renderAside();
  }

  function _sync() {
    document.querySelectorAll('[data-feature]').forEach(el => el.classList.toggle('hidden', !has(el.dataset.feature)));
    document.querySelectorAll('[data-view]').forEach(el => el.classList.toggle('nq-off', isHidden(el.dataset.view)));
    const current = App.Router.getCurrent();
    _renderTools(current);
    _renderDashboard();
    // Po přepnutí na předmět bez tohoto pohledu nemá pohled co ukázat.
    if (current && !_allowed(current)) App.Router.navigate('dashboard');
    else if (VIEWS[current] && !isHidden('browse')) App.Views.Browse.renderAside();
  }

  const _allowed = view => !isHidden(view) && (!VIEWS[view] || has(VIEWS[view]));

  function init() {
    App.Subjects.onChange(_sync);
    App.Router.setGuard(_allowed);
    App.Router.onChange(_onNavigate);
  }

  return { init, has, isHidden, toolOptions, VIEWS };
})();
