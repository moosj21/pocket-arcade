(function () {
  'use strict';

  window.Games = window.Games || {};

  const ROUND_SECONDS = 45;
  const FEVER_STREAK = 5;
  const MAX_PARTICLES = 60;

  const MODES = {
    chill: { id: 'chill', label: 'Chill', spawnMin: 0.72, spawnMax: 1.15, showMin: 1.35, showMax: 1.9, maxActive: 3, beeChance: 0.14, bunnyChance: 0.18 },
    normal: { id: 'normal', label: 'Normal', spawnMin: 0.48, spawnMax: 0.85, showMin: 0.95, showMax: 1.45, maxActive: 4, beeChance: 0.2, bunnyChance: 0.2 },
    turbo: { id: 'turbo', label: 'Turbo', spawnMin: 0.3, spawnMax: 0.56, showMin: 0.68, showMax: 1.05, maxActive: 5, beeChance: 0.24, bunnyChance: 0.24 }
  };

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function safeAudio(audio, fn) {
    if (audio && typeof audio[fn] === 'function') {
      try { audio[fn](); } catch (_) {}
    }
  }

  window.Games.critterBop = {
    mount(container, { storage, audio, onStatsChange }) {
      const fallbackSave = { bestScore: 0, bestCombo: 0, totalBops: 0 };
      const saved = (storage && typeof storage.getSection === 'function'
        ? storage.getSection('critterBop')
        : null) || fallbackSave;

      const state = {
        phase: 'menu', // 'menu' | 'playing' | 'gameover'
        mode: 'normal',
        score: 0,
        bestScore: Number(saved.bestScore) || 0,
        combo: 0,
        maxComboRound: 0,
        bestCombo: Number(saved.bestCombo) || 0,
        totalBops: Number(saved.totalBops) || 0,
        roundBops: 0,
        timeLeft: ROUND_SECONDS,
        spawnTimer: 0.4,
        feverTimer: 0,
        shake: 0,
        time: 0,
        cursor: 4, // center hole 0..8
        gpActive: false,
        gpMoveCd: 0,
        gpPrevA: false,
        width: 800,
        height: 520,
        dpr: 1,
        destroyed: false,
        rafId: 0,
        lastTs: 0,
        lastHudKey: ''
      };

      const holes = [];
      for (let i = 0; i < 9; i += 1) {
        holes.push({
          idx: i,
          cx: 0,
          cy: 0,
          rx: 56,
          ry: 24,
          critter: null, // { type: 'gopher'|'bunny'|'bee', state: 'up'|'hold'|'down'|'bonked', t: 0, hold: 1, pop: 0, squash: 0, blink: 0 }
          ripple: 0
        });
      }

      const particles = [];
      const popups = [];
      const mallet = {
        x: 400,
        y: 260,
        targetIdx: -1,
        swing: 0, // 0 idle, >0 animating
        visible: 0
      };

      const clouds = [
        { x: 0.14, y: 0.11, s: 1.0, sp: 0.011 },
        { x: 0.56, y: 0.08, s: 0.8, sp: 0.008 },
        { x: 0.86, y: 0.14, s: 1.15, sp: 0.013 }
      ];

      const flowers = [];
      for (let i = 0; i < 14; i += 1) {
        flowers.push({
          rx: (i * 0.073 + 0.04) % 0.96,
          ry: 0.34 + ((i * 37) % 60) * 0.01,
          color: i % 3 === 0 ? '#fef08a' : (i % 3 === 1 ? '#fbcfe8' : '#ffffff'),
          phase: i * 1.1
        });
      }

      // DOM
      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage';
      stage.style.background = '#38bdf8';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Critter Bop 3x3 garden game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-gold">⭐ <span data-role="score">0</span></div>
          <div class="hud-pill hud-cyan">⏱ <span data-role="time">${ROUND_SECONDS}</span>s</div>
          <div class="hud-pill hud-pink">🔥 <span data-role="combo">0</span>x</div>
        </div>
        <button type="button" class="hud-action-btn" data-role="mode-btn">⚙ Mode</button>
      `;
      stage.appendChild(hud);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const ctx = canvas.getContext('2d');
      const scoreEl = hud.querySelector('[data-role="score"]');
      const timeEl = hud.querySelector('[data-role="time"]');
      const comboEl = hud.querySelector('[data-role="combo"]');
      const modeBtn = hud.querySelector('[data-role="mode-btn"]');

      function saveStats() {
        const patch = {
          bestScore: state.bestScore,
          bestCombo: state.bestCombo,
          totalBops: state.totalBops
        };
        if (storage && typeof storage.updateSection === 'function') {
          storage.updateSection('critterBop', patch);
        }
        if (typeof onStatsChange === 'function') {
          try { onStatsChange(); } catch (_) {}
        }
      }

      function updateHud(force) {
        const t = Math.ceil(Math.max(0, state.timeLeft));
        const key = `${state.score}-${t}-${state.combo}`;
        if (!force && key === state.lastHudKey) return;
        state.lastHudKey = key;
        scoreEl.textContent = String(state.score);
        timeEl.textContent = String(t);
        comboEl.textContent = String(state.combo);
      }

      function layoutHoles() {
        const w = state.width;
        const h = state.height;
        const topSafe = Math.max(94, h * 0.27);
        const botSafe = Math.max(26, h * 0.06);
        const fieldH = Math.max(180, h - topSafe - botSafe);
        const fieldW = Math.min(w - 40, Math.max(280, fieldH * 1.48));
        const startX = (w - fieldW) * 0.5;
        const cellW = fieldW / 3;
        const cellH = fieldH / 3;
        const rx = clamp(cellW * 0.34, 34, 68);
        const ry = rx * 0.42;

        for (let r = 0; r < 3; r += 1) {
          for (let c = 0; c < 3; c += 1) {
            const idx = r * 3 + c;
            // Subtle perspective scale from back row to front row
            const pScale = 0.88 + r * 0.08;
            holes[idx].cx = startX + cellW * (c + 0.5);
            holes[idx].cy = topSafe + cellH * (r + 0.72);
            holes[idx].rx = rx * pScale;
            holes[idx].ry = ry * pScale;
          }
        }
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        state.width = Math.max(280, Math.floor(rect.width));
        state.height = Math.max(260, Math.floor(rect.height));
        state.dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.floor(state.width * state.dpr);
        canvas.height = Math.floor(state.height * state.dpr);
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        layoutHoles();
      }

      function spawnBurst(x, y, colors, count, speedMax) {
        for (let i = 0; i < count; i += 1) {
          if (particles.length >= MAX_PARTICLES) particles.shift();
          const a = Math.random() * Math.PI * 2;
          const sp = 55 + Math.random() * speedMax;
          particles.push({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 95,
            r: 3 + Math.random() * 5,
            life: 0.35 + Math.random() * 0.4,
            maxLife: 0.75,
            color: colors[i % colors.length]
          });
        }
      }

      function spawnPopup(x, y, text, color) {
        if (popups.length > 16) popups.shift();
        popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
      }

      function startGame() {
        safeAudio(audio, 'unlock');
        safeAudio(audio, 'playClick');
        state.phase = 'playing';
        state.score = 0;
        state.combo = 0;
        state.maxComboRound = 0;
        state.roundBops = 0;
        state.timeLeft = ROUND_SECONDS;
        state.spawnTimer = 0.25;
        state.feverTimer = 0;
        state.shake = 0;
        particles.length = 0;
        popups.length = 0;
        for (let i = 0; i < 9; i += 1) {
          holes[i].critter = null;
          holes[i].ripple = 0;
        }
        overlay.classList.add('hidden');
        overlay.innerHTML = '';
        updateHud(true);
      }

      function showMenu() {
        state.phase = 'menu';
        overlay.classList.remove('hidden');
        const modeBtns = Object.values(MODES).map((m) => `
          <button type="button" class="mode-pill ${state.mode === m.id ? 'active' : ''}" data-mode="${m.id}">${m.label}</button>
        `).join('');
        overlay.innerHTML = `
          <div class="overlay-card">
            <div class="overlay-emoji">🌻</div>
            <h2 class="overlay-title">Critter Bop</h2>
            <p class="overlay-sub">Bop Silly Gophers (+10) & Golden Bunnies (+30)! Watch out for Sleepy Bees (-10).</p>
            <div class="mode-pills">${modeBtns}</div>
            <div class="overlay-stats">
              <span>🏆 Best: ${state.bestScore}</span>
              <span>🔥 Best Combo: ${state.bestCombo}x</span>
              <span>🔨 Bops: ${state.totalBops}</span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="play">PLAY!</button>
            </div>
          </div>
        `;
        overlay.querySelectorAll('[data-mode]').forEach((btn) => {
          btn.addEventListener('click', () => {
            safeAudio(audio, 'unlock');
            safeAudio(audio, 'playClick');
            state.mode = btn.getAttribute('data-mode');
            showMenu();
          });
        });
        overlay.querySelector('[data-role="play"]').addEventListener('click', startGame);
      }

      function finishGame() {
        state.phase = 'gameover';
        if (state.score > state.bestScore) state.bestScore = state.score;
        if (state.maxComboRound > state.bestCombo) state.bestCombo = state.maxComboRound;
        saveStats();
        safeAudio(audio, 'playWin');
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card">
            <div class="overlay-emoji">🏆</div>
            <h2 class="overlay-title">Time's Up!</h2>
            <div class="overlay-stats">
              <span>⭐ Score: ${state.score}</span>
              <span>🏆 Best: ${state.bestScore}</span>
              <span>🔥 Max Combo: ${state.maxComboRound}x</span>
              <span>🔨 Bops: ${state.roundBops}</span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="retry">Play Again</button>
              <button type="button" class="secondary-btn" data-role="modes">Modes</button>
            </div>
          </div>
        `;
        overlay.querySelector('[data-role="retry"]').addEventListener('click', startGame);
        overlay.querySelector('[data-role="modes"]').addEventListener('click', () => {
          safeAudio(audio, 'playClick');
          showMenu();
        });
      }

      function spawnCritter() {
        const cfg = MODES[state.mode];
        let activeCount = 0;
        const free = [];
        for (let i = 0; i < 9; i += 1) {
          if (holes[i].critter) activeCount += 1;
          else free.push(i);
        }
        if (activeCount >= cfg.maxActive || free.length === 0) return;
        const idx = free[Math.floor(Math.random() * free.length)];
        const isFever = state.combo >= FEVER_STREAK;
        const r = Math.random();
        let type = 'gopher';
        if (r < (isFever ? cfg.bunnyChance + 0.14 : cfg.bunnyChance)) {
          type = 'bunny';
        } else if (r < cfg.bunnyChance + (isFever ? cfg.beeChance * 0.7 : cfg.beeChance)) {
          type = 'bee';
        }
        const holdBase = cfg.showMin + Math.random() * (cfg.showMax - cfg.showMin);
        const hold = type === 'bunny' ? holdBase * 0.74 : (type === 'bee' ? holdBase * 1.1 : holdBase);
        holes[idx].critter = {
          type,
          state: 'up',
          t: 0,
          hold,
          pop: 0,
          squash: 0,
          hat: type === 'gopher' && Math.random() < 0.5 ? 'sprout' : 'none',
          blink: 1 + Math.random() * 2
        };
      }

      function bopHole(idx) {
        if (state.phase !== 'playing') return;
        const hole = holes[idx];
        if (!hole) return;
        state.cursor = idx;
        mallet.x = hole.cx;
        mallet.y = hole.cy - hole.rx * 0.3;
        mallet.targetIdx = idx;
        mallet.swing = 1;
        mallet.visible = 0.36;
        hole.ripple = 1;

        const cr = hole.critter;
        if (!cr || cr.state === 'bonked' || (cr.state === 'down' && cr.pop < 0.25)) {
          safeAudio(audio, 'playClick');
          spawnBurst(hole.cx, hole.cy, ['#92400e', '#a3e635'], 4, 80);
          return;
        }

        cr.state = 'bonked';
        cr.t = 0;
        cr.squash = 1;

        if (cr.type === 'bee') {
          state.score = Math.max(0, state.score - 10);
          state.combo = 0;
          state.shake = 10;
          safeAudio(audio, 'playBonk');
          spawnPopup(hole.cx, hole.cy - hole.rx * 0.9, '-10 Zzz!', '#fb7185');
          spawnBurst(hole.cx, hole.cy - 20, ['#facc15', '#1f2937', '#fb7185'], 10, 140);
        } else {
          state.combo += 1;
          if (state.combo > state.maxComboRound) state.maxComboRound = state.combo;
          state.totalBops += 1;
          state.roundBops += 1;
          const mult = state.combo >= FEVER_STREAK ? 2 : 1;
          const base = cr.type === 'bunny' ? 30 : 10;
          const pts = base * mult;
          state.score += pts;
          if (state.combo === FEVER_STREAK) {
            state.feverTimer = 1.6;
            safeAudio(audio, 'playSparkle');
            spawnPopup(state.width * 0.5, state.height * 0.25, 'RAINBOW FEVER! 2x', '#fde047');
          } else if (cr.type === 'bunny') {
            safeAudio(audio, 'playSparkle');
            spawnBurst(hole.cx, hole.cy - 30, ['#fde047', '#fef9c3', '#f472b6', '#38bdf8'], 16, 200);
          } else {
            safeAudio(audio, 'playBounce');
            spawnBurst(hole.cx, hole.cy - 24, ['#fde047', '#4ade80', '#ffffff'], 9, 145);
          }
          spawnPopup(
            hole.cx,
            hole.cy - hole.rx * 0.95,
            mult > 1 ? `+${pts}!` : `+${pts}`,
            cr.type === 'bunny' ? '#fde047' : '#ffffff'
          );
        }
        updateHud(true);
      }

      function moveCursor(dc, dr) {
        let r = Math.floor(state.cursor / 3);
        let c = state.cursor % 3;
        r = (r + dr + 3) % 3;
        c = (c + dc + 3) % 3;
        state.cursor = r * 3 + c;
        state.gpActive = true;
      }

      function update(dt) {
        state.time += dt;
        if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 28);
        if (state.feverTimer > 0) state.feverTimer = Math.max(0, state.feverTimer - dt);

        // Clouds drift
        for (let i = 0; i < clouds.length; i += 1) {
          clouds[i].x += clouds[i].sp * dt;
          if (clouds[i].x > 1.18) clouds[i].x = -0.18;
        }

        if (mallet.swing > 0) mallet.swing = Math.max(0, mallet.swing - dt * 5.2);
        if (mallet.visible > 0) mallet.visible = Math.max(0, mallet.visible - dt);

        // Particles
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 380 * dt;
          p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
        }

        // Popups
        for (let i = popups.length - 1; i >= 0; i -= 1) {
          const pp = popups[i];
          pp.y -= 52 * dt;
          pp.life -= dt;
          if (pp.life <= 0) popups.splice(i, 1);
        }

        if (state.phase !== 'playing') return;

        // Gamepad cursor + bop
        const gp = (window.ArcadeGamepad && typeof window.ArcadeGamepad.isConnected === 'function' && window.ArcadeGamepad.isConnected())
          ? window.ArcadeGamepad.getState()
          : null;
        if (gp && gp.connected) {
          state.gpActive = true;
          state.gpMoveCd = Math.max(0, state.gpMoveCd - dt);
          if (state.gpMoveCd <= 0) {
            let dc = 0;
            let dr = 0;
            if (gp.left || gp.lx < -0.45) dc = -1;
            else if (gp.right || gp.lx > 0.45) dc = 1;
            if (gp.up || gp.ly < -0.45) dr = -1;
            else if (gp.down || gp.ly > 0.45) dr = 1;
            if (dc !== 0 || dr !== 0) {
              moveCursor(dc, dr);
              state.gpMoveCd = 0.16;
            }
          }
          const aDown = !!(gp.held && gp.held.a);
          if ((gp.justPressed && gp.justPressed.a) || (aDown && !state.gpPrevA)) {
            if (typeof window.ArcadeGamepad.consumePress === 'function') {
              window.ArcadeGamepad.consumePress('a');
            }
            bopHole(state.cursor);
          }
          state.gpPrevA = aDown;
        }

        // Timer
        state.timeLeft -= dt;
        if (state.timeLeft <= 0) {
          state.timeLeft = 0;
          updateHud(true);
          finishGame();
          return;
        }
        updateHud(false);

        // Spawn loop
        const cfg = MODES[state.mode];
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          spawnCritter();
          const speedBoost = state.timeLeft < 10 ? 0.78 : 1;
          state.spawnTimer = (cfg.spawnMin + Math.random() * (cfg.spawnMax - cfg.spawnMin)) * speedBoost;
        }

        // Update critters
        for (let i = 0; i < 9; i += 1) {
          const h = holes[i];
          if (h.ripple > 0) h.ripple = Math.max(0, h.ripple - dt * 3);
          const cr = h.critter;
          if (!cr) continue;
          cr.t += dt;
          cr.blink -= dt;
          if (cr.blink < -0.14) cr.blink = 1.6 + Math.random() * 2.2;

          if (cr.state === 'up') {
            cr.pop = Math.min(1, cr.pop + dt * 5.8);
            if (cr.pop >= 1) {
              cr.state = 'hold';
              cr.t = 0;
            }
          } else if (cr.state === 'hold') {
            if (cr.t >= cr.hold) {
              cr.state = 'down';
              cr.t = 0;
            }
          } else if (cr.state === 'down') {
            cr.pop = Math.max(0, cr.pop - dt * 4.5);
            if (cr.pop <= 0) {
              h.critter = null;
            }
          } else if (cr.state === 'bonked') {
            cr.squash = Math.max(0.35, 1 - cr.t * 2.4);
            if (cr.t > 0.24) {
              cr.pop = Math.max(0, cr.pop - dt * 5.2);
            }
            if (cr.t > 0.55 || cr.pop <= 0) {
              h.critter = null;
            }
          }
        }
      }

      function drawBackground() {
        const w = state.width;
        const h = state.height;
        const isFever = state.combo >= FEVER_STREAK && state.phase === 'playing';
        const horizon = h * 0.26;

        // Sky
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizon + 40);
        if (isFever) {
          skyGrad.addColorStop(0, '#c084fc');
          skyGrad.addColorStop(0.5, '#f472b6');
          skyGrad.addColorStop(1, '#fde68a');
        } else {
          skyGrad.addColorStop(0, '#38bdf8');
          skyGrad.addColorStop(1, '#bae6fd');
        }
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, horizon + 40);

        // Smiling sun
        const sunX = w * 0.88;
        const sunY = horizon * 0.45;
        ctx.save();
        ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
        ctx.beginPath();
        ctx.arc(sunX, sunY, 44 + Math.sin(state.time * 2.5) * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Clouds
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        for (let i = 0; i < clouds.length; i += 1) {
          const cl = clouds[i];
          const cx = cl.x * w;
          const cy = cl.y * h;
          const s = cl.s * 20;
          ctx.beginPath();
          ctx.arc(cx, cy, s, 0, Math.PI * 2);
          ctx.arc(cx + s * 0.9, cy - s * 0.2, s * 0.85, 0, Math.PI * 2);
          ctx.arc(cx - s * 0.9, cy + s * 0.1, s * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }

        // Back hill
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.moveTo(0, horizon + 20);
        ctx.quadraticCurveTo(w * 0.28, horizon - 28, w * 0.56, horizon + 12);
        ctx.quadraticCurveTo(w * 0.82, horizon + 42, w, horizon - 8);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        // Picket fence
        const fenceY = horizon - 8;
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(0, fenceY + 12, w, 5);
        ctx.fillRect(0, fenceY + 24, w, 5);
        for (let fx = 8; fx < w; fx += 34) {
          ctx.beginPath();
          ctx.moveTo(fx, fenceY + 36);
          ctx.lineTo(fx, fenceY + 8);
          ctx.lineTo(fx + 7, fenceY);
          ctx.lineTo(fx + 14, fenceY + 8);
          ctx.lineTo(fx + 14, fenceY + 36);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(180, 83, 9, 0.2)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Lush meadow lawn
        const grassGrad = ctx.createLinearGradient(0, horizon + 16, 0, h);
        grassGrad.addColorStop(0, '#4ade80');
        grassGrad.addColorStop(0.55, '#22c55e');
        grassGrad.addColorStop(1, '#15803d');
        ctx.fillStyle = grassGrad;
        ctx.fillRect(0, horizon + 24, w, h - horizon);

        // Decorative garden flowers
        for (let i = 0; i < flowers.length; i += 1) {
          const fl = flowers[i];
          const fx = fl.rx * w;
          const fy = fl.ry * h;
          const sway = Math.sin(state.time * 2.2 + fl.phase) * 2;
          ctx.fillStyle = fl.color;
          for (let p = 0; p < 5; p += 1) {
            const a = (p / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(fx + sway + Math.cos(a) * 4.5, fy + Math.sin(a) * 4.5, 3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(fx + sway, fy, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      function drawCritterShape(cr, rx, pop) {
        const s = rx / 52;
        const bob = Math.sin(state.time * 8) * 2 * s;
        const scaleY = cr.state === 'bonked' ? clamp(cr.squash, 0.4, 1) : 1;
        const scaleX = cr.state === 'bonked' ? 1.24 : 1;

        ctx.save();
        ctx.translate(0, (1 - pop) * rx * 1.45 + bob);
        ctx.scale(scaleX * s, scaleY * s);

        if (cr.type === 'gopher') {
          // Ears
          ctx.fillStyle = '#92400e';
          ctx.beginPath();
          ctx.arc(-24, -56, 12, 0, Math.PI * 2);
          ctx.arc(24, -56, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fdba74';
          ctx.beginPath();
          ctx.arc(-24, -56, 6.5, 0, Math.PI * 2);
          ctx.arc(24, -56, 6.5, 0, Math.PI * 2);
          ctx.fill();

          // Body
          const bg = ctx.createRadialGradient(-10, -44, 6, 0, -24, 46);
          bg.addColorStop(0, '#b45309');
          bg.addColorStop(1, '#78350f');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(-36, 18);
          ctx.lineTo(-34, -36);
          ctx.arc(0, -34, 34, Math.PI, 0);
          ctx.lineTo(36, 18);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 3;
          ctx.stroke();

          // Cream muzzle/belly
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          ctx.ellipse(0, -20, 20, 14, 0, 0, Math.PI * 2);
          ctx.fill();

          // Rosy cheeks
          ctx.fillStyle = 'rgba(251, 113, 133, 0.55)';
          ctx.beginPath();
          ctx.ellipse(-20, -28, 7, 4.5, 0, 0, Math.PI * 2);
          ctx.ellipse(20, -28, 7, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Cute sprout hat
          if (cr.hat === 'sprout') {
            ctx.strokeStyle = '#16a34a';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(0, -68);
            ctx.quadraticCurveTo(2, -82, 0, -86);
            ctx.stroke();
            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.ellipse(-9, -86, 10, 5, -0.4, 0, Math.PI * 2);
            ctx.ellipse(9, -86, 10, 5, 0.4, 0, Math.PI * 2);
            ctx.fill();
          }

          // Eyes
          if (cr.state === 'bonked') {
            ctx.strokeStyle = '#1e1b4b';
            ctx.lineWidth = 3.5;
            [-13, 13].forEach((ex) => {
              ctx.beginPath();
              ctx.moveTo(ex - 5, -43); ctx.lineTo(ex + 5, -33);
              ctx.moveTo(ex + 5, -43); ctx.lineTo(ex - 5, -33);
              ctx.stroke();
            });
          } else if (cr.blink < 0) {
            ctx.strokeStyle = '#1e1b4b';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(-18, -38); ctx.lineTo(-8, -38);
            ctx.moveTo(8, -38); ctx.lineTo(18, -38);
            ctx.stroke();
          } else {
            ctx.fillStyle = '#1e1b4b';
            ctx.beginPath();
            ctx.arc(-13, -38, 6, 0, Math.PI * 2);
            ctx.arc(13, -38, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-15, -40, 2.2, 0, Math.PI * 2);
            ctx.arc(11, -40, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }

          // Nose & buck teeth
          ctx.fillStyle = '#ec4899';
          ctx.beginPath();
          ctx.ellipse(0, -26, 7.5, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 1.8;
          ctx.fillRect(-7, -18, 7, 9);
          ctx.strokeRect(-7, -18, 7, 9);
          ctx.fillRect(0, -18, 7, 9);
          ctx.strokeRect(0, -18, 7, 9);
        } else if (cr.type === 'bunny') {
          // Golden sparkle halo
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, -40, 48 + Math.sin(state.time * 12) * 3, 0, Math.PI * 2);
          ctx.stroke();

          // Long ears
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#a16207';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(-16, -78, 10, 28, -0.18, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(16, -78, 10, 28, 0.18, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fbcfe8';
          ctx.beginPath();
          ctx.ellipse(-16, -76, 5, 18, -0.18, 0, Math.PI * 2);
          ctx.ellipse(16, -76, 5, 18, 0.18, 0, Math.PI * 2);
          ctx.fill();

          // Golden body
          const gg = ctx.createRadialGradient(-10, -44, 6, 0, -24, 46);
          gg.addColorStop(0, '#fef9c3');
          gg.addColorStop(0.6, '#facc15');
          gg.addColorStop(1, '#ca8a04');
          ctx.fillStyle = gg;
          ctx.beginPath();
          ctx.moveTo(-34, 18);
          ctx.lineTo(-32, -36);
          ctx.arc(0, -34, 32, Math.PI, 0);
          ctx.lineTo(34, 18);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#854d0e';
          ctx.lineWidth = 3;
          ctx.stroke();

          // Little crown
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.moveTo(-12, -62); ctx.lineTo(-8, -76); ctx.lineTo(0, -68); ctx.lineTo(8, -76); ctx.lineTo(12, -62);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Eyes
          ctx.fillStyle = '#1e1b4b';
          if (cr.state === 'bonked') {
            ctx.font = 'bold 18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('★ ★', 0, -32);
          } else {
            ctx.beginPath();
            ctx.arc(-12, -38, 6, 0, Math.PI * 2);
            ctx.arc(12, -38, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-14, -40, 2.5, 0, Math.PI * 2);
            ctx.arc(10, -40, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.ellipse(0, -25, 6, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#854d0e';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(-4, -18, 4, 0, Math.PI);
          ctx.arc(4, -18, 4, 0, Math.PI);
          ctx.stroke();
        } else {
          // Sleepy Bee (avoid!)
          const wobble = Math.sin(state.time * 16) * 0.08;
          ctx.rotate(wobble);

          // Fluttering wings
          const wf = Math.sin(state.time * 32) * 0.25;
          ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.save();
          ctx.translate(-28, -42); ctx.rotate(-0.4 + wf);
          ctx.beginPath(); ctx.ellipse(0, 0, 16, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
          ctx.save();
          ctx.translate(28, -42); ctx.rotate(0.4 - wf);
          ctx.beginPath(); ctx.ellipse(0, 0, 16, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();

          // Antennae
          ctx.strokeStyle = '#1f2937';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-10, -64); ctx.lineTo(-18, -78);
          ctx.moveTo(10, -64); ctx.lineTo(18, -78);
          ctx.stroke();
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.arc(-18, -78, 4.5, 0, Math.PI * 2);
          ctx.arc(18, -78, 4.5, 0, Math.PI * 2);
          ctx.fill();

          // Striped round body
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(0, -32, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.save();
          ctx.clip();
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-38, -22, 76, 11);
          ctx.fillRect(-38, -4, 76, 11);
          ctx.restore();
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, -32, 34, 0, Math.PI * 2);
          ctx.stroke();

          // Sleepy closed eyes
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(-12, -39, 6, 0.15, Math.PI - 0.15);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(12, -39, 6, 0.15, Math.PI - 0.15);
          ctx.stroke();

          // Tiny Zzz + caution ring
          ctx.fillStyle = '#ef4444';
          ctx.font = '900 18px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Zzz', 30, -62);
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.arc(0, -32, 42, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }

      function drawHole(h) {
        // Golden focus ring for keyboard/gamepad
        if (state.phase === 'playing' && state.gpActive && h.idx === state.cursor) {
          ctx.save();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 5;
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.ellipse(h.cx, h.cy, h.rx + 14, h.ry + 12, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Back dirt mound shadow
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.ellipse(h.cx, h.cy + 4, h.rx + 10, h.ry + 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dark burrow inside
        ctx.fillStyle = '#1c0f06';
        ctx.beginPath();
        ctx.ellipse(h.cx, h.cy, h.rx, h.ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // Critter clipped above burrow floor
        if (h.critter) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(h.cx - h.rx * 1.9, h.cy - h.rx * 2.5, h.rx * 3.8, h.rx * 2.5 + h.ry * 0.65);
          ctx.clip();
          ctx.translate(h.cx, h.cy);
          drawCritterShape(h.critter, h.rx, h.critter.pop);
          ctx.restore();
        }

        // Front soil lip covering base of critter
        ctx.fillStyle = '#92400e';
        ctx.beginPath();
        ctx.ellipse(h.cx, h.cy + h.ry * 0.48, h.rx + 8, h.ry * 0.68, 0, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Grass rim tufts
        ctx.fillStyle = '#16a34a';
        [-0.75, -0.35, 0.35, 0.75].forEach((tx) => {
          ctx.beginPath();
          ctx.arc(h.cx + tx * h.rx, h.cy + h.ry * 0.9, 6, Math.PI, 0);
          ctx.fill();
        });

        // Bop ripple ring
        if (h.ripple > 0) {
          ctx.save();
          ctx.strokeStyle = `rgba(255,255,255,${h.ripple * 0.85})`;
          ctx.lineWidth = 4;
          const rAdd = (1 - h.ripple) * 28;
          ctx.beginPath();
          ctx.ellipse(h.cx, h.cy, h.rx + rAdd, h.ry + rAdd * 0.45, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      function drawFeverBar() {
        if (state.phase !== 'playing') return;
        const barW = Math.min(260, state.width * 0.48);
        const barH = 14;
        const x = (state.width - barW) * 0.5;
        const y = 62;
        const fill = clamp(state.combo / FEVER_STREAK, 0, 1);

        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        roundRectPath(ctx, x, y, barW, barH, barH * 0.5);
        ctx.fill();

        if (fill > 0) {
          const g = ctx.createLinearGradient(x, 0, x + barW, 0);
          if (state.combo >= FEVER_STREAK) {
            g.addColorStop(0, '#fb7185');
            g.addColorStop(0.33, '#fde047');
            g.addColorStop(0.66, '#4ade80');
            g.addColorStop(1, '#38bdf8');
          } else {
            g.addColorStop(0, '#38bdf8');
            g.addColorStop(1, '#fde047');
          }
          ctx.fillStyle = g;
          roundRectPath(ctx, x + 2, y + 2, (barW - 4) * fill, barH - 4, (barH - 4) * 0.5);
          ctx.fill();
        }

        ctx.font = '900 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(state.combo >= FEVER_STREAK ? '🌈 FEVER 2×!' : `FEVER ${state.combo}/${FEVER_STREAK}`, state.width * 0.5, y + barH + 13);
        ctx.restore();
      }

      function drawMallet() {
        if (mallet.visible <= 0) return;
        const angle = -0.95 + (1 - mallet.swing) * 1.15;
        ctx.save();
        ctx.globalAlpha = clamp(mallet.visible / 0.25, 0, 1);
        ctx.translate(mallet.x + 36, mallet.y + 8);
        ctx.rotate(angle);
        // Handle
        ctx.fillStyle = '#92400e';
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 3;
        ctx.fillRect(-5, -62, 10, 66);
        ctx.strokeRect(-5, -62, 10, 66);
        // Head
        ctx.fillStyle = '#f43f5e';
        roundRectPath(ctx, -24, -82, 48, 28, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        roundRectPath(ctx, -24, -82, 9, 28, 6);
        ctx.fill();
        roundRectPath(ctx, 15, -82, 9, 28, 6);
        ctx.fill();
        ctx.restore();
      }

      function draw() {
        const sx = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
        const sy = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
        ctx.save();
        ctx.translate(sx, sy);

        drawBackground();
        for (let i = 0; i < 9; i += 1) {
          drawHole(holes[i]);
        }
        drawMallet();

        // Particles
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Floating popups
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < popups.length; i += 1) {
          const pp = popups[i];
          ctx.globalAlpha = clamp(pp.life / pp.maxLife, 0, 1);
          ctx.font = '900 26px "Comic Neue", system-ui, sans-serif';
          ctx.strokeStyle = '#1e1b4b';
          ctx.lineWidth = 6;
          ctx.strokeText(pp.text, pp.x, pp.y);
          ctx.fillStyle = pp.color;
          ctx.fillText(pp.text, pp.x, pp.y);
        }
        ctx.globalAlpha = 1;
        ctx.restore();

        drawFeverBar();
      }

      function loop(ts) {
        if (state.destroyed) return;
        const dt = state.lastTs ? Math.min(0.05, Math.max(0.001, (ts - state.lastTs) / 1000)) : 0.016;
        state.lastTs = ts;
        update(dt);
        draw();
        state.rafId = window.requestAnimationFrame(loop);
      }

      function onPointerDown(e) {
        if (state.phase !== 'playing') return;
        safeAudio(audio, 'unlock');
        state.gpActive = false;
        const rect = canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        let bestIdx = -1;
        let bestDist = Infinity;
        for (let i = 0; i < 9; i += 1) {
          const h = holes[i];
          const dx = px - h.cx;
          const dy = py - (h.cy - h.rx * 0.45);
          const d = Math.hypot(dx, dy);
          if (d < h.rx * 1.48 && d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
        if (bestIdx >= 0) bopHole(bestIdx);
      }

      const KEY_HOLE_MAP = {
        Digit1: 0, Digit2: 1, Digit3: 2,
        Digit4: 3, Digit5: 4, Digit6: 5,
        Digit7: 6, Digit8: 7, Digit9: 8,
        KeyQ: 0, KeyW: 1, KeyE: 2,
        KeyA: 3, KeyS: 4, KeyD: 5,
        KeyZ: 6, KeyX: 7, KeyC: 8,
        Numpad7: 0, Numpad8: 1, Numpad9: 2,
        Numpad4: 3, Numpad5: 4, Numpad6: 5,
        Numpad1: 6, Numpad2: 7, Numpad3: 8
      };

      function onKeyDown(e) {
        if (state.phase !== 'playing' || e.repeat) return;
        if (Object.prototype.hasOwnProperty.call(KEY_HOLE_MAP, e.code)) {
          e.preventDefault();
          safeAudio(audio, 'unlock');
          bopHole(KEY_HOLE_MAP[e.code]);
          return;
        }
        if (e.code === 'ArrowLeft') { e.preventDefault(); moveCursor(-1, 0); }
        else if (e.code === 'ArrowRight') { e.preventDefault(); moveCursor(1, 0); }
        else if (e.code === 'ArrowUp') { e.preventDefault(); moveCursor(0, -1); }
        else if (e.code === 'ArrowDown') { e.preventDefault(); moveCursor(0, 1); }
        else if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          safeAudio(audio, 'unlock');
          bopHole(state.cursor);
        }
      }

      function onModeBtn() {
        safeAudio(audio, 'unlock');
        safeAudio(audio, 'playClick');
        showMenu();
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('resize', resize);
      modeBtn.addEventListener('click', onModeBtn);

      resize();
      showMenu();
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          if (state.rafId) window.cancelAnimationFrame(state.rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('resize', resize);
          modeBtn.removeEventListener('click', onModeBtn);
          container.innerHTML = '';
        }
      };
    }
  };
})();
