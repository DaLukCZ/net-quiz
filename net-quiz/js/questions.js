// Formát otázek - kontrola a převod dat předmětu na jeden jednotný tvar.
// Zbytek appky díky tomu nemusí řešit varianty zápisu ani chybějící pole.
window.App = window.App || {};

App.Questions = (() => {
  const TYPES = ['single', 'multi', 'boolean', 'number', 'text', 'open', 'image', 'fillcode'];

  // Prázdná odpověď = uživatel neodpověděl (nic nevybral / smazal text / nevyplnil žádnou mezeru).
  function isEmptyAnswer(answer) {
    if (answer === undefined || answer === null) return true;
    if (Array.isArray(answer)) return !answer.some(a => a !== null && a !== undefined);
    return String(answer).trim() === '';
  }

  // Dá se odpověď potvrdit? Doplňování kódu vyžaduje vyplněné všechny mezery.
  function isAnswerComplete(question, answer) {
    if (isEmptyAnswer(answer)) return false;
    if (question.type !== 'fillcode') return true;
    return answer.length === question.blanks.length && answer.every(a => a !== null && a !== undefined);
  }

  function _toBoolean(question) {
    if (question.correct !== undefined) return String(question.correct) === 'true';
    const isTrue = a => ['true', 'pravda'].includes(String(a.text).toLowerCase());
    const right = (question.answers || []).find(a => a.correct);
    return right ? isTrue(right) : undefined;
  }

  // Vrátí otázku v jednotném tvaru, nebo vyhodí chybu s důvodem, proč ji nejde použít.
  function normalizeQuestion(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('není objekt');
    if (!TYPES.includes(raw.type)) throw new Error(`neznámý typ "${raw.type}"`);
    if (!String(raw.question ?? '').trim()) throw new Error('chybí text otázky');

    const q = { ...raw };
    switch (q.type) {
      case 'single':
      case 'multi':
      case 'image': {
        if (!Array.isArray(q.answers) || q.answers.length < 2) throw new Error('potřebuje aspoň 2 odpovědi');
        if (q.answers.some(a => !String(a?.text ?? '').trim())) throw new Error('odpověď nemá text');
        const correct = q.answers.filter(a => a.correct).length;
        if (!correct) throw new Error('žádná odpověď není správná');
        if (q.type !== 'multi' && correct > 1) throw new Error('má víc správných odpovědí, použij typ "multi"');
        if (q.type === 'image' && !q.image) throw new Error('chybí cesta k obrázku');
        break;
      }
      case 'boolean':
        q.correct = _toBoolean(q);
        if (q.correct === undefined) throw new Error('chybí správná odpověď');
        delete q.answers;
        break;
      case 'number': {
        const value = q.correct ?? q.answers?.[0]?.text;
        if (isEmptyAnswer(value) || !Number.isFinite(Number(value))) throw new Error('správná odpověď není číslo');
        q.correct = Number(value);
        delete q.answers;
        break;
      }
      case 'text': {
        const value = q.correct ?? q.answers?.[0]?.text;
        q.correct = (Array.isArray(value) ? value : [value]).filter(v => !isEmptyAnswer(v)).map(String);
        if (!q.correct.length) throw new Error('chybí správná odpověď');
        delete q.answers;
        break;
      }
      case 'open':
        q.answer = (Array.isArray(q.answer) ? q.answer : [q.answer]).filter(v => !isEmptyAnswer(v)).map(String);
        break;
      case 'fillcode': {
        if (!String(q.code ?? '').trim()) throw new Error('chybí kód');
        if (!Array.isArray(q.blanks) || !q.blanks.length) throw new Error('chybí slova do mezer');
        const missing = q.blanks.findIndex((_, i) => !q.code.includes(`___${i + 1}___`));
        if (missing !== -1) throw new Error(`v kódu chybí mezera ___${missing + 1}___`);
        // Nabídka musí obsahovat všechna správná slova, jinak by otázka nešla vyřešit.
        const bank = Array.isArray(q.wordbank) ? [...q.wordbank] : [];
        q.wordbank = [...bank, ...q.blanks.filter(b => !bank.includes(b))];
        break;
      }
    }
    return q;
  }

  // Převede celý předmět. Vadné otázky vynechá a vrátí je v `skipped`, aby o nich šlo dát vědět.
  function normalizeSubject(raw, idPrefix = 'q') {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.questions)) throw new Error('chybí pole "questions"');

    const skipped = [];
    const questions = [];
    const usedIds = new Set();
    raw.questions.forEach((item, i) => {
      try {
        const q = normalizeQuestion(item);
        let id = String(q.id ?? '') || `${idPrefix}_${i + 1}`;
        while (usedIds.has(id)) id += '_x';
        usedIds.add(id);
        questions.push({ ...q, id, category: String(q.category ?? '') || 'other' });
      } catch (e) {
        skipped.push({ position: i + 1, id: item?.id, reason: e.message });
      }
    });

    // Kategorie, které otázky používají, ale v souboru chybí, se doplní.
    const categories = (Array.isArray(raw.categories) ? raw.categories : [])
      .filter(c => c?.id !== undefined)
      .map(c => ({ ...c, id: String(c.id), label: String(c.label ?? c.id) }));
    const known = new Set(categories.map(c => c.id));
    for (const q of questions) {
      if (known.has(q.category)) continue;
      known.add(q.category);
      categories.push({ id: q.category, label: q.category === 'other' ? 'Ostatní' : q.category });
    }

    return { data: { meta: { ...(raw.meta || {}) }, categories, questions }, skipped };
  }

  // Filtr pro nastavení kvízu. Prázdný seznam znamená "bez omezení".
  function filter(questions, { categories = [], difficulties = [], performance = [] }, getState) {
    return questions.filter(q => {
      if (categories.length && !categories.includes(q.category)) return false;
      if (difficulties.length && q.difficulty && !difficulties.includes(q.difficulty)) return false;
      if (!performance.length) return true;
      const s = getState(q.id);
      const unseen = s.timesSeen === 0;
      const weak = !unseen && s.timesCorrect / s.timesSeen < 0.5;
      return (performance.includes('unseen') && unseen) || (performance.includes('weak') && weak);
    });
  }

  function sortByCategory(questions, categories) {
    const order = new Map(categories.map((c, i) => [c.id, i]));
    return [...questions].sort((a, b) => (order.get(a.category) ?? Infinity) - (order.get(b.category) ?? Infinity) || 0);
  }

  return { TYPES, isEmptyAnswer, isAnswerComplete, normalizeQuestion, normalizeSubject, filter, sortByCategory };
})();
