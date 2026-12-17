// Kontrola souborů ve složce json/ - spusť po každé úpravě otázek.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, loadApp } = require('./helpers');

const { App } = loadApp();
const files = fs.readdirSync(path.join(ROOT, 'json')).filter(f => f.endsWith('.json'));
const allIds = new Map();

for (const file of files) {
  test(file, () => {
    const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'json', file), 'utf8'));
    const { data, skipped } = App.Questions.normalizeSubject(raw, file);
    assert.equal(skipped.length, 0, 'vadné otázky: ' + JSON.stringify(skipped));
    assert.ok(raw.meta?.title, 'chybí meta.title');

    const categories = new Set(raw.categories.map(c => c.id));
    for (const q of raw.questions) {
      assert.ok(q.id, `otázka bez id: ${q.question}`);
      // Pokrok v učení se ukládá podle id, proto musí být jedinečné napříč předměty.
      assert.ok(!allIds.has(q.id), `id ${q.id} je už v ${allIds.get(q.id)}`);
      allIds.set(q.id, file);
      assert.ok(categories.has(q.category), `${q.id}: neznámá kategorie "${q.category}"`);
      const texts = (q.answers || []).map(a => a.text);
      assert.equal(new Set(texts).size, texts.length, `${q.id}: stejná odpověď dvakrát`);
      for (const img of [q.image, ...(q.answerImages || [])].filter(Boolean)) {
        assert.ok(fs.existsSync(path.join(ROOT, 'net-quiz', img)), `${q.id}: chybí obrázek ${img}`);
      }
    }

    for (const pdf of data.meta.materials || []) {
      assert.ok(fs.existsSync(path.join(ROOT, 'pdf', pdf)), `chybí pdf/${pdf}`);
    }
    if (data.meta.exam) assert.ok(data.meta.exam.questions > 0 && data.meta.exam.minutes > 0, 'neúplné meta.exam');
  });
}
