// Předměty. Vestavěné se berou automaticky ze složky json/ (co soubor, to předmět),
// vlastní jsou v localStorage. Nic se tu neregistruje ručně.
//
// Nepovinné údaje v "meta" souboru:
//   title      název předmětu (jinak se použije jméno souboru)
//   order      pořadí v seznamu
//   exam       { questions, minutes, minPoints } - podoba skutečné zkoušky
//   materials  jména PDF ze složky pdf/, která k předmětu patří
window.App = window.App || {};

App.Subjects = (() => {
  const U = App.Utils;
  const DB = App.DB;
  const FOLDER = '../json/';
  const CUSTOM_PREFIX = 'custom:';

  let _subjects = []; // { id, custom, data, base? } - base = původní obsah souboru bez úprav
  let _current = null;
  const _listeners = [];

  // ── Načtení ──────────────────────────────────────────────────

  async function init() {
    _migrateCustomIds();
    const builtin = await _loadBuiltin();
    const custom = DB.load(DB.KEYS.customSubjects, []).map(_fromStorage).filter(Boolean);
    _subjects = [...builtin, ...custom];

    DB.migrateResults(questionId =>
      _subjects.find(s => s.data.questions.some(q => q.id === questionId))?.id);

    const wanted = App.State.getSetting('defaultSubject');
    _activate(_subjects.find(s => s.id === wanted) || _subjects[0] || null);
  }

  async function _loadBuiltin() {
    let files;
    try {
      files = await U.listFolder(FOLDER, 'json');
    } catch (e) {
      console.error('Nelze načíst složku s předměty:', e);
      U.showToast('Nepodařilo se načíst složku json/. Běží server ze start.py?', 'error', 8000);
      return [];
    }

    const edits = DB.load(DB.KEYS.edits, {});
    const loaded = await Promise.all(files.map(async file => {
      const id = file.replace(/\.json$/i, '');
      try {
        const resp = await fetch(FOLDER + encodeURIComponent(file));
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const { data: base, skipped } = App.Questions.normalizeSubject(await resp.json(), id);
        _reportSkipped(file, skipped);
        if (!base.meta.title) base.meta.title = id;
        return { id, custom: false, base, data: applyEdits(base, edits[id]) };
      } catch (e) {
        console.error(`Chyba v souboru ${file}:`, e);
        U.showToast(`Soubor ${file} nejde načíst: ${e.message}`, 'error', 8000);
        return null;
      }
    }));

    return loaded.filter(Boolean).sort((a, b) =>
      (a.data.meta.order ?? Infinity) - (b.data.meta.order ?? Infinity) || 0
      || a.data.meta.title.localeCompare(b.data.meta.title, 'cs'));
  }

  function _fromStorage(stored) {
    try {
      const { data } = App.Questions.normalizeSubject(stored.data, stored.id);
      data.meta.title = data.meta.title || stored.label || stored.id;
      return { id: stored.id, custom: true, data };
    } catch (e) {
      console.error('Vlastní předmět nejde načíst:', stored?.id, e);
      return null;
    }
  }

  // Dřív sdílely vlastní a vestavěné předměty jeden prostor id a mohly se překrýt.
  function _migrateCustomIds() {
    const stored = DB.load(DB.KEYS.customSubjects, []);
    const old = stored.filter(s => !s.id.startsWith(CUSTOM_PREFIX));
    if (!old.length) return;
    const wanted = App.State.getSetting('defaultSubject');
    const wasSelected = old.some(s => s.id === wanted);
    old.forEach(s => { s.id = CUSTOM_PREFIX + s.id; });
    if (DB.save(DB.KEYS.customSubjects, stored) && wasSelected) {
      App.State.setSetting('defaultSubject', CUSTOM_PREFIX + wanted);
    }
  }

  function _reportSkipped(name, skipped) {
    if (!skipped.length) return;
    console.warn(`${name}: vynechané otázky`, skipped);
    const first = skipped[0];
    U.showToast(`${name}: vynecháno ${skipped.length} vadných otázek (např. č. ${first.position}: ${first.reason})`, 'warning', 8000);
  }

  // ── Úpravy vestavěných předmětů ──────────────────────────────
  // Ukládá se jen rozdíl proti souboru, takže se dál projeví i nové otázky ze souboru.

  function diffEdits(base, data) {
    const original = new Map(base.questions.map(q => [q.id, JSON.stringify(q)]));
    const present = new Set(data.questions.map(q => q.id));
    const knownCats = new Map(base.categories.map(c => [c.id, c.label]));
    const edits = {
      changed: data.questions.filter(q => original.get(q.id) !== JSON.stringify(q)),
      deleted: base.questions.filter(q => !present.has(q.id)).map(q => q.id),
      categories: data.categories.filter(c => knownCats.get(c.id) !== c.label),
    };
    return edits.changed.length || edits.deleted.length || edits.categories.length ? edits : null;
  }

  function applyEdits(base, edits) {
    if (!edits) return structuredClone(base);
    const { meta, categories, questions } = structuredClone(base);
    const merge = (list, changes) => {
      const byId = new Map(changes.map(x => [x.id, x]));
      const merged = list.map(x => byId.get(x.id) || x);
      const known = new Set(list.map(x => x.id));
      return [...merged, ...changes.filter(x => !known.has(x.id))];
    };
    const deleted = new Set(edits.deleted);
    return {
      meta,
      categories: merge(categories, structuredClone(edits.categories)),
      questions: merge(questions, structuredClone(edits.changed)).filter(q => !deleted.has(q.id)),
    };
  }

  // ── Ukládání ─────────────────────────────────────────────────

  function _persistCustom(subjects) {
    return DB.save(DB.KEYS.customSubjects, subjects.filter(s => s.custom).map(({ id, data }) => ({ id, data })));
  }

  function _persist(subject, data) {
    if (subject.custom) {
      return _persistCustom(_subjects.map(s => s === subject ? { ...s, data } : s));
    }
    const all = DB.load(DB.KEYS.edits, {});
    const edits = diffEdits(subject.base, data);
    if (edits) all[subject.id] = edits; else delete all[subject.id];
    return DB.save(DB.KEYS.edits, all);
  }

  // Nahradí obsah aktuálního předmětu a hned ho uloží. Když uložení selže, nic se nezmění.
  function update(data) {
    if (!_persist(_current, data)) return false;
    _current.data = data;
    _notify();
    return true;
  }

  // Import / JSON editor: zkontroluje cizí data a nahradí jimi aktuální předmět.
  function replaceFromRaw(raw) {
    const { data, skipped } = App.Questions.normalizeSubject(raw, _current.id);
    if (!data.meta.title) data.meta.title = _current.data.meta.title;
    // U vestavěného předmětu je název a zkouška daná souborem.
    if (!_current.custom) data.meta = structuredClone(_current.base.meta);
    if (!update(data)) return null;
    _reportSkipped('Import', skipped);
    return data.questions.length;
  }

  function upsertQuestion(question) {
    const { data } = _current;
    const q = question.id ? question : { ...question, id: U.generateId() };
    const exists = data.questions.some(x => x.id === q.id);
    const questions = exists ? data.questions.map(x => x.id === q.id ? q : x) : [...data.questions, q];
    return update({ ...data, questions });
  }

  function deleteQuestions(ids) {
    const drop = new Set(ids);
    return update({ ..._current.data, questions: _current.data.questions.filter(q => !drop.has(q.id)) });
  }

  function addCategory(label) {
    const { data } = _current;
    const existing = data.categories.find(c => c.label.toLowerCase() === label.toLowerCase());
    if (existing) return existing.id;
    const id = U.uniqueId(U.slugify(label) || 'kategorie', data.categories.map(c => c.id));
    return update({ ...data, categories: [...data.categories, { id, label }] }) ? id : null;
  }

  function isEdited(subject) {
    return !subject.custom && !!diffEdits(subject.base, subject.data);
  }

  function resetEdits(id) {
    const subject = get(id);
    const data = structuredClone(subject.base);
    if (!_persist(subject, data)) return false;
    subject.data = data;
    if (subject === _current) _notify();
    return true;
  }

  // ── Výběr, vytvoření, smazání ────────────────────────────────

  function _activate(subject) {
    _current = subject;
    _notify();
  }

  function select(id) {
    const subject = get(id);
    if (!subject) return false;
    App.State.setSetting('defaultSubject', id);
    _activate(subject);
    return true;
  }

  function create(title, raw) {
    const { data, skipped } = App.Questions.normalizeSubject(raw || { questions: [] }, 'q');
    data.meta = { ...data.meta, title };
    const id = U.uniqueId(CUSTOM_PREFIX + (U.slugify(title) || 'predmet'), _subjects.map(s => s.id));
    const subject = { id, custom: true, data };
    if (!_persistCustom([..._subjects, subject])) return null;
    _subjects.push(subject);
    _reportSkipped(title, skipped);
    select(id);
    return subject;
  }

  function remove(id) {
    const rest = _subjects.filter(s => s.id !== id);
    if (!_persistCustom(rest)) return false;
    _subjects = rest;
    if (_current?.id === id) {
      App.State.setSetting('defaultSubject', null);
      _activate(_subjects[0] || null);
    }
    return true;
  }

  // ── Čtení ────────────────────────────────────────────────────

  const get = id => _subjects.find(s => s.id === id);

  // Zavolá se při přepnutí předmětu i při každé změně jeho otázek.
  const onChange = fn => { _listeners.push(fn); };
  const _notify = () => _listeners.forEach(fn => fn(_current));

  return {
    init, onChange, get, select, create, remove,
    list: () => _subjects,
    current: () => _current,
    data: () => _current?.data || null,
    categoryLabel: id => _current?.data.categories.find(c => c.id === id)?.label || id || '',
    update, replaceFromRaw, upsertQuestion, deleteQuestions, addCategory,
    isEdited, resetEdits, diffEdits, applyEdits,
  };
})();
