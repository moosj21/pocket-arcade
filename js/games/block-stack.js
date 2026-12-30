(function () {
  'use strict';

  window.Games = window.Games || {};

  const MAX_PARTICLES = 60;
  const COLS = 10;
  const ROWS = 20;
  const LOCK_DELAY = 0.48;
  const MAX_LOCK_RESETS = 10;

  function rr(ctx, x, y, w, h, r) {
    const a = Array.isArray(r) ? r : [r, r, r, r];
    const [tl, tr, br, bl] = a.map((v) => Math.max(0, Math.min(v, Math.abs(w) * 0.5, Math.abs(h) * 0.5)));
    ctx.moveTo(x + tl, y);
    ctx.lineTo(x + w - tr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
    ctx.lineTo(x + w, y + h - br);
    ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    ctx.lineTo(x + bl, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
    ctx.lineTo(x, y + tl);
    ctx.quadraticCurveTo(x, y, x + tl, y);
    ctx.closePath();
  }

  // 7 original candy-neon block shapes (4x4 / 3x3 rotation matrices)
  const SHAPES = [
    {
      name: 'Bar',
      color: '#22d3ee',
      light: '#a5f3fc',
      dark: '#0e7490',
      size: 4,
      cells: [
        [0, 1], [1, 1], [2, 1], [3, 1]
      ]
    },
    {
      name: 'Cube',
      color: '#facc15',
      light: '#fef08a',
      dark: '#a16207',
      size: 2,
      cells: [
        [0, 0], [1, 0], [0, 1], [1, 1]
      ]
    },
    {
      name: 'Crown',
      color: '#c084fc',
      light: '#f3e8ff',
      dark: '#7e22ce',
      size: 3,
      cells: [
        [1, 0], [0, 1], [1, 1], [2, 1]
      ]
    },
    {
      name: 'Zig',
      color: '#4ade80',
      light: '#dcfce7',
      dark: '#15803d',
      size: 3,
      cells: [
        [1, 0], [2, 0], [0, 1], [1, 1]
      ]
    },
    {
      name: 'Zag',
      color: '#fb7185',
      light: '#ffe4e6',
      dark: '#be123c',
      size: 3,
      cells: [
        [0, 0], [1, 0], [1, 1], [2, 1]
      ]
    },
    {
      name: 'Hook',
      color: '#60a5fa',
      light: '#dbeafe',
      dark: '#1d4ed8',
      size: 3,
      cells: [
        [0, 0], [0, 1], [1, 1], [2, 1]
      ]
    },
    {
      name: 'Boot',
      color: '#fb923c',
      light: '#ffedd5',
      dark: '#c2410c',
      size: 3,
      cells: [
        [2, 0], [0, 1], [1, 1], [2, 1]
      ]
    }
  ];

  // Clean wall-kick offset table for forgiving rotations near walls & floor
  const KICKS = [
    [0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0], [-1, -1], [1, -1]
  ];

  function rotateCells(cells, size) {
    return cells.map(([x, y]) => [size - 1 - y, x]);
  }

  function makeBag() {
    const bag = [0, 1, 2, 3, 4, 5, 6];
    for (let i = bag.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = bag[i];
      bag[i] = bag[j];
      bag[j] = tmp;
    }
    return bag;
  }

  function createGrid() {
    const g = [];
    for (let r = 0; r < ROWS; r += 1) {
      g.push(new Array(COLS).fill(-1));
    }
    return g;
  }

  function readGamepadInput() {
    const gp = window.ArcadeGamepad;
    if (gp && typeof gp.isConnected === 'function' && gp.isConnected()) {
      const s =
        (typeof gp.getState === 'function' && gp.getState()) ||
        (typeof gp.read === 'function' && gp.read()) ||
        (typeof gp.poll === 'function' && gp.poll()) ||
        null;
      if (s) {
        const ax = s.lx !== undefined ? s.lx : s.x !== undefined ? s.x : (s.axes && s.axes[0]) || 0;
        const ay = s.ly !== undefined ? s.ly : s.y !== undefined ? s.y : (s.axes && s.axes[1]) || 0;
        return {
          left: !!(s.dpadLeft || s.left || ax < -0.5),
          right: !!(s.dpadRight || s.right || ax > 0.5),
          down: !!(s.dpadDown || s.down || ay > 0.55),
          up: !!(s.dpadUp || s.up || ay < -0.6),
          a: !!(s.a || s.confirm || (s.buttons && s.buttons[0])),
          b: !!(s.b || (s.buttons && s.buttons[1])),
          x: !!(s.xBtn || s.x === true || (s.buttons && s.buttons[2])),
          lb: !!(s.lb || (s.buttons && s.buttons[4])),
          start: !!(s.start || (s.buttons && s.buttons[9]))
        };
      }
    }
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      const pads = navigator.getGamepads();
      if (pads) {
        for (let i = 0; i < pads.length; i += 1) {
          const p = pads[i];
          if (!p || !p.connected) continue;
          const ax = p.axes && p.axes[0] ? p.axes[0] : 0;
          const ay = p.axes && p.axes[1] ? p.axes[1] : 0;
          const b = (idx) => !!(p.buttons && p.buttons[idx] && p.buttons[idx].pressed);
          return {
            left: b(14) || ax < -0.5,
            right: b(15) || ax > 0.5,
            down: b(13) || ay > 0.55,
            up: b(12) || ay < -0.6,
            a: b(0),
            b: b(1),
            x: b(2),
            lb: b(4),
            start: b(9)
          };
        }
      }
    }
    return null;
  }

  function drawCandyCell(ctx, x, y, size, typeIdx, alpha) {
    const sh = SHAPES[typeIdx];
    const pad = Math.max(1, size * 0.06);
    const s = size - pad * 2;
    const rad = Math.max(3, s * 0.22);

    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.fillStyle = sh.color;
    ctx.beginPath();
    rr(ctx, x + pad, y + pad, s, s, rad);
    ctx.fill();

    // Inner bevel shine
    ctx.fillStyle = sh.light;
    ctx.globalAlpha = (alpha !== undefined ? alpha : 1) * 0.55;
    ctx.beginPath();
    rr(ctx, x + pad + 2, y + pad + 2, s - 4, Math.max(3, s * 0.28), rad * 0.6);
    ctx.fill();

    // Bottom dark bevel
    ctx.globalAlpha = (alpha !== undefined ? alpha : 1) * 0.45;
    ctx.fillStyle = sh.dark;
    ctx.beginPath();
    rr(ctx, x + pad + 2, y + pad + s - Math.max(3, s * 0.2), s - 4, Math.max(2, s * 0.16), rad * 0.4);
    ctx.fill();

    // Crisp rim
    ctx.globalAlpha = (alpha !== undefined ? alpha : 1) * 0.9;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    rr(ctx, x + pad + 0.5, y + pad + 0.5, s - 1, s - 1, rad);
    ctx.stroke();

    ctx.restore();
  }

  window.Games.blockStack = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = (storage && storage.getSection && storage.getSection('blockStack')) || {};

      const state = {
        mode: saved.mode === 'chill' ? 'chill' : 'classic',
        bestScore: Number(saved.bestScore) || 0,
        bestLines: Number(saved.bestLines) || 0,
        grid: createGrid(),
        bag: [],
        queue: [],
        current: null, // { type, x, y, cells, size }
        holdType: -1,
        canHold: true,
        score: 0,
        lines: 0,
        level: 1,
        combo: 0,
        phase: 'menu', // 'menu' | 'playing' | 'paused' | 'gameover'
        dropAccum: 0,
        lockTimer: 0,
        lockResets: 0,
        clearingRows: [],
        clearTimer: 0,
        bumpY: 0,
        particles: [],
        popups: [],
        stars: [],
        keys: { left: false, right: false, down: false },
        dasTimer: 0,
        dasDir: 0,
        arrTimer: 0,
        gpPrev: { a: false, b: false, x: false, lb: false, up: false, start: false },
        touchStart: null,
        board: { x: 0, y: 0, cell: 24, w: 240, h: 480 },
        width: 800,
        height: 600,
        dpr: 1,
        time: 0,
        lastTs: 0,
        rafId: null,
        destroyed: false
      };

      for (let i = 0; i < 24; i += 1) {
        state.stars.push({
          x: Math.random(),
          y: Math.random(),
          r: 1 + Math.random() * 2,
          phase: Math.random() * Math.PI * 2
        });
      }

      const stage = document.createElement('div');
      stage.className = 'game-stage';
      stage.style.background = 'linear-gradient(160deg, #090d24 0%, #1e1b4b 55%, #311b4e 100%)';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-cyan">🔷 <span data-role="score">0</span></div>
          <div class="hud-pill hud-gold">🏆 Best: <span data-role="best">${state.bestScore}</span></div>
          <div class="hud-pill hud-pink">📏 <span data-role="lines">0</span></div>
        </div>
        <button type="button" class="hud-action-btn" data-role="pause-btn">⏸</button>
      `;
      stage.appendChild(hud);

      // Tactile bottom controls bar (big thumbs-friendly pads for iPad/Fire HD 8)
      const controls = document.createElement('div');
      controls.style.cssText =
        'position:absolute;left:8px;right:8px;bottom:max(8px,env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:nowrap;z-index:6;pointer-events:none;';
      controls.innerHTML = `
        <button type="button" class="touch-pad-btn" data-btn="left" style="min-width:56px;min-height:54px;padding:4px 8px;border-radius:16px;">◀</button>
        <button type="button" class="touch-pad-btn" data-btn="right" style="min-width:56px;min-height:54px;padding:4px 8px;border-radius:16px;">▶</button>
        <button type="button" class="touch-pad-btn" data-btn="down" style="min-width:56px;min-height:54px;padding:4px 8px;border-radius:16px;">▼<span>SOFT</span></button>
        <button type="button" class="touch-pad-btn accent-cyan" data-btn="hold" style="min-width:56px;min-height:54px;padding:4px 8px;border-radius:16px;">⇄<span>HOLD</span></button>
        <button type="button" class="touch-pad-btn accent" data-btn="rotate" style="min-width:58px;min-height:54px;padding:4px 8px;border-radius:16px;">↻<span>TURN</span></button>
        <button type="button" class="touch-pad-btn accent-green" data-btn="drop" style="min-width:58px;min-height:54px;padding:4px 8px;border-radius:16px;">⤓<span>DROP</span></button>
      `;
      stage.appendChild(controls);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const ctx = canvas.getContext('2d');
      const scoreEl = hud.querySelector('[data-role="score"]');
      const bestEl = hud.querySelector('[data-role="best"]');
      const linesEl = hud.querySelector('[data-role="lines"]');
      const pauseBtn = hud.querySelector('[data-role="pause-btn"]');

      function persistStats() {
        if (storage && typeof storage.updateSection === 'function') {
          storage.updateSection('blockStack', {
            bestScore: state.bestScore,
            bestLines: state.bestLines,
            mode: state.mode
          });
        }
        if (typeof onStatsChange === 'function') onStatsChange();
      }

      function refreshHud() {
        scoreEl.textContent = String(state.score);
        bestEl.textContent = String(state.bestScore);
        linesEl.textContent = String(state.lines);
        pauseBtn.textContent = state.phase === 'paused' ? '▶' : '⏸';
      }

      function refillQueue() {
        while (state.queue.length < 5) {
          if (!state.bag.length) state.bag = makeBag();
          state.queue.push(state.bag.pop());
        }
      }

      function collides(cells, ox, oy) {
        for (let i = 0; i < cells.length; i += 1) {
          const x = ox + cells[i][0];
          const y = oy + cells[i][1];
          if (x < 0 || x >= COLS || y >= ROWS) return true;
          if (y >= 0 && state.grid[y][x] !== -1) return true;
        }
        return false;
      }

      function spawnPiece(forcedType) {
        refillQueue();
        const type = forcedType !== undefined ? forcedType : state.queue.shift();
        const sh = SHAPES[type];
        const x = Math.floor((COLS - sh.size) / 2);
        const y = type === 0 ? -1 : 0;
        state.current = {
          type,
          x,
          y,
          size: sh.size,
          cells: sh.cells.map((c) => [c[0], c[1]])
        };
        state.lockTimer = 0;
        state.lockResets = 0;
        if (collides(state.current.cells, x, y)) {
          showGameOver();
        }
      }

      function gravityInterval() {
        if (state.mode === 'chill') {
          return Math.max(0.28, 1.05 - (state.level - 1) * 0.06);
        }
        return Math.max(0.09, 0.78 - (state.level - 1) * 0.068);
      }

      function getGhostY() {
        if (!state.current) return 0;
        let gy = state.current.y;
        while (!collides(state.current.cells, state.current.x, gy + 1)) {
          gy += 1;
        }
        return gy;
      }

      function spawnParticles(bx, by, color, count) {
        for (let i = 0; i < count; i += 1) {
          if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
          const ang = Math.random() * Math.PI * 2;
          const spd = 40 + Math.random() * 140;
          state.particles.push({
            x: bx,
            y: by,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 40,
            r: 2.5 + Math.random() * 3.5,
            color,
            life: 0,
            maxLife: 0.42 + Math.random() * 0.25
          });
        }
      }

      function spawnPopup(text, color) {
        state.popups.push({
          text,
          color: color || '#fde047',
          life: 0,
          maxLife: 0.95
        });
      }

      function movePiece(dx, dy, silent) {
        if (!state.current || state.phase !== 'playing' || state.clearingRows.length) return false;
        const nx = state.current.x + dx;
        const ny = state.current.y + dy;
        if (!collides(state.current.cells, nx, ny)) {
          state.current.x = nx;
          state.current.y = ny;
          if (dx !== 0 && state.lockTimer > 0 && state.lockResets < MAX_LOCK_RESETS) {
            state.lockTimer = 0;
            state.lockResets += 1;
          }
          if (!silent && dx !== 0 && audio) audio.playClick();
          return true;
        }
        return false;
      }

      function tryRotate() {
        if (!state.current || state.phase !== 'playing' || state.clearingRows.length) return;
        if (state.current.type === 1) return; // Cube doesn't need rotation
        const rot = rotateCells(state.current.cells, state.current.size);
        for (let i = 0; i < KICKS.length; i += 1) {
          const [kx, ky] = KICKS[i];
          if (!collides(rot, state.current.x + kx, state.current.y + ky)) {
            state.current.cells = rot;
            state.current.x += kx;
            state.current.y += ky;
            if (state.lockTimer > 0 && state.lockResets < MAX_LOCK_RESETS) {
              state.lockTimer = 0;
              state.lockResets += 1;
            }
            if (audio) audio.playBubble();
            return;
          }
        }
      }

      function holdCurrent() {
        if (!state.current || !state.canHold || state.phase !== 'playing' || state.clearingRows.length) return;
        const prev = state.holdType;
        state.holdType = state.current.type;
        state.canHold = false;
        if (audio) audio.playSwoop();
        if (prev === -1) spawnPiece();
        else spawnPiece(prev);
      }

      function hardDrop() {
        if (!state.current || state.phase !== 'playing' || state.clearingRows.length) return;
        const gy = getGhostY();
        const dist = gy - state.current.y;
        state.current.y = gy;
        state.score += dist * 2;
        state.bumpY = 5;
        // Drop trail sparkles
        const b = state.board;
        const sh = SHAPES[state.current.type];
        state.current.cells.forEach(([cx, cy]) => {
          spawnParticles(b.x + (state.current.x + cx + 0.5) * b.cell, b.y + (gy + cy + 0.5) * b.cell, sh.light, 2);
        });
        if (audio) audio.playBounce();
        lockPiece();
      }

      function lockPiece() {
        if (!state.current) return;
        const p = state.current;
        for (let i = 0; i < p.cells.length; i += 1) {
          const x = p.x + p.cells[i][0];
          const y = p.y + p.cells[i][1];
          if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
            state.grid[y][x] = p.type;
          }
        }
        state.current = null;
        state.canHold = true;
        state.lockTimer = 0;

        // Check completed lines
        const fullRows = [];
        for (let r = 0; r < ROWS; r += 1) {
          if (state.grid[r].every((v) => v !== -1)) fullRows.push(r);
        }
        if (fullRows.length > 0) {
          state.clearingRows = fullRows;
          state.clearTimer = 0.22;
          const b = state.board;
          fullRows.forEach((r) => {
            for (let c = 0; c < COLS; c += 2) {
              const col = SHAPES[state.grid[r][c] % SHAPES.length].light;
              spawnParticles(b.x + (c + 0.5) * b.cell, b.y + (r + 0.5) * b.cell, col, 2);
            }
          });
          if (fullRows.length >= 4 && audio && audio.playWin) audio.playWin();
          else if (audio && audio.playSparkle) audio.playSparkle();
        } else {
          state.combo = 0;
          spawnPiece();
        }

        if (state.score > state.bestScore) state.bestScore = state.score;
        refreshHud();
      }

      function finishClearRows() {
        const count = state.clearingRows.length;
        const rowSet = new Set(state.clearingRows);
        const kept = state.grid.filter((_, idx) => !rowSet.has(idx));
        while (kept.length < ROWS) kept.unshift(new Array(COLS).fill(-1));
        state.grid = kept;
        state.clearingRows = [];

        state.combo += 1;
        state.lines += count;
        state.level = Math.floor(state.lines / 10) + 1;
        const basePts = [0, 100, 300, 500, 800][Math.min(4, count)];
        const mult = state.mode === 'chill' ? 1 : state.level;
        const comboBonus = state.combo > 1 ? 50 * (state.combo - 1) : 0;
        state.score += basePts * mult + comboBonus;

        const labels = ['', 'SINGLE!', 'DOUBLE!', 'TRIPLE!', 'QUAD!'];
        const label = state.combo > 1 ? `${labels[count]} x${state.combo}` : labels[count];
        spawnPopup(label, count >= 4 ? '#22d3ee' : '#fde047');

        if (state.score > state.bestScore) state.bestScore = state.score;
        if (state.lines > state.bestLines) state.bestLines = state.lines;
        persistStats();
        refreshHud();
        spawnPiece();
      }

      function startGame(newMode) {
        if (newMode) state.mode = newMode;
        state.grid = createGrid();
        state.bag = [];
        state.queue = [];
        state.holdType = -1;
        state.canHold = true;
        state.score = 0;
        state.lines = 0;
        state.level = 1;
        state.combo = 0;
        state.dropAccum = 0;
        state.lockTimer = 0;
        state.clearingRows = [];
        state.particles = [];
        state.popups = [];
        state.phase = 'playing';
        overlay.classList.add('hidden');
        overlay.innerHTML = '';
        spawnPiece();
        persistStats();
        refreshHud();
      }

      function showMenu() {
        state.phase = 'menu';
        overlay.innerHTML = `
          <div class="overlay-card">
            <div class="overlay-emoji">🟪🟦🟨</div>
            <h2 class="overlay-title">Block Stack</h2>
            <p class="overlay-sub">Stack glowing candy blocks & clear lines for big combos!</p>
            <div class="mode-pills">
              <button type="button" class="mode-pill${state.mode === 'chill' ? ' active' : ''}" data-mode="chill">🐢 Chill (Ages 6–7)</button>
              <button type="button" class="mode-pill${state.mode === 'classic' ? ' active' : ''}" data-mode="classic">⚡ Classic</button>
            </div>
            <div class="overlay-stats">
              <span>🏆 Best: <strong>${state.bestScore}</strong></span>
              <span>📏 Lines: <strong>${state.bestLines}</strong></span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="start-btn">Play Now!</button>
            </div>
          </div>
        `;
        overlay.classList.remove('hidden');
        overlay.querySelectorAll('[data-mode]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (audio) { audio.unlock(); audio.playClick(); }
            state.mode = btn.dataset.mode;
            overlay.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
          });
        });
        const startBtn = overlay.querySelector('[data-role="start-btn"]');
        if (startBtn) {
          startBtn.addEventListener('click', () => {
            if (audio) { audio.unlock(); audio.playClick(); }
            startGame(state.mode);
          });
        }
      }

      function togglePause() {
        if (state.phase === 'playing') {
          state.phase = 'paused';
          overlay.innerHTML = `
            <div class="overlay-card">
              <div class="overlay-emoji">⏸️</div>
              <h2 class="overlay-title">Paused</h2>
              <div class="overlay-actions">
                <button type="button" class="big-play-btn" data-role="resume">Resume</button>
                <button type="button" class="secondary-btn" data-role="restart">Restart</button>
              </div>
            </div>
          `;
          overlay.classList.remove('hidden');
          overlay.querySelector('[data-role="resume"]').addEventListener('click', () => { if (audio) audio.playClick(); togglePause(); });
          overlay.querySelector('[data-role="restart"]').addEventListener('click', () => { if (audio) audio.playClick(); startGame(state.mode); });
        } else if (state.phase === 'paused') {
          state.phase = 'playing';
          overlay.classList.add('hidden');
        }
        refreshHud();
      }

      function showGameOver() {
        state.phase = 'gameover';
        if (state.score > state.bestScore) state.bestScore = state.score;
        if (state.lines > state.bestLines) state.bestLines = state.lines;
        persistStats();
        refreshHud();
        if (audio && audio.playBonk) audio.playBonk();
        overlay.innerHTML = `
          <div class="overlay-card">
            <div class="overlay-emoji">✨</div>
            <h2 class="overlay-title">Stack Complete!</h2>
            <p class="overlay-sub">Mode: <strong>${state.mode === 'chill' ? 'Chill' : 'Classic'}</strong> • Level ${state.level}</p>
            <div class="overlay-stats">
              <span>🔷 Score: <strong>${state.score}</strong></span>
              <span>🏆 Best: <strong>${state.bestScore}</strong></span>
              <span>📏 Lines: <strong>${state.lines}</strong></span>
            </div>
            <div class="mode-pills">
              <button type="button" class="mode-pill${state.mode === 'chill' ? ' active' : ''}" data-mode="chill">🐢 Chill</button>
              <button type="button" class="mode-pill${state.mode === 'classic' ? ' active' : ''}" data-mode="classic">⚡ Classic</button>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="again">Play Again!</button>
            </div>
          </div>
        `;
        overlay.classList.remove('hidden');
        overlay.querySelectorAll('[data-mode]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (audio) audio.playClick();
            state.mode = btn.dataset.mode;
            overlay.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
          });
        });
        overlay.querySelector('[data-role="again"]').addEventListener('click', () => {
          if (audio) { audio.unlock(); audio.playClick(); }
          startGame(state.mode);
        });
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        const w = Math.max(300, Math.floor(rect.width));
        const h = Math.max(320, Math.floor(rect.height));
        state.width = w;
        state.height = h;
        state.dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(w * state.dpr);
        canvas.height = Math.floor(h * state.dpr);
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

        const topPad = 56;
        const botPad = 74;
        const sideReserve = w >= 520 ? 180 : 112;
        const cellByH = Math.floor((h - topPad - botPad) / ROWS);
        const cellByW = Math.floor((w - sideReserve) / COLS);
        const cell = Math.max(12, Math.min(34, cellByH, cellByW));
        const bw = cell * COLS;
        const bh = cell * ROWS;
        state.board = {
          cell,
          w: bw,
          h: bh,
          x: Math.floor((w - bw) * 0.5),
          y: Math.floor(topPad + (h - topPad - botPad - bh) * 0.5)
        };
      }

      // Wire on-screen tactile touch buttons
      const buttonHandlers = [];
      controls.querySelectorAll('[data-btn]').forEach((btn) => {
        const id = btn.dataset.btn;
        const onDown = (e) => {
          e.preventDefault();
          if (audio) audio.unlock();
          btn.classList.add('pressed');
          if (id === 'left') { state.keys.left = true; movePiece(-1, 0); state.dasTimer = 0; state.dasDir = -1; }
          else if (id === 'right') { state.keys.right = true; movePiece(1, 0); state.dasTimer = 0; state.dasDir = 1; }
          else if (id === 'down') state.keys.down = true;
          else if (id === 'rotate') tryRotate();
          else if (id === 'drop') hardDrop();
          else if (id === 'hold') holdCurrent();
        };
        const onUp = () => {
          btn.classList.remove('pressed');
          if (id === 'left') { state.keys.left = false; if (state.dasDir === -1) state.dasDir = 0; }
          else if (id === 'right') { state.keys.right = false; if (state.dasDir === 1) state.dasDir = 0; }
          else if (id === 'down') state.keys.down = false;
        };
        btn.addEventListener('pointerdown', onDown, { passive: false });
        btn.addEventListener('pointerup', onUp);
        btn.addEventListener('pointercancel', onUp);
        btn.addEventListener('pointerleave', onUp);
        buttonHandlers.push({ btn, onDown, onUp });
      });

      // Swipe gestures on the canvas
      function onPointerDown(e) {
        if (state.phase !== 'playing') return;
        if (audio) audio.unlock();
        state.touchStart = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
      }
      function onPointerMove(e) {
        if (!state.touchStart || state.phase !== 'playing') return;
        const dx = e.clientX - state.touchStart.x;
        const dy = e.clientY - state.touchStart.y;
        const thresh = Math.max(20, state.board.cell * 0.9);
        if (Math.abs(dx) >= thresh) {
          const step = dx > 0 ? 1 : -1;
          movePiece(step, 0);
          state.touchStart.x = e.clientX;
          state.touchStart.moved = true;
        } else if (dy >= thresh * 1.1) {
          movePiece(0, 1, true);
          state.score += 1;
          state.touchStart.y = e.clientY;
          state.touchStart.moved = true;
        }
      }
      function onPointerUp(e) {
        if (!state.touchStart) return;
        const dtMs = performance.now() - state.touchStart.t;
        const dy = e.clientY - state.touchStart.y;
        if (!state.touchStart.moved && dtMs < 240 && Math.abs(dy) < 18) {
          tryRotate();
        }
        state.touchStart = null;
      }

      function onKeyDown(e) {
        if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'].includes(e.code)) {
          e.preventDefault();
        }
        if (e.code === 'KeyP') {
          if (state.phase === 'playing' || state.phase === 'paused') togglePause();
          return;
        }
        if (state.phase !== 'playing') {
          if ((e.code === 'Space' || e.code === 'Enter') && (state.phase === 'menu' || state.phase === 'gameover')) {
            if (audio) audio.unlock();
            startGame(state.mode);
          }
          return;
        }
        if (e.repeat && (e.code === 'ArrowUp' || e.code === 'Space' || e.code === 'KeyW' || e.code === 'Enter' || e.code === 'KeyC')) {
          return;
        }
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          if (!state.keys.left) {
            state.keys.left = true;
            movePiece(-1, 0);
            state.dasDir = -1;
            state.dasTimer = 0;
          }
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          if (!state.keys.right) {
            state.keys.right = true;
            movePiece(1, 0);
            state.dasDir = 1;
            state.dasTimer = 0;
          }
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          state.keys.down = true;
        } else if (e.code === 'ArrowUp' || e.code === 'Space') {
          if (audio) audio.unlock();
          tryRotate();
        } else if (e.code === 'KeyW' || e.code === 'Enter') {
          if (audio) audio.unlock();
          hardDrop();
        } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') {
          holdCurrent();
        }
      }

      function onKeyUp(e) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          state.keys.left = false;
          if (state.dasDir === -1) state.dasDir = state.keys.right ? 1 : 0;
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          state.keys.right = false;
          if (state.dasDir === 1) state.dasDir = state.keys.left ? -1 : 0;
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          state.keys.down = false;
        }
      }

      pauseBtn.addEventListener('click', () => {
        if (audio) { audio.unlock(); audio.playClick(); }
        togglePause();
      });

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);

      function update(dt) {
        state.time += dt;
        state.bumpY *= Math.pow(0.001, dt);

        // Gamepad polling
        const gp = readGamepadInput();
        let gpDir = 0;
        let gpDown = false;
        if (gp) {
          if (gp.start && !state.gpPrev.start) {
            if (state.phase === 'menu' || state.phase === 'gameover') startGame(state.mode);
            else togglePause();
          }
          if (state.phase === 'playing') {
            if (gp.left) gpDir = -1;
            else if (gp.right) gpDir = 1;
            gpDown = gp.down;
            if (gp.a && !state.gpPrev.a) tryRotate();
            if ((gp.b && !state.gpPrev.b) || (gp.up && !state.gpPrev.up)) hardDrop();
            if ((gp.x && !state.gpPrev.x) || (gp.lb && !state.gpPrev.lb)) holdCurrent();
          } else if (gp.a && !state.gpPrev.a && (state.phase === 'menu' || state.phase === 'gameover')) {
            startGame(state.mode);
          }
          state.gpPrev = { a: gp.a, b: gp.b, x: gp.x, lb: gp.lb, up: gp.up, start: gp.start };
        }

        if (state.phase === 'playing') {
          if (state.clearingRows.length > 0) {
            state.clearTimer -= dt;
            if (state.clearTimer <= 0) finishClearRows();
          } else if (state.current) {
            // Horizontal auto-repeat (DAS/ARR)
            const activeDir = state.dasDir !== 0 ? state.dasDir : gpDir;
            if (activeDir !== 0) {
              state.dasTimer += dt;
              if (state.dasTimer > 0.16) {
                state.arrTimer += dt;
                if (state.arrTimer >= 0.055) {
                  state.arrTimer = 0;
                  movePiece(activeDir, 0);
                }
              }
            } else {
              state.dasTimer = 0;
              state.arrTimer = 0;
            }

            // Gravity & soft drop
            const soft = state.keys.down || gpDown;
            const interval = soft ? Math.min(0.05, gravityInterval()) : gravityInterval();
            state.dropAccum += dt;
            if (state.dropAccum >= interval) {
              state.dropAccum = 0;
              if (movePiece(0, 1, true)) {
                if (soft) {
                  state.score += 1;
                  refreshHud();
                }
                state.lockTimer = 0;
              }
            }

            // Forgiving lock delay when resting on stack/floor
            if (collides(state.current.cells, state.current.x, state.current.y + 1)) {
              state.lockTimer += dt;
              if (state.lockTimer >= LOCK_DELAY) {
                lockPiece();
              }
            } else {
              state.lockTimer = 0;
            }
          }
        }

        // Particles & popups
        for (let i = state.particles.length - 1; i >= 0; i -= 1) {
          const pt = state.particles[i];
          pt.life += dt;
          if (pt.life >= pt.maxLife) {
            state.particles.splice(i, 1);
            continue;
          }
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += 320 * dt;
        }
        for (let i = state.popups.length - 1; i >= 0; i -= 1) {
          state.popups[i].life += dt;
          if (state.popups[i].life >= state.popups[i].maxLife) state.popups.splice(i, 1);
        }
      }

      function drawMiniPiece(cx, cy, typeIdx, cellSize) {
        if (typeIdx < 0) return;
        const sh = SHAPES[typeIdx];
        let minX = 9, maxX = 0, minY = 9, maxY = 0;
        sh.cells.forEach(([x, y]) => {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        });
        const pw = (maxX - minX + 1) * cellSize;
        const ph = (maxY - minY + 1) * cellSize;
        const ox = cx - pw * 0.5 - minX * cellSize;
        const oy = cy - ph * 0.5 - minY * cellSize;
        sh.cells.forEach(([x, y]) => {
          drawCandyCell(ctx, ox + x * cellSize, oy + y * cellSize, cellSize, typeIdx, 1);
        });
      }

      function render() {
        const w = state.width;
        const h = state.height;
        const b = state.board;

        // Midnight neon-candy backdrop
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#090d24');
        bg.addColorStop(0.5, '#1e1b4b');
        bg.addColorStop(1, '#3b0764');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Soft twinkling background gems
        for (let i = 0; i < state.stars.length; i += 1) {
          const st = state.stars[i];
          const a = 0.15 + 0.35 * (0.5 + 0.5 * Math.sin(state.time * 1.4 + st.phase));
          ctx.fillStyle = `rgba(196, 181, 253, ${a})`;
          ctx.beginPath();
          ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        ctx.translate(0, state.bumpY);

        // Board outer neon glow frame
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = state.mode === 'chill' ? '#4ade80' : '#38bdf8';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        rr(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 12);
        ctx.fill();
        ctx.stroke();

        // Subtle grid lines
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
        ctx.lineWidth = 1;
        for (let c = 1; c < COLS; c += 1) {
          ctx.beginPath();
          ctx.moveTo(b.x + c * b.cell, b.y);
          ctx.lineTo(b.x + c * b.cell, b.y + b.h);
          ctx.stroke();
        }
        for (let r = 1; r < ROWS; r += 1) {
          ctx.beginPath();
          ctx.moveTo(b.x, b.y + r * b.cell);
          ctx.lineTo(b.x + b.w, b.y + r * b.cell);
          ctx.stroke();
        }

        // Settled cells
        const clearSet = new Set(state.clearingRows);
        for (let r = 0; r < ROWS; r += 1) {
          const isClearing = clearSet.has(r);
          for (let c = 0; c < COLS; c += 1) {
            const val = state.grid[r][c];
            if (val === -1) continue;
            drawCandyCell(ctx, b.x + c * b.cell, b.y + r * b.cell, b.cell, val, isClearing ? 0.35 : 1);
          }
          if (isClearing) {
            ctx.fillStyle = `rgba(254, 240, 138, ${0.45 + 0.45 * Math.sin(state.time * 40)})`;
            ctx.fillRect(b.x, b.y + r * b.cell, b.w, b.cell);
          }
        }

        // Ghost landing outline + active piece
        if (state.current && !state.clearingRows.length) {
          const p = state.current;
          const gy = getGhostY();
          const sh = SHAPES[p.type];
          for (let i = 0; i < p.cells.length; i += 1) {
            const gx = p.x + p.cells[i][0];
            const py = gy + p.cells[i][1];
            if (py < 0) continue;
            ctx.save();
            ctx.strokeStyle = sh.color;
            ctx.globalAlpha = 0.55;
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            rr(ctx, b.x + gx * b.cell + 2, b.y + py * b.cell + 2, b.cell - 4, b.cell - 4, 4);
            ctx.stroke();
            ctx.restore();
          }

          for (let i = 0; i < p.cells.length; i += 1) {
            const px = p.x + p.cells[i][0];
            const py = p.y + p.cells[i][1];
            if (py < 0) continue;
            drawCandyCell(ctx, b.x + px * b.cell, b.y + py * b.cell, b.cell, p.type, 1);
          }
        }

        // Floating line-clear banner
        for (let i = 0; i < state.popups.length; i += 1) {
          const pp = state.popups[i];
          const t = pp.life / pp.maxLife;
          ctx.save();
          ctx.globalAlpha = 1 - t;
          ctx.font = '900 22px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 4;
          const py = b.y + b.h * 0.42 - t * 38;
          ctx.strokeText(pp.text, b.x + b.w * 0.5, py);
          ctx.fillStyle = pp.color;
          ctx.fillText(pp.text, b.x + b.w * 0.5, py);
          ctx.restore();
        }

        ctx.restore();

        // Hold box (left) & Next 3 box (right)
        const sideW = Math.min(84, Math.max(48, b.x - 16));
        const mini = Math.max(9, Math.min(16, sideW * 0.2));
        if (sideW >= 46) {
          // Hold panel
          const hx = b.x - sideW - 10;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.strokeStyle = state.canHold ? 'rgba(196, 181, 253, 0.65)' : 'rgba(148, 163, 184, 0.35)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          rr(ctx, hx, b.y, sideW, sideW + 14, 14);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#e9d5ff';
          ctx.font = '900 10px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('HOLD', hx + sideW * 0.5, b.y + 16);
          if (state.holdType >= 0) {
            ctx.save();
            if (!state.canHold) ctx.globalAlpha = 0.45;
            drawMiniPiece(hx + sideW * 0.5, b.y + sideW * 0.5 + 10, state.holdType, mini);
            ctx.restore();
          }

          // Level & mode badge under Hold
          if (sideW >= 62) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            rr(ctx, hx, b.y + sideW + 26, sideW, 56, 14);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.font = '900 10px system-ui, sans-serif';
            ctx.fillText('LEVEL', hx + sideW * 0.5, b.y + sideW + 44);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 18px system-ui, sans-serif';
            ctx.fillText(String(state.level), hx + sideW * 0.5, b.y + sideW + 68);
          }

          // Next 3 panel
          const nx = b.x + b.w + 10;
          const nh = Math.min(b.h, sideW * 2.5 + 24);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          rr(ctx, nx, b.y, sideW, nh, 14);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#bae6fd';
          ctx.font = '900 10px system-ui, sans-serif';
          ctx.fillText('NEXT', nx + sideW * 0.5, b.y + 16);
          const slotH = (nh - 26) / 3;
          for (let i = 0; i < 3 && i < state.queue.length; i += 1) {
            drawMiniPiece(nx + sideW * 0.5, b.y + 24 + slotH * (i + 0.5), state.queue[i], mini);
          }
        }

        // Particles
        for (let i = 0; i < state.particles.length; i += 1) {
          const pt = state.particles[i];
          const a = 1 - pt.life / pt.maxLife;
          ctx.save();
          ctx.globalAlpha = a;
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r * a + 1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      function loop(ts) {
        if (state.destroyed) return;
        const dt = state.lastTs ? Math.min(0.05, Math.max(0.001, (ts - state.lastTs) / 1000)) : 0.016;
        state.lastTs = ts;
        update(dt);
        render();
        state.rafId = window.requestAnimationFrame(loop);
      }

      resize();
      refreshHud();
      showMenu();
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          if (state.rafId) window.cancelAnimationFrame(state.rafId);
          buttonHandlers.forEach(({ btn, onDown, onUp }) => {
            btn.removeEventListener('pointerdown', onDown);
            btn.removeEventListener('pointerup', onUp);
            btn.removeEventListener('pointercancel', onUp);
            btn.removeEventListener('pointerleave', onUp);
          });
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          container.innerHTML = '';
        }
      };
    }
  };
})();
