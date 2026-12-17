// Vykreslování otázky - funkce vrací HTML texty, na stránku samy nesahají.
// Vzhled (třídy que-*) je v css/app.css a drží se podoby úloh v Moodlu.
window.App = window.App || {};

App.Components = (() => {
  const U = App.Utils;
  const { isEmptyAnswer } = App.Questions;

  const points = n => n.toLocaleString('cs', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // ── Celá úloha ───────────────────────────────────────────────

  // number    pořadové číslo
  // state     { label, tone } - tone: 'ok' | 'bad' | 'partial' | '' (neutrální)
  // score     získané body (null = ještě se neví, undefined = body se neukazují)
  // flag      undefined = bez vlaječky, jinak true / false
  // feedback  HTML pod zadáním
  function question(q, { answer, revealed = false, number, state, score, flag, feedback = '', footer = '' }) {
    const tone = state?.tone ? ` is-${state.tone}` : '';
    return `
      <div class="que">
        <div class="que-info">
          <div class="que-number">Otázka <strong>${number}</strong></div>
          ${state ? `<div class="que-state${tone}">${U.escapeHtml(state.label)}</div>` : ''}
          ${score === undefined ? '' : `<div class="que-points">${score === null ? 'Počet bodů z 1,00' : `Počet bodů ${points(score)} z 1,00`}</div>`}
          ${flag === undefined ? '' : `<button type="button" class="que-flag${flag ? ' is-on' : ''}" data-flag aria-pressed="${flag}" title="Označit k pozdější kontrole (F)"><span aria-hidden="true">${flag ? '⚑' : '⚐'}</span> ${flag ? 'S vlaječkou' : 'Označit'}</button>`}
        </div>
        <div class="que-content">
          <div class="que-formulation">
            <div class="que-meta">
              <span class="que-category">${U.escapeHtml(App.Subjects.categoryLabel(q.category))}</span>
              ${q.leaked ? '<span class="que-leaked" title="Opravdu byla v testu">Leak</span>' : ''}
            </div>
            <h2 class="que-text">${U.escapeHtml(q.question)}</h2>
            ${q.image ? `<img class="que-image quiz-img" src="${U.escapeHtml(q.image)}" alt="Obrázek k otázce">` : ''}
            <p class="que-hint">${U.typeHint(q.type)}</p>
            <div class="que-answers">${answers(q, answer, revealed)}</div>
          </div>
          ${feedback}
          ${footer}
        </div>
      </div>`;
  }

  // Stav vyhodnocené odpovědi pro info panel.
  function resultState(q, answer) {
    if (isEmptyAnswer(answer)) return { label: 'Nezodpovězeno', tone: '' };
    if (q.type === 'open') return { label: 'Zodpovězeno', tone: '' };
    if (App.QuizEngine.isCorrect(q, answer)) return { label: 'Správně', tone: 'ok' };
    return App.QuizEngine.scoreQuestion(q, answer) > 0
      ? { label: 'Částečně správně', tone: 'partial' }
      : { label: 'Chybně', tone: 'bad' };
  }

  // ── Odpovědi podle typu ──────────────────────────────────────

  function answers(q, answer, revealed) {
    switch (q.type) {
      case 'single':
      case 'image':
      case 'multi': return _choices(q, answer, revealed);
      case 'boolean': return _boolean(q, answer, revealed);
      case 'number': return _input('type="number" step="any"', 'Odpověď (číslo)', answer, revealed,
        q.correct + (q.tolerance ? ` (± ${q.tolerance})` : ''));
      case 'text': return _input('type="text" autocomplete="off"', 'Odpověď', answer, revealed, q.correct.join(' / '));
      case 'open': return _open(q, answer, revealed);
      case 'fillcode': return _fillCode(q, answer, revealed);
      default: return '';
    }
  }

  function _option({ type, label, text, selected, correct, revealed, data }) {
    const state = !revealed ? (selected ? ' is-selected' : '')
      : correct ? (selected ? ' is-correct' : ' is-missed')
      : selected ? ' is-wrong' : '';
    const mark = !revealed ? ''
      : correct ? '<span class="que-mark" aria-label="Správná odpověď">✓</span>'
      : selected ? '<span class="que-mark" aria-label="Chybná odpověď">✗</span>' : '';
    return `
      <label class="que-option${state}" ${data}>
        <input type="${type}" ${selected ? 'checked' : ''} ${revealed ? 'disabled' : ''}>
        <span class="que-letter">${label}</span>
        <span class="que-option-text">${U.escapeHtml(text)}</span>
        ${mark}
      </label>`;
  }

  function _choices(q, answer, revealed) {
    const multi = q.type === 'multi';
    return q.answers.map((a, i) => _option({
      type: multi ? 'checkbox' : 'radio',
      label: `${String.fromCharCode(97 + i)}.`,
      text: a.text,
      selected: multi ? (answer || []).includes(i) : answer === i,
      correct: !!a.correct,
      revealed,
      data: `data-index="${i}"`,
    })).join('');
  }

  function _boolean(q, answer, revealed) {
    return [true, false].map(value => _option({
      type: 'radio',
      label: '',
      text: value ? 'Pravda' : 'Nepravda',
      selected: answer !== undefined && String(answer) === String(value),
      correct: q.correct === value,
      revealed,
      data: `data-value="${value}"`,
    })).join('');
  }

  function _input(attributes, label, answer, revealed, solution) {
    return `
      <label class="que-field">
        <span>${label}:</span>
        <input ${attributes} class="que-input" value="${U.escapeHtml(answer)}" ${revealed ? 'disabled' : ''}>
      </label>
      ${revealed ? `<p class="que-solution">Správná odpověď: <strong>${U.escapeHtml(solution)}</strong></p>` : ''}`;
  }

  function _open(q, answer, revealed) {
    return `
      <textarea rows="5" class="que-input" aria-label="Tvoje odpověď" placeholder="Napiš svou odpověď…" ${revealed ? 'disabled' : ''}>${U.escapeHtml(answer)}</textarea>
      ${revealed && q.answer.length ? `
        <div class="que-solution">
          <strong>Modelová odpověď</strong>
          <ul>${q.answer.map(a => `<li>${U.escapeHtml(a)}</li>`).join('')}</ul>
          ${(q.answerImages || []).map(src => `<img class="que-image quiz-img" src="${U.escapeHtml(src)}" alt="Obrázek k odpovědi">`).join('')}
        </div>` : ''}`;
  }

  function _fillCode(q, answer, revealed) {
    const filled = answer || [];
    const code = q.code.split(/(___\d+___)/).map(part => {
      const match = part.match(/^___(\d+)___$/);
      if (!match) return U.escapeHtml(part);
      const i = Number(match[1]) - 1;
      const word = filled[i] ?? null;
      if (!revealed) return `<button type="button" class="code-blank${word === null ? '' : ' is-filled'}" data-blank="${i}" aria-label="Mezera ${i + 1}">${U.escapeHtml(word)}</button>`;
      if (word === q.blanks[i]) return `<span class="code-ok">${U.escapeHtml(word)}</span>`;
      return `${word === null ? '' : `<span class="code-bad">${U.escapeHtml(word)}</span> `}<span class="code-ok">${U.escapeHtml(q.blanks[i])}</span>`;
    }).join('');

    return `
      <pre class="que-code">${code}</pre>
      ${revealed ? '' : `<div class="que-words">${q.wordbank.map(w => `<button type="button" class="code-word" data-word="${U.escapeHtml(w)}">${U.escapeHtml(w)}</button>`).join('')}</div>`}`;
  }

  // ── Zpětná vazba ─────────────────────────────────────────────

  function feedback(q, answer) {
    const state = resultState(q, answer);
    const title = q.type === 'open' ? 'Porovnej svou odpověď s modelovou.'
      : isEmptyAnswer(answer) ? ''
      : state.tone === 'ok' ? 'Vaše odpověď je správná.'
      : state.tone === 'partial' ? 'Vaše odpověď je částečně správná.'
      : 'Vaše odpověď je chybná.';
    if (!title && !q.explanation) return '';
    return `
      <div class="que-outcome" role="status">
        ${title ? `<p class="que-outcome-title${state.tone ? ` is-${state.tone}` : ''}">${title}</p>` : ''}
        ${q.explanation ? `<p>${U.escapeHtml(q.explanation)}</p>` : ''}
      </div>`;
  }

  // Přehled po testu: vyhodnocená úloha, u otevřených i vlastní bodování.
  function review({ question: q, answer, answered, index, score }) {
    const rating = q.type === 'open' && answered ? `
      <div class="que-rating" data-rating-group>
        <span>Ohodnoť svou odpověď:</span>
        ${[0, 0.2, 0.4, 0.6, 0.8, 1].map(p => `<button type="button" data-rate="${p}" data-index="${index}">${p.toLocaleString('cs')}</button>`).join('')}
      </div>` : '';
    return question(q, {
      answer, revealed: true, number: index + 1,
      state: resultState(q, answer),
      score: q.type === 'open' && answered ? null : score,
      feedback: feedback(q, answer),
      footer: rating,
    });
  }

  return { question, resultState, feedback, review };
})();
