(function () {
  'use strict';

  const DEADZONE = 0.18;
  const STICK_KEY_THRESHOLD = 0.3;
  const NAV_REPEAT_INITIAL = 0.24;
  const NAV_REPEAT_RATE = 0.14;
  const START_HOLD_EXIT_SEC = 0.65;
  const BACK_COOLDOWN_SEC = 0.8;

  const BUTTON_MAP = {
    a: 0,
    b: 1,
    x: 2,
    y: 3,
    lb: 4,
    rb: 5,
    lt: 6,
    rt: 7,
    select: 8,
    start: 9,
    home: 16
  };

  const BUTTON_NAMES = Object.keys(BUTTON_MAP);
  const DPAD_MAP = {
    up: 12,
    down: 13,
    left: 14,
    right: 15
  };

  const KEY_DEFS = {
    ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft' },
    ArrowRight: { key: 'ArrowRight', code: 'ArrowRight' },
    ArrowUp: { key: 'ArrowUp', code: 'ArrowUp' },
    ArrowDown: { key: 'ArrowDown', code: 'ArrowDown' },
    Space: { key: ' ', code: 'Space' },
    KeyX: { key: 'x', code: 'KeyX' },
    KeyG: { key: 'g', code: 'KeyG' },
    KeyR: { key: 'r', code: 'KeyR' },
    KeyD: { key: 'd', code: 'KeyD' },
    KeyF: { key: 'f', code: 'KeyF' },
    KeyJ: { key: 'j', code: 'KeyJ' },
    KeyK: { key: 'k', code: 'KeyK' }
  };

  const held = {};
  const prevHeld = {};
  const justPressed = {};
  BUTTON_NAMES.forEach((n) => {
    held[n] = false;
    prevHeld[n] = false;
    justPressed[n] = false;
  });
  Object.keys(DPAD_MAP).forEach((d) => {
    held[d] = false;
    prevHeld[d] = false;
    justPressed[d] = false;
  });

  const state = {
    connected: false,
    name: '',
    lx: 0,
    ly: 0,
    up: false,
    down: false,
    left: false,
    right: false,
    held,
    justPressed
  };

  const listeners = new Set();
  let lastConnected = false;
  let hubMode = true;
  let activeGameId = null;
  let handlers = {
    onLaunch: null,
    onBackToHub: null,
    onCycleCategory: null
  };

  let focusedCard = null;
  let navLastDir = '';
  let navTimer = 0;
  let startHoldTimer = 0;
  let backCooldown = 0;
  let suppressAKey = false;
  let lastTs = 0;
  let rafId = 0;
  const activeSynthKeys = new Set();

  function emitConnection(connected, name) {
    listeners.forEach((cb) => {
      try { cb(connected, name); } catch (_) {}
    });
  }

  function applyDeadzone(raw) {
    const v = Number(raw) || 0;
    const abs = Math.abs(v);
    if (abs < DEADZONE) return 0;
    const scaled = (abs - DEADZONE) / (1 - DEADZONE);
    return Math.max(-1, Math.min(1, v < 0 ? -scaled : scaled));
  }

  function readButton(gp, index, threshold) {
    if (!gp || !gp.buttons || index >= gp.buttons.length) return false;
    const b = gp.buttons[index];
    if (!b) return false;
    if (typeof b === 'number') return b > threshold;
    return !!b.pressed || (Number(b.value) || 0) > threshold;
  }

  function pickGamepad() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return null;
    }
    let pads;
    try {
      pads = navigator.getGamepads();
    } catch (_) {
      return null;
    }
    if (!pads || !pads.length) return null;
    let fallback = null;
    for (let i = 0; i < pads.length; i += 1) {
      const p = pads[i];
      if (!p || p.connected === false) continue;
      if (p.mapping === 'standard') return p;
      if (!fallback) fallback = p;
    }
    return fallback;
  }

  function dispatchKey(type, code) {
    if (typeof window === 'undefined' || typeof KeyboardEvent !== 'function') return;
    const def = KEY_DEFS[code];
    if (!def) return;
    try {
      window.dispatchEvent(new KeyboardEvent(type, {
        key: def.key,
        code: def.code,
        bubbles: true,
        cancelable: true
      }));
    } catch (_) {}
  }

  function syncSynthKeys(desired) {
    activeSynthKeys.forEach((code) => {
      if (!desired.has(code)) {
        activeSynthKeys.delete(code);
        dispatchKey('keyup', code);
      }
    });
    desired.forEach((code) => {
      if (!activeSynthKeys.has(code)) {
        activeSynthKeys.add(code);
        dispatchKey('keydown', code);
      }
    });
  }

  function releaseAllSynthKeys() {
    activeSynthKeys.forEach((code) => {
      dispatchKey('keyup', code);
    });
    activeSynthKeys.clear();
  }

  function isElementVisible(el) {
    if (!el || !el.isConnected) return false;
    if (el.disabled) return false;
    if (el.closest && el.closest('.hidden')) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const style = window.getComputedStyle ? window.getComputedStyle(el) : null;
    if (style && (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0)) {
      return false;
    }
    return true;
  }

  function clearHubFocus() {
    if (focusedCard) {
      focusedCard.classList.remove('gp-focus');
      focusedCard = null;
    }
    if (typeof document !== 'undefined') {
      document.querySelectorAll('.game-card.gp-focus').forEach((c) => c.classList.remove('gp-focus'));
    }
  }

  function getHubCards() {
    if (typeof document === 'undefined') return [];
    const list = Array.from(document.querySelectorAll('#cards-grid .game-card, .game-card'));
    const seen = new Set();
    return list.filter((el) => {
      if (seen.has(el)) return false;
      seen.add(el);
      return isElementVisible(el);
    });
  }

  function setHubFocus(card, scroll) {
    if (!card) {
      clearHubFocus();
      return;
    }
    if (focusedCard !== card) {
      clearHubFocus();
      focusedCard = card;
      focusedCard.classList.add('gp-focus');
      if (scroll && typeof focusedCard.scrollIntoView === 'function') {
        try {
          focusedCard.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        } catch (_) {
          try { focusedCard.scrollIntoView(false); } catch (__) {}
        }
      }
    }
  }

  function moveSpatial(items, current, dir) {
    if (!items.length) return null;
    const curIdx = items.indexOf(current);
    if (curIdx === -1) return items[0];
    if (dir === 'left') return items[(curIdx - 1 + items.length) % items.length];
    if (dir === 'right') return items[(curIdx + 1) % items.length];

    const curRect = items[curIdx].getBoundingClientRect();
    const cx = curRect.left + curRect.width * 0.5;
    const cy = curRect.top + curRect.height * 0.5;
    let best = null;
    let bestScore = Infinity;

    for (let i = 0; i < items.length; i += 1) {
      if (i === curIdx) continue;
      const r = items[i].getBoundingClientRect();
      const ix = r.left + r.width * 0.5;
      const iy = r.top + r.height * 0.5;
      const dy = iy - cy;
      if (dir === 'up' && dy >= -12) continue;
      if (dir === 'down' && dy <= 12) continue;
      const dx = Math.abs(ix - cx);
      const score = Math.abs(dy) + dx * 1.4;
      if (score < bestScore) {
        bestScore = score;
        best = items[i];
      }
    }
    if (best) return best;
    return dir === 'up'
      ? items[(curIdx - 1 + items.length) % items.length]
      : items[(curIdx + 1) % items.length];
  }

  function cycleCategoryTab(dir) {
    if (handlers && typeof handlers.onCycleCategory === 'function') {
      handlers.onCycleCategory(dir);
      return;
    }
    const tabs = Array.from(document.querySelectorAll('.cat-tab')).filter(isElementVisible);
    if (!tabs.length) return;
    let idx = tabs.findIndex((t) => t.classList.contains('active'));
    if (idx === -1) idx = 0;
    const nextIdx = (idx + dir + tabs.length) % tabs.length;
    tabs[nextIdx].click();
  }

  function getNavDirection() {
    if (state.up || state.ly < -STICK_KEY_THRESHOLD) return 'up';
    if (state.down || state.ly > STICK_KEY_THRESHOLD) return 'down';
    if (state.left || state.lx < -STICK_KEY_THRESHOLD) return 'left';
    if (state.right || state.lx > STICK_KEY_THRESHOLD) return 'right';
    return '';
  }

  function getVisibleOverlayButtons() {
    if (typeof document === 'undefined') return [];
    const selectors = [
      '#game-container .overlay-card button',
      '#game-container .modal-card button',
      '#game-container [data-role="play"]',
      '#game-container [data-role="start"]',
      '#game-container [data-role="next"]',
      '#game-container [data-role="retry"]'
    ].join(', ');
    return Array.from(document.querySelectorAll(selectors)).filter(isElementVisible);
  }

  function pickPrimaryOverlayButton(buttons) {
    if (!buttons.length) return null;
    const prioritySelectors = [
      '.primary-btn',
      '.play-btn',
      '.big-play-btn',
      '[data-role="play"]',
      '[data-role="start"]',
      '[data-role="next"]',
      '[data-role="retry"]'
    ];
    for (let s = 0; s < prioritySelectors.length; s += 1) {
      const match = buttons.find((b) => b.matches && b.matches(prioritySelectors[s]));
      if (match) return match;
    }
    return buttons[0];
  }

  function clearInputs() {
    state.connected = false;
    state.name = '';
    state.lx = 0;
    state.ly = 0;
    state.up = false;
    state.down = false;
    state.left = false;
    state.right = false;
    BUTTON_NAMES.forEach((n) => {
      held[n] = false;
      prevHeld[n] = false;
      justPressed[n] = false;
    });
    Object.keys(DPAD_MAP).forEach((d) => {
      held[d] = false;
      prevHeld[d] = false;
      justPressed[d] = false;
    });
    startHoldTimer = 0;
    suppressAKey = false;
    releaseAllSynthKeys();
    clearHubFocus();
  }

  function updateHub(dt) {
    releaseAllSynthKeys();
    startHoldTimer = 0;
    suppressAKey = false;

    const cards = getHubCards();
    if (!cards.length) {
      clearHubFocus();
      return;
    }
    if (!focusedCard || cards.indexOf(focusedCard) === -1) {
      setHubFocus(cards[0], false);
    }

    const dir = getNavDirection();
    if (dir) {
      if (dir !== navLastDir) {
        navLastDir = dir;
        navTimer = NAV_REPEAT_INITIAL;
        setHubFocus(moveSpatial(cards, focusedCard, dir), true);
      } else {
        navTimer -= dt;
        if (navTimer <= 0) {
          navTimer = NAV_REPEAT_RATE;
          setHubFocus(moveSpatial(cards, focusedCard, dir), true);
        }
      }
    } else {
      navLastDir = '';
      navTimer = 0;
    }

    if (consumePress('lb')) {
      cycleCategoryTab(-1);
      const nextCards = getHubCards();
      setHubFocus(nextCards[0] || null, true);
    } else if (consumePress('rb')) {
      cycleCategoryTab(1);
      const nextCards = getHubCards();
      setHubFocus(nextCards[0] || null, true);
    }

    if (consumePress('a') && focusedCard) {
      focusedCard.click();
    }
  }

  function triggerBackToHub() {
    releaseAllSynthKeys();
    startHoldTimer = 0;
    backCooldown = BACK_COOLDOWN_SEC;
    if (handlers && typeof handlers.onBackToHub === 'function') {
      handlers.onBackToHub();
    }
  }

  function updateGame(dt) {
    clearHubFocus();

    if (backCooldown <= 0) {
      const homePressed = justPressed.home;
      const comboPressed = held.select && held.start && (justPressed.select || justPressed.start);
      if (held.start) {
        startHoldTimer += dt;
      } else {
        startHoldTimer = 0;
      }

      if (homePressed || comboPressed || startHoldTimer >= START_HOLD_EXIT_SEC) {
        justPressed.home = false;
        justPressed.start = false;
        justPressed.select = false;
        triggerBackToHub();
        return;
      }
    } else {
      startHoldTimer = 0;
    }

    if (!held.a) suppressAKey = false;

    const overlayButtons = getVisibleOverlayButtons();
    const hasOverlay = overlayButtons.length > 0;
    let overlayHandledA = false;

    if (hasOverlay && justPressed.a) {
      const btn = pickPrimaryOverlayButton(overlayButtons);
      if (btn) {
        justPressed.a = false;
        suppressAKey = true;
        overlayHandledA = true;
        btn.click();
      }
    }

    const desired = new Set();
    const isMelody = activeGameId === 'melodyHop';

    // Left Stick / D-pad -> Arrow keys
    if (state.left || state.lx < -STICK_KEY_THRESHOLD) desired.add('ArrowLeft');
    if (state.right || state.lx > STICK_KEY_THRESHOLD) desired.add('ArrowRight');
    if (state.up || state.ly < -STICK_KEY_THRESHOLD) desired.add('ArrowUp');
    if (state.down || state.ly > STICK_KEY_THRESHOLD) desired.add('ArrowDown');

    if (isMelody) {
      // Shoulder/trigger lanes for piano keys (d/f/j/k)
      if (held.lb) desired.add('KeyD');
      if (held.lt) desired.add('KeyF');
      if (held.rt) desired.add('KeyJ');
      if (held.rb) desired.add('KeyK');

      if (!hasOverlay && !overlayHandledA) {
        if (held.x) desired.add('KeyD');
        if (held.y) desired.add('KeyF');
        if (held.b) desired.add('KeyJ');
        if (held.a && !suppressAKey) desired.add('KeyK');
      }
    } else {
      if (held.a && !suppressAKey && !overlayHandledA) desired.add('Space');
      if (held.x) desired.add('KeyX');
      if (held.y) desired.add('KeyG');
      if (held.rt) desired.add('ArrowRight');
      if (held.lt) desired.add('ArrowLeft');
      if (held.select && !held.start) desired.add('KeyR');
    }

    syncSynthKeys(desired);
  }

  function poll(dt) {
    const gp = pickGamepad();
    if (!gp) {
      if (lastConnected) {
        clearInputs();
        lastConnected = false;
        emitConnection(false, '');
      }
      return state;
    }

    state.connected = true;
    state.name = gp.id || 'Controller';
    if (!lastConnected) {
      lastConnected = true;
      emitConnection(true, state.name);
    }

    const axes = gp.axes || [];
    state.lx = axes.length > 0 ? applyDeadzone(axes[0]) : 0;
    state.ly = axes.length > 1 ? applyDeadzone(axes[1]) : 0;

    state.up = readButton(gp, DPAD_MAP.up, 0.5);
    state.down = readButton(gp, DPAD_MAP.down, 0.5);
    state.left = readButton(gp, DPAD_MAP.left, 0.5);
    state.right = readButton(gp, DPAD_MAP.right, 0.5);

    BUTTON_NAMES.forEach((name) => {
      const idx = BUTTON_MAP[name];
      const threshold = (name === 'lt' || name === 'rt') ? 0.35 : 0.5;
      const isDown = readButton(gp, idx, threshold);
      justPressed[name] = isDown && !prevHeld[name];
      held[name] = isDown;
      prevHeld[name] = isDown;
    });

    Object.keys(DPAD_MAP).forEach((dir) => {
      const isDown = !!state[dir];
      justPressed[dir] = isDown && !prevHeld[dir];
      held[dir] = isDown;
      prevHeld[dir] = isDown;
    });

    if (backCooldown > 0) backCooldown = Math.max(0, backCooldown - dt);

    if (hubMode) {
      updateHub(dt);
    } else {
      updateGame(dt);
    }

    return state;
  }

  function loop(ts) {
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    poll(dt);
    rafId = window.requestAnimationFrame(loop);
  }

  function getState() {
    return state;
  }

  function isConnected() {
    return !!state.connected;
  }

  function onConnectionChange(cb) {
    if (typeof cb !== 'function') return function () {};
    listeners.add(cb);
    return function () {
      listeners.delete(cb);
    };
  }

  function consumePress(btn) {
    if (!btn || !justPressed[btn]) return false;
    justPressed[btn] = false;
    return true;
  }

  function setHubMode(isHub, gameId) {
    hubMode = !!isHub;
    activeGameId = hubMode ? null : (gameId || null);
    releaseAllSynthKeys();
    startHoldTimer = 0;
    navLastDir = '';
    navTimer = 0;
    if (!hubMode) {
      clearHubFocus();
      suppressAKey = held.a;
    } else if (state.connected) {
      const cards = getHubCards();
      setHubFocus(cards[0] || null, false);
    }
  }

  function setHandlers(next) {
    if (!next || typeof next !== 'object') return;
    if (typeof next.onLaunch === 'function') handlers.onLaunch = next.onLaunch;
    if (typeof next.onBackToHub === 'function') handlers.onBackToHub = next.onBackToHub;
    if (typeof next.onCycleCategory === 'function') handlers.onCycleCategory = next.onCycleCategory;
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('gamepadconnected', () => poll(0.016));
    window.addEventListener('gamepaddisconnected', () => poll(0.016));
  }

  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    rafId = window.requestAnimationFrame(loop);
  }

  window.ArcadeGamepad = {
    getState,
    isConnected,
    onConnectionChange,
    consumePress,
    setHubMode,
    setHandlers
  };
})();
