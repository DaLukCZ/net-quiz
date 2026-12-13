// Přepínač "Jen leaknuté" - společný pro kvíz, procházení i adaptivní učení.
// Ukazuje se jen u předmětů, kde je označená část otázek ("leaked": true).
window.App = window.App || {};

App.LeakedFilter = (() => {
  const U = App.Utils;
  const _listeners = [];

  const _count = () => (App.Subjects.data()?.questions || []).filter(q => q.leaked).length;

  function isAvailable() {
    const count = _count();
    return count > 0 && count < App.Subjects.data().questions.length;
  }

  const isOn = () => isAvailable() && App.State.getSetting('onlyLeaked');
  const apply = questions => isOn() ? questions.filter(q => q.leaked) : questions;

  function set(on) {
    App.State.setSetting('onlyLeaked', on);
    _sync();
    _listeners.forEach(fn => fn());
  }

  function _sync() {
    const available = isAvailable();
    document.querySelectorAll('[data-leaked-control]').forEach(control => {
      control.classList.toggle('hidden', !available);
      control.querySelector('[data-leaked-count]').textContent = _count();
      U.setToggle(control.querySelector('[role="switch"]'), isOn());
    });
  }

  function init() {
    App.Subjects.onChange(_sync);
    document.querySelectorAll('[data-leaked-control] [role="switch"]').forEach(btn =>
      btn.addEventListener('click', () => set(!isOn())));
  }

  return { init, isOn, apply, set, onChange: fn => { _listeners.push(fn); } };
})();
