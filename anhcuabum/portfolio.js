(() => {
  const themeToggle = document.querySelector('.theme-toggle');
  const playButton = document.querySelector('.play-media');

  if (playButton) {
    playButton.addEventListener('click', () => {
      const frame = document.createElement('iframe');
      frame.src = playButton.dataset.embed;
      frame.title = playButton.dataset.title;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      playButton.parentElement.replaceChildren(frame);
      frame.focus();
    });
    playButton.hidden = false;
  }

  if (themeToggle) {
    const root = document.documentElement;
    const storageKey = 'memori-portfolio-theme';
    let storedTheme;

    try {
      storedTheme = localStorage.getItem(storageKey);
    } catch {
      // The toggle still works when storage is unavailable.
    }

    function setTheme(theme) {
      root.dataset.theme = theme;
      themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
    }

    setTheme(storedTheme === 'dark' ? 'dark' : 'light');
    themeToggle.addEventListener('click', () => {
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      setTheme(theme);

      try {
        localStorage.setItem(storageKey, theme);
      } catch {
        // Keep the current theme for this page visit.
      }
    });
    themeToggle.hidden = false;
  }

  const grid = document.querySelector('.work-grid');
  if (!grid) return;

  const viewButtons = document.querySelectorAll('button[data-set-view]');
  if (viewButtons.length) {
    for (const button of viewButtons) {
      button.addEventListener('click', () => {
        grid.dataset.view = button.dataset.setView;
        for (const option of viewButtons) {
          option.setAttribute('aria-pressed', String(option === button));
        }
      });
    }
    document.querySelector('.view-controls')?.removeAttribute('hidden');
  }

  const filterButtons = document.querySelectorAll('button[data-filter]');
  if (filterButtons.length) {
    const cards = grid.querySelectorAll('.work-card[data-category]');
    const status = document.querySelector('.filter-status');
    const emptyState = document.querySelector('.empty-state');

    for (const button of filterButtons) {
      button.addEventListener('click', () => {
        const category = button.dataset.filter;
        let visibleCount = 0;

        for (const card of cards) {
          const matches = category === 'all' || category === card.dataset.category;
          card.hidden = !matches;
          if (matches) visibleCount += 1;
        }
        for (const option of filterButtons) {
          option.setAttribute('aria-pressed', String(option === button));
        }
        if (emptyState) emptyState.hidden = visibleCount !== 0;
        if (status) status.textContent = `Hiển thị ${visibleCount} tác phẩm.`;
      });
    }
    document.querySelector('.filters')?.removeAttribute('hidden');
  }
})();
