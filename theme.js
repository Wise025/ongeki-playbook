(() => {
  const key = 'ongeki-playbook-theme';
  const systemPreference = matchMedia('(prefers-color-scheme: dark)');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let explicitMode;

  function storedMode() {
    try {
      const value = localStorage.getItem(key);
      return value === 'light' || value === 'dark' ? value : undefined;
    } catch {
      return undefined;
    }
  }

  const currentMode = () => explicitMode ?? (systemPreference.matches ? 'dark' : 'light');

  function applyMode() {
    const mode = currentMode();
    document.documentElement.dataset.theme = mode;
    themeColor.content = mode === 'dark' ? '#202638' : '#fff7f4';
    for (const button of document.querySelectorAll('.theme-switch button')) {
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    }
  }

  explicitMode = storedMode();
  applyMode();

  document.addEventListener('DOMContentLoaded', () => {
    const control = document.querySelector('.theme-switch');
    if (!control) return;
    applyMode();
    control.hidden = false;
    control.addEventListener('click', event => {
      const button = event.target.closest('button[data-mode]');
      if (!button) return;
      explicitMode = button.dataset.mode;
      try {
        localStorage.setItem(key, explicitMode);
      } catch {
        // The current page still reflects the choice when storage is unavailable.
      }
      applyMode();
    });
  });

  systemPreference.addEventListener('change', applyMode);
  window.addEventListener('storage', event => {
    if (event.key !== null && event.key !== key) return;
    explicitMode = storedMode();
    applyMode();
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    explicitMode = storedMode() ?? explicitMode;
    applyMode();
  });
})();
