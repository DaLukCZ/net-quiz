// AP5AC - výpočetní jádro příkladů: formátování čísel, hradla, minimalizace a parser výrazů.
// Nesahá na stránku, takže ho testy načtou i mimo prohlížeč.
window.App = window.App || {};
App.AC = App.AC || {};

App.AC.Logic = (() => {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  // Čísla vždy s desetinnou čárkou, jak je píše učitel.
  const fm = (v, d = 2) => (Math.round(v * 10 ** d) / 10 ** d).toString().replace('.', ',');
  // Malé proudy (pod 1 mA) potřebují víc míst, jinak další výsledky ujedou.
  const fa = v => fm(v, Math.abs(v) < 1 && v !== 0 ? 4 : 2);
  const sub = (a, b) => `${a}<sub>${b}</sub>`;
  const bin = (v, n) => v.toString(2).padStart(n, '0');
  // Odpory jsou v kΩ, pod 1 kΩ se píšou v Ω (jako na papírech).
  const rv = k => k < 1 ? `${Math.round(k * 1000)}Ω` : `${fm(k)}kΩ`;

  // Výstup dvouvstupového hradla.
  const gf = (t, a, b) => ({ AND: a & b, OR: a | b, NAND: 1 - (a & b), NOR: 1 - (a | b), XOR: a ^ b, XNOR: 1 - (a ^ b), NOT: 1 - a })[t];

  // Minimalizace Quine–McCluskey se zakázanými stavy (N). Proměnné X3 X2 X1 X0, X3 je nejvyšší bit.
  // Vrací { e: 'X1·X0 + ¬X2', g: ['X1·X0', '¬X2'] }.
  function qm(ones, dc = []) {
    const allowed = new Set([...ones, ...dc]);
    const cubes = [];
    for (let c = 0; c < 81; c++) {
      const d = [];
      let x = c;
      for (let i = 0; i < 4; i++) { d.push(x % 3); x = Math.floor(x / 3); }
      const ms = [];
      for (let v = 0; v < 16; v++) {
        if (d.every((q, i) => q === 2 || q === ((v >> (3 - i)) & 1))) ms.push(v);
      }
      if (ms.every(m => allowed.has(m)) && ms.some(m => ones.includes(m))) cubes.push({ d, ms });
    }
    const primes = cubes.filter(a => !cubes.some(b => b !== a && b.ms.length > a.ms.length && a.ms.every(m => b.ms.includes(m))));
    const literals = c => c.d.filter(q => q !== 2).length;
    let best = null;
    const n = primes.length;
    for (let k = 1; k <= n && !best; k++) {
      const rec = (start, chosen) => {
        if (chosen.length === k) {
          const covered = new Set(chosen.flatMap(c => c.ms));
          if (ones.every(m => covered.has(m))) {
            const L = chosen.reduce((a, c) => a + literals(c), 0);
            if (!best || L < best.L) best = { ch: [...chosen], L };
          }
          return;
        }
        for (let i = start; i < n; i++) { chosen.push(primes[i]); rec(i + 1, chosen); chosen.pop(); }
      };
      rec(0, []);
    }
    const VN = ['X3', 'X2', 'X1', 'X0'];
    const term = c => {
      const t = c.d.map((q, i) => q === 2 ? '' : (q ? VN[i] : '¬' + VN[i])).filter(Boolean);
      return t.length ? t.join('·') : '1';
    };
    const g = best ? best.ch.map(term) : ['0'];
    return { e: g.join(' + '), g };
  }

  // Parser logických výrazů nad X3–X0 (nebo A–D). Zná ¬ ! ~ / ' · * . & + ⊕ ^ závorky a součin bez tečky.
  // Vrací funkci e => bool, kde e = [X3, X2, X1, X0]. Při chybě zápisu vyhodí výjimku.
  function parseF(str) {
    const s = str.toUpperCase().replace(/\s+/g, '').replace(/̄/g, "'");
    let i = 0;
    const post = f => { while (s[i] === "'") { i++; const g = f; f = e => !g(e); } return f; };
    function E() { let v = X(); while (s[i] === '+') { i++; const r = X(), l = v; v = e => l(e) || r(e); } return v; }
    function X() { let v = T(); while (s[i] === '⊕' || s[i] === '^') { i++; const r = T(), l = v; v = e => l(e) !== r(e); } return v; }
    function T() {
      let v = Fa();
      while (i < s.length && /[·*.&A-DX(¬!~\/01]/.test(s[i])) {
        if (/[·*.&]/.test(s[i])) i++;
        const r = Fa(), l = v;
        v = e => l(e) && r(e);
      }
      return v;
    }
    function Fa() {
      const c = s[i];
      if ('¬!~/'.includes(c)) { i++; const f = Fa(); return post(e => !f(e)); }
      if (c === '(') { i++; const v = E(); if (s[i] !== ')') throw new Error('chybí závorka'); i++; return post(v); }
      if (c === 'X' && /[0-3]/.test(s[i + 1] || '')) { const k = 3 - Number(s[i + 1]); i += 2; return post(e => e[k]); }
      if (/[A-D]/.test(c)) { i++; const k = 'ABCD'.indexOf(c); return post(e => e[k]); }
      if (c === '0' || c === '1') { i++; const b = c === '1'; return post(() => b); }
      throw new Error('neznámý znak');
    }
    const r = E();
    if (i !== s.length) throw new Error('nečekaný konec');
    return r;
  }

  // Stejný parser pro libovolné proměnné (editor hradel: A1, B1, C1, D0…). Vrací funkci env => bool.
  function parseV(str, vars) {
    const V = [...vars].sort((a, b) => b.length - a.length);
    const s = str.toUpperCase().replace(/\s+/g, '').replace(/([XADCB])_/g, '$1');
    let i = 0;
    const varAt = () => V.find(v => s.startsWith(v.toUpperCase(), i)) || null;
    const post = f => { while (s[i] === "'") { i++; const g = f; f = e => !g(e); } return f; };
    function E() { let v = X(); while (s[i] === '+') { i++; const r = X(), l = v; v = e => l(e) || r(e); } return v; }
    function X() { let v = T(); while (s[i] === '⊕' || s[i] === '^') { i++; const r = T(), l = v; v = e => l(e) !== r(e); } return v; }
    function T() {
      let v = F();
      while (i < s.length && (/[·*.&(¬!~\/]/.test(s[i]) || varAt())) {
        if (/[·*.&]/.test(s[i])) i++;
        const r = F(), l = v;
        v = e => l(e) && r(e);
      }
      return v;
    }
    function F() {
      const c = s[i];
      if ('¬!~/'.includes(c)) { i++; const f = F(); return post(e => !f(e)); }
      if (c === '(') { i++; const v = E(); if (s[i] !== ')') throw new Error('chybí závorka'); i++; return post(v); }
      const name = varAt();
      if (name) { i += name.length; return post(e => !!e[name]); }
      if (c === '0' || c === '1') { i++; const b = c === '1'; return post(() => b); }
      throw new Error('neznámý znak');
    }
    const r = E();
    if (i !== s.length) throw new Error('nečekaný konec');
    return r;
  }

  // Pravdivostní tabulka výrazu nad X3–X0 jako pole 16 hodnot 0/1.
  const truthTable = fn => [...Array(16).keys()].map(v => fn([8, 4, 2, 1].map(b => !!(v & b))) ? 1 : 0);

  // Zkouška: 4 příklady × 3 b + 4 teorie × 2 b = 20 b. Známka podle papíru,
  // na E je potřeba aspoň 7 b celkem a z toho aspoň 6 b z příkladů.
  const EXAM = { examples: 4, examplePoints: 3, theory: 4, theoryPoints: 2, max: 20, minTotal: 7, minExamples: 6 };
  const GRADES = [['A', 18], ['B', 16], ['C', 14], ['D', 11], ['E', 7]];

  function examGrade(total, examples) {
    if (total < EXAM.minTotal || examples < EXAM.minExamples) return 'F';
    return GRADES.find(([, min]) => total >= min)[0];
  }

  return { pick, ri, fm, fa, sub, bin, rv, gf, qm, parseF, parseV, truthTable, EXAM, examGrade };
})();
