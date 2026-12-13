// Načte skripty appky mimo prohlížeč. Vrací globální objekt App a falešné úložiště.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const SCRIPTS = ['utils', 'questions', 'db', 'state', 'subjects', 'leaked-filter', 'quiz-engine', 'spaced-repetition'];

// files: { 'jmeno.json': obsah } - co "leží" ve složce json/, storage: počáteční localStorage
function loadApp({ files = {}, storage = {} } = {}) {
  const store = new Map(Object.entries(storage).map(([k, v]) => [k, JSON.stringify(v)]));
  const toasts = [];
  const sandbox = {
    console: { ...console, error() {}, warn() {} },
    structuredClone, setTimeout, clearTimeout,
    localStorage: {
      getItem: k => store.get(k) ?? null,
      setItem: (k, v) => {
        if (sandbox.storageFull) throw new Error('QuotaExceededError');
        store.set(k, v);
      },
      removeItem: k => store.delete(k),
    },
    fetch: async url => {
      const name = decodeURIComponent(url.split('/').pop());
      return { ok: name in files, status: name in files ? 200 : 404, json: async () => structuredClone(files[name]) };
    },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const name of SCRIPTS) {
    const file = path.join(ROOT, 'net-quiz', 'js', `${name}.js`);
    vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
    if (name === 'utils') {
      sandbox.App.Utils.showToast = message => toasts.push(message);
      sandbox.App.Utils.listFolder = async () => Object.keys(files);
    }
  }
  sandbox.App.State.init();
  return { App: sandbox.App, sandbox, toasts, stored: key => JSON.parse(store.get(key) ?? 'null') };
}

// Objekty z vm mají jiné prototypy, pro porovnání je převedeme na obyčejná data.
const plain = value => JSON.parse(JSON.stringify(value));

const single = (id, extra = {}) => ({
  id, type: 'single', category: 'a', question: `Otázka ${id}`,
  answers: [{ text: 'ano', correct: true }, { text: 'ne', correct: false }], ...extra,
});

module.exports = { ROOT, loadApp, plain, single };
