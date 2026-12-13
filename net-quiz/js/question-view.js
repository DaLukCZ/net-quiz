// Interaktivní úloha - společná pro Kvíz, Procházení i Adaptivní učení.
// Pohled dodá jen prvek, kam se má kreslit, a funkce, kam se ukládá odpověď.
window.App = window.App || {};

App.QuestionView = (() => {
  const U = App.Utils;

  // opts: getAnswer(), setAnswer(answer)
  //       onSelect() - klik na možnost, úloha se má překreslit
  //       onInput()  - psaní do pole, úloha se překreslit nesmí
  //       onEnter()  - Enter v textovém poli
  //       onFlag()   - klik na vlaječku
  function create(rootId, opts) {
    const root = U.el(rootId);
    let _question = null;

    // options jako u App.Components.question, navíc animate = přehrát příchod nové otázky
    function render(question, { animate = false, ...options }) {
      _question = question;
      root.innerHTML = App.Components.question(question, options);
      if (animate) U.replay(root, 'que-enter');
    }

    function _select(answer) { opts.setAnswer(answer); opts.onSelect(); }

    root.addEventListener('change', e => {
      const option = e.target.closest('.que-option');
      if (!option) return;
      if (_question.type === 'boolean') { _select(option.dataset.value); return; }
      const i = Number(option.dataset.index);
      if (_question.type !== 'multi') { _select(i); return; }
      const selected = opts.getAnswer() || [];
      _select(selected.includes(i) ? selected.filter(x => x !== i) : [...selected, i].sort((a, b) => a - b));
    });
    root.addEventListener('input', e => {
      if (!e.target.matches('.que-input')) return;
      opts.setAnswer(e.target.value);
      opts.onInput?.();
    });
    root.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || !e.target.matches('input.que-input')) return;
      e.preventDefault();
      opts.onEnter?.();
    });
    root.addEventListener('click', e => {
      if (e.target.closest('[data-flag]')) opts.onFlag?.();
      const word = e.target.closest('.code-word');
      if (word) _pickWord(word);
      const blank = e.target.closest('.code-blank');
      if (blank) _fillBlank(blank);
    });

    // Doplňování kódu: klik na slovo ho vybere, klik na mezeru ho vloží (nebo mezeru vyprázdní).
    function _pickWord(word) {
      const pick = !word.classList.contains('is-selected');
      root.querySelectorAll('.code-word').forEach(w => w.classList.remove('is-selected'));
      word.classList.toggle('is-selected', pick);
    }

    function _fillBlank(blank) {
      const filled = blank.classList.contains('is-filled');
      const picked = root.querySelector('.code-word.is-selected');
      if (!filled && !picked) return;
      const answer = [...(opts.getAnswer() || _question.blanks.map(() => null))];
      answer[Number(blank.dataset.blank)] = filled ? null : picked.dataset.word;
      _select(answer);
    }

    // Klávesy 1-9 vyberou odpověď v pořadí, jak je na obrazovce.
    function handleKey(e) {
      const option = /^[1-9]$/.test(e.key) && root.querySelectorAll('.que-option')[e.key - 1];
      if (!option || option.querySelector('input').disabled) return false;
      option.click();
      return true;
    }

    return { render, handleKey };
  }

  return { create };
})();
