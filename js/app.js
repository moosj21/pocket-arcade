(function () {
  'use strict';

  const hubView = document.getElementById('hub-view');
  const gameView = document.getElementById('game-view');
  const gameTitle = document.getElementById('game-title');
  const gameContainer = document.getElementById('game-container');
  const cardsGrid = document.getElementById('cards-grid');
  const backBtn = document.getElementById('back-btn');
  const hubSoundBtn = document.getElementById('hub-sound-btn');
  const gameSoundBtn = document.getElementById('game-sound-btn');
  const offlineBadge = document.getElementById('offline-badge');
  const offlineLabel = document.getElementById('offline-label');
  const catTabs = Array.from(document.querySelectorAll('[data-category]'));

  let activeGame = null;
  let activeCategory = 'all';

  function getCatalog() {
    return Array.isArray(window.ARCADE_CATALOG) ? window.ARCADE_CATALOG : [];
  }

  function renderCards() {
    const items = getCatalog().filter((g) => activeCategory === 'all' || g.category === activeCategory);
    cardsGrid.innerHTML = items.map((g) => {
      const statsText = typeof g.formatStats === 'function' ? g.formatStats(window.ArcadeStorage) : '';
      return `
        <button type="button" class="game-card ${g.cardClass || ''}" data-game="${g.id}">
          <div class="card-art" aria-hidden="true">${g.svg || ''}</div>
          <div class="card-body">
            <div class="card-badge ${g.badgeClass || ''}">${g.badge || ''}</div>
            <h2 class="card-title">${g.title}</h2>
            <p class="card-desc">${g.desc || ''}</p>
            <div class="card-meta" id="stat-${g.id}">${statsText}</div>
            <span class="card-cta">Play Now →</span>
          </div>
        </button>
      `;
    }).join('');

    cardsGrid.querySelectorAll('[data-game]').forEach((card) => {
      card.addEventListener('click', () => {
        launchGame(card.getAttribute('data-game'));
      });
    });
  }

  function refreshStats() {
    getCatalog().forEach((g) => {
      const el = document.getElementById(`stat-${g.id}`);
      if (el && typeof g.formatStats === 'function') {
        el.textContent = g.formatStats(window.ArcadeStorage);
      }
    });
  }

  function refreshSoundButtons() {
    const muted = window.ArcadeAudio.isMuted();
    const icon = muted ? '🔇' : '🔊';
    const label = muted ? 'Sound Off' : 'Sound On';

    const hIcon = hubSoundBtn.querySelector('[data-role="icon"]');
    const hLabel = hubSoundBtn.querySelector('[data-role="label"]');
    const gIcon = gameSoundBtn.querySelector('[data-role="icon"]');

    if (hIcon) hIcon.textContent = icon;
    if (hLabel) hLabel.textContent = label;
    if (gIcon) gIcon.textContent = icon;
  }

  function launchGame(gameId) {
    const entry = getCatalog().find((g) => g.id === gameId);
    const mod = window.Games && window.Games[gameId];
    if (!entry || !mod || typeof mod.mount !== 'function') return;

    window.ArcadeAudio.unlock();
    window.ArcadeAudio.playClick();

    if (activeGame && typeof activeGame.destroy === 'function') {
      activeGame.destroy();
      activeGame = null;
    }

    gameTitle.textContent = entry.title;
    hubView.classList.add('hidden');
    gameView.classList.remove('hidden');

    activeGame = mod.mount(gameContainer, {
      storage: window.ArcadeStorage,
      audio: window.ArcadeAudio,
      onStatsChange: refreshStats
    });
  }

  function returnToHub() {
    window.ArcadeAudio.playClick();
    if (activeGame && typeof activeGame.destroy === 'function') {
      activeGame.destroy();
      activeGame = null;
    }
    gameContainer.innerHTML = '';
    gameView.classList.add('hidden');
    hubView.classList.remove('hidden');
    refreshStats();
  }

  function initServiceWorker() {
    // When running bundled inside the offline Android/Fire Tablet APK, all assets
    // are served locally via WebViewAssetLoader without a Service Worker.
    if (window.location.hostname === 'appassets.androidplatform.net') {
      offlineBadge.classList.add('ready');
      offlineLabel.textContent = 'Offline Ready ✓';
      // Hide external web banners inside the offline APK (no internet / no external links).
      document.querySelectorAll('.featured-banner').forEach((el) => {
        el.style.display = 'none';
      });
      return;
    }
    if (!('serviceWorker' in navigator)) {
      offlineLabel.textContent = 'Web Mode';
      return;
    }
    navigator.serviceWorker
      .register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(() => {
        offlineBadge.classList.add('ready');
        offlineLabel.textContent = 'Offline Ready ✓';
      })
      .catch(() => {
        offlineLabel.textContent = 'Online Only';
      });
  }

  catTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      window.ArcadeAudio.unlock();
      window.ArcadeAudio.playClick();
      activeCategory = tab.getAttribute('data-category') || 'all';
      catTabs.forEach((t) => t.classList.toggle('active', t === tab));
      renderCards();
    });
  });

  backBtn.addEventListener('click', returnToHub);

  [hubSoundBtn, gameSoundBtn].forEach((btn) => {
    btn.addEventListener('click', () => {
      window.ArcadeAudio.toggleMute();
      refreshSoundButtons();
    });
  });

  // Unlock Web Audio on first tap anywhere
  document.addEventListener(
    'pointerdown',
    () => {
      window.ArcadeAudio.unlock();
    },
    { once: true, passive: true }
  );

  // Allow the Android/Fire Tablet Back button to return from a game to the hub
  window.PocketArcadeHandleBack = function () {
    if (activeGame) {
      returnToHub();
      return 'handled';
    }
    return 'hub';
  };

  renderCards();
  refreshSoundButtons();
  initServiceWorker();
})();
