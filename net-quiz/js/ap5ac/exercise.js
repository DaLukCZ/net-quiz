// AP5AC - jeden příklad na stránce: zadání, schéma, řádky odpovědí a jejich kontrola.
// Používají ho Příklady (drill, 2 pokusy s nápovědou) i Zkouška nanečisto (vyhodnotí se až po odevzdání).
window.App = window.App || {};
App.AC = App.AC || {};

App.AC.Exercise = (() => {
  const L = App.AC.Logic;
  const S = App.AC.Svg;
  const BTN = 'border border-slate-300 dark:border-gray-700 hover:bg-slate-100 dark:hover:bg-gray-800 font-semibold px-3 py-1.5 rounded-lg text-sm transition-colors';
  const KM_ORDER = [0, 1, 3, 2]; // pořadí řádků a sloupců K-mapy jako na tabuli: 00 01 11 10
  let _counter = 0;

  // opts: key (typ příkladu), gen (výstup generátoru), exam (true = zkouška), onDone({ got, total, taught })
  function create(root, { key, gen, exam = false, onDone = () => {} }) {
    const uid = `ac${++_counter}`;
    const rows = [];
    let taught = false;
    let finished = false;

    // ── Vykreslení ──────────────────────────────────────────────

    gen.rows.forEach(([label, unit, ans, hint, type = 'n', opts], i) => {
      const r = { i, label, unit, hint, type, tries: 0, got: 0, done: false };
      if (type === 'f') { r.ans = ans; r.dc = opts || []; }
      else if (type === 'k') {
        const [on, dcs] = String(ans).split('|');
        r.ans = new Set(on.split(',').filter(Boolean).map(Number));
        r.dc = new Set((dcs || '').split(',').filter(Boolean).map(Number));
      } else if (type === 'ctab') r.N = ans;
      else if (type === 'mrw') { r.ans = String(ans); r.st = { MR1: null, MR2: null, pick: null }; }
      else if (type === 'blk') { r.nb = ans; r.st = { t: Array(ans).fill(''), c: Array(ans).fill(0) }; }
      else r.ans = typeof ans === 'number' ? ans : String(ans);
      if (type === 'o') r.opts = _shuffle([...new Set(opts)]);
      rows.push(r);
    });

    const arrowsAvailable = !exam && S.ARW[key] && gen.svg;
    const photos = exam ? [] : App.AC.Generators.photos(key);
    const task = `<div class="ac-task">${gen.txt}</div><p class="ac-note">${exam ? 'Výsledky:' : 'Tvoje výsledky:'}</p>${rows.map(_rowHtml).join('')}`;
    root.innerHTML = `
      <div class="flex flex-wrap items-start justify-between gap-2 mb-3">
        <h3 class="font-semibold text-lg leading-snug">${gen.t} ${exam ? '' : `<span class="ac-src">${gen.src}</span>`}</h3>
        ${exam ? '' : `<div class="flex flex-wrap gap-2">
          ${arrowsAvailable ? `<button type="button" class="${BTN}" data-act="arrows">Ukázat směry správně</button>` : ''}
          <button type="button" class="${BTN}" data-act="teach">Neumím, nauč mě</button>
        </div>`}
      </div>
      ${gen.svg ? `<div class="grid md:grid-cols-[240px_minmax(0,1fr)] gap-4 items-start"><div class="ac-fig">${gen.svg}</div><div class="min-w-0">${task}</div></div>` : task}
      <div class="hidden ac-arrows" data-part="arrows"></div>
      <div class="hidden ac-teach" data-part="teach"></div>
      <div class="hidden ac-sol" data-part="sol"></div>
      ${!exam && App.AC.Generators.VIDEOS[key] ? `<div class="ac-photos"><h4>Video s vysvětlením</h4><video class="ac-video" controls preload="metadata" src="${App.AC.Generators.VIDEOS[key]}">Prohlížeč neumí přehrát video.</video></div>` : ''}
      ${photos.length ? `<div class="ac-photos"><h4>Takhle to bylo na papíře ze zkoušky</h4>${photos.map(p =>
        `<figure><img src="${p.src}" alt="${p.caption}" loading="lazy"><figcaption>${p.caption}</figcaption></figure>`).join('')}</div>` : ''}`;

    function _rowHtml(r) {
      const id = `${uid}_${r.i}`;
      const fb = `<span class="ac-fb" data-fb="${r.i}" aria-live="polite"></span>`;
      const check = label => exam ? '' : `<button type="button" class="${BTN} mt-2" data-check="${r.i}">${label}</button> `;
      switch (r.type) {
        case 'ctab': {
          let h = `<table class="ac-km ac-ct" data-grid="${r.i}"><tr><td class="kh">stav</td>${['Q3', 'Q2', 'Q1', 'Q0'].map(x => `<td class="kh">${x}</td>`).join('')}<td class="kh ac-wide">poznámka</td></tr>`;
          for (let s = 0; s <= r.N; s++) {
            h += `<tr><td class="kh">${s}</td>${[0, 1, 2, 3].map(c => `<td class="ctc" data-r="${s}" data-c="${c}"></td>`).join('')}<td class="ac-wide ac-reset">${s === r.N ? '→ MR1 = MR2 = 1 → zpět na 0000' : ''}</td></tr>`;
          }
          return `<div class="my-2"><div class="mb-1">${r.label} – klikáním doplň 0 / 1</div>${h}</table>${check('Zkontrolovat tabulku')}${fb}</div>`;
        }
        case 'mrw':
          return `<div class="my-2"><div class="mb-1">${r.label} – klikni na <b>MR1</b> (nebo MR2) a pak na výstup <b>Q</b>, kam ho připojíš.</div><div class="ac-fig inline-block w-full max-w-[420px]"><svg data-svg="${r.i}" viewBox="0 0 420 250" class="w-full select-none">${S.mrSvg(r.i, r.st)}</svg></div><br>${check('Zkontrolovat zapojení')}${fb}</div>`;
        case 'blk': {
          const w = r.nb * 130 + 135;
          return `<div class="my-2"><div class="mb-1">${r.label} – klikni na <b>blok</b> (? → Σ/2 → Σ) a na <b>mezery mezi bloky</b> (přenos C). Bit 0 je vpravo.</div><div class="ac-fig w-full overflow-x-auto" style="max-width:${w + 16}px"><svg data-svg="${r.i}" viewBox="0 0 ${w} 210" class="w-full select-none" style="min-width:${Math.min(w, 420)}px">${S.blkSvg(r.i, r.nb, r.st)}</svg></div>${check('Zkontrolovat blokové schéma')}${fb}</div>`;
        }
        case 'k': {
          let h = `<table class="ac-km" data-grid="${r.i}"><tr><td class="kh text-xs">X1X0 \\ X3X2</td>${KM_ORDER.map(c => `<td class="kh">${L.bin(c, 2)}</td>`).join('')}</tr>`;
          KM_ORDER.forEach(row => {
            h += `<tr><td class="kh">${L.bin(row, 2)}</td>${KM_ORDER.map(col => {
              const m = col * 4 + row;
              return r.dc.has(m) ? '<td class="kdc">N</td>' : `<td class="kc" data-m="${m}"></td>`;
            }).join('')}</tr>`;
          });
          return `<div class="my-1.5"><p class="ac-note">Klikni do políček: prázdné → 1 → 0 (prázdné = 0)</p>${h}</table>${check('Zkontrolovat mapu')}${fb}</div>`;
        }
        case 'f':
          return `<div class="ac-row"><label for="${id}">${r.label}</label><input id="${id}" data-q="${r.i}" class="ac-input ac-mono ac-span2" autocomplete="off" placeholder="X1·X0 + ¬X2">${fb}</div>
            <div class="ac-ins">${['X3', 'X2', 'X1', 'X0', '¬', '·', '+', '⊕', '(', ')'].map(c => `<button type="button" class="${BTN}" data-ins="${c}" data-for="${id}">${c}</button>`).join('')}</div>`;
        case 'o':
          return `<div class="ac-row"><label for="${id}">${r.label}</label><select id="${id}" data-q="${r.i}" class="ac-input">${['?', ...r.opts].map(o => `<option>${o}</option>`).join('')}</select><span></span>${fb}</div>`;
        default:
          return `<div class="ac-row"><label for="${id}">${r.label}</label><input id="${id}" data-q="${r.i}" class="ac-input${r.type === 's' ? ' ac-mono' : ''}" ${r.type === 's' ? '' : 'inputmode="decimal"'} autocomplete="off"><span>${r.unit}</span>${fb}</div>`;
      }
    }

    // ── Vyhodnocení jednoho řádku ───────────────────────────────
    // Vrací ok / bad / empty (nic nevyplněno) / invalid, minus, rounded (pokus se nepočítá).

    const $ = sel => root.querySelector(sel);
    const input = r => $(`[data-q="${r.i}"]`);
    const cells = (r, cls) => [...$(`[data-grid="${r.i}"]`).querySelectorAll(cls)];

    function evaluate(r) {
      switch (r.type) {
        case 'k':
          return cells(r, '.kc').every(c => (c.textContent === '1') === r.ans.has(Number(c.dataset.m))) ? 'ok' : 'bad';
        case 'ctab':
          return cells(r, '.ctc').every(c => c.textContent === String((Number(c.dataset.r) >> (3 - Number(c.dataset.c))) & 1)) ? 'ok' : 'bad';
        case 'mrw':
          return r.ans.split(',').sort().join() === [r.st.MR1, r.st.MR2].sort().join() ? 'ok' : 'bad';
        case 'blk':
          return r.st.t[0] === 'Σ/2' && r.st.t.slice(1).every(t => t === 'Σ') && r.st.c.every(Boolean) ? 'ok' : 'bad';
      }
      const raw = input(r).value.trim();
      if (r.type === 'o') return raw === '?' ? 'empty' : raw === r.ans ? 'ok' : 'bad';
      if (!raw) return 'empty';
      if (r.type === 's') return raw.replace(/\s/g, '') === r.ans ? 'ok' : 'bad';
      if (r.type === 'f') {
        let fn;
        try { fn = L.parseF(raw); } catch { return 'invalid'; }
        return [...Array(16).keys()].every(v => r.dc.includes(v) || !!fn([8, 4, 2, 1].map(b => !!(v & b))) === r.ans.includes(v)) ? 'ok' : 'bad';
      }
      const v = Number(raw.replace(',', '.'));
      if (Number.isNaN(v)) return 'empty';
      const tol = Math.max(0.03 * Math.abs(r.ans), 0.002);
      if (Math.abs(v - r.ans) <= tol) return 'ok';
      if (r.ans < 0 && Math.abs(v + r.ans) <= tol) return 'minus';
      if ([0, 1, 2, 3].some(d => Math.abs(v - Math.round(r.ans * 10 ** d) / 10 ** d) < 1e-9)) return 'rounded';
      return 'bad';
    }

    const SPECIAL = {
      invalid: 'Nerozumím zápisu – piš X3, X2, X1, X0 (nebo A–D), ¬, ·, +, ⊕, závorky.',
      minus: 'Číslo sedí, chybí <b>mínus</b>. Šipky se neotáčí – vyšlo to záporně (tak to píše učitel). Pokus se nepočítá.',
      rounded: 'Postup sedí, jen moc <b>zaokrouhluješ</b>. Nech víc desetinných míst (u mA pod 1 aspoň 4, např. 0,0947), jinak ti další výsledky ujedou. Pokus se nepočítá.',
    };

    function _hint(r) {
      if (r.type === 'k') return '✗ něco nesedí. Pořadí řádků i sloupců je 00, 01, 11, 10!';
      if (r.type === 'ctab') return '✗ něco nesedí: řádek = číslo stavu binárně (Q3 Q2 Q1 Q0 = 8 4 2 1).';
      if (r.type === 'mrw') return `✗ znovu: na MR1 a MR2 vedou výstupy, kde má binární číslo ${(gen.sol.match(/= <b class="mono">(\d+)/) || [])[1]} jedničky.`;
      if (r.type === 'blk') return `✗ znovu: nejnižší řád (vpravo) nemá přenos zdola → Σ/2; ostatní Σ. Každý přenos C jde do vyššího řádu (doleva), poslední je bit S${r.nb}.`;
      return '✗ znovu. ' + r.hint;
    }

    function _okText(r) {
      if (r.type === 'k') return '✓ mapa sedí';
      if (r.type === 'blk') return '✓ správně: vpravo Σ/2, vlevo Σ, přenosy doleva, poslední přenos = nejvyšší bit';
      if (r.type === 'ctab' || r.type === 'mrw') return '✓ správně';
      return r.tries === 1 ? '✓' : '✓ na 2. pokus';
    }

    // Ukáže správnou odpověď (vyplní mapu, tabulku, zapojení…) a vrátí text pro zpětnou vazbu.
    function _reveal(r) {
      switch (r.type) {
        case 'k':
          cells(r, '.kc').forEach(c => { const one = r.ans.has(Number(c.dataset.m)); c.textContent = one ? '1' : '0'; c.className = 'kc' + (one ? ' k1' : ''); });
          return '✗ správně vyplněno:';
        case 'ctab':
          cells(r, '.ctc').forEach(c => { const v = (Number(c.dataset.r) >> (3 - Number(c.dataset.c))) & 1; c.textContent = v; c.className = 'ctc' + (v ? ' k1' : ''); });
          return '✗ správně je doplněno.';
        case 'mrw': {
          const [a, b] = r.ans.split(',');
          Object.assign(r.st, { MR1: a, MR2: b, pick: null });
          _redraw(r);
          return '✗ správně je doplněno.';
        }
        case 'blk':
          r.st.t = r.st.t.map((_, i) => i ? 'Σ' : 'Σ/2');
          r.st.c = r.st.c.map(() => 1);
          _redraw(r);
          return '✗ správné schéma je nakreslené:';
      }
      const shown = r.type === 'n' ? L.fa(r.ans) : r.type === 'f' ? gen.sol.replace(/<[^>]+>/g, '').split('→').pop() : r.ans;
      return `✗ správně <b class="ac-mono">${shown}</b>`;
    }

    function _feedback(r, cls, html) {
      const fb = $(`[data-fb="${r.i}"]`);
      fb.className = `ac-fb ac-${cls}`;
      fb.innerHTML = html;
    }

    function _finishRow(r) {
      r.done = true;
      const el = input(r);
      if (el) el.disabled = true;
    }

    // Drill: zkontroluje řádek, 2 pokusy, po 1. chybě nápověda.
    function check(i) {
      const r = rows[i];
      if (!r || r.done || exam) return;
      const res = evaluate(r);
      if (res === 'empty') return;
      if (SPECIAL[res]) { _feedback(r, 'hint', SPECIAL[res]); return; }
      r.tries++;
      if (res === 'ok') {
        r.got = taught ? 0 : r.tries === 1 ? 1 : 0.5;
        _finishRow(r);
        _feedback(r, 'ok', _okText(r));
      } else if (r.tries === 1) {
        _feedback(r, 'hint', _hint(r));
      } else {
        _finishRow(r);
        _feedback(r, 'bad', _reveal(r));
      }
      if (rows.every(x => x.done)) _finish();
    }

    // Zkouška: vyhodnotí všechny řádky najednou, každý jen jednou.
    function submit() {
      if (finished) return result();
      rows.forEach(r => {
        r.tries = 1;
        const ok = evaluate(r) === 'ok';
        r.got = ok ? 1 : 0;
        _finishRow(r);
        if (ok) _feedback(r, 'ok', '✓');
        else _feedback(r, 'bad', _reveal(r));
      });
      _finish();
      return result();
    }

    const result = () => ({ got: rows.reduce((a, r) => a + r.got, 0), total: rows.length, taught });

    function _finish() {
      finished = true;
      root.querySelectorAll('input, select').forEach(el => { el.disabled = true; });
      root.querySelectorAll('[data-ins], [data-check]').forEach(el => { el.disabled = true; });
      const sol = $('[data-part="sol"]');
      sol.innerHTML = '<b>Řešení:</b> ' + gen.sol;
      sol.classList.remove('hidden');
      onDone(result());
    }

    function _redraw(r) {
      const svg = $(`[data-svg="${r.i}"]`);
      svg.innerHTML = r.type === 'mrw' ? S.mrSvg(r.i, r.st) : S.blkSvg(r.i, r.nb, r.st);
    }

    // ── Ovládání ────────────────────────────────────────────────

    root.onkeydown = e => {
      if (e.key === 'Enter' && e.target.dataset.q !== undefined) { e.preventDefault(); check(Number(e.target.dataset.q)); }
    };
    root.onchange = e => {
      if (e.target.dataset.q !== undefined) check(Number(e.target.dataset.q));
    };
    root.onclick = e => {
      const kc = e.target.closest('.kc');
      if (kc) {
        if (rows[Number(kc.closest('[data-grid]').dataset.grid)].done) return;
        kc.textContent = kc.textContent === '' ? '1' : kc.textContent === '1' ? '0' : '';
        kc.className = 'kc' + (kc.textContent === '1' ? ' k1' : '');
        return;
      }
      const ctc = e.target.closest('.ctc');
      if (ctc) {
        if (rows[Number(ctc.closest('[data-grid]').dataset.grid)].done) return;
        ctc.textContent = ctc.textContent === '1' ? '0' : '1';
        ctc.className = 'ctc' + (ctc.textContent === '1' ? ' k1' : '');
        return;
      }
      const mr = e.target.closest('[data-mr]');
      if (mr) {
        const [i, port] = mr.dataset.mr.split(':');
        const r = rows[Number(i)];
        if (r.done) return;
        if (port.startsWith('MR')) r.st.pick = port;
        else if (r.st.pick) { r.st[r.st.pick] = port; r.st.pick = null; }
        _redraw(r);
        return;
      }
      const bk = e.target.closest('[data-bk]');
      if (bk) {
        const [i, part, j] = bk.dataset.bk.split(':');
        const r = rows[Number(i)];
        if (r.done) return;
        if (part === 't') { const cycle = ['', 'Σ/2', 'Σ']; r.st.t[j] = cycle[(cycle.indexOf(r.st.t[j]) + 1) % 3]; }
        else r.st.c[j] = r.st.c[j] ? 0 : 1;
        _redraw(r);
        return;
      }
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.check !== undefined) check(Number(btn.dataset.check));
      if (btn.dataset.ins) _insert(btn);
      if (btn.dataset.act === 'teach') _teach();
      if (btn.dataset.act === 'arrows') _toggleArrows();
    };

    // Vloží symbol (¬, ·, X3…) na místo kurzoru.
    function _insert(btn) {
      const el = root.querySelector('#' + btn.dataset.for);
      if (!el || el.disabled) return;
      const p = el.selectionStart ?? el.value.length;
      el.value = el.value.slice(0, p) + btn.dataset.ins + el.value.slice(p);
      el.focus();
      el.selectionStart = el.selectionEnd = p + btn.dataset.ins.length;
    }

    // "Neumím, nauč mě": výklad, příklad se pak nepočítá do bodů.
    function _teach() {
      taught = true;
      const box = $('[data-part="teach"]');
      box.innerHTML = '<b>Jak na to:</b>' + gen.teach + '<i>Vyplň podle výkladu, pak Další příklad a zkus sám.</i>';
      box.classList.remove('hidden');
    }

    function _toggleArrows() {
      const box = $('[data-part="arrows"]');
      if (!box.classList.contains('hidden')) { box.classList.add('hidden'); return; }
      box.innerHTML = `
        <div class="flex flex-wrap gap-4 items-start">
          <div class="ac-fig">${S.arrSvg(key, gen.svg)}</div>
          <div class="flex-1 min-w-[220px]">
            <b>Takhle nakresli šipky</b><br>
            <span class="ac-cur">červeně proudy</span>, <span class="ac-volt">modře napětí</span>.
            <ul class="list-disc ml-5 mt-1.5">
              <li>Proud teče z + zdroje přes obvod do −.</li>
              <li>Napětí na rezistoru má šipku <b>ve směru proudu</b>.</li>
              <li>Na diodě v propustném směru (U<sub>F</sub>, U<sub>BE</sub>) šipka od anody ke katodě.</li>
              <li>Šipky nakresli jednou a už je neotáčej. Když vyjde záporná hodnota, napiš minus – teče to opačně (tak to dělá učitel: U<sub>D</sub> = −0,7 V).</li>
              <li>Každou smyčku (2. Kirchhoff) pak napiš podle šipek: ve směru oběhu +, proti −.</li>
            </ul>
          </div>
        </div>`;
      box.classList.remove('hidden');
    }

    return { submit, result, isFinished: () => finished };
  }

  function _shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  return { create, BTN };
})();
