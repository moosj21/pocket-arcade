(function () {
  'use strict';

  const DEADZONE = 0.18;
  const TRIGGER_THRESHOLD = 0.35;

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
  let lastPollTs = -1;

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
  }

  function poll(force) {
    const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    // Avoid wiping justPressed when multiple loops poll within the same animation frame.
    if (!force && lastPollTs >= 0 && now - lastPollTs < 8) {
      return state;
    }
    lastPollTs = now;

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
      const threshold = (name === 'lt' || name === 'rt') ? TRIGGER_THRESHOLD : 0.5;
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

    return state;
  }

  function getState() {
    return state;
  }

  function isConnected() {
    return !!state.connected;
  }

  function consumePress(btn) {
    if (!btn || !justPressed[btn]) return false;
    justPressed[btn] = false;
    return true;
  }

  function onConnectionChange(cb) {
    if (typeof cb !== 'function') return function () {};
    listeners.add(cb);
    return function () {
      listeners.delete(cb);
    };
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('gamepadconnected', () => {
      poll(true);
    });
    window.addEventListener('gamepaddisconnected', () => {
      poll(true);
    });
  }

  window.PVGamepad = {
    poll,
    getState,
    isConnected,
    consumePress,
    onConnectionChange
  };
})();
