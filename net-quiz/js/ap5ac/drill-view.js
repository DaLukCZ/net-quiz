// AP5AC - Příklady: náhodné příklady ze zkoušek po tématech, kontrola, nápověda a statistika.
window.App = window.App || {};
App.Views = App.Views || {};

App.Views.ACDrill = (() => {
  const U = App.Utils;
  const Gen = App.AC.Generators;
  const CHIP = 'px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors';
  const CHIP_ON = 'border-orange-500 bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300';
  const CHIP_OFF = 'border-slate-300 dark:border-gray-700 hover:bg-slate-100 dark:hover:bg-gray-800';

  let _topic = 'mix';
  let _key = null;
  let _stats = null;

  function init() {
    App.Router.register('ac-drill', { enter: _enter, key: _key_ });
    U.el('acDrillTopics').addEventListener('click', e => {
      const chip = e.target.closest('[data-topic]');
      if (!chip) return;
      _topic = chip.dataset.topic;
      _renderTopics();
      next();
    });
    U.el('acDrillNext').addEventListener('click', next);
    U.el('acDrillReset').addEventListener('click', () => {
      _stats = { n: 0, full: 0, pts: 0, max: 0 };
      App.DB.save(App.DB.KEYS.acDrillStats, _stats);
      _renderStats();
    });
  }

  function _enter() {
    _stats = App.DB.load(App.DB.KEYS.acDrillStats, { n: 0, full: 0, pts: 0, max: 0 });
    _renderTopics();
    _renderStats();
    if (!_key) next();
  }

  // N = další příklad (jen když se nepíše do políčka, to hlídá router).
  function _key_(e) {
    if (e.key === 'n' || e.key === 'N') { next(); return true; }
    return false;
  }

  function next() {
    const pool = Gen.pool(_topic);
    let key;
    do { key = pool[Math.floor(Math.random() * pool.length)]; } while (pool.length > 1 && key === _key);
    _key = key;
    App.AC.Exercise.create(U.el('acDrillCard'), { key, gen: Gen.GEN[key](), onDone: _record });
    U.el('acDrillCard').scrollIntoView?.({ block: 'nearest' });
  }

  function _record({ got, total }) {
    _stats.n++;
    _stats.pts += got;
    _stats.max += total;
    if (got === total) _stats.full++;
    App.DB.save(App.DB.KEYS.acDrillStats, _stats);
    _renderStats();
  }

  function _renderTopics() {
    U.el('acDrillTopics').innerHTML = Gen.TOPICS.map(([id, label]) =>
      `<button type="button" data-topic="${id}" class="${CHIP} ${id === _topic ? CHIP_ON : CHIP_OFF}" aria-pressed="${id === _topic}">${label}</button>`).join('');
  }

  function _renderStats() {
    const s = _stats;
    U.el('acDrillStat').innerHTML = `Hotovo <b>${s.n}</b> · napoprvé celých <b>${s.full}</b> · úspěšnost <b>${s.max ? Math.round(100 * s.pts / s.max) : 0} %</b>`;
  }

  return { init, next };
})();
