window.SPC = window.SPC || {};
(function (S) {
  'use strict';

  S.store.init();
  const settings = S.store.getSettings();
  const initialTheme = settings.theme === 'dark' ? 'dark' : 'light';
  S.ui.applyTheme(initialTheme);

  const toggleBtn = document.getElementById('theme-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => S.ui.toggleTheme());
  }

  S.router.route();
  window.addEventListener('error', e => console.error(e.message));
})(window.SPC);
