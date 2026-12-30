(function () {
  'use strict';

  window.Games = window.Games || {};

  const MAX_PARTICLES = 60;
  const CAPACITY = 4;
  const TOTAL_LEVELS = 30;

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

  // 10 high-contrast shimmering potion colors
  const COLORS = [
    { name: 'Ruby', main: '#f43f5e', light: '#fda4af', dark: '#be123c' },
    { name: 'Sun', main: '#facc15', light: '#fef08a', dark: '#ca8a04' },
    { name: 'Sky', main: '#38bdf8', light: '#bae6fd', dark: '#0369a1' },
    { name: 'Leaf', main: '#4ade80', light: '#bbf7d0', dark: '#15803d' },
    { name: 'Plum', main: '#a855f7', light: '#e9d5ff', dark: '#6b21a8' },
    { name: 'Amber', main: '#fb923c', light: '#fed7aa', dark: '#c2410c' },
    { name: 'Rose', main: '#ec4899', light: '#fbcfe8', dark: '#9d174d' },
    { name: 'Mint', main: '#2dd4bf', light: '#99f6e4', dark: '#0f766e' },
    { name: 'Cobalt', main: '#6366f1', light: '#c7d2fe', dark: '#3730a3' },
    { name: 'Lime', main: '#a3e635', light: '#ecfccb', dark: '#4d7c0f' }
  ];

  // Deterministic seeded PRNG (mulberry32)
  function createRng(seed) {
    let t = seed >>> 0;
    return function () {
      t += 0x6d2b79f5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function topRunLength(flask) {
    if (!flask.length) return 0;
    const c = flask[flask.length - 1];
    let len = 1;
    for (let i = flask.length - 2; i >= 0; i -= 1) {
      if (flask[i] === c) len += 1;
      else break;
    }
    return len;
  }

  function isFlaskComplete(flask) {
    if (flask.length !== CAPACITY) return false;
    const c = flask[0];
    for (let i = 1; i < CAPACITY; i += 1) {
      if (flask[i] !== c) return false;
    }
    return true;
  }

  function countValidMoves(flasks) {
    let count = 0;
    for (let i = 0; i < flasks.length; i += 1) {
      const a = flasks[i];
      if (!a.length || isFlaskComplete(a)) continue;
      const c = a[a.length - 1];
      const run = topRunLength(a);
      for (let j = 0; j < flasks.length; j += 1) {
        if (i === j) continue;
        const b = flasks[j];
        if (b.length >= CAPACITY) continue;
        if (b.length === 0) {
          // Skip useless move of a whole mono-color flask into an empty flask
          if (run < a.length) count += 1;
        } else if (b[b.length - 1] === c) {
          count += 1;
        }
      }
    }
    return count;
  }

  function cloneFlasks(flasks) {
    return flasks.map((f) => f.slice());
  }

  function levelColorCount(levelNum) {
    if (levelNum <= 3) return 3;
    if (levelNum <= 7) return 4;
    if (levelNum <= 12) return 5;
    if (levelNum <= 18) return 6;
    if (levelNum <= 24) return 7;
    return 8;
  }

  // Deterministic guaranteed-solvable level generator via invertible reverse-pour scrambling.
  // Invariant: pulling k units of top color c from `src` onto `dst` is strictly invertible by a
  // legal forward pour `dst -> src` whenever (k < topRun(src)) OR (k === src.length).
  function generateLevel(levelNum) {
    const numColors = levelColorCount(levelNum);
    const scrambleSteps = 22 + levelNum * 6 + numColors * 4;
    const baseSeed = levelNum * 9719 + 31337;

    for (let attempt = 0; attempt < 25; attempt += 1) {
      const rng = createRng(baseSeed + attempt * 7919);
      const flasks = [];
      for (let c = 0; c < numColors; c += 1) {
        flasks.push([c, c, c, c]);
      }
      // 2 empty helper flasks
      flasks.push([], []);

      let prevSrc = -1;
      let prevDst = -1;
      for (let step = 0; step < scrambleSteps; step += 1) {
        const candidates = [];
        for (let src = 0; src < flasks.length; src += 1) {
          const sf = flasks[src];
          if (sf.length === 0) continue;
          const run = topRunLength(sf);
          const color = sf[sf.length - 1];
          // Choose legal reverse chunk size k: 1..run-1, OR full flask if mono-color
          const kChoices = [];
          for (let k = 1; k < run; k += 1) kChoices.push(k);
          if (run === sf.length) kChoices.push(run);
          if (kChoices.length === 0) continue;

          for (let dst = 0; dst < flasks.length; dst += 1) {
            if (dst === src) continue;
            if (src === prevDst && dst === prevSrc) continue;
            const df = flasks[dst];
            const room = CAPACITY - df.length;
            if (room <= 0) continue;
            // Prefer mixing onto different colors or empty flasks
            const sameTop = df.length > 0 && df[df.length - 1] === color;
            const validKs = kChoices.filter((k) => k <= room);
            if (!validKs.length) continue;
            const k = validKs[Math.floor(rng() * validKs.length)];
            // Weight mixing moves higher so puzzles look fun & scrambled
            const weight = df.length > 0 && !sameTop ? 5 : df.length === 0 ? 3 : 1;
            for (let w = 0; w < weight; w += 1) {
              candidates.push({ src, dst, k });
            }
          }
        }
        if (!candidates.length) break;
        const pick = candidates[Math.floor(rng() * candidates.length)];
        const moved = flasks[pick.src].splice(flasks[pick.src].length - pick.k, pick.k);
        for (let m = 0; m < moved.length; m += 1) {
          flasks[pick.dst].push(moved[m]);
        }
        prevSrc = pick.src;
        prevDst = pick.dst;
      }

      // Gently re-settle so non-empty flasks pack first and empty flasks end up neatly at right
      // (while preserving every color layer order inside every flask).
      const nonEmpty = flasks.filter((f) => f.length > 0);
      const empties = flasks.filter((f) => f.length === 0);
      const ordered = nonEmpty.concat(empties);

      // Ensure puzzle isn't trivially solved: zero completed flasks, >=2 valid moves, >=2 empties or room
      const solvedCount = ordered.filter((f) => isFlaskComplete(f)).length;
      if (solvedCount === 0 && countValidMoves(ordered) >= 2) {
        return {
          level: levelNum,
          numColors,
          flasks: ordered,
          parMoves: Math.max(numColors * 2 + 4, numColors * 3 + Math.floor(levelNum / 4))
        };
      }
    }

    // Ultra-safe deterministic fallback (simple reversible cyclic shuffle)
    const fallback = [];
    for (let c = 0; c < numColors; c += 1) {
      fallback.push([c, (c + 1) % numColors, (c + 2) % numColors, (c + 3) % numColors]);
    }
    fallback.push([], []);
    return { level: levelNum, numColors, flasks: fallback, parMoves: numColors * 4 };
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
        return {
          left: !!(s.dpadLeft || s.left || ax < -0.55),
          right: !!(s.dpadRight || s.right || ax > 0.55),
          a: !!(s.a || s.confirm || (s.buttons && s.buttons[0])),
          x: !!(s.xBtn || s.x === true || (s.buttons && s.buttons[2])),
          b: !!(s.b || (s.buttons && s.buttons[1])),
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
          const b = (idx) => !!(p.buttons && p.buttons[idx] && p.buttons[idx].pressed);
          return {
            left: b(14) || ax < -0.55,
            right: b(15) || ax > 0.55,
            a: b(0),
            x: b(2),
            b: b(1),
            start: b(9)
          };
        }
      }
    }
    return null;
  }

  window.Games.waterSort = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = (storage && storage.getSection && storage.getSection('waterSort')) || {};
      const completedSet = new Set(Array.isArray(saved.completedLevels) ? saved.completedLevels : []);

      const state = {
        levelNum: 1,
        numColors: 3,
        parMoves: 10,
        flasks: [],
        initialFlasks: [],
        undoStack: [],
        extraUsed: false,
        moves: 0,
        selected: -1,
        cursor: 0,
        useCursor: false,
        shakeIdx: -1,
        shakeTimer: 0,
        corkAnims: {}, // flaskIdx -> 0..1 bounce progress
        pourAnim: null, // { from, to, color, count, t, dur, poured }
        particles: [],
        fireflies: [],
        rects: [], // laid out flask hitboxes
        bestStars: Number(saved.bestStars) || completedSet.size * 3,
        won: false,
        gpPrev: { left: false, right: false, a: false, x: false, b: false },
        width: 800,
        height: 600,
        dpr: 1,
        time: 0,
        lastTs: 0,
        rafId: null,
        destroyed: false
      };

      // Pick first uncompleted level (or level 1)
      for (let lv = 1; lv <= TOTAL_LEVELS; lv += 1) {
        if (!completedSet.has(lv)) {
          state.levelNum = lv;
          break;
        }
      }

      // Cozy floating firefly lights
      for (let i = 0; i < 16; i += 1) {
        state.fireflies.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.5 + Math.random() * 2.5,
          phase: Math.random() * Math.PI * 2,
          spd: 0.4 + Math.random() * 0.6
        });
      }

      const stage = document.createElement('div');
      stage.className = 'game-stage';
      stage.style.background = 'linear-gradient(180deg, #1e1b4b 0%, #3b0764 60%, #1e293b 100%)';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-violet">🧪 Level <span data-role="level">1</span>/30</div>
          <div class="hud-pill hud-gold">✨ Moves: <span data-role="moves">0</span></div>
          <div class="hud-pill hud-green">🏁 <span data-role="cleared">${completedSet.size}</span>/30</div>
        </div>
        <button type="button" class="hud-action-btn" data-role="levels-btn">📋 Levels</button>
      `;
      stage.appendChild(hud);

      // Clean tactile bottom controls bar
      const bottomBar = document.createElement('div');
      bottomBar.style.cssText =
        'position:absolute;left:0;right:0;bottom:max(10px,env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:center;gap:10px;padding:0 12px;z-index:6;pointer-events:none;flex-wrap:wrap;';
      bottomBar.innerHTML = `
        <button type="button" class="hud-action-btn" data-role="undo-btn">↩ Undo</button>
        <button type="button" class="hud-action-btn" data-role="extra-btn">🧪 +1 Flask</button>
        <button type="button" class="hud-action-btn" data-role="restart-btn">↺ Restart</button>
      `;
      stage.appendChild(bottomBar);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay hidden';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const ctx = canvas.getContext('2d');
      const levelEl = hud.querySelector('[data-role="level"]');
      const movesEl = hud.querySelector('[data-role="moves"]');
      const clearedEl = hud.querySelector('[data-role="cleared"]');
      const levelsBtn = hud.querySelector('[data-role="levels-btn"]');
      const undoBtn = bottomBar.querySelector('[data-role="undo-btn"]');
      const extraBtn = bottomBar.querySelector('[data-role="extra-btn"]');
      const restartBtn = bottomBar.querySelector('[data-role="restart-btn"]');

      function persistStats() {
        if (storage && typeof storage.updateSection === 'function') {
          storage.updateSection('waterSort', {
            completedLevels: Array.from(completedSet).sort((a, b) => a - b),
            bestStars: state.bestStars
          });
        }
        if (typeof onStatsChange === 'function') onStatsChange();
      }

      function refreshHud() {
        levelEl.textContent = String(state.levelNum);
        movesEl.textContent = String(state.moves);
        clearedEl.textContent = String(completedSet.size);
        undoBtn.style.opacity = state.undoStack.length > 0 && !state.pourAnim ? '1' : '0.45';
        extraBtn.style.opacity = state.extraUsed ? '0.45' : '1';
        extraBtn.disabled = state.extraUsed;
      }

      function layoutFlasks() {
        const w = state.width;
        const h = state.height;
        const n = state.flasks.length;
        const twoRows = n > 6 || (w < 640 && n > 5);
        const topRowCount = twoRows ? Math.ceil(n / 2) : n;
        const botRowCount = twoRows ? n - topRowCount : 0;

        const playTop = 66;
        const playBot = h - 72;
        const playH = Math.max(180, playBot - playTop);
        const maxCols = Math.max(topRowCount, botRowCount, 1);

        const gapX = Math.max(12, Math.min(28, w * 0.025));
        const maxFlaskWByWidth = (w - 48 - gapX * (maxCols - 1)) / maxCols;
        const rowH = twoRows ? (playH - 34) / 2 : playH - 20;
        const maxFlaskH = Math.min(185, rowH - 22);
        const fw = Math.max(40, Math.min(72, maxFlaskWByWidth, maxFlaskH * 0.42));
        const fh = Math.min(maxFlaskH, fw * 2.55);

        state.rects = [];
        for (let i = 0; i < n; i += 1) {
          const isBot = twoRows && i >= topRowCount;
          const rowCount = isBot ? botRowCount : topRowCount;
          const col = isBot ? i - topRowCount : i;
          const totalW = rowCount * fw + (rowCount - 1) * gapX;
          const startX = (w - totalW) * 0.5;
          const shelfY = twoRows
            ? isBot
              ? playTop + playH * 0.5 + rowH * 0.5 + 8
              : playTop + rowH * 0.5 + (rowH - 12) * 0.5
            : playTop + playH * 0.5 + fh * 0.46;
          state.rects.push({
            x: startX + col * (fw + gapX),
            y: shelfY - fh,
            w: fw,
            h: fh,
            cx: startX + col * (fw + gapX) + fw * 0.5,
            shelfY
          });
        }
      }

      function spawnBurst(x, y, color, count) {
        for (let i = 0; i < count; i += 1) {
          if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
          const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
          const spd = 65 + Math.random() * 145;
          state.particles.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 60,
            r: 3 + Math.random() * 4,
            color,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.35
          });
        }
      }

      function loadLevel(lv) {
        state.levelNum = Math.max(1, Math.min(TOTAL_LEVELS, lv));
        const gen = generateLevel(state.levelNum);
        state.numColors = gen.numColors;
        state.parMoves = gen.parMoves;
        state.flasks = cloneFlasks(gen.flasks);
        state.initialFlasks = cloneFlasks(gen.flasks);
        state.undoStack = [];
        state.extraUsed = false;
        state.moves = 0;
        state.selected = -1;
        state.cursor = 0;
        state.pourAnim = null;
        state.corkAnims = {};
        state.won = false;
        overlay.classList.add('hidden');
        overlay.innerHTML = '';
        layoutFlasks();
        refreshHud();
      }

      function checkWin() {
        const allGood = state.flasks.every((f) => f.length === 0 || isFlaskComplete(f));
        if (!allGood || state.won) return;
        state.won = true;
        const stars = state.extraUsed ? 1 : state.moves <= state.parMoves ? 3 : 2;
        const alreadyDone = completedSet.has(state.levelNum);
        completedSet.add(state.levelNum);
        if (!alreadyDone) state.bestStars += stars;
        persistStats();
        refreshHud();

        // Celebratory sparkle bursts across flasks
        for (let i = 0; i < Math.min(5, state.rects.length); i += 1) {
          const r = state.rects[i];
          spawnBurst(r.cx, r.y + r.h * 0.3, COLORS[i % COLORS.length].light, 10);
        }
        if (audio && audio.playWin) audio.playWin();

        const starStr = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
        const hasNext = state.levelNum < TOTAL_LEVELS;
        overlay.innerHTML = `
          <div class="overlay-card unicorn-card">
            <div class="overlay-emoji">🧪✨</div>
            <h2 class="overlay-title">Level ${state.levelNum} Clear!</h2>
            <p class="overlay-sub" style="font-size:1.35rem;margin-bottom:8px;">${starStr}</p>
            <div class="overlay-stats">
              <span>✨ Moves: <strong>${state.moves}</strong></span>
              <span>🎯 Par: <strong>${state.parMoves}</strong></span>
              <span>🏁 Cleared: <strong>${completedSet.size}/30</strong></span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="secondary-btn" data-role="replay">Replay</button>
              ${hasNext ? '<button type="button" class="big-play-btn" data-role="next">Next Level →</button>' : '<button type="button" class="big-play-btn" data-role="levels">All 30 Clear!</button>'}
            </div>
          </div>
        `;
        overlay.classList.remove('hidden');
        const repBtn = overlay.querySelector('[data-role="replay"]');
        const nextBtn = overlay.querySelector('[data-role="next"]');
        const lvBtn = overlay.querySelector('[data-role="levels"]');
        if (repBtn) repBtn.addEventListener('click', () => { if (audio) { audio.unlock(); audio.playClick(); } loadLevel(state.levelNum); });
        if (nextBtn) nextBtn.addEventListener('click', () => { if (audio) { audio.unlock(); audio.playClick(); } loadLevel(state.levelNum + 1); });
        if (lvBtn) lvBtn.addEventListener('click', () => { if (audio) { audio.unlock(); audio.playClick(); } showLevelsOverlay(); });
      }

      function showLevelsOverlay() {
        const btns = [];
        for (let lv = 1; lv <= TOTAL_LEVELS; lv += 1) {
          const done = completedSet.has(lv);
          const cur = lv === state.levelNum;
          btns.push(
            `<button type="button" class="level-btn${done ? ' done' : ''}" data-lv="${lv}" style="${cur ? 'border-color:#fde047;box-shadow:0 0 0 2px rgba(250,204,21,0.4);' : ''}">
              <span>${lv}</span>
              <span class="level-stars">${done ? '✅' : `${levelColorCount(lv)}🧪`}</span>
            </button>`
          );
        }
        overlay.innerHTML = `
          <div class="overlay-card wide">
            <div class="overlay-emoji">🧪</div>
            <h2 class="overlay-title">Potion Sort — 30 Levels</h2>
            <p class="overlay-sub">Every level is guaranteed solvable! ${completedSet.size} / 30 cleared.</p>
            <div class="level-grid">${btns.join('')}</div>
            <div class="overlay-actions">
              <button type="button" class="secondary-btn" data-role="close-lv">Close</button>
            </div>
          </div>
        `;
        overlay.classList.remove('hidden');
        overlay.querySelectorAll('[data-lv]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (audio) {
              audio.unlock();
              audio.playClick();
            }
            loadLevel(Number(btn.dataset.lv));
          });
        });
        const closeBtn = overlay.querySelector('[data-role="close-lv"]');
        if (closeBtn) {
          closeBtn.addEventListener('click', () => {
            if (audio) audio.playClick();
            overlay.classList.add('hidden');
          });
        }
      }

      function performUndo() {
        if (state.pourAnim || state.won || !state.undoStack.length) {
          if (audio) audio.playClick();
          return;
        }
        state.flasks = state.undoStack.pop();
        state.moves = Math.max(0, state.moves - 1);
        state.selected = -1;
        state.corkAnims = {};
        if (audio) audio.playClick();
        refreshHud();
      }

      function addExtraFlask() {
        if (state.extraUsed || state.pourAnim || state.won) return;
        state.extraUsed = true;
        state.flasks.push([]);
        state.selected = -1;
        layoutFlasks();
        if (audio && audio.playSparkle) audio.playSparkle();
        const r = state.rects[state.rects.length - 1];
        if (r) spawnBurst(r.cx, r.y + r.h * 0.4, '#e0f2fe', 12);
        refreshHud();
      }

      function trySelectOrPour(idx) {
        if (state.pourAnim || state.won || idx < 0 || idx >= state.flasks.length) return;
        if (state.selected === -1) {
          if (!state.flasks[idx].length || isFlaskComplete(state.flasks[idx])) {
            state.shakeIdx = idx;
            state.shakeTimer = 0.25;
            if (audio) audio.playClick();
            return;
          }
          state.selected = idx;
          if (audio) audio.playBubble();
          return;
        }
        if (state.selected === idx) {
          state.selected = -1;
          if (audio) audio.playClick();
          return;
        }
        const from = state.selected;
        const to = idx;
        const sf = state.flasks[from];
        const df = state.flasks[to];
        const color = sf[sf.length - 1];
        const canPour = df.length < CAPACITY && (df.length === 0 || df[df.length - 1] === color);
        if (!canPour) {
          // Friendly switch selection if tapping a different non-empty valid source
          if (df.length > 0 && !isFlaskComplete(df)) {
            state.selected = to;
            if (audio) audio.playBubble();
          } else {
            state.shakeIdx = to;
            state.shakeTimer = 0.28;
            if (audio && audio.playBonk) audio.playBonk();
          }
          return;
        }
        const run = topRunLength(sf);
        const count = Math.min(run, CAPACITY - df.length);
        state.undoStack.push(cloneFlasks(state.flasks));
        state.moves += 1;
        state.selected = -1;
        state.pourAnim = {
          from,
          to,
          color,
          count,
          t: 0,
          dur: 0.44,
          poured: false
        };
        if (audio && audio.playSwoop) audio.playSwoop();
        refreshHud();
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        state.width = Math.max(300, Math.floor(rect.width));
        state.height = Math.max(260, Math.floor(rect.height));
        state.dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(state.width * state.dpr);
        canvas.height = Math.floor(state.height * state.dpr);
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        layoutFlasks();
      }

      function onPointerDown(e) {
        if (!overlay.classList.contains('hidden')) return;
        if (audio) audio.unlock();
        const rect = canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        state.useCursor = false;
        for (let i = 0; i < state.rects.length; i += 1) {
          const r = state.rects[i];
          if (px >= r.x - 10 && px <= r.x + r.w + 10 && py >= r.y - 26 && py <= r.y + r.h + 16) {
            state.cursor = i;
            trySelectOrPour(i);
            return;
          }
        }
        state.selected = -1;
      }

      function onKeyDown(e) {
        if (!overlay.classList.contains('hidden')) {
          if (e.code === 'Escape') overlay.classList.add('hidden');
          return;
        }
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          state.useCursor = true;
          state.cursor = (state.cursor - 1 + state.flasks.length) % state.flasks.length;
          if (audio) audio.playClick();
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          state.useCursor = true;
          state.cursor = (state.cursor + 1) % state.flasks.length;
          if (audio) audio.playClick();
        } else if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          if (audio) audio.unlock();
          state.useCursor = true;
          trySelectOrPour(state.cursor);
        } else if (e.code === 'KeyU' || e.code === 'KeyZ') {
          performUndo();
        } else if (e.code === 'KeyR') {
          loadLevel(state.levelNum);
        }
      }

      levelsBtn.addEventListener('click', () => {
        if (audio) {
          audio.unlock();
          audio.playClick();
        }
        if (overlay.classList.contains('hidden')) showLevelsOverlay();
        else overlay.classList.add('hidden');
      });
      undoBtn.addEventListener('click', () => { if (audio) audio.unlock(); performUndo(); });
      extraBtn.addEventListener('click', () => { if (audio) audio.unlock(); addExtraFlask(); });
      restartBtn.addEventListener('click', () => {
        if (audio) { audio.unlock(); audio.playClick(); }
        loadLevel(state.levelNum);
      });

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('resize', resize);

      function update(dt) {
        state.time += dt;

        // Gamepad edge polling
        const gp = readGamepadInput();
        if (gp && overlay.classList.contains('hidden')) {
          if (gp.left && !state.gpPrev.left) {
            state.useCursor = true;
            state.cursor = (state.cursor - 1 + state.flasks.length) % state.flasks.length;
            if (audio) audio.playClick();
          }
          if (gp.right && !state.gpPrev.right) {
            state.useCursor = true;
            state.cursor = (state.cursor + 1) % state.flasks.length;
            if (audio) audio.playClick();
          }
          if (gp.a && !state.gpPrev.a) {
            state.useCursor = true;
            trySelectOrPour(state.cursor);
          }
          if (gp.x && !state.gpPrev.x) performUndo();
          if (gp.b && !state.gpPrev.b) state.selected = -1;
          state.gpPrev = gp;
        }

        if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);

        // Animate pour sequence
        if (state.pourAnim) {
          const pa = state.pourAnim;
          pa.t += dt;
          const p = Math.min(1, pa.t / pa.dur);
          if (p >= 0.48 && !pa.poured) {
            pa.poured = true;
            const sf = state.flasks[pa.from];
            const df = state.flasks[pa.to];
            for (let i = 0; i < pa.count; i += 1) {
              df.push(sf.pop());
            }
            if (audio) audio.playSplash();
            if (isFlaskComplete(df)) {
              state.corkAnims[pa.to] = 0.01;
              const r = state.rects[pa.to];
              if (r) spawnBurst(r.cx, r.y + 8, COLORS[pa.color].light, 16);
              if (audio && audio.playSparkle) audio.playSparkle();
            }
          }
          if (p >= 1) {
            state.pourAnim = null;
            refreshHud();
            checkWin();
          }
        }

        // Cork pop animations
        Object.keys(state.corkAnims).forEach((k) => {
          if (state.corkAnims[k] < 1) {
            state.corkAnims[k] = Math.min(1, state.corkAnims[k] + dt * 3.5);
          }
        });

        // Particles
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
      }

      function drawFlask(idx, x, y, w, h, angle, overrideLayers, isSelected, isCursor) {
        const layers = overrideLayers || state.flasks[idx] || [];
        const neckW = w * 0.56;
        const neckH = h * 0.16;
        const radius = w * 0.44;
        const bodyTop = -h * 0.5 + neckH;
        const bodyBot = h * 0.5;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);

        // Selection or cursor aura
        if (isSelected || isCursor) {
          ctx.save();
          ctx.shadowColor = isSelected ? '#fde047' : '#38bdf8';
          ctx.shadowBlur = 18;
          ctx.strokeStyle = isSelected ? '#fde047' : 'rgba(125, 211, 252, 0.9)';
          ctx.lineWidth = isSelected ? 4.5 : 3;
          ctx.beginPath();
          rr(ctx, -w * 0.55, -h * 0.54, w * 1.1, h * 1.08, [12, 12, radius, radius]);
          ctx.stroke();
          ctx.restore();
        }

        // Flask path helper (rounded bottom test-tube potion bottle)
        function traceBottle(pad) {
          const pw = w * 0.5 - pad;
          const nw = neckW * 0.5 - pad * 0.5;
          const bt = bodyTop;
          const bb = bodyBot - pad;
          const cr = Math.max(8, radius - pad);
          ctx.beginPath();
          ctx.moveTo(-nw, -h * 0.5);
          ctx.lineTo(-nw, bt);
          ctx.quadraticCurveTo(-pw, bt + 6, -pw, bt + 18);
          ctx.lineTo(-pw, bb - cr);
          ctx.arc(0, bb - cr, pw, Math.PI, 0, true);
          ctx.lineTo(pw, bt + 18);
          ctx.quadraticCurveTo(pw, bt + 6, nw, bt);
          ctx.lineTo(nw, -h * 0.5);
          ctx.closePath();
        }

        // Glass interior tint
        traceBottle(0);
        ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
        ctx.fill();

        // Clip liquid layers cleanly inside bottle
        ctx.save();
        traceBottle(4);
        ctx.clip();

        const liquidAreaBot = bodyBot - 5;
        const liquidAreaTop = bodyTop + 16;
        const layerH = (liquidAreaBot - liquidAreaTop) / CAPACITY;

        for (let i = 0; i < layers.length; i += 1) {
          const col = COLORS[layers[i] % COLORS.length];
          const lyBot = liquidAreaBot - i * layerH;
          const lyTop = lyBot - layerH;
          const lg = ctx.createLinearGradient(-w * 0.5, lyTop, w * 0.5, lyTop);
          lg.addColorStop(0, col.dark);
          lg.addColorStop(0.35, col.main);
          lg.addColorStop(0.75, col.light);
          lg.addColorStop(1, col.dark);
          ctx.fillStyle = lg;
          ctx.fillRect(-w * 0.55, lyTop, w * 1.1, layerH + 2);

          // Tiny shimmer bubble inside potion layer
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.beginPath();
          ctx.arc(-w * 0.18 + ((i * 7) % 10), lyTop + layerH * 0.52, 2.5, 0, Math.PI * 2);
          ctx.fill();

          // Meniscus highlight on topmost liquid surface
          if (i === layers.length - 1) {
            ctx.fillStyle = col.light;
            ctx.globalAlpha = 0.72;
            ctx.beginPath();
            ctx.ellipse(0, lyTop + 2, w * 0.42, 4.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
        ctx.restore();

        // Glass outline
        traceBottle(0);
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.85)';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Glossy vertical glass reflection
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-w * 0.3, bodyTop + 26);
        ctx.lineTo(-w * 0.3, bodyBot - radius * 0.9);
        ctx.stroke();

        // Flared glass lip rim
        ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
        ctx.beginPath();
        rr(ctx, -neckW * 0.62, -h * 0.5 - 4, neckW * 1.24, 9, 4.5);
        ctx.fill();

        // Popped wooden cork seal when flask is complete!
        if (isFlaskComplete(layers)) {
          const prog = state.corkAnims[idx] !== undefined ? state.corkAnims[idx] : 1;
          const dropY = -h * 0.5 - 24 * (1 - Math.sin(prog * Math.PI * 0.5));
          ctx.fillStyle = '#d97706';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2;
          ctx.beginPath();
          rr(ctx, -neckW * 0.48, dropY - 12, neckW * 0.96, 18, [5, 5, 2, 2]);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fde68a';
          ctx.font = 'bold 12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('✨', 0, dropY - 18);
        }

        ctx.restore();
      }

      function render() {
        const w = state.width;
        const h = state.height;

        // Cozy twilight apothecary wall
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#1e1b4b');
        bg.addColorStop(0.55, '#3b0764');
        bg.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Soft glowing fireflies
        for (let i = 0; i < state.fireflies.length; i += 1) {
          const ff = state.fireflies[i];
          const a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(state.time * ff.spd * 2 + ff.phase));
          ctx.fillStyle = `rgba(254, 240, 138, ${a})`;
          ctx.beginPath();
          ctx.arc(ff.x * w, ff.y * h + Math.sin(state.time + ff.phase) * 6, ff.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw wooden shelves under each unique shelfY
        const shelves = [];
        for (let i = 0; i < state.rects.length; i += 1) {
          const sy = Math.round(state.rects[i].shelfY);
          if (!shelves.includes(sy)) shelves.push(sy);
        }
        shelves.forEach((sy) => {
          const shelfW = Math.min(w - 28, 860);
          const sx = (w - shelfW) * 0.5;
          const sg = ctx.createLinearGradient(0, sy, 0, sy + 16);
          sg.addColorStop(0, '#b45309');
          sg.addColorStop(0.45, '#92400e');
          sg.addColorStop(1, '#451a03');
          ctx.fillStyle = sg;
          ctx.beginPath();
          rr(ctx, sx, sy + 2, shelfW, 14, 6);
          ctx.fill();
          ctx.fillStyle = 'rgba(254, 243, 199, 0.2)';
          ctx.fillRect(sx + 8, sy + 3, shelfW - 16, 2.5);
        });

        // Draw stationary flasks (skip pouring source flask until stream pass)
        const pa = state.pourAnim;
        for (let i = 0; i < state.rects.length; i += 1) {
          if (pa && pa.from === i) continue;
          const r = state.rects[i];
          const selLift = state.selected === i ? -18 : 0;
          const shakeX = state.shakeIdx === i && state.shakeTimer > 0 ? Math.sin(state.time * 55) * 6 : 0;
          drawFlask(
            i,
            r.cx + shakeX,
            r.y + r.h * 0.5 + selLift,
            r.w,
            r.h,
            0,
            null,
            state.selected === i,
            state.useCursor && state.cursor === i
          );
        }

        // Draw animated pouring flask & silky liquid arc
        if (pa) {
          const fr = state.rects[pa.from];
          const tr = state.rects[pa.to];
          const p = Math.min(1, pa.t / pa.dur);
          const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

          const dir = fr.cx <= tr.cx ? 1 : -1;
          const hoverX = tr.cx - dir * (tr.w * 0.85);
          const hoverY = tr.y - 18;
          let fx = fr.cx;
          let fy = fr.y + fr.h * 0.5;
          let ang = 0;

          if (p < 0.3) {
            const k = ease(p / 0.3);
            fx = fr.cx + (hoverX - fr.cx) * k;
            fy = fr.y + fr.h * 0.5 + (hoverY - (fr.y + fr.h * 0.5)) * k;
            ang = dir * 0.35 * k;
          } else if (p < 0.72) {
            const k = ease((p - 0.3) / 0.42);
            fx = hoverX;
            fy = hoverY;
            ang = dir * (0.35 + 0.72 * Math.sin(k * Math.PI));
            // Glowing pouring stream
            const col = COLORS[pa.color % COLORS.length];
            ctx.save();
            ctx.strokeStyle = col.main;
            ctx.lineWidth = Math.max(6, tr.w * 0.14);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(fx + dir * fr.h * 0.44 * Math.sin(Math.abs(ang)), fy - fr.h * 0.18);
            ctx.quadraticCurveTo(tr.cx, fy + 16, tr.cx, tr.y + tr.h * 0.65);
            ctx.stroke();
            ctx.strokeStyle = col.light;
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.restore();
          } else {
            const k = ease((p - 0.72) / 0.28);
            fx = hoverX + (fr.cx - hoverX) * k;
            fy = hoverY + (fr.y + fr.h * 0.5 - hoverY) * k;
            ang = dir * 0.35 * (1 - k);
          }

          drawFlask(pa.from, fx, fy, fr.w, fr.h, ang, null, false, false);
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
      loadLevel(state.levelNum);
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          if (state.rafId) window.cancelAnimationFrame(state.rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('resize', resize);
          container.innerHTML = '';
        }
      };
    }
  };
})();
