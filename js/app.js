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
  let gamepadBadge = null;

  function ensureGamepadBadge() {
    if (gamepadBadge) return gamepadBadge;
    const actions = document.querySelector('.header-actions');
    if (!actions) return null;
    const existing = document.getElementById('gamepad-badge');
    if (existing) {
      gamepadBadge = existing;
      return gamepadBadge;
    }
    const badge = document.createElement('div');
    badge.id = 'gamepad-badge';
    badge.className = 'gamepad-badge hidden';
    badge.title = 'Bluetooth controller connected';
    badge.textContent = '🎮 Controller';
    if (offlineBadge && offlineBadge.parentNode === actions) {
      actions.insertBefore(badge, offlineBadge.nextSibling);
    } else {
      actions.appendChild(badge);
    }
    gamepadBadge = badge;
    return gamepadBadge;
  }

  function syncGamepadBadge(connected) {
    const badge = ensureGamepadBadge();
    if (badge) badge.classList.toggle('hidden', !connected);
  }

  function cycleCategory(dir) {
    if (!catTabs.length) return;
    let idx = catTabs.findIndex((t) => t.getAttribute('data-category') === activeCategory);
    if (idx === -1) idx = 0;
    const nextIdx = (idx + (dir < 0 ? -1 : 1) + catTabs.length) % catTabs.length;
    const targetTab = catTabs[nextIdx];
    activeCategory = targetTab.getAttribute('data-category') || 'all';
    catTabs.forEach((t) => t.classList.toggle('active', t === targetTab));
    window.ArcadeAudio.unlock();
    window.ArcadeAudio.playClick();
    renderCards();
  }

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

    if (window.ArcadeGamepad && typeof window.ArcadeGamepad.setHubMode === 'function') {
      window.ArcadeGamepad.setHubMode(false, gameId);
    }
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

    if (window.ArcadeGamepad && typeof window.ArcadeGamepad.setHubMode === 'function') {
      window.ArcadeGamepad.setHubMode(true, null);
    }
  }

  function initServiceWorker() {
    // When running bundled inside the offline Android/Fire Tablet APK, all assets
    // are served locally via WebViewAssetLoader without a Service Worker.
    if (window.location.hostname === 'appassets.androidplatform.net') {
      offlineBadge.classList.add('ready');
      offlineLabel.textContent = 'Offline Ready ✓';
      // Route the featured Pinecone Valley banner to the local bundled copy inside the APK.
      document.querySelectorAll('.featured-banner').forEach((el) => {
        el.setAttribute('href', './pinecone-valley/index.html?from=arcade');
        el.removeAttribute('target');
        el.removeAttribute('rel');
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

  if (window.ArcadeGamepad) {
    ensureGamepadBadge();
    if (typeof window.ArcadeGamepad.setHandlers === 'function') {
      window.ArcadeGamepad.setHandlers({
        onLaunch: launchGame,
        onBackToHub: returnToHub,
        onCycleCategory: cycleCategory
      });
    }
    if (typeof window.ArcadeGamepad.onConnectionChange === 'function') {
      window.ArcadeGamepad.onConnectionChange((connected) => {
        syncGamepadBadge(connected);
      });
    }
    syncGamepadBadge(
      typeof window.ArcadeGamepad.isConnected === 'function' && window.ArcadeGamepad.isConnected()
    );
    if (typeof window.ArcadeGamepad.setHubMode === 'function') {
      window.ArcadeGamepad.setHubMode(true, null);
    }
  }
})();
