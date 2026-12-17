export function runIntro(config) {
  return new Promise((resolve) => {
    const titleEl = document.getElementById('intro-title');
    const tutorialEl = document.getElementById('intro-tutorial');
    const dismissBtn = document.getElementById('intro-tutorial-dismiss');

    if (!titleEl) {
      resolve();
      return;
    }

    titleEl.classList.remove('hidden');

    function startGame() {
      titleEl.classList.add('hidden');
      document.removeEventListener('keydown', startFromIntro);
      titleEl.removeEventListener('click', startFromIntro);

      const seen = localStorage.getItem(config.intro.tutorialStorageKey);
      if (!seen && tutorialEl) {
        tutorialEl.classList.remove('hidden');
        dismissBtn?.addEventListener('click', () => {
          tutorialEl.classList.add('hidden');
          localStorage.setItem(config.intro.tutorialStorageKey, '1');
          resolve();
        }, { once: true });
      } else {
        resolve();
      }
    }

    function startFromIntro(event) {
      if (event.target instanceof Element && event.target.closest('resume-portrait')) return;
      if (['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
      startGame();
    }

    document.addEventListener('keydown', startFromIntro);
    titleEl.addEventListener('click', startFromIntro);
  });
}
