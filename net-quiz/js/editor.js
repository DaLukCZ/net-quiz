// Správa otázek - tabulka s filtry, přidání, úprava, duplikace, mazání, import a export.
window.App = window.App || {};

App.Editor = (() => {
  const U = App.Utils;
  const S = App.Subjects;

  const PAGE_SIZE = 25;
  const NEW_CATEGORY = '__new__';
  const INPUT = 'w-full border border-slate-200 dark:border-gray-700 bg-slate-50 dark:bg-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300';

  const state = { search: '', type: '', category: '', sortKey: 'id', sortDir: 1, page: 0, selected: new Set() };
  let _filtered = [];
  let _editing = null;   // upravovaná otázka, null = nová
  let _deleteId = null;
  let _dragged = null;

  function init() {
    App.Router.register('editor', { enter: render });
    App.Subjects.onChange(() => { state.selected.clear(); });

    const filter = (id, event, key, read = v => v) => U.el(id).addEventListener(event, e => {
      state[key] = read(e.target.value);
      state.page = 0;
      _refresh();
    });
    filter('editorTypeFilter', 'change', 'type');
    filter('editorCatFilter', 'change', 'category');
    U.el('editorSearch').addEventListener('input', U.debounce(() => {
      state.search = U.el('editorSearch').value.trim().toLowerCase();
      state.page = 0;
      _refresh();
    }, 200));

    const typeOptions = App.Questions.TYPES.map(t => `<option value="${t}">${U.typeLabel(t)}</option>`).join('');
    U.el('editorTypeFilter').innerHTML = '<option value="">Všechny typy</option>' + typeOptions;
    U.el('form-type').innerHTML = typeOptions;

    document.querySelectorAll('#editorTable [data-sort]').forEach(th => th.addEventListener('click', () => {
      if (state.sortKey === th.dataset.sort) state.sortDir *= -1;
      else { state.sortKey = th.dataset.sort; state.sortDir = 1; }
      _refresh();
    }));

    U.el('editorSelectAll').addEventListener('change', e => {
      _pageItems().forEach(q => (e.target.checked ? state.selected.add(q.id) : state.selected.delete(q.id)));
      _renderTable();
    });
    U.el('editorTableBody').addEventListener('change', e => {
      const { id } = e.target.dataset;
      if (e.target.checked) state.selected.add(id); else state.selected.delete(id);
      _renderSelection();
    });
    U.el('editorTableBody').addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (btn) ROW_ACTIONS[btn.dataset.action](btn.dataset.id);
    });

    U.el('editorPagPrev').addEventListener('click', () => _goToPage(state.page - 1));
    U.el('editorPagNext').addEventListener('click', () => _goToPage(state.page + 1));
    U.el('editorPagPages').addEventListener('click', e => {
      if (e.target.dataset.page) _goToPage(Number(e.target.dataset.page));
    });

    U.el('editorAddBtn').addEventListener('click', () => _openModal(null));
    U.el('editorImportBtn').addEventListener('click', () => U.el('jsonImportInput').click());
    U.el('editorExportBtn').addEventListener('click', App.Views.Settings.exportSubject);
    U.el('jsonImportInput').addEventListener('change', _import);
    U.el('editorBulkDelete').addEventListener('click', _bulkDelete);
    U.el('editorBulkClearSel').addEventListener('click', () => { state.selected.clear(); _renderTable(); });

    ['modalClose', 'modalCancelBtn', 'questionModalBackdrop'].forEach(id => U.el(id).addEventListener('click', _closeModal));
    U.el('questionForm').addEventListener('submit', e => { e.preventDefault(); _save(); });
    U.el('form-type').addEventListener('change', () => _renderAnswerFields(_editing || {}));
    U.el('form-category').addEventListener('change', _toggleNewCategory);
    _initAnswerRows(U.el('form-answers'));

    ['deleteModalCancel', 'deleteModalBackdrop'].forEach(id => U.el(id).addEventListener('click', _closeDeleteModal));
    U.el('deleteModalConfirm').addEventListener('click', () => {
      const ok = S.deleteQuestions([_deleteId]);
      _closeDeleteModal();
      if (ok) { _refresh(); U.showToast('Otázka smazána', 'info'); }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { _closeModal(); _closeDeleteModal(); }
    });
  }

  // ── Tabulka ──────────────────────────────────────────────────

  function render() {
    const data = S.data();
    if (!data) { App.Router.navigate('subjects'); return; }
    if (!data.categories.some(c => c.id === state.category)) state.category = '';
    U.el('editorCatFilter').innerHTML = '<option value="">Všechny kategorie</option>' + _categoryOptions();
    U.el('editorCatFilter').value = state.category;
    _refresh();
  }

  const _categoryOptions = () => S.data().categories
    .map(c => `<option value="${U.escapeHtml(c.id)}">${U.escapeHtml(c.label)}</option>`).join('');

  const _pageItems = () => _filtered.slice(state.page * PAGE_SIZE, (state.page + 1) * PAGE_SIZE);
  const _lastPage = () => Math.max(0, Math.ceil(_filtered.length / PAGE_SIZE) - 1);

  function _refresh() {
    const matches = text => String(text ?? '').toLowerCase().includes(state.search);
    const sortValue = q => state.sortKey === 'category' ? S.categoryLabel(q.category) : String(q[state.sortKey] ?? '');
    _filtered = S.data().questions
      .filter(q => (!state.type || q.type === state.type)
        && (!state.category || q.category === state.category)
        && (!state.search || matches(q.question) || matches(q.id) || (q.tags || []).some(matches)))
      .sort((a, b) => sortValue(a).localeCompare(sortValue(b), 'cs', { numeric: true }) * state.sortDir);
    _goToPage(state.page);
  }

  function _goToPage(page) {
    state.page = Math.min(Math.max(0, page), _lastPage());
    _renderTable();
    _renderPagination();
  }

  function _renderTable() {
    U.el('editorTableBody').innerHTML = _pageItems().map(_row).join('') || `
      <tr><td colspan="7" class="px-4 py-16 text-center text-slate-400">
        <p class="font-medium">Žádné otázky</p>
        <p class="text-sm mt-1">Přidej otázky nebo uprav filtry.</p>
      </td></tr>`;
    _renderSelection();
  }

  function _row(q) {
    const id = U.escapeHtml(q.id);
    const action = (name, title, hover, path) => `
      <button data-action="${name}" data-id="${id}" title="${title}" aria-label="${title}" class="p-1.5 rounded-lg text-slate-400 transition-colors ${hover}">
        <svg class="w-4 h-4 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${path}"/></svg>
      </button>`;
    return `
      <tr class="table-row hover:bg-slate-50 dark:hover:bg-gray-800/50">
        <td class="px-4 py-3"><input type="checkbox" class="rounded accent-orange-500" data-id="${id}" aria-label="Vybrat otázku" ${state.selected.has(q.id) ? 'checked' : ''}></td>
        <td class="px-4 py-3 text-xs text-slate-400 font-mono">${U.escapeHtml(U.truncate(q.id, 12))}</td>
        <td class="px-4 py-3">${U.typeBadge(q.type)}</td>
        <td class="px-4 py-3"><span class="text-xs font-medium text-orange-600 dark:text-orange-400">${U.escapeHtml(S.categoryLabel(q.category))}</span></td>
        <td class="px-4 py-3">${U.difficultyBadge(q.difficulty)}</td>
        <td class="px-4 py-3 max-w-xs"><p class="text-sm text-slate-700 dark:text-slate-300 truncate" title="${U.escapeHtml(q.question)}">${U.escapeHtml(q.question)}</p></td>
        <td class="px-4 py-3"><div class="flex items-center justify-end gap-1">
          ${action('edit', 'Upravit', 'hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600', 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z')}
          ${action('duplicate', 'Duplikovat', 'hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:text-amber-600', 'M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z')}
          ${action('remove', 'Smazat', 'hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600', 'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16')}
        </div></td>
      </tr>`;
  }

  function _renderSelection() {
    const n = state.selected.size;
    U.show('editorBulkBar', n > 0);
    U.setText('editorBulkCount', `Vybráno: ${n}`);
    const items = _pageItems();
    U.el('editorSelectAll').checked = items.length > 0 && items.every(q => state.selected.has(q.id));
  }

  function _renderPagination() {
    const total = _filtered.length;
    const last = _lastPage();
    const start = state.page * PAGE_SIZE;
    U.setText('editorPagInfo', total ? `Zobrazuji ${start + 1}-${Math.min(start + PAGE_SIZE, total)} z ${total}` : 'Žádné výsledky');
    U.el('editorPagPrev').disabled = state.page === 0;
    U.el('editorPagNext').disabled = state.page === last;

    // První, poslední a okolí aktuální stránky, mezery se zkrátí na "…".
    const pages = [...Array(last + 1).keys()].filter(p => p === 0 || p === last || Math.abs(p - state.page) <= 2);
    U.el('editorPagPages').innerHTML = pages.map((p, i) => `
      ${i && p - pages[i - 1] > 1 ? '<span class="px-1 text-slate-400 text-xs self-center">…</span>' : ''}
      <button data-page="${p}" class="w-8 h-8 rounded-lg text-xs font-medium transition-colors ${p === state.page ? 'bg-orange-500 text-white' : 'border border-slate-200 dark:border-gray-700 hover:bg-slate-50 dark:hover:bg-gray-800 text-slate-600 dark:text-slate-400'}">${p + 1}</button>`).join('');
  }

  // ── Akce ─────────────────────────────────────────────────────

  const ROW_ACTIONS = {
    edit: id => _openModal(id),
    duplicate(id) {
      const copy = structuredClone(S.data().questions.find(q => q.id === id));
      delete copy.id;
      if (S.upsertQuestion(copy)) { _refresh(); U.showToast('Otázka duplikována', 'success'); }
    },
    remove(id) {
      _deleteId = id;
      U.setText('deleteModalText', U.truncate(S.data().questions.find(q => q.id === id).question, 100));
      _toggleModal('deleteModal', true);
    },
  };

  function _bulkDelete() {
    const ids = [...state.selected];
    if (!confirm(`Smazat vybrané otázky (${ids.length})?`)) return;
    if (S.deleteQuestions(ids)) { _refresh(); U.showToast('Otázky smazány', 'success'); }
  }

  async function _import(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      if (!confirm(`Import nahradí všechny otázky předmětu "${S.data().meta.title}". Pokračovat?`)) return;
      const count = S.replaceFromRaw(raw);
      if (count === null) return;
      render();
      U.showToast(`Importováno: ${U.questionsCount(count)}`, 'success');
    } catch (err) {
      U.showToast('Import selhal: ' + err.message, 'error', 6000);
    }
  }

  // ── Formulář otázky ──────────────────────────────────────────

  function _toggleModal(id, open) {
    const modal = U.el(id);
    modal.classList.toggle('hidden', !open);
    modal.classList.toggle('flex', open);
  }

  function _openModal(id) {
    _editing = id ? S.data().questions.find(q => q.id === id) : null;
    const q = _editing || { type: 'single', category: state.category || S.data().categories[0]?.id || NEW_CATEGORY };

    U.setText('modalTitle', _editing ? 'Upravit otázku' : 'Přidat otázku');
    U.el('form-category').innerHTML = _categoryOptions() + `<option value="${NEW_CATEGORY}">+ Nová kategorie…</option>`;
    U.el('form-category').value = q.category;
    U.el('form-new-category').value = '';
    U.el('form-type').value = q.type;
    U.el('form-difficulty').value = q.difficulty || '';
    U.el('form-question').value = q.question || '';
    U.el('form-explanation').value = q.explanation || '';
    U.el('form-leaked').checked = !!q.leaked;
    U.el('form-tags').value = (q.tags || []).join(', ');
    _toggleNewCategory();
    _renderAnswerFields(q);
    U.show('formValidation', false);
    _toggleModal('questionModal', true);
    U.el('form-question').focus();
  }

  function _closeModal() { _toggleModal('questionModal', false); }
  function _closeDeleteModal() { _toggleModal('deleteModal', false); }

  function _toggleNewCategory() {
    U.show('form-new-category', U.el('form-category').value === NEW_CATEGORY);
  }

  const _lines = list => U.escapeHtml((list || []).join('\n'));
  const _field = (label, html, hint = '') => `
    <label class="block">
      <span class="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">${label}</span>
      ${html}
      ${hint ? `<span class="text-xs text-slate-400 mt-1 block">${hint}</span>` : ''}
    </label>`;

  // Pole pro správnou odpověď podle typu otázky. Hodnoty čte _readAnswer().
  function _renderAnswerFields(q) {
    const type = U.el('form-type').value;
    const single = value => (Array.isArray(value) ? value[0] : value) ?? '';
    const html = {
      boolean: () => _field('Správná odpověď', `<select data-field="correct" class="${INPUT}">
          <option value="true">Pravda</option><option value="false" ${q.correct === false ? 'selected' : ''}>Nepravda</option></select>`),
      number: () => `<div class="grid grid-cols-2 gap-4">
          ${_field('Správné číslo *', `<input data-field="correct" type="number" step="any" class="${INPUT}" value="${U.escapeHtml(q.type === 'number' ? single(q.correct) : '')}">`)}
          ${_field('Tolerance ±', `<input data-field="tolerance" type="number" step="any" min="0" class="${INPUT}" value="${U.escapeHtml(q.tolerance ?? 0)}">`)}</div>`,
      text: () => _field('Uznávané odpovědi *', `<textarea data-field="correct" rows="3" class="${INPUT}">${q.type === 'text' ? _lines(q.correct) : ''}</textarea>`,
        'Každá varianta na nový řádek. Na velikosti písmen ani diakritice nezáleží.'),
      open: () => _field('Modelová odpověď', `<textarea data-field="answer" rows="4" class="${INPUT}">${_lines(q.answer)}</textarea>`, 'Každý bod na nový řádek.'),
      fillcode: () => [
        _field('Kód *', `<textarea data-field="code" rows="5" class="${INPUT} font-mono">${U.escapeHtml(q.code)}</textarea>`, 'Mezery zapiš jako ___1___, ___2___, …'),
        _field('Správná slova *', `<textarea data-field="blanks" rows="3" class="${INPUT} font-mono">${_lines(q.blanks)}</textarea>`, 'Jedno na řádek, ve stejném pořadí jako mezery.'),
        _field('Slova navíc', `<textarea data-field="extra" rows="2" class="${INPUT} font-mono">${_lines((q.wordbank || []).filter(w => !q.blanks.includes(w)))}</textarea>`, 'Špatné možnosti, jedna na řádek.'),
      ].join(''),
    }[type];

    U.el('form-answers').innerHTML = html ? `<div class="space-y-4">${html()}</div>` : _choiceFields(type, q);
  }

  // ── Možnosti odpovědí (single, multi, image) ─────────────────

  function _choiceFields(type, q) {
    const answers = q.answers || [{ text: '', correct: true }, { text: '' }, { text: '' }, { text: '' }];
    return `
      ${type === 'image' ? `<div class="mb-4">${_field('Cesta k obrázku *', `<input data-field="image" type="text" class="${INPUT}" placeholder="../images/soubor.jpg" value="${U.escapeHtml(q.image)}">`)}</div>` : ''}
      <div class="flex items-center justify-between mb-2">
        <span class="text-xs font-semibold uppercase tracking-wide text-slate-500">Odpovědi *</span>
        <button type="button" data-answer="add" class="text-xs text-orange-600 hover:text-orange-700 font-semibold transition-colors">+ Přidat</button>
      </div>
      <div data-answer-list class="space-y-2">${answers.map(a => _answerRow(type, a)).join('')}</div>`;
  }

  function _answerRow(type, a = {}) {
    return `
      <div class="answer-row flex items-center gap-2 group" draggable="true">
        <span class="drag-handle text-slate-300 dark:text-gray-600 select-none px-1" title="Přetáhni pro změnu pořadí">⠿</span>
        <input type="text" class="${INPUT} flex-1" placeholder="Text odpovědi…" value="${U.escapeHtml(a.text)}">
        <label class="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0 cursor-pointer">
          <input type="${type === 'multi' ? 'checkbox' : 'radio'}" name="answer-correct" class="accent-orange-500" ${a.correct ? 'checked' : ''}> Správná
        </label>
        <button type="button" data-answer="remove" aria-label="Odebrat odpověď" class="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-300 hover:text-red-500 transition-colors">✕</button>
      </div>`;
  }

  function _initAnswerRows(root) {
    const rowOf = e => e.target.closest?.('.answer-row');
    root.addEventListener('click', e => {
      const action = e.target.closest('[data-answer]')?.dataset.answer;
      const list = root.querySelector('[data-answer-list]');
      if (action === 'add') {
        list.insertAdjacentHTML('beforeend', _answerRow(U.el('form-type').value));
        list.lastElementChild.querySelector('input').focus();
      }
      if (action === 'remove' && list.children.length > 2) rowOf(e).remove();
    });
    root.addEventListener('dragstart', e => {
      // Z textového pole se má táhnout označený text, ne celý řádek.
      if (document.activeElement?.matches?.('.answer-row input[type="text"]')) { e.preventDefault(); return; }
      _dragged = rowOf(e);
      _dragged?.classList.add('dragging');
    });
    root.addEventListener('dragover', e => {
      const row = rowOf(e);
      if (!_dragged || !row) return;
      e.preventDefault();
      if (row === _dragged) return;
      const after = e.clientY > row.getBoundingClientRect().top + row.offsetHeight / 2;
      row.parentNode.insertBefore(_dragged, after ? row.nextSibling : row);
    });
    root.addEventListener('dragend', () => { _dragged?.classList.remove('dragging'); _dragged = null; });
  }

  // ── Uložení ──────────────────────────────────────────────────

  const ANSWER_KEYS = ['answers', 'correct', 'tolerance', 'answer', 'code', 'blanks', 'wordbank', 'image'];

  function _readAnswer(type) {
    const root = U.el('form-answers');
    const value = name => root.querySelector(`[data-field="${name}"]`)?.value ?? '';
    const lines = name => value(name).split('\n').map(l => l.trim()).filter(Boolean);
    switch (type) {
      case 'boolean': return { correct: value('correct') === 'true' };
      case 'number': return { correct: value('correct'), tolerance: Number(value('tolerance')) || 0 };
      case 'text': return { correct: lines('correct') };
      case 'open': return { answer: lines('answer') };
      case 'fillcode': return { code: value('code'), blanks: lines('blanks'), wordbank: [...lines('blanks'), ...lines('extra')].sort((a, b) => a.localeCompare(b)) };
      default: return {
        ...(type === 'image' ? { image: value('image').trim() } : {}),
        answers: [...root.querySelectorAll('.answer-row')].map((row, i) => ({
          id: String.fromCharCode(97 + i),
          text: row.querySelector('input[type="text"]').value.trim(),
          correct: row.querySelector('[name="answer-correct"]').checked,
        })).filter(a => a.text || a.correct),
      };
    }
  }

  function _save() {
    const type = U.el('form-type').value;
    const explanation = U.el('form-explanation').value.trim();
    const tags = U.el('form-tags').value.split(',').map(t => t.trim()).filter(Boolean);
    let category = U.el('form-category').value;
    const newCategory = U.el('form-new-category').value.trim();
    if (category === NEW_CATEGORY && !newCategory) { _showError('Zadej název nové kategorie.'); return; }

    // Ostatní údaje otázky zůstanou, vymění se jen to, co je ve formuláři.
    const question = { ..._editing };
    ANSWER_KEYS.forEach(key => delete question[key]);
    Object.assign(question, { type, category, question: U.el('form-question').value.trim(), explanation, ..._readAnswer(type) });
    const setOptional = (key, value) => { if (value) question[key] = value; else delete question[key]; };
    setOptional('difficulty', U.el('form-difficulty').value);
    setOptional('tags', tags.length && tags);
    setOptional('leaked', U.el('form-leaked').checked);

    let normalized;
    try {
      normalized = App.Questions.normalizeQuestion(question);
    } catch (e) {
      _showError('Otázku nejde uložit: ' + e.message + '.');
      return;
    }

    const isNew = !_editing;
    if (category === NEW_CATEGORY) {
      category = S.addCategory(newCategory);
      if (!category) return;
    }
    if (!S.upsertQuestion({ ...normalized, category })) return;
    _closeModal();
    render();
    U.showToast(isNew ? 'Otázka přidána' : 'Otázka upravena', 'success');
  }

  function _showError(message) {
    U.setText('formValidation', message);
    U.show('formValidation', true);
  }

  return { init };
})();
