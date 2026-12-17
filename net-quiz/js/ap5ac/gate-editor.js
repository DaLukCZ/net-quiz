// AP5AC - Editor hradel: úlohy ze zkoušek krok za krokem (tabulka, K-mapa, funkce) a stavba obvodu
// na plátně s živou simulací. Logika obvodu je v gates.js, tady je jen kreslení a ovládání.
window.App = window.App || {};
App.Views = App.Views || {};

App.Views.ACGates = (() => {
  const U = App.Utils;
  const L = App.AC.Logic;
  const Gt = App.AC.Gates;
  const BTN = App.AC.Exercise.BTN;
  const W = 900;                       // šířka plátna
  const GRAY = { 1: [0, 1], 2: [0, 1, 3, 2] };
  const ON = '#D85A30';                // barva vodiče s log. 1

  // Stav editoru: úloha, hradla, dráty, hodnoty vstupů, vybrané hradlo, rozpojený výstup, historie pro Zpět.
  let E = null;
  let _root = null;

  function init() {
    _root = U.el('acGatesRoot');
    App.Router.register('ac-gates', { enter: _enter, key: _key });
  }

  function _enter() {
    if (!E) _load(0);
    _render();
  }

  // Delete / Backspace smaže vybrané hradlo (router klávesu nepustí, když se píše do políčka).
  function _key(e) {
    if ((e.key === 'Delete' || e.key === 'Backspace') && E && E.sel !== null) { _delGate(E.sel); return true; }
    return false;
  }

  const task = () => Gt.TASKS[E.task];

  function _load(i) {
    const T = Gt.TASKS[i];
    E = { task: i, g: [], w: [], inv: Object.fromEntries(T.ins.map(k => [k, 0])), sel: null, pend: null, hist: [] };
  }

  // ── Geometrie plátna ──────────────────────────────────────────

  const gsize = t => ({ w: 56, h: Math.max(50, Gt.GT[t][1] * 22 + 10) });
  const height = T => Math.max(440, Math.max(T.ins.length, T.outs.length) * 90);
  const inPos = (i, T) => ({ x: 70, y: height(T) / (T.ins.length + 1) * (i + 1) });
  const outPos = (i, T) => ({ x: W - 90, y: height(T) / (T.outs.length + 1) * (i + 1) });

  // Souřadnice výstupu (isIn = false: "g3" nebo vstup úlohy) nebo vstupu ("g3.1" nebo výstup úlohy).
  function portXY(ref, isIn) {
    const T = task();
    if (!isIn) {
      if (Gt.isGate(ref)) {
        const g = E.g[Number(ref.slice(1))], s = gsize(g.t);
        return { x: g.x + s.w + (Gt.GT[g.t][2] ? 10 : 0), y: g.y + s.h / 2 };
      }
      return inPos(T.ins.indexOf(ref), T);
    }
    if (/^g\d+\.\d+$/.test(ref)) {
      const [gi, pi] = ref.split('.');
      const g = E.g[Number(gi.slice(1))], s = gsize(g.t), n = Gt.GT[g.t][1];
      return { x: g.x, y: g.y + s.h / (n + 1) * (Number(pi) + 1) };
    }
    return outPos(T.outs.indexOf(ref), T);
  }

  const circuit = () => ({ g: E.g, w: E.w });
  const val = ref => Gt.value(circuit(), ref, E.inv);

  // ── Vykreslení ────────────────────────────────────────────────

  function _render() {
    const T = task();
    let h = `
      <div class="flex flex-wrap items-center gap-3 mb-3">
        <label for="acGateTask" class="text-sm font-semibold">Úloha</label>
        <select id="acGateTask" class="ac-input max-w-full">${Gt.TASKS.map((t, i) => `<option value="${i}" ${i === E.task ? 'selected' : ''}>${U.escapeHtml(t.t)}</option>`).join('')}</select>
        <span class="ac-src">${U.escapeHtml(T.src)}</span>
      </div>
      <div class="ac-task ac-box">${T.zad}</div>`;
    if (T.steps.length) {
      h += `<p class="ac-note">Kroky (počítej na papír, sem výsledky). Funkce piš pomocí ${T.ins.join(', ')} a ¬ · + ⊕ ( ):</p>`;
      T.steps.forEach((st, si) => {
        if (st.t === 'k') {
          h += `<div class="my-2"><div class="mb-1">${st.lab} – klikni jedničky (N = nenastane, smíš ho přibrat do skupiny)</div>${_kmap(st, si, T)}<button type="button" class="${BTN} mt-2" data-kchk="${si}">Zkontrolovat mapu</button> <span class="ac-fb" data-efb="${si}"></span></div>`;
          return;
        }
        const id = `acStep${si}`;
        h += `<div class="ac-row"><label for="${id}">${st.lab}</label><input id="${id}" data-st="${si}" class="ac-input ac-mono${st.t === 'fn' ? ' ac-span2' : ''}" autocomplete="off" ${st.t === 'num' ? 'inputmode="decimal"' : ''}>${st.t === 'fn' ? '' : '<span></span>'}<span class="ac-fb" data-efb="${si}"></span></div>`;
        if (st.t === 'fn') h += `<div class="ac-ins">${['¬', '·', '+', '⊕', '(', ')'].map(c => `<button type="button" class="${BTN}" data-ins="${c}" data-for="${id}">${c}</button>`).join('')}</div>`;
      });
    }
    h += `
      <p class="ac-note mt-4"><b>c) Realizace (schéma zapojení)</b> – postav obvod:</p>
      <div class="flex flex-wrap gap-2 my-2">
        ${Object.keys(Gt.GT).filter(t => !T.only || T.only.includes(t)).map(t => `<button type="button" class="${BTN}" data-add="${t}">+ ${t}</button>`).join('')}
        <button type="button" class="${BTN}" data-a="undo">↶ Zpět</button>
        <button type="button" class="${BTN}" data-a="del">Smazat vybrané</button>
        <button type="button" class="${BTN}" data-a="clr">Vyčistit</button>
        ${T.sol ? `<button type="button" class="${BTN}" data-a="sol">Ukázat řešení</button>` : ''}
        ${T.free ? '' : '<button type="button" class="bg-orange-500 hover:bg-orange-600 text-white font-semibold px-3 py-1.5 rounded-lg text-sm" data-a="chk">Zkontrolovat schéma</button>'}
      </div>
      <p class="ac-note">Spoj: klikni na <b>výstup</b> (kolečko vpravo u hradla nebo u vstupu) a pak na <b>vstup</b> hradla / výstupu. <b>Mazání:</b> klik na drát (zčervená) ho smaže, klik na obsazený vstup ho odpojí, vybrané hradlo smažeš červeným ✕, klávesou Delete nebo „Smazat vybrané“. ↶ Zpět vrátí poslední krok. Výstupy úlohy (vpravo) jsou pevné. Hradla přetahuj. Negaci z NAND uděláš spojením obou vstupů.</p>
      <div class="ac-fig ac-canvas"><svg id="acGateSvg" viewBox="0 0 ${W} ${height(T)}" class="w-full select-none" style="touch-action:none"></svg></div>
      <div id="acGateResult" class="mt-2"></div>`;
    _root.innerHTML = h;
    _draw();
    _bindCanvas();
  }

  function _kmap(st, si, T) {
    const R = GRAY[st.rv.length], C = GRAY[st.cv.length];
    let h = `<table class="ac-km" data-km="${si}"><tr><td class="kh">${st.rv.join('')} \\ ${st.cv.join('')}</td>${C.map(c => `<td class="kh">${L.bin(c, st.cv.length)}</td>`).join('')}</tr>`;
    R.forEach(r => {
      h += `<tr><td class="kh">${L.bin(r, st.rv.length)}</td>`;
      C.forEach(c => {
        const env = {};
        st.rv.forEach((v, i) => { env[v] = (r >> (st.rv.length - 1 - i)) & 1; });
        st.cv.forEach((v, i) => { env[v] = (c >> (st.cv.length - 1 - i)) & 1; });
        h += T.dc && T.dc(env) ? '<td class="kdc">N</td>' : `<td class="kc" data-env='${JSON.stringify(env)}'></td>`;
      });
      h += '</tr>';
    });
    return h + '</table>';
  }

  function _draw() {
    const T = task();
    let s = '';
    E.w.forEach((w, i) => {
      const a = portXY(w[0], false), b = portXY(w[1], true);
      const on = val(w[0]);
      const mx = Math.max(a.x + 14, (a.x + b.x) / 2);
      const d = `M${a.x} ${a.y} H${mx} V${b.y} H${b.x}`;
      s += `<path d="${d}" fill="none" stroke="${on ? ON : '#222'}" stroke-width="${on ? 3 : 2}"/><path data-wi="${i}" d="${d}" fill="none" class="ac-wire" stroke="transparent" stroke-width="16" style="cursor:pointer"/>`;
    });
    E.g.forEach((g, i) => {
      const [sym, n, neg] = Gt.GT[g.t];
      const z = gsize(g.t), sel = E.sel === i;
      s += `<g data-gi="${i}" style="cursor:move"><rect x="${g.x}" y="${g.y}" width="${z.w}" height="${z.h}" fill="${sel ? '#EEF4FB' : '#fff'}" stroke="${sel ? '#185FA5' : '#222'}" stroke-width="2"/><text x="${g.x + z.w / 2}" y="${g.y + z.h / 2 + 6}" font-size="17" text-anchor="middle" fill="#222">${sym}</text>${neg ? `<circle cx="${g.x + z.w + 5}" cy="${g.y + z.h / 2}" r="5" fill="#fff" stroke="#222" stroke-width="2"/>` : ''}<text x="${g.x}" y="${g.y - 4}" font-size="11" fill="#888">${g.t}</text></g>`;
      if (sel) s += `<g data-delg="${i}" style="cursor:pointer"><circle data-delg="${i}" cx="${g.x + z.w + 4}" cy="${g.y - 6}" r="10" fill="#C0281B"/><path data-delg="${i}" d="M${g.x + z.w} ${g.y - 10} l8 8 m0 -8 l-8 8" stroke="#fff" stroke-width="2.2"/></g>`;
      for (let p = 0; p < n; p++) {
        const q = portXY(`g${i}.${p}`, true);
        s += `<circle data-pi="g${i}.${p}" cx="${q.x}" cy="${q.y}" r="7" fill="#fff" stroke="#185FA5" stroke-width="2" style="cursor:pointer"/>`;
      }
      const o = portXY('g' + i, false), on = val('g' + i);
      s += `<circle data-po="g${i}" cx="${o.x + 6}" cy="${o.y}" r="7" fill="${E.pend === 'g' + i ? '#185FA5' : on ? '#FAECE7' : '#fff'}" stroke="#185FA5" stroke-width="2" style="cursor:pointer"/>`;
    });
    T.ins.forEach((k, i) => {
      const p = inPos(i, T), v = E.inv[k];
      s += `<rect data-sw="${k}" x="8" y="${p.y - 18}" width="44" height="36" rx="6" fill="${v ? ON : '#eee'}" stroke="#222" stroke-width="1.5" style="cursor:pointer"/><text x="30" y="${p.y + 6}" font-size="16" text-anchor="middle" fill="${v ? '#fff' : '#222'}" pointer-events="none">${v}</text><text x="30" y="${p.y - 24}" font-size="14" text-anchor="middle" fill="#222">${k}</text><line x1="52" y1="${p.y}" x2="${p.x}" y2="${p.y}" stroke="#222" stroke-width="2"/><circle data-po="${k}" cx="${p.x}" cy="${p.y}" r="7" fill="${E.pend === k ? '#185FA5' : '#fff'}" stroke="#185FA5" stroke-width="2" style="cursor:pointer"/>`;
    });
    T.outs.forEach((k, i) => {
      const p = outPos(i, T), v = Gt.outputValue(circuit(), k, E.inv);
      s += `<circle data-pi="${k}" cx="${p.x}" cy="${p.y}" r="7" fill="#fff" stroke="#185FA5" stroke-width="2" style="cursor:pointer"/><line x1="${p.x + 7}" y1="${p.y}" x2="${p.x + 40}" y2="${p.y}" stroke="#222" stroke-width="2"/><circle cx="${p.x + 58}" cy="${p.y}" r="17" fill="${v ? '#F2C94C' : '#eee'}" stroke="#222" stroke-width="1.5"/><text x="${p.x + 58}" y="${p.y + 5}" font-size="14" text-anchor="middle" fill="#222">${v}</text><text x="${p.x + 58}" y="${p.y - 24}" font-size="14" text-anchor="middle" fill="#222">${k}</text>`;
    });
    U.el('acGateSvg').innerHTML = s;
  }

  // ── Úpravy obvodu ─────────────────────────────────────────────

  function _snap() {
    E.hist.push(JSON.stringify({ g: E.g, w: E.w }));
    if (E.hist.length > 60) E.hist.shift();
  }

  // Po smazání hradla se další hradla přečíslují, dráty se musí přejmenovat.
  function _rename(ref, gi) {
    if (!/^g\d+/.test(ref)) return ref;
    const [a, p] = ref.split('.');
    const n = Number(a.slice(1));
    return 'g' + (n > gi ? n - 1 : n) + (p !== undefined ? '.' + p : '');
  }

  function _delGate(gi) {
    _snap();
    E.w = E.w.filter(w => !(w[0] === 'g' + gi || w[1].startsWith(`g${gi}.`))).map(([a, b]) => [_rename(a, gi), _rename(b, gi)]);
    E.g.splice(gi, 1);
    E.sel = null;
    E.pend = null;
    _draw();
  }

  function _bindCanvas() {
    const T = task();
    const sv = U.el('acGateSvg');
    const pt = e => {
      const p = sv.createSVGPoint();
      p.x = e.clientX; p.y = e.clientY;
      return p.matrixTransform(sv.getScreenCTM().inverse());
    };
    let drag = null;

    sv.onpointerdown = e => {
      const d = e.target.dataset;
      if (d.sw) { E.inv[d.sw] = 1 - E.inv[d.sw]; _draw(); return; }
      if (d.po) { E.pend = d.po; _draw(); return; }
      if (d.delg !== undefined) { _delGate(Number(d.delg)); return; }
      if (d.pi) {
        if (E.pend) { _snap(); E.w = E.w.filter(w => w[1] !== d.pi); E.w.push([E.pend, d.pi]); E.pend = null; _draw(); }
        else if (E.w.some(w => w[1] === d.pi)) { _snap(); E.w = E.w.filter(w => w[1] !== d.pi); _draw(); }
        return;
      }
      if (d.wi !== undefined) { _snap(); E.w.splice(Number(d.wi), 1); _draw(); return; }
      const gEl = e.target.closest('[data-gi]');
      if (gEl) {
        const gi = Number(gEl.dataset.gi);
        E.sel = gi;
        const p = pt(e);
        drag = { gi, dx: p.x - E.g[gi].x, dy: p.y - E.g[gi].y, before: JSON.stringify({ g: E.g, w: E.w }), moved: false };
        sv.setPointerCapture(e.pointerId);
        _draw();
        return;
      }
      E.pend = null;
      E.sel = null;
      _draw();
    };
    sv.onpointermove = e => {
      if (!drag) return;
      if (!drag.moved) { drag.moved = true; E.hist.push(drag.before); }
      const p = pt(e), g = E.g[drag.gi];
      g.x = Math.max(110, Math.min(W - 170, p.x - drag.dx));
      g.y = Math.max(5, Math.min(height(T) - 60, p.y - drag.dy));
      _draw();
    };
    sv.onpointerup = sv.onpointercancel = () => { drag = null; };

    U.el('acGateTask').onchange = e => { _load(Number(e.target.value)); _render(); };
    _root.onkeydown = e => { if (e.key === 'Enter' && e.target.dataset.st !== undefined) _stepCheck(Number(e.target.dataset.st)); };
    _root.onfocusout = e => { if (e.target.dataset?.st !== undefined && e.target.value.trim()) _stepCheck(Number(e.target.dataset.st)); };
    _root.onclick = e => {
      const kc = e.target.closest('.kc');
      if (kc) { kc.textContent = kc.textContent === '1' ? '' : '1'; kc.className = 'kc' + (kc.textContent === '1' ? ' k1' : ''); return; }
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.ins) {
        const el = U.el(b.dataset.for);
        const p = el.selectionStart ?? el.value.length;
        el.value = el.value.slice(0, p) + b.dataset.ins + el.value.slice(p);
        el.focus();
        el.selectionStart = el.selectionEnd = p + 1;
        return;
      }
      if (b.dataset.kchk !== undefined) { _kmapCheck(Number(b.dataset.kchk)); return; }
      if (b.dataset.add) { _snap(); E.g.push({ t: b.dataset.add, x: 200 + (E.g.length % 5) * 120, y: 30 + (E.g.length % 4) * 100 }); _draw(); return; }
      const a = b.dataset.a;
      if (a === 'del' && E.sel !== null) _delGate(E.sel);
      if (a === 'undo') {
        const last = E.hist.pop();
        if (last) { Object.assign(E, JSON.parse(last), { sel: null, pend: null }); _draw(); }
      }
      if (a === 'clr') { _snap(); E.g = []; E.w = []; E.sel = null; _draw(); U.el('acGateResult').innerHTML = ''; }
      if (a === 'sol') {
        _snap();
        Object.assign(E, Gt.solution(T), { sel: null, pend: null });
        _draw();
        U.el('acGateResult').innerHTML = `<div class="ac-sol"><b>Řešení:</b> ${T.eq}<br>Přepínej vstupy a sleduj, kudy jde log. 1 (barevně). Pak Vyčistit a postav to sám.</div>`;
      }
      if (a === 'chk') _check();
    };
  }

  // ── Kontrola kroků a schématu ─────────────────────────────────

  function _feedback(si, cls, html) {
    const fb = _root.querySelector(`[data-efb="${si}"]`);
    fb.className = `ac-fb ac-${cls}`;
    fb.innerHTML = html;
  }

  function _kmapCheck(si) {
    const T = task(), st = T.steps[si];
    const cells = [..._root.querySelectorAll(`[data-km="${si}"] .kc`)];
    const want = env => T.f(Object.assign(Object.fromEntries(T.ins.map(k => [k, 0])), env))[st.out] | 0;
    const ok = cells.every(c => (c.textContent === '1') === (want(JSON.parse(c.dataset.env)) === 1));
    if (ok) { _feedback(si, 'ok', '✓ mapa sedí – teď vyznač největší skupiny (obdélníky 1, 2, 4, 8, i přes okraj)'); return; }
    _feedback(si, 'bad', '✗ nesedí – pořadí 00, 01, 11, 10! Správně je doplněno.');
    cells.forEach(c => { const w = want(JSON.parse(c.dataset.env)); c.textContent = w ? '1' : ''; c.className = 'kc' + (w ? ' k1' : ''); });
  }

  function _stepCheck(si) {
    const T = task(), st = T.steps[si];
    const raw = U.el('acStep' + si).value.trim();
    if (!raw) return;
    let ok;
    if (st.t === 'col') ok = raw.replace(/\s/g, '') === st.ans;
    else if (st.t === 'num') ok = Number(raw.replace(',', '.')) === st.ans;
    else {
      try {
        const fn = L.parseV(raw, T.ins);
        ok = Gt.envs(T).every(v => (T.dc && T.dc(v)) || !!fn(v) === !!T.f(v)[st.out]);
      } catch {
        _feedback(si, 'hint', `Nerozumím zápisu – proměnné ${T.ins.join(', ')}, operátory ¬ · + ⊕ ( ).`);
        return;
      }
    }
    _feedback(si, ok ? 'ok' : 'bad', ok ? '✓' : st.t === 'fn' ? '✗ nesedí pro některé vstupy – projdi tabulku/mapu znovu' : `✗ správně <b class="ac-mono">${st.ans}</b>`);
  }

  function _check() {
    const T = task();
    const res = Gt.check(T, circuit());
    const head = res.ok
      ? '<div class="ac-sol"><b>Schéma funguje pro všechny kombinace.</b> Takhle ho nakresli i na zkoušce (s popisem vstupů a výstupů).</div>'
      : `<div class="ac-teach">${res.wrongTypes ? '<b>Použil jsi i jiná hradla než NAND</b> – zadání chce jen NAND.' : '<b>Ještě to nesedí</b> – červené řádky ukazují, kde se výstup liší.'}</div>`;
    let table = '';
    if (res.rows.length <= 32) {
      table = `<table class="ac-tb"><tr>${T.ins.map(k => `<td><b>${k}</b></td>`).join('')}${T.outs.map(k => `<td><b>${k}</b> tvůj</td><td><b>${k}</b> má být</td>`).join('')}</tr>`
        + res.rows.map(r => `<tr>${T.ins.map(k => `<td>${r.inputs[k]}</td>`).join('')}${T.outs.map(k => {
          const [got, want] = r.outs[k];
          return `<td class="${got !== want ? 'ac-diff' : ''}">${got}</td><td>${want}</td>`;
        }).join('')}</tr>`).join('') + '</table>';
    }
    U.el('acGateResult').innerHTML = head + table;
  }

  return { init };
})();
