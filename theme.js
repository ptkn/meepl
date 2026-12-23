// Chooses the skin before the page is drawn: the one last picked, or else the
// phone's own light or dark setting.
(() => {
  const KEY = 'meepl-theme';
  const BAR = { light: '#f7ecca', dark: '#0d172a' }; // The browser's top bar.

  function apply(theme) {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = BAR[theme];
    document.querySelectorAll('.theme-switch').forEach((button) => {
      button.setAttribute('aria-label', `Switch to ${theme === 'light' ? 'dark' : 'light'} look`);
    });
  }

  const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  apply(localStorage.getItem(KEY) ?? system);

  document.addEventListener('DOMContentLoaded', () => apply(document.documentElement.dataset.theme));
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.theme-switch')) return;
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem(KEY, next);
    apply(next);
  });
})();
