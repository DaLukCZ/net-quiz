// AP5AC - editor hradel bez stránky: typy hradel, úlohy ze zkoušek a simulace obvodu.
// Obvod = { g: [{ t, x, y }], w: [[odkud, kam]] }. Výstup hradla je "g3", jeho vstup "g3.1",
// vstupy a výstupy úlohy se jmenují podle ins/outs (A, B, S…).
//
// Úlohy (TASKS) jsou převzaté beze změny ze samostatného drillu, znění je podle zadání učitele.
window.App = window.App || {};
App.AC = App.AC || {};

App.AC.Gates = (() => {
  // GT: typ → [symbol, počet vstupů, negovaný výstup]; EV: typ → výpočet výstupu.
  const GT={AND:['&amp;',2,0],OR:['≥1',2,0],NOT:['1',1,1],NAND:['&amp;',2,1],NOR:['≥1',2,1],XOR:['=1',2,0],AND3:['&amp;',3,0],NAND3:['&amp;',3,1],OR4:['≥1',4,0]};
  const EV={AND:v=>v[0]&v[1],OR:v=>v[0]|v[1],NOT:v=>1-v[0],NAND:v=>1-(v[0]&v[1]),NOR:v=>1-(v[0]|v[1]),XOR:v=>v[0]^v[1],AND3:v=>v[0]&v[1]&v[2],NAND3:v=>1-(v[0]&v[1]&v[2]),OR4:v=>v[0]|v[1]|v[2]|v[3]};
  const SEGS={Sb:[0,1,2,3,7,8,9],Sc:[0,1,3,4,5,6,7,8,9],Se:[0,1,2,6,8]};
  const segF=k=>v=>{const n=v.X3*8+v.X2*4+v.X1*2+v.X0;return{[k]:SEGS[k].includes(n)?1:0};};
  const segDC=v=>(v.X3*8+v.X2*4+v.X1*2+v.X0)>9;
  const segTab=k=>`<table class="ac-tb"><tr><td><b>číslo</b></td><td><b>X3</b></td><td><b>X2</b></td><td><b>X1</b></td><td><b>X0</b></td><td><b>${k}</b></td></tr>${[...Array(10).keys()].map(n=>`<tr><td>${n}</td>${[3,2,1,0].map(b=>`<td>${n>>b&1}</td>`).join('')}<td><b>${SEGS[k].includes(n)?1:0}</b></td></tr>`).join('')}</table><div class="ac-note">Kombinace 10–15 nenastanou (N).</div>`;
  const SEGSOL={Sb:{g:[['NAND',300,230],['NAND',500,160]],w:[['X1','g0.0'],['X0','g0.1'],['X2','g1.0'],['g0','g1.1'],['g1','Sb']]},
   Sc:{g:[['NAND',200,300],['NAND',200,130],['NAND',340,220],['NAND',480,220],['NAND',640,170]],w:[['X0','g0.0'],['X0','g0.1'],['X2','g1.0'],['X2','g1.1'],['g0','g2.0'],['g1','g2.1'],['g2','g3.0'],['g2','g3.1'],['X1','g4.0'],['g3','g4.1'],['g4','Sc']]},
   Se:{g:[['NAND',180,20],['NAND',180,110],['NAND',180,200],['NAND',180,330],['NAND3',380,50],['NAND',380,220],['NAND',380,330],['NAND3',600,190]],w:[['X3','g0.0'],['X3','g0.1'],['X2','g1.0'],['X2','g1.1'],['X1','g2.0'],['X1','g2.1'],['X0','g3.0'],['X0','g3.1'],['g0','g4.0'],['g1','g4.1'],['g2','g4.2'],['X1','g5.0'],['g3','g5.1'],['g1','g6.0'],['g3','g6.1'],['g4','g7.0'],['g5','g7.1'],['g6','g7.2'],['g7','Se']]}};
  const SEGEQ={Sb:'Sb = ¬X2 + X1·X0 = NAND(X2, NAND(X1, X0)) → 2 hradla',Sc:'Sc = ¬X1 + X0 + X2 (Sc je 0 jen u čísla 2) → 5 dvouvstupových NAND',Se:'Se = ¬X3·¬X2·¬X1 + X1·¬X0 + ¬X2·¬X0 → NAND z negací a součinů'};
  const seg=(k,src,two)=>({t:`Segment ${k} sedmisegmentovky z NAND`,src,ins:['X3','X2','X1','X0'],outs:[k],only:two?['NAND']:['NAND','NAND3'],f:segF(k),dc:segDC,
   zad:`Realizuj logickou funkci ${k} pouze pomocí ${two?'dvouvstupových ':''}hradel NAND. Postupuj po jednotlivých krocích: karnaughova mapa, logická funkce, realizace (schéma zapojení).`+segTab(k),
   steps:[{t:'k',out:k,rv:['X1','X0'],cv:['X3','X2'],lab:'a) Karnaughova mapa'},{t:'fn',out:k,lab:`b) ${k} =`}],sol:SEGSOL[k],eq:SEGEQ[k]});
  const TASKS=[
   {t:'Poloviční sčítačka pouze z NAND',src:'8. 1. 2025, Verze Q (16. 1. 2025), 3. 1. a 1. 2. 2024',ins:['A','B'],outs:['S','C'],only:['NAND','NAND3'],f:v=>({S:v.A^v.B,C:v.A&v.B}),
    zad:'a) Realizuj poloviční sčítačku pouze pomocí hradel NAND. Postupuj po jednotlivých krocích:<br>- pravdivostní tabulka<br>- logická funkce<br>- realizace (schéma zapojení)<br>b) Nakresli blokové schéma 3bitové sčítačky.',
    steps:[{t:'col',lab:'a) sloupec S pro AB = 00, 01, 10, 11',ans:'0110'},{t:'col',lab:'a) sloupec C',ans:'0001'},{t:'fn',out:'S',lab:'a) S ='},{t:'fn',out:'C',lab:'a) C ='},{t:'num',lab:'b) počet Σ/2',ans:1},{t:'num',lab:'b) počet Σ',ans:2},{t:'num',lab:'b) bitů výsledku',ans:4}],
    sol:{g:[['NAND',230,150],['NAND',380,80],['NAND',380,230],['NAND',530,150],['NAND',530,320]],w:[['A','g0.0'],['B','g0.1'],['A','g1.0'],['g0','g1.1'],['B','g2.0'],['g0','g2.1'],['g1','g3.0'],['g2','g3.1'],['g3','S'],['g0','g4.0'],['g0','g4.1'],['g4','C']]},eq:'S = A ⊕ B = NAND(NAND(A,N1), NAND(B,N1)), N1 = NAND(A,B); C = A·B = NAND(N1,N1) → 5 NAND. Blokové schéma: vpravo Σ/2, vlevo 2× Σ, přenos doleva, výsledek 4 bity.'},
   {t:'Úplná sčítačka – přenos C2 z NAND',src:'zadání sčítačky (2024/2025), poznámky „plná sčítačka“',ins:['A1','B1','C1'],outs:['C2'],only:['NAND','NAND3'],f:v=>({C2:(v.A1&v.B1)|(v.A1&v.C1)|(v.B1&v.C1)}),
    zad:'Úplná sčítačka: realizuj funkci přenosu C<sub>2</sub> pouze pomocí hradel NAND. Postupuj po krocích: pravdivostní tabulka, Karnaughova mapa, logická funkce, realizace (schéma zapojení).',
    steps:[{t:'col',lab:'sloupec C2 pro A1B1C1 = 000 … 111',ans:'00010111'},{t:'k',out:'C2',rv:['A1'],cv:['B1','C1'],lab:'Karnaughova mapa'},{t:'fn',out:'C2',lab:'C2 ='}],
    sol:{g:[['NAND',300,70],['NAND',300,190],['NAND',300,310],['NAND3',480,190]],w:[['A1','g0.0'],['B1','g0.1'],['A1','g1.0'],['C1','g1.1'],['B1','g2.0'],['C1','g2.1'],['g0','g3.0'],['g1','g3.1'],['g2','g3.2'],['g3','C2']]},eq:'C2 = A1·B1 + A1·C1 + B1·C1 = NAND( NAND(A1,B1), NAND(A1,C1), NAND(B1,C1) ) → 4 hradla.'},
   {t:'4výstupový demultiplexer',src:'Verze S (20. 1. 2026), 17. 1. 2024, 29. 1. 2025',ins:['Y','A1','A0'],outs:['D0','D1','D2','D3'],f:v=>{const a=v.A1*2+v.A0;return{D0:v.Y&(a===0),D1:v.Y&(a===1),D2:v.Y&(a===2),D3:v.Y&(a===3)}},
    zad:'Pomocí libovolných hradel navrhněte a realizujte 4 výstupový demultiplexer. Postupujte po jednotlivých krocích:<br>a) pravdivostní tabulka<br>b) logická funkce a její případná minimalizace<br>c) realizace (schéma zapojení)',
    steps:[{t:'fn',out:'D0',lab:'b) D0 ='},{t:'fn',out:'D1',lab:'b) D1 ='},{t:'fn',out:'D2',lab:'b) D2 ='},{t:'fn',out:'D3',lab:'b) D3 ='}],
    sol:{g:[['NOT',230,150],['NOT',230,250],['AND3',470,40],['AND3',470,150],['AND3',470,260],['AND3',470,370]],w:[['A1','g0.0'],['A0','g1.0'],['Y','g2.0'],['g0','g2.1'],['g1','g2.2'],['Y','g3.0'],['g0','g3.1'],['A0','g3.2'],['Y','g4.0'],['A1','g4.1'],['g1','g4.2'],['Y','g5.0'],['A1','g5.1'],['A0','g5.2'],['g2','D0'],['g3','D1'],['g4','D2'],['g5','D3']]},eq:'Tabulka: adresa 00 → D0 = Y, 01 → D1, 10 → D2, 11 → D3, ostatní 0. D0 = Y·¬A1·¬A0, D1 = Y·¬A1·A0, D2 = Y·A1·¬A0, D3 = Y·A1·A0 (minimalizace nejde). 2× NOT + 4× AND.'},
   {t:'Multiplexer 4 → 1',src:'poznámky „Multiplexer“, MUX 15. 1. 2026',ins:['D0','D1','D2','D3','A1','A0'],outs:['Y'],f:v=>({Y:[v.D0,v.D1,v.D2,v.D3][v.A1*2+v.A0]}),
    zad:'Pomocí libovolných hradel navrhněte a realizujte 4 vstupový multiplexer. Postupujte po jednotlivých krocích:<br>a) pravdivostní tabulka<br>b) logická funkce a její případná minimalizace<br>c) realizace (schéma zapojení)',
    steps:[{t:'fn',out:'Y',lab:'b) Y ='}],
    sol:{g:[['NOT',160,395],['NOT',160,470],['AND3',420,30],['AND3',420,150],['AND3',420,270],['AND3',420,390],['OR4',620,190]],w:[['A1','g0.0'],['A0','g1.0'],['D0','g2.0'],['g0','g2.1'],['g1','g2.2'],['D1','g3.0'],['g0','g3.1'],['A0','g3.2'],['D2','g4.0'],['A1','g4.1'],['g1','g4.2'],['D3','g5.0'],['A1','g5.1'],['A0','g5.2'],['g2','g6.0'],['g3','g6.1'],['g4','g6.2'],['g5','g6.3'],['g6','Y']]},eq:'Y = ¬A1·¬A0·D0 + ¬A1·A0·D1 + A1·¬A0·D2 + A1·A0·D3 → 2× NOT, 4× AND (3 vstupy), 1× OR (4 vstupy).'},
   seg('Sb','předtermín 18. 12. 2025, řešení na tabuli 5. 2. 2026',true),
   seg('Sc','Verze T (8. 1. 2026)',true),
   seg('Se','zkouška 9. 1. 2024',false),
   {t:'OR pouze z NAND',src:'princip „pouze pomocí NAND“',ins:['A','B'],outs:['Y'],only:['NAND'],f:v=>({Y:v.A|v.B}),zad:'Realizuj funkci Y = A + B pouze pomocí dvouvstupových hradel NAND.',steps:[{t:'fn',out:'Y',lab:'Y (přes NAND) ='}],
    sol:{g:[['NAND',280,80],['NAND',280,230],['NAND',460,150]],w:[['A','g0.0'],['A','g0.1'],['B','g1.0'],['B','g1.1'],['g0','g2.0'],['g1','g2.1'],['g2','Y']]},eq:'A + B = ¬(¬A·¬B) = NAND(NAND(A,A), NAND(B,B)) → 3 hradla.'},
   {t:'Volný režim',src:'zkoušej cokoliv',ins:['A','B','C'],outs:['Y'],free:1,zad:'Volný režim – postav si libovolný obvod a sleduj výstup.',steps:[]}];

  // Všechny kombinace vstupů úlohy, první vstup je nejvyšší bit.
  function envs(T) {
    const n = T.ins.length;
    return [...Array(2 ** n).keys()].map(m => Object.fromEntries(T.ins.map((k, i) => [k, (m >> (n - 1 - i)) & 1])));
  }

  const isGate = ref => /^g\d+$/.test(ref);

  // Hodnota na výstupu hradla nebo vstupu úlohy. Smyčky v zapojení dávají 0.
  function value(circuit, ref, inputs, seen = new Set()) {
    if (!isGate(ref)) return inputs[ref] | 0;
    const gi = Number(ref.slice(1));
    if (seen.has(gi)) return 0;
    seen.add(gi);
    const g = circuit.g[gi];
    if (!g) return 0;
    const v = [];
    for (let p = 0; p < GT[g.t][1]; p++) {
      const wire = circuit.w.find(w => w[1] === `g${gi}.${p}`);
      v.push(wire ? value(circuit, wire[0], inputs, new Set(seen)) : 0);
    }
    return EV[g.t](v) | 0;
  }

  function outputValue(circuit, out, inputs) {
    const wire = circuit.w.find(w => w[1] === out);
    return wire ? value(circuit, wire[0], inputs) : 0;
  }

  // Projde všechny kombinace (kromě N) a porovná výstupy se zadáním.
  // Vrací { ok, wrongTypes, rows: [{ inputs, outs: { S: [tvůj, má být] } }] }.
  function check(T, circuit) {
    const wrongTypes = T.only ? circuit.g.filter(g => !T.only.includes(g.t)).length : 0;
    let ok = true;
    const rows = envs(T).filter(v => !(T.dc && T.dc(v))).map(inputs => {
      const want = T.f(inputs);
      const outs = Object.fromEntries(T.outs.map(k => {
        const got = outputValue(circuit, k, inputs), w = want[k] | 0;
        if (got !== w) ok = false;
        return [k, [got, w]];
      }));
      return { inputs, outs };
    });
    return { ok: ok && !wrongTypes, wrongTypes, rows };
  }

  // Ukázkové řešení úlohy jako obvod.
  const solution = T => T.sol ? { g: T.sol.g.map(([t, x, y]) => ({ t, x, y })), w: T.sol.w.map(([a, b]) => [a, b]) } : null;

  return { GT, EV, TASKS, envs, value, outputValue, check, solution, isGate };
})();
