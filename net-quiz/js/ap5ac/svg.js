// AP5AC - schémata obvodů nakreslená podle papírů ze zkoušek (čáry #222 na bílé kartě,
// v tmavém režimu zůstává karta bílá). Šipky proudů a napětí, čítač 7493 a bloková sčítačka.
window.App = window.App || {};
App.AC = App.AC || {};

App.AC.Svg = (() => {
  const G = 'stroke="#222" stroke-width="2" fill="none"';
  const txt = (x, y, s, sz = 13) => `<text x="${x}" y="${y}" font-size="${sz}" fill="#222">${s}</text>`;
  const arrowV = (x, y1, y2) => `<path d="M${x} ${y1} L${x} ${y2}" stroke="#222" stroke-width="1.3"/><path d="M${x - 5} ${y2 - 8} L${x} ${y2 + 2} L${x + 5} ${y2 - 8}" stroke="#222" stroke-width="1.3" fill="none"/>`;
  const dDown = (x, y) => `<path d="M${x - 10} ${y - 9} L${x + 10} ${y - 9} L${x} ${y + 9} Z M${x - 10} ${y + 9} L${x + 10} ${y + 9}" ${G}/>`;
  const dUp = (x, y) => `<path d="M${x - 10} ${y + 9} L${x + 10} ${y + 9} L${x} ${y - 9} Z M${x - 10} ${y - 9} L${x + 10} ${y - 9}" ${G}/>`;
  const zUp = (x, y) => `<path d="M${x - 10} ${y + 9} L${x + 10} ${y + 9} L${x} ${y - 9} Z M${x - 10} ${y - 9} L${x + 10} ${y - 9} M${x - 10} ${y - 9} L${x - 14} ${y - 13} M${x + 10} ${y - 9} L${x + 14} ${y - 5}" ${G}/>`;
  const ts = (a, b) => `${a}<tspan font-size="10" dy="3">${b}</tspan>`;
  const node = (x, y, r = 3.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#222"/>`;
  const pin = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff" stroke="#222" stroke-width="2"/>`;
  const svg = (h, body) => `<svg viewBox="0 0 230 ${h}" width="230" role="img">${body}</svg>`;

  const SVG = {
    zen: svg(215, `<g ${G}><path d="M50 88 L50 30 L85 30 M135 30 L180 30 L180 92 M180 112 L180 175 M50 132 L50 175"/><rect x="85" y="20" width="50" height="20"/><circle cx="50" cy="110" r="22"/><path d="M40 175 L60 175 M44 180 L56 180 M170 175 L190 175 M174 180 L186 180"/></g>${zUp(180, 102)}${arrowV(18, 80, 140)}${txt(104, 14, ts('R', '1'), 14)}${txt(198, 108, 'D', 14)}${txt(0, 114, ts('U', 'i'), 14)}${arrowV(150, 84, 124)}${txt(124, 110, ts('U', 'D'), 14)}${txt(92, 208, 'Obr. 1', 14)}`),
    lim: svg(225, `<g ${G}><path d="M34 90 L60 90 M110 90 L196 90 M34 190 L196 190 M150 24 L150 46 M150 64 L150 116 M150 134 L150 190"/><rect x="60" y="80" width="50" height="20"/></g>${dUp(150, 55)}${dUp(150, 125)}${node(150, 90)}${pin(200, 90)}${pin(200, 190)}${pin(30, 90)}${pin(30, 190)}${pin(150, 20)}${node(150, 190)}${arrowV(22, 104, 176)}${txt(80, 74, 'R')}${txt(160, 24, ts('+U', 'cc'))}${txt(164, 60, 'D1')}${txt(164, 130, 'D2')}${txt(2, 146, ts('U', 'i'))}${arrowV(212, 100, 180)}${txt(218, 146, ts('U', 'o'))}${txt(92, 218, 'Obr. 1', 14)}`),
    se: svg(250, `<g ${G}><path d="M30 20 L190 20 M30 20 L30 45 M30 95 L30 120 L108 120 M140 20 L140 40 M140 90 L140 102 L120 110 M108 104 L108 136 M120 130 L140 140 L140 165 M140 185 L140 210 M140 102 L190 102"/><rect x="20" y="45" width="20" height="50"/><rect x="130" y="40" width="20" height="50"/><path d="M130 210 L150 210 M134 215 L146 215 M140 210 L190 210"/></g>${dDown(140, 175)}<path d="M132 133 L140 140 L130 141 Z" fill="#222"/>${arrowV(200, 110, 200)}${txt(0, 74, ts('R', 'B'))}${txt(156, 70, ts('R', 'C'))}${txt(160, 180, 'D')}${txt(150, 14, ts('+U', 'cc'))}${txt(206, 160, ts('U', '0'))}${txt(92, 243, 'Obr. 2', 14)}`),
    ser: svg(250, `<g ${G}><path d="M30 20 L190 20 M30 20 L30 45 M30 95 L30 120 L50 120 M90 120 L108 120 M140 20 L140 36 M140 54 L140 70 M140 120 L140 102 L120 110 M140 120 L140 120 M108 104 L108 136 M120 130 L140 140 L140 210 M140 102 L190 102 M130 210 L150 210 M134 215 L146 215 M140 210 L190 210"/><rect x="20" y="45" width="20" height="50"/><rect x="50" y="110" width="40" height="20"/><rect x="130" y="70" width="20" height="32"/></g>${dDown(140, 45)}<path d="M132 133 L140 140 L130 141 Z" fill="#222"/>${arrowV(200, 110, 200)}${txt(0, 74, ts('R', 'B1'))}${txt(52, 104, ts('R', 'B2'))}${txt(156, 92, ts('R', 'C'))}${txt(156, 50, 'D')}${txt(150, 14, ts('+U', 'cc'))}${txt(206, 160, ts('U', '0'))}${txt(92, 243, 'Obr. 2', 14)}`),
    sc: svg(245, `<g ${G}><path d="M30 20 L190 20 M30 20 L30 45 M30 95 L30 120 L108 120 M140 20 L140 102 L120 110 M108 104 L108 136 M120 130 L140 140 L140 155 M140 205 L140 210 M140 155 L190 155"/><rect x="20" y="45" width="20" height="50"/><rect x="130" y="155" width="20" height="50"/><path d="M130 210 L150 210 M134 215 L146 215 M140 210 L190 210"/></g><path d="M132 133 L140 140 L130 141 Z" fill="#222"/>${arrowV(200, 162, 202)}${txt(0, 74, ts('R', 'B'))}${txt(156, 184, ts('R', 'E'))}${txt(150, 14, ts('+U', 'cc'))}${txt(206, 186, ts('U', 'o'))}${txt(92, 240, 'Obr. 2', 14)}`),
    ad: svg(245, `<g ${G}><path d="M40 15 L40 25 M40 55 L40 65 M40 95 L40 105 M40 135 L40 145 M40 175 L40 200 M30 200 L50 200 M34 205 L46 205 M40 60 L110 60 M40 100 L110 100 M40 140 L110 140 M90 220 L90 78 L110 78 M90 118 L110 118 M90 158 L110 158 M150 70 L170 70 M150 110 L170 110 M150 150 L170 150"/><rect x="30" y="25" width="20" height="30"/><rect x="30" y="65" width="20" height="30"/><rect x="30" y="105" width="20" height="30"/><rect x="30" y="145" width="20" height="30"/><path d="M110 50 L110 90 L150 70 Z M110 90 L110 130 L150 110 Z M110 130 L110 170 L150 150 Z"/></g>${node(90, 118, 3)}${node(90, 158, 3)}${txt(113, 64, '−', 12)}${txt(113, 104, '−', 12)}${txt(113, 144, '−', 12)}${txt(113, 82, '+', 12)}${txt(113, 122, '+', 12)}${txt(113, 162, '+', 12)}${txt(174, 74, ts('U', 'K3'))}${txt(174, 114, ts('U', 'K2'))}${txt(174, 154, ts('U', 'K1'))}${txt(2, 14, ts('U', 'REF'))}${txt(96, 226, ts('U', 'i'))}${txt(54, 44, 'R', 12)}${txt(54, 84, 'R', 12)}${txt(54, 124, 'R', 12)}${txt(54, 164, 'R', 12)}${txt(150, 240, 'Obr. 2', 14)}`),
    dmx: svg(175, `<g ${G}><path d="M70 20 L150 40 L150 130 L70 150 Z M20 85 L70 85 M150 55 L200 55 M150 75 L200 75 M150 95 L200 95 M150 115 L200 115 M95 160 L95 145 M125 160 L125 137"/></g>${txt(2, 80, 'Y')}${txt(84, 90, 'DEMUX', 12)}${txt(204, 59, 'D0', 12)}${txt(204, 79, 'D1', 12)}${txt(204, 99, 'D2', 12)}${txt(204, 119, 'D3', 12)}${txt(84, 172, 'A1', 12)}${txt(128, 172, 'A0', 12)}`),
    mux: svg(175, `<g ${G}><path d="M70 40 L150 20 L150 150 L70 130 Z M20 55 L70 55 M20 75 L70 75 M20 95 L70 95 M20 115 L70 115 M150 85 L200 85 M95 160 L95 137 M125 160 L125 145"/></g>${txt(2, 59, 'D0', 12)}${txt(2, 79, 'D1', 12)}${txt(2, 99, 'D2', 12)}${txt(2, 119, 'D3', 12)}${txt(92, 90, 'MUX', 12)}${txt(204, 80, 'Y')}${txt(84, 172, 'A1', 12)}${txt(128, 172, 'A0', 12)}`),
  };

  // Paralelní větve: b1, b2 = [{ t: 'D' } | { t: 'Z', v: 5 }, …] shora dolů.
  function parSvg(b1, b2) {
    let s = `<svg viewBox="0 0 230 225" width="230" role="img"><g ${G}><circle cx="25" cy="110" r="20"/><path d="M25 90 L25 30 L60 30 M105 30 L190 30 M25 130 L25 185 L190 185 M120 30 L120 64 M120 86 L120 124 M120 146 L120 185 M190 30 L190 64 M190 86 L190 124 M190 146 L190 185 M15 185 L35 185 M19 190 L31 190"/><rect x="60" y="20" width="45" height="20"/></g>${node(120, 30)}${node(120, 185)}${txt(76, 14, 'R')}${txt(0, 114, 'U')}${txt(92, 218, 'Obr. 1', 14)}`;
    [[120, b1, 1], [190, b2, 3]].forEach(([x, b, n]) => {
      b.forEach((e, j) => {
        const y = j ? 135 : 75;
        s += e.t === 'Z' ? zUp(x, y) : dDown(x, y);
        s += txt(x - 40, y + 5, (e.t === 'Z' ? 'ZD' : 'D') + (n + j), 12);
      });
    });
    return s + '</svg>';
  }

  // Graetzův můstek podle slajdu Pr2/25: zdroj na horní a dolní uzel, + vpravo, − vlevo,
  // D1 vlevo nahoře, D2 vpravo nahoře, D3 vpravo dole, D4 vlevo dole.
  function grSvg() {
    const N = { T: [130, 40], R: [200, 110], B: [130, 180], L: [60, 110] };
    const E = [['D1', 'L', 'T', 78, 62], ['D2', 'T', 'R', 172, 62], ['D3', 'B', 'R', 172, 166], ['D4', 'L', 'B', 72, 166]];
    let s = `<svg viewBox="0 0 230 225" width="230" role="img"><g ${G}><circle cx="20" cy="110" r="14"/><path d="M20 96 L20 40 L130 40 M20 124 L20 180 L130 180 M200 110 L225 110 M60 110 L60 135"/></g><path d="M12 110 Q16 102 20 110 Q24 118 28 110" ${G}/>`;
    E.forEach(([n, a, b, lx, ly]) => {
      const [x1, y1] = N[a], [x2, y2] = N[b];
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, an = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#222" stroke-width="2"/><g transform="translate(${mx} ${my}) rotate(${an})"><path d="M-9 -10 L-9 10 L9 0 Z" fill="#fff" stroke="#222" stroke-width="2"/><path d="M9 -11 L9 11" stroke="#222" stroke-width="3"/></g>${txt(lx, ly, n, 12)}`;
    });
    Object.values(N).forEach(([x, y]) => { s += node(x, y); });
    return s + `<circle cx="225" cy="110" r="3.5" fill="#fff" stroke="#222" stroke-width="2"/><circle cx="60" cy="138" r="3.5" fill="#fff" stroke="#222" stroke-width="2"/>${txt(212, 100, '+', 16)}${txt(68, 150, '−', 16)}${txt(0, 82, '~u', 12)}</svg>`;
  }

  // Hradlo v normě IEC (obdélník se symbolem), jak ho kreslí učitel.
  function gIEC(x, y, t) {
    const sym = { AND: '&amp;', NAND: '&amp;', OR: '≥1', NOR: '≥1', XOR: '=1', XNOR: '=1', NOT: '1' }[t];
    const neg = ['NOT', 'NAND', 'NOR', 'XNOR'].includes(t);
    return `<rect x="${x}" y="${y - 25}" width="40" height="50" fill="#fff" stroke="#222" stroke-width="2"/><text x="${x + (sym.length > 1 ? 8 : 14)}" y="${y + 6}" font-size="15" fill="#222">${sym}</text>${neg ? `<circle cx="${x + 45}" cy="${y}" r="5" fill="#fff" stroke="#222" stroke-width="2"/>` : ''}`;
  }

  // Tabulka v zadání (pravdivostní tabulka, rekodér…).
  const tab = (h, r) => `<table class="ac-tb"><tr>${h.map(x => `<td><b>${x}</b></td>`).join('')}</tr>${r.map(q => `<tr>${q.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;

  // Šipky proudů (i, červeně) a napětí (v, modře) do schématu: [typ, x1, y1, x2, y2, popisek, lx, ly].
  const ARW = {
    zen: [['i', 142, 22, 172, 22, 'I', 176, 26], ['v', 88, 52, 132, 52, 'U<tspan font-size="9" dy="3">R</tspan>', 100, 68]],
    lim: [['i', 115, 84, 142, 84, 'I', 124, 76], ['v', 62, 108, 108, 108, 'U<tspan font-size="9" dy="3">R</tspan>', 76, 124], ['v', 128, 78, 128, 32, 'U<tspan font-size="9" dy="3">D1</tspan>', 96, 50], ['v', 128, 184, 128, 102, 'U<tspan font-size="9" dy="3">D2</tspan>', 96, 165], ['i', 165, 82, 165, 34, 'I<tspan font-size="9" dy="3">D1</tspan>', 172, 40], ['i', 165, 184, 165, 100, 'I<tspan font-size="9" dy="3">D2</tspan>', 172, 176]],
    par: [['i', 130, 22, 175, 22, 'I', 150, 14], ['v', 62, 52, 103, 52, 'U<tspan font-size="9" dy="3">R</tspan>', 76, 68], ['i', 106, 95, 106, 120, 'I<tspan font-size="9" dy="3">12</tspan>', 84, 112], ['i', 205, 95, 205, 120, 'I<tspan font-size="9" dy="3">34</tspan>', 212, 112], ['v', 295, 35, 295, 180, 'U<tspan font-size="9" dy="3">větví</tspan>', 240, 60]],
    se: [['v', 48, 48, 48, 92, 'U<tspan font-size="9" dy="3">RB</tspan>', 54, 70], ['i', 58, 112, 96, 112, 'I<tspan font-size="9" dy="3">B</tspan>', 70, 106], ['v', 100, 126, 122, 140, 'U<tspan font-size="9" dy="3">BE</tspan>', 78, 150], ['i', 122, 28, 122, 84, 'I<tspan font-size="9" dy="3">C</tspan>', 104, 60], ['v', 178, 44, 178, 88, 'U<tspan font-size="9" dy="3">RC</tspan>', 184, 70], ['v', 118, 166, 118, 186, 'U<tspan font-size="9" dy="3">F</tspan>', 96, 182]],
    ser: [['v', 48, 48, 48, 92, 'U<tspan font-size="9" dy="3">RB1</tspan>', 54, 62], ['v', 52, 140, 88, 140, 'U<tspan font-size="9" dy="3">RB2</tspan>', 56, 156], ['i', 94, 112, 106, 112, 'I<tspan font-size="9" dy="3">B</tspan>', 94, 104], ['i', 122, 60, 122, 100, 'I<tspan font-size="9" dy="3">C</tspan>', 104, 84], ['v', 175, 34, 175, 56, 'U<tspan font-size="9" dy="3">D</tspan>', 182, 50], ['v', 175, 72, 175, 100, 'U<tspan font-size="9" dy="3">RC</tspan>', 182, 90]],
    sc: [['v', 48, 48, 48, 92, 'U<tspan font-size="9" dy="3">RB</tspan>', 54, 70], ['i', 58, 112, 96, 112, 'I<tspan font-size="9" dy="3">B</tspan>', 70, 106], ['v', 100, 126, 122, 140, 'U<tspan font-size="9" dy="3">BE</tspan>', 78, 150], ['i', 122, 40, 122, 90, 'I<tspan font-size="9" dy="3">C</tspan>', 104, 70], ['i', 122, 160, 122, 200, 'I<tspan font-size="9" dy="3">E</tspan>', 104, 184]],
  };

  // Schéma příkladu rozšířené doprava se šipkami (bez popisku Obr.).
  function arrSvg(key, schematic) {
    const items = ARW[key];
    if (!items || !schematic) return '';
    const base = schematic.replace('viewBox="0 0 230', 'viewBox="0 0 310').replace('width="230"', 'width="400"').replace(/<text[^>]*>Obr\. \d<\/text>/, '');
    const arrows = items.map(([t, x1, y1, x2, y2, lab, lx, ly]) => {
      const c = t === 'i' ? '#C0281B' : '#185FA5', an = Math.atan2(y2 - y1, x2 - x1), h = 8;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2"/><polygon points="${x2},${y2} ${x2 - h * Math.cos(an - 0.4)},${y2 - h * Math.sin(an - 0.4)} ${x2 - h * Math.cos(an + 0.4)},${y2 - h * Math.sin(an + 0.4)}" fill="${c}"/><text x="${lx}" y="${ly}" font-size="13" fill="${c}" font-weight="600">${lab}</text>`;
    }).join('');
    return base.replace(/<\/svg>$/, arrows + '</svg>');
  }

  // Bloková n-bitová sčítačka: st = { t: ['', 'Σ/2', 'Σ'…], c: [0/1…] }, bit 0 vpravo.
  function blkSvg(id, n, st) {
    let s = '';
    const X = i => 85 + (n - 1 - i) * 130;
    for (let i = 0; i < n; i++) {
      const x = X(i), t = st.t[i];
      s += `<path d="M${x + 20} 18 L${x + 20} 58 M${x + 50} 18 L${x + 50} 58" stroke="#222" stroke-width="2"/><path d="M${x + 15} 50 L${x + 20} 60 L${x + 25} 50 M${x + 45} 50 L${x + 50} 60 L${x + 55} 50" stroke="#222" stroke-width="2" fill="none"/><text x="${x + 8}" y="14" font-size="13">A${i}</text><text x="${x + 44}" y="14" font-size="13">B${i}</text>`;
      s += `<g data-bk="${id}:t:${i}" style="cursor:pointer"><rect x="${x}" y="60" width="70" height="70" rx="4" fill="${t ? '#EEF4FB' : '#FFF8E6'}" stroke="${t ? '#185FA5' : '#BA7517'}" stroke-width="2" ${t ? '' : 'stroke-dasharray="5 4"'}/><text x="${x + 35}" y="102" font-size="${t ? 20 : 18}" text-anchor="middle" fill="${t ? '#0C447C' : '#854F0B'}">${t || '?'}</text></g>`;
      s += `<path d="M${x + 35} 130 L${x + 35} 175" stroke="#222" stroke-width="2"/><path d="M${x + 30} 167 L${x + 35} 177 L${x + 40} 167" stroke="#222" stroke-width="2" fill="none"/><text x="${x + 40}" y="196" font-size="13">S${i}</text>`;
      const c = st.c[i], last = i === n - 1;
      const x1 = x, x2 = last ? x - 40 : x - 60;
      s += `<g data-bk="${id}:c:${i}" style="cursor:pointer"><rect x="${x2 - 4}" y="${last ? 78 : 80}" width="${x1 - x2 + 8}" height="${last ? 110 : 30}" fill="transparent"/>`
        + (c
          ? (last
            ? `<path d="M${x1} 95 L${x2 + 10} 95 L${x2 + 10} 175" stroke="#C0281B" stroke-width="2.5" fill="none"/><path d="M${x2 + 5} 167 L${x2 + 10} 177 L${x2 + 15} 167" stroke="#C0281B" stroke-width="2.5" fill="none"/><text x="${x2 - 14}" y="196" font-size="13" fill="#C0281B">S${n} (C${n})</text>`
            : `<path d="M${x1} 95 L${x2} 95" stroke="#C0281B" stroke-width="2.5"/><path d="M${x2 + 9} 90 L${x2} 95 L${x2 + 9} 100" stroke="#C0281B" stroke-width="2.5" fill="none"/><text x="${x2 + 16}" y="88" font-size="12" fill="#C0281B">C${i + 1}</text>`)
          : `<path d="M${x1} 95 L${last ? x2 + 10 : x2} 95" stroke="#bbb" stroke-width="2" stroke-dasharray="4 4"/><text x="${last ? x2 - 6 : x2 + 12}" y="${last ? 120 : 88}" font-size="11" fill="#999">klik</text>`)
        + '</g>';
    }
    return s;
  }

  // Čítač 7493 s klikacím propojením MR1/MR2 na výstupy: st = { MR1, MR2, pick }.
  function mrSvg(id, st) {
    const QY = [60, 100, 140, 180], MY = { MR1: 150, MR2: 180 };
    let s = `<rect x="130" y="30" width="140" height="180" fill="#fff" stroke="#222" stroke-width="2"/><text x="182" y="125" font-size="16">7493</text>
<text x="138" y="64" font-size="12">CP0</text><text x="138" y="94" font-size="12">CP1</text><path d="M40 60 L130 60" stroke="#999" stroke-width="2"/><text x="2" y="56" font-size="11" fill="#777">hodiny</text>
<path d="M300 60 L310 60 L310 18 L110 18 L110 90 L130 90" stroke="#999" stroke-width="1.5" fill="none"/><text x="200" y="14" font-size="10" fill="#777">Q0 → CP1</text>`;
    ['MR1', 'MR2'].forEach(m => {
      const y = MY[m], sel = st.pick === m;
      s += `<text x="138" y="${y + 4}" font-size="12">${m}</text><path d="M95 ${y} L130 ${y}" stroke="#222" stroke-width="2"/><g data-mr="${id}:${m}" style="cursor:pointer"><circle cx="90" cy="${y}" r="9" fill="${sel ? '#185FA5' : '#fff'}" stroke="#185FA5" stroke-width="2"/></g>`;
    });
    QY.forEach((y, i) => {
      s += `<text x="244" y="${y + 4}" font-size="12">Q${i}</text><path d="M270 ${y} L325 ${y}" stroke="#222" stroke-width="2"/><g data-mr="${id}:Q${i}" style="cursor:pointer"><circle cx="330" cy="${y}" r="9" fill="#fff" stroke="#185FA5" stroke-width="2"/></g><text x="345" y="${y + 4}" font-size="13">Q${i}</text>`;
    });
    ['MR1', 'MR2'].forEach((m, k) => {
      const q = st[m];
      if (q === null) return;
      const y1 = QY[Number(q.slice(1))], y2 = MY[m], xr = 375 + k * 14, yb = 225 + k * 10, xl = 60 - k * 14;
      s += `<path d="M339 ${y1} L${xr} ${y1} L${xr} ${yb} L${xl} ${yb} L${xl} ${y2} L81 ${y2}" stroke="#C0281B" stroke-width="2.5" fill="none"/>`;
    });
    return s;
  }

  return { G, txt, SVG, parSvg, grSvg, gIEC, tab, ARW, arrSvg, blkSvg, mrSvg };
})();
