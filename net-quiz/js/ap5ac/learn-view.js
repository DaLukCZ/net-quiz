// AP5AC - Na naučení: teoretické otázky ke zkoušce jako kartičky, nahoře přesná znění z leaků.
// Data jsou v json/ap5ac.json: otázky s polem "learn" a seznam meta.leaks.
window.App = window.App || {};
App.Views = App.Views || {};

App.Views.ACLearn = (() => {
  const U = App.Utils;
  const BTN = 'border border-slate-300 dark:border-gray-700 hover:bg-slate-100 dark:hover:bg-gray-800 font-semibold px-3 py-1.5 rounded-lg text-sm transition-colors';
  const CHIP = 'px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors';
  const CHIP_ON = 'border-orange-500 bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300';
  const CHIP_OFF = 'border-slate-300 dark:border-gray-700 hover:bg-slate-100 dark:hover:bg-gray-800';
  const FILTERS = [['leak', 'Z leaků a nejpravděpodobnější'], ['no', 'Ještě neumím'], ['all', 'Všechny']];

  let _filter = 'leak';
  let _known = {};
  let _root = null;

  function init() {
    _root = U.el('acLearnRoot');
    App.Router.register('ac-learn', { enter: render });
    _root.addEventListener('click', _onClick);
  }

  // Odpovědi obsahují jen tučné písmo, indexy a zalomení; všechno ostatní se vypíše jako text.
  const rich = s => U.escapeHtml(s ?? '').replace(/&lt;(\/?)(b|i|sub|sup|br)&gt;/g, '<$1$2>');

  // Video s vysvětlením (u otázky v poli learn.video, u příkladu v Generators.VIDEOS).
  const videoHtml = src => `<p class="ac-note mt-3"><b>Video s vysvětlením</b></p><video class="ac-video" controls preload="metadata" src="${U.escapeHtml(src)}">Prohlížeč neumí přehrát video.</video>`;

  const items = () => (App.Subjects.data()?.questions || []).filter(q => q.learn).sort((a, b) => a.learn.n - b.learn.n);

  function render() {
    _known = App.DB.load(App.DB.KEYS.acKnown, {});
    const all = items();
    const leaks = App.Subjects.data()?.meta.leaks || [];
    const list = all
      .filter(q => _filter === 'all' || (_filter === 'leak' && (q.learn.leak || q.learn.priority)) || (_filter === 'no' && !_known[q.learn.n]))
      .sort((a, b) => (b.learn.priority - a.learn.priority) || ((b.learn.leak ? 1 : 0) - (a.learn.leak ? 1 : 0)) || (a.learn.n - b.learn.n));

    _root.innerHTML = `
      <div class="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h2 class="font-semibold text-lg">Teoretické otázky ke zkoušce</h2>
        <span class="ac-src" data-known-count>${_knownText(all.length)}</span>
      </div>
      <section class="ac-leaks">
        <b>Takhle přesně padly v leacích</b> (klikni = skočí na otázku):
        <ol>${leaks.map(l => `<li><a href="#acq${l.n}" data-jump="${l.n}">${U.escapeHtml(l.text)}</a> <span class="ac-date">${U.escapeHtml(l.date)}</span></li>`).join('')}</ol>
        <p class="ac-note">Na zkoušce jsou 4 otázky po 2 bodech, stačí stručně + obrázek. Na E stačí 7 bodů celkem, z toho aspoň 6 z příkladů. Nahoře je předtermín u Macků (12/2023) – nejbližší tvému formátu.</p>
      </section>
      <div class="flex flex-wrap gap-2 my-3">${FILTERS.map(([id, label]) =>
        `<button type="button" data-filter="${id}" class="${CHIP} ${_filter === id ? CHIP_ON : CHIP_OFF}" aria-pressed="${_filter === id}">${id === 'all' ? `${label} (${all.length})` : label}</button>`).join('')}</div>
      ${list.map(_card).join('') || '<p class="text-sm text-slate-500 dark:text-slate-400">Tady nic nezbývá. Přepni filtr.</p>'}
      <p class="ac-note mt-2">Postup: přečti otázku, zkus si odpověď říct nebo nakreslit na papír, pak „Ukázat odpověď“ a ohodnoť se.</p>`;
  }

  function _card(q) {
    const x = q.learn;
    const known = !!_known[x.n];
    const dots = x.priority ? '●'.repeat(x.priority) + '○'.repeat(3 - x.priority) : '';
    const answer = x.a.split(/(?<=\.)\s+(?=[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ<(])/).map(s => `<li>${rich(s)}</li>`).join('');
    const table = x.table ? `<table class="ac-tb">${x.table.map((r, i) => `<tr>${r.map(c => `<td>${i ? U.escapeHtml(c) : `<b>${U.escapeHtml(c)}</b>`}</td>`).join('')}</tr>`).join('')}</table>` : '';
    return `
      <article id="acq${x.n}" class="ac-card${known ? ' is-known' : ''}">
        <div class="flex flex-wrap items-baseline gap-2.5">
          <span class="ac-num">${x.n}</span>
          <span class="flex-1 min-w-[200px] font-semibold">${rich(x.q)}</span>
          ${x.leak ? `<span class="ac-leak">v leaku ${U.escapeHtml(x.leak)}</span>` : ''}
          ${dots ? `<span class="ac-dots" title="Jak pravděpodobně padne">${dots}</span>` : ''}
        </div>
        <div class="hidden mt-2" data-answer="${x.n}">
          <ul class="list-disc ml-5">${answer}</ul>
          ${x.extra ? `<div class="ac-extra">${rich(x.extra)}</div>` : ''}
          ${x.draw ? `<div class="ac-draw"><b>Nakresli:</b> ${rich(x.draw)}</div>` : ''}
          ${table}
          ${(q.answerImages || []).map(src => `<img class="ac-learn-img" src="${U.escapeHtml(src)}" alt="Obrázek k otázce ${x.n}" loading="lazy">`).join('')}
          ${x.video ? videoHtml(x.video) : ''}
        </div>
        <div class="flex flex-wrap gap-2 mt-2">
          <button type="button" class="${BTN}" data-show="${x.n}" aria-expanded="false">Ukázat odpověď</button>
          <button type="button" class="${BTN} ac-known-btn${known ? ' is-on' : ''}" data-known="${x.n}">Umím</button>
          <button type="button" class="${BTN}" data-unknown="${x.n}">Ještě ne</button>
        </div>
      </article>`;
  }

  function _knownText(total) {
    return `umíš ${Object.values(_known).filter(Boolean).length} / ${total}`;
  }

  function _save() {
    App.DB.save(App.DB.KEYS.acKnown, _known);
    const badge = _root.querySelector('[data-known-count]');
    if (badge) badge.textContent = _knownText(items().length);
  }

  function _onClick(e) {
    const b = e.target.closest('button, a');
    if (!b) return;
    const d = b.dataset;
    if (d.filter) { _filter = d.filter; render(); return; }
    if (d.jump) {
      e.preventDefault();
      if (_filter !== 'all' && !_root.querySelector('#acq' + d.jump)) { _filter = 'all'; render(); }
      const card = _root.querySelector('#acq' + d.jump);
      if (!card) return;
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      card.classList.add('is-flash');
      setTimeout(() => card.classList.remove('is-flash'), 1200);
      return;
    }
    if (d.show) {
      const box = _root.querySelector(`[data-answer="${d.show}"]`);
      const open = box.classList.toggle('hidden') === false;
      b.textContent = open ? 'Skrýt odpověď' : 'Ukázat odpověď';
      b.setAttribute('aria-expanded', open);
    }
    if (d.known) {
      _known[d.known] = 1;
      b.closest('.ac-card').classList.add('is-known');
      b.classList.add('is-on');
      _save();
    }
    if (d.unknown) {
      delete _known[d.unknown];
      const card = b.closest('.ac-card');
      card.classList.remove('is-known');
      card.querySelector('[data-known]').classList.remove('is-on');
      _save();
    }
  }

  return { init, render, videoHtml };
})();
