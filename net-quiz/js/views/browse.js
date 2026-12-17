// Procházení otázek po kategoriích s okamžitým řešením.
window.App = window.App || {};
App.Views = App.Views || {};

App.Views.Browse = (() => {
  const U = App.Utils;
  const R = App.Router;

  // U těchto typů se odpověď skládá z víc kroků, proto se potvrzuje zvlášť.
  const CONFIRM_TYPES = ['multi', 'text', 'number', 'open', 'fillcode'];

  let _card;
  let _source = null;  // konkrétní výběr z nastavení kvízu, null = celý předmět
  let _questions = [];
  let _index = 0;
  let _answers = {};  // id otázky → odpověď
  let _revealed = {}; // id otázky → true
  let _showSolutions = false;

  const _current = () => _questions[_index];
  const _isRevealed = q => _showSolutions || !!_revealed[q.id];

  function init() {
    _card = App.QuestionView.create('browseQuestion', {
      getAnswer: () => _answers[_current().id],
      setAnswer: answer => { _answers[_current().id] = answer; },
      onSelect: () => { if (CONFIRM_TYPES.includes(_current().type)) render(); else _reveal(); },
      onEnter: () => _reveal(),
    });

    R.register('browse', { enter: _enter, key: _onKey });
    App.Subjects.onChange(_reset);
    App.LeakedFilter.onChange(() => {
      if (R.getCurrent() !== 'browse') { _questions = []; return; }
      const { id } = _current();
      _load();
      _index = Math.max(0, _questions.findIndex(q => q.id === id));
      render(true);
    });

    U.el('browsePrevBtn').addEventListener('click', () => _goTo(_index - 1));
    U.el('browseNextBtn').addEventListener('click', () => _goTo(_index + 1));
    U.el('browseConfirmBtn').addEventListener('click', _reveal);
    U.el('browseJumpForm').addEventListener('submit', e => {
      e.preventDefault();
      const input = U.el('browseJumpInput');
      _goTo(Number(input.value) - 1);
      input.value = '';
    });
    U.el('browseAutoRevealToggle').addEventListener('click', function () {
      _showSolutions = !_showSolutions;
      U.setToggle(this, _showSolutions);
      render();
    });
    U.el('browseCatList').addEventListener('click', e => {
      const btn = e.target.closest('[data-first]');
      if (!btn) return;
      // Panel s tématy je vidět i u nástrojů předmětu, odtud se nejdřív vrátí k otázkám.
      if (R.getCurrent() !== 'browse') R.navigate('browse');
      _goTo(Number(btn.dataset.first));
    });
    U.el('browseCatSelect').addEventListener('change', e => {
      const { value } = e.target;
      if (value.startsWith('view:')) R.navigate(value.slice(5));
      else _goTo(Number(value));
    });
  }

  function _reset() {
    _source = null;
    _questions = [];
    _index = 0;
    _answers = {};
    _revealed = {};
  }

  // questions = konkrétní výběr (z nastavení kvízu), categoryId = skok na začátek kategorie
  function open({ questions, categoryId }) {
    _source = questions || null;
    _load();
    _index = 0;
    if (categoryId) {
      const find = () => _questions.findIndex(q => q.category === categoryId);
      if (find() === -1) {
        App.LeakedFilter.set(false);
        _load();
        U.showToast('Téma nemá leaknuté otázky, zobrazuju všechny.', 'info');
      }
      _index = find();
    }
    R.navigate('browse');
  }

  function _load() {
    const data = App.Subjects.data();
    const all = _source || App.Questions.sortByCategory(data.questions, data.categories);
    _questions = App.LeakedFilter.apply(all);
    // Vlastní výběr nemusí obsahovat žádný leak, pak se přejde na celý předmět.
    if (!_questions.length && _source) { _source = null; _load(); }
  }

  function _enter() {
    if (!App.Subjects.data()?.questions.length) {
      U.showToast('Předmět nemá žádné otázky.', 'warning');
      R.navigate('dashboard');
      return;
    }
    if (!_questions.length) { _load(); _index = 0; }
    render(true);
  }

  function render(animate = false) {
    const q = _current();
    const answer = _answers[q.id];
    const revealed = _isRevealed(q);
    _card.render(q, {
      answer, revealed, animate,
      number: _index + 1,
      state: revealed && !App.Questions.isEmptyAnswer(answer) ? App.Components.resultState(q, answer) : null,
      feedback: revealed ? App.Components.feedback(q, answer) : '',
    });

    U.setText('browseCounter', `Otázka ${_index + 1} z ${_questions.length}`);
    U.show('browseConfirmBtn', !revealed && CONFIRM_TYPES.includes(q.type));
    U.el('browsePrevBtn').disabled = _index === 0;
    U.el('browseNextBtn').disabled = _index === _questions.length - 1;
    U.el('browseJumpInput').max = _questions.length;
    _renderCategories(q.category);
  }

  // Panel s tématy pro nástroje předmětu (bez zvýrazněného tématu).
  function renderAside() {
    if (!App.Subjects.data()?.questions.length) return;
    if (!_questions.length) { _load(); _index = 0; }
    _renderCategories(null);
  }

  function _renderCategories(currentCategory) {
    const groups = new Map();
    _questions.forEach((q, i) => {
      if (!groups.has(q.category)) groups.set(q.category, { first: i, total: 0, done: 0 });
      const g = groups.get(q.category);
      g.total++;
      if (_revealed[q.id]) g.done++;
    });

    U.el('browseCatList').innerHTML = [...groups].map(([id, g]) => `
      <button class="w-full text-left px-2 py-2 rounded-lg text-sm transition-colors ${id === currentCategory ? 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300 font-semibold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-gray-800'}" data-first="${g.first}">
        <div class="leading-snug mb-1.5">${U.escapeHtml(App.Subjects.categoryLabel(id))}</div>
        <div class="flex items-center gap-1.5">
          <div class="flex-1 h-1 bg-slate-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div class="h-full ${g.done === g.total ? 'bg-emerald-500' : 'bg-orange-400'} rounded-full transition-all" style="width:${(g.done / g.total) * 100}%"></div>
          </div>
          <span class="text-xs text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">${g.done}/${g.total}</span>
        </div>
      </button>`).join('');

    U.el('browseCatSelect').innerHTML = [...groups].map(([id, g]) =>
      `<option value="${g.first}" ${id === currentCategory ? 'selected' : ''}>${U.escapeHtml(App.Subjects.categoryLabel(id))} (${g.done}/${g.total})</option>`).join('')
      + App.Features.toolOptions();
  }

  function _goTo(i) {
    if (!Number.isInteger(i) || i < 0 || i >= _questions.length) return;
    _index = i;
    render(true);
  }

  function _reveal() {
    const q = _current();
    if (_isRevealed(q)) return;
    _revealed[q.id] = true;
    render();
  }

  function _onKey(e) {
    const q = _current();
    switch (e.key) {
      case 'ArrowRight': _goTo(_index + 1); return true;
      case 'ArrowLeft': _goTo(_index - 1); return true;
      case 'Enter':
        // Rozdělanou odpověď Enter nejdřív potvrdí, jinak jde na další otázku.
        if (!_isRevealed(q) && !App.Questions.isEmptyAnswer(_answers[q.id])) _reveal();
        else _goTo(_index + 1);
        return true;
      default: return _card.handleKey(e);
    }
  }

  return { init, open, renderAside };
})();
