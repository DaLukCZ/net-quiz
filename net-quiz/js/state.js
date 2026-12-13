// Nastavení appky na tomto zařízení.
window.App = window.App || {};

App.State = (() => {
  const DEFAULTS = {
    defaultCount: 20,
    randomize: true,
    darkMode: false,
    onlyLeaked: false,
    defaultSubject: null, // null = první předmět v pořadí
  };

  let _settings = { ...DEFAULTS };

  function init() {
    _settings = { ...DEFAULTS, ...App.DB.load(App.DB.KEYS.settings, {}) };
  }

  return {
    init,
    getSetting: key => _settings[key],
    setSetting: (key, value) => { _settings[key] = value; App.DB.save(App.DB.KEYS.settings, _settings); },
  };
})();
