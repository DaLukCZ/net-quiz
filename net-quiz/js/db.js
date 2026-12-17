// Trvalé úložiště - jediné místo, které sahá na localStorage.
window.App = window.App || {};

App.DB = (() => {
  const KEYS = {
    settings: 'nq_settings',
    srs: 'nq_srs_states',
    results: 'nq_quiz_results',
    customSubjects: 'nq_custom_subjects',
    edits: 'nq_subject_edits',
    acKnown: 'ap5ac:known',          // AP5AC Na naučení: { číslo otázky: 1 }
    acDrillStats: 'ap5ac:drillStats', // AP5AC Příklady: { n, full, pts, max }
  };
  const MAX_RESULTS = 300;

  function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback; } catch { return fallback; }
  }

  // Vrací false, když se data nevejdou (nebo je úložiště zakázané). Uživatel o tom musí vědět.
  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error(`Uložení "${key}" selhalo:`, e);
      App.Utils.showToast('Nepodařilo se uložit data, úložiště prohlížeče je plné nebo zakázané.', 'error', 6000);
      return false;
    }
  }

  // ── Adaptivní učení ──────────────────────────────────────────

  function loadSRSStates(questionIds) {
    const all = load(KEYS.srs, {});
    return questionIds.map(id => all[id]).filter(Boolean);
  }

  function saveSRSState(state) {
    const all = load(KEYS.srs, {});
    all[state.questionId] = state;
    return save(KEYS.srs, all);
  }

  function clearSRSStates(questionIds) {
    if (!questionIds) { localStorage.removeItem(KEYS.srs); return; }
    const all = load(KEYS.srs, {});
    questionIds.forEach(id => delete all[id]);
    save(KEYS.srs, all);
  }

  // ── Výsledky testů ───────────────────────────────────────────

  // Ukládá se jen souhrn. Celé otázky by úložiště zaplnily po pár testech.
  function _summary(result) {
    const { subjectId, mode, totalQuestions, scorePercent, correct, wrong, skipped, passed, durationMs, finishedAt } = result;
    return { subjectId, mode, totalQuestions, scorePercent, correct, wrong, skipped, passed, durationMs, finishedAt };
  }

  function saveQuizResult(result) {
    return save(KEYS.results, [_summary(result), ...load(KEYS.results, [])].slice(0, MAX_RESULTS));
  }

  // Přepíše skóre už uloženého testu (po ohodnocení otevřených otázek).
  function updateQuizResult(finishedAt, patch) {
    save(KEYS.results, load(KEYS.results, []).map(r => r.finishedAt === finishedAt ? { ...r, ...patch } : r));
  }

  // Výsledky bez předmětu jsou ze starší verze, kde nešlo dohledat, kam patří.
  const _belongsTo = (result, subjectId) => !result.subjectId || result.subjectId === subjectId;

  function getQuizResults(subjectId) {
    return load(KEYS.results, []).filter(r => _belongsTo(r, subjectId));
  }

  function clearQuizResults(subjectId) {
    if (!subjectId) { localStorage.removeItem(KEYS.results); return; }
    save(KEYS.results, load(KEYS.results, []).filter(r => !_belongsTo(r, subjectId)));
  }

  // Starší verze ukládala celé otázky a žádný předmět: doplní předmět a data zmenší.
  function migrateResults(findSubjectId) {
    const results = load(KEYS.results, []);
    if (!results.some(r => r.details)) return;
    save(KEYS.results, results.map(r =>
      r.details ? _summary({ ...r, subjectId: r.subjectId ?? findSubjectId(r.details[0]?.question?.id) }) : r));
  }

  return {
    KEYS, load, save,
    loadSRSStates, saveSRSState, clearSRSStates,
    saveQuizResult, updateQuizResult, getQuizResults, clearQuizResults, migrateResults,
  };
})();
