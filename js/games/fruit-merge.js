(function () {
  'use strict';

  window.Games = window.Games || {};

  const MAX_PARTICLES = 60;
  const WORLD_W = 380;
  const WORLD_H = 510;
  const DANGER_Y = 92;
  const GRACE_TIME = 2.5;
  const GRAVITY = 980;
  const SUB_STEPS = 4;
  const DROP_Y = 44;
  const DROP_COOLDOWN = 0.4;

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

  // 10 cute fruits in merge order
  const FRUITS = [
    { name: 'Cherry', r: 17, fill: '#f43f5e', dark: '#be123c', light: '#fda4af', score: 2, kind: 'cherry' },
    { name: 'Strawberry', r: 22, fill: '#fb375d', dark: '#9f1239', light: '#fecdd3', score: 4, kind: 'strawberry' },
    { name: 'Grape', r: 27, fill: '#a855f7', dark: '#6b21a8', light: '#e9d5ff', score: 8, kind: 'grape' },
    { name: 'Orange', r: 33, fill: '#f97316', dark: '#c2410c', light: '#fed7aa', score: 16, kind: 'orange' },
    { name: 'Apple', r: 39, fill: '#ef4444', dark: '#991b1b', light: '#fecaca', score: 28, kind: 'apple' },
    { name: 'Pear', r: 45, fill: '#a3e635', dark: '#4d7c0f', light: '#ecfccb', score: 44, kind: 'pear' },
    { name: 'Peach', r: 51, fill: '#fb923c', dark: '#e11d48', light: '#ffedd5', score: 66, kind: 'peach' },
    { name: 'Pineapple', r: 58, fill: '#facc15', dark: '#a16207', light: '#fef9c3', score: 96, kind: 'pineapple' },
    { name: 'Melon', r: 65, fill: '#4ade80', dark: '#15803d', light: '#dcfce7', score: 136, kind: 'melon' },
    { name: 'Watermelon', r: 74, fill: '#16a34a', dark: '#14532d', light: '#86efac', score: 200, kind: 'watermelon' }
  ];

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
        const dL = !!(s.dpadLeft || s.left);
        const dR = !!(s.dpadRight || s.right);
        return {
          moveX: Math.abs(ax) > 0.22 ? ax : dR ? 1 : dL ? -1 : 0,
          action: !!(s.a || s.confirm || (s.buttons && s.buttons[0])),
          restart: !!(s.start || (s.buttons && s.buttons[9]))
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
            moveX: Math.abs(ax) > 0.22 ? ax : b(15) ? 1 : b(14) ? -1 : 0,
            action: b(0) || b(1),
            restart: b(9)
          };
        }
      }
    }
    return null;
  }

  function drawCuteFruit(ctx, x, y, r, tier, opts) {
    const f = FRUITS[tier];
    const scaleX = (opts && opts.scaleX) || 1;
    const scaleY = (opts && opts.scaleY) || 1;
    const rot = (opts && opts.rot) || 0;
    const blink = !!(opts && opts.blink);
    const happy = !!(opts && opts.happy);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scaleX, scaleY);

    // Subtle ground contact rim shadow
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.32, r * 0.12, 0, 0, r * 1.04);
    grad.addColorStop(0, f.light);
    grad.addColorStop(0.45, f.fill);
    grad.addColorStop(1, f.dark);

    // Outer body
    ctx.beginPath();
    if (f.kind === 'pear') {
      ctx.moveTo(0, -r * 1.02);
      ctx.bezierCurveTo(r * 0.62, -r * 0.96, r * 0.8, -r * 0.32, r * 0.98, r * 0.16);
      ctx.bezierCurveTo(r * 1.04, r * 0.72, r * 0.56, r * 1.02, 0, r * 1.02);
      ctx.bezierCurveTo(-r * 0.56, r * 1.02, -r * 1.04, r * 0.72, -r * 0.98, r * 0.16);
      ctx.bezierCurveTo(-r * 0.8, -r * 0.32, -r * 0.62, -r * 0.96, 0, -r * 1.02);
    } else {
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // Kind-specific surface details (clipped inside circle)
    ctx.save();
    ctx.clip();

    if (f.kind === 'strawberry') {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.75)';
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2 + 0.3;
        const sx = Math.cos(a) * r * 0.62;
        const sy = Math.sin(a) * r * 0.58;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 2, 3, a, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (f.kind === 'orange') {
      ctx.fillStyle = 'rgba(154, 52, 18, 0.25)';
      for (let i = 0; i < 6; i += 1) {
        const a = i * 1.05;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.6, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (f.kind === 'pineapple') {
      ctx.strokeStyle = 'rgba(161, 98, 7, 0.35)';
      ctx.lineWidth = Math.max(1.5, r * 0.045);
      for (let d = -r; d <= r * 1.2; d += r * 0.42) {
        ctx.beginPath();
        ctx.moveTo(d - r, -r);
        ctx.lineTo(d + r, r);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(d + r, -r);
        ctx.lineTo(d - r, r);
        ctx.stroke();
      }
    } else if (f.kind === 'melon') {
      ctx.strokeStyle = 'rgba(21, 128, 61, 0.26)';
      ctx.lineWidth = Math.max(2, r * 0.06);
      for (let s = -2; s <= 2; s += 1) {
        ctx.beginPath();
        ctx.ellipse(s * r * 0.26, 0, r * 0.34, r * 1.02, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (f.kind === 'watermelon') {
      ctx.strokeStyle = '#052e16';
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = Math.max(4, r * 0.1);
      for (let s = -2; s <= 2; s += 1) {
        ctx.beginPath();
        const bx = s * r * 0.34;
        ctx.moveTo(bx, -r);
        ctx.quadraticCurveTo(bx + r * 0.16, -r * 0.35, bx - r * 0.08, 0);
        ctx.quadraticCurveTo(bx + r * 0.14, r * 0.45, bx, r);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (f.kind === 'grape') {
      ctx.fillStyle = 'rgba(216, 180, 254, 0.32)';
      ctx.beginPath();
      ctx.arc(-r * 0.34, r * 0.15, r * 0.32, 0, Math.PI * 2);
      ctx.arc(r * 0.34, r * 0.15, r * 0.32, 0, Math.PI * 2);
      ctx.arc(0, r * 0.42, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.kind === 'peach') {
      const blush = ctx.createRadialGradient(r * 0.3, -r * 0.15, r * 0.1, r * 0.25, 0, r * 0.85);
      blush.addColorStop(0, 'rgba(244, 63, 94, 0.48)');
      blush.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = blush;
      ctx.fillRect(-r, -r, r * 2, r * 2);
    }

    // Top glossy highlight crescent
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 0.42, r * 0.3, r * 0.16, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Clean outline
    ctx.strokeStyle = 'rgba(30, 27, 75, 0.34)';
    ctx.lineWidth = Math.max(1.8, Math.min(3, r * 0.06));
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    if (f.kind !== 'pear') ctx.stroke();

    // Stems / leafy tops
    if (f.kind === 'cherry' || f.kind === 'apple' || f.kind === 'pear') {
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = Math.max(2.2, r * 0.11);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.85);
      ctx.quadraticCurveTo(r * 0.18, -r * 1.18, r * 0.34, -r * 1.15);
      ctx.stroke();

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(-r * 0.2, -r * 0.94, r * 0.24, r * 0.12, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.kind === 'strawberry') {
      ctx.fillStyle = '#22c55e';
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.ellipse(i * r * 0.2, -r * 0.84, r * 0.18, r * 0.1, i * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (f.kind === 'orange' || f.kind === 'peach' || f.kind === 'grape') {
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(r * 0.16, -r * 0.92, r * 0.28, r * 0.14, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (f.kind === 'pineapple') {
      ctx.fillStyle = '#16a34a';
      [-0.45, -0.22, 0, 0.22, 0.45].forEach((ang, idx) => {
        ctx.save();
        ctx.translate(0, -r * 0.88);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(-r * 0.14, 0);
        ctx.lineTo(0, -r * (idx === 2 ? 0.56 : 0.4));
        ctx.lineTo(r * 0.14, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });
    } else if (f.kind === 'watermelon') {
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = Math.max(3, r * 0.08);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.95);
      ctx.quadraticCurveTo(r * 0.1, -r * 1.16, r * 0.22, -r * 1.12);
      ctx.stroke();
    }

    // Rosy cheeks
    const eyeY = -r * 0.05;
    const eyeX = r * 0.3;
    const cheekR = Math.max(2.5, r * 0.14);
    ctx.fillStyle = 'rgba(255, 182, 193, 0.55)';
    ctx.beginPath();
    ctx.arc(-eyeX - r * 0.08, eyeY + r * 0.22, cheekR, 0, Math.PI * 2);
    ctx.arc(eyeX + r * 0.08, eyeY + r * 0.22, cheekR, 0, Math.PI * 2);
    ctx.fill();

    // Cute eyes
    const eyeR = Math.max(2, r * 0.105);
    ctx.fillStyle = '#1e1b4b';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = Math.max(1.6, r * 0.07);
    ctx.lineCap = 'round';
    if (blink) {
      [-eyeX, eyeX].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex - eyeR, eyeY);
        ctx.lineTo(ex + eyeR, eyeY);
        ctx.stroke();
      });
    } else {
      [-eyeX, eyeX].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e1b4b';
      });
    }

    // Cute smiling mouth
    ctx.beginPath();
    if (happy || tier >= 8) {
      ctx.arc(0, eyeY + r * 0.14, r * 0.2, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.lineTo(0, eyeY + r * 0.14);
      ctx.fillStyle = '#7f1d1d';
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.arc(0, eyeY + r * 0.1, r * 0.17, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  window.Games.fruitMerge = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = (storage && storage.getSection && storage.getSection('fruitMerge')) || {};

      const state = {
        score: 0,
        bestScore: Number(saved.bestScore) || 0,
        bestTier: Number(saved.bestTier) || 0,
        merges: Number(saved.merges) || 0,
        fruits: [],
        particles: [],
        popups: [],
        rings: [],
        nextId: 1,
        dropX: WORLD_W * 0.5,
        currentTier: 0,
        nextTier: 1,
        dropCooldown: 0,
        dangerTimer: 0,
        dangerActive: false,
        comboCount: 0,
        comboTimer: 0,
        phase: 'playing', // 'playing' | 'gameover'
        dragging: false,
        keys: { left: false, right: false },
        gpPrevAction: false,
        gpPrevRestart: false,
        width: 800,
        height: 600,
        dpr: 1,
        box: { x: 0, y: 0, w: WORLD_W, h: WORLD_H, scale: 1 },
        rafId: null,
        lastTs: 0,
        time: 0,
        destroyed: false
      };

      const stage = document.createElement('div');
      stage.className = 'game-stage';
      stage.style.background = 'linear-gradient(180deg, #bae6fd 0%, #fef3c7 55%, #fde68a 100%)';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-gold">🍓 <span data-role="score">0</span></div>
          <div class="hud-pill hud-warm">🏆 Best: <span data-role="best">${state.bestScore}</span></div>
          <div class="hud-pill hud-pink">✨ <span data-role="merges">${state.merges}</span></div>
        </div>
        <button type="button" class="hud-action-btn" data-role="restart">↺ Restart</button>
      `;
      stage.appendChild(hud);

      const hint = document.createElement('div');
      hint.className = 'floating-hint';
      hint.textContent = 'Drag or ◀ ▶ to aim • Tap or Space to drop!';
      stage.appendChild(hint);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay hidden';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const ctx = canvas.getContext('2d');
      const scoreEl = hud.querySelector('[data-role="score"]');
      const bestEl = hud.querySelector('[data-role="best"]');
      const mergesEl = hud.querySelector('[data-role="merges"]');
      const restartBtn = hud.querySelector('[data-role="restart"]');

      let hintFaded = false;

      function persistStats() {
        if (storage && typeof storage.updateSection === 'function') {
          storage.updateSection('fruitMerge', {
            bestScore: state.bestScore,
            bestTier: state.bestTier,
            merges: state.merges
          });
        }
        if (typeof onStatsChange === 'function') onStatsChange();
      }

      function refreshHud() {
        scoreEl.textContent = String(state.score);
        bestEl.textContent = String(state.bestScore);
        mergesEl.textContent = String(state.merges);
      }

      function randomSpawnTier() {
        const maxTier = state.bestTier >= 5 ? 4 : 3;
        const r = Math.random();
        if (r < 0.36) return 0;
        if (r < 0.68) return 1;
        if (r < 0.88) return 2;
        return Math.min(maxTier, 3);
      }

      function clampDropX(x, tier) {
        const r = FRUITS[tier].r;
        return Math.max(r + 2, Math.min(WORLD_W - r - 2, x));
      }

      function spawnParticles(x, y, color, count) {
        for (let i = 0; i < count; i += 1) {
          if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
          const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
          const spd = 70 + Math.random() * 190;
          state.particles.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 40,
            r: 3.5 + Math.random() * 4.5,
            color,
            life: 0,
            maxLife: 0.45 + Math.random() * 0.25
          });
        }
      }

      function spawnPopup(x, y, text, color) {
        state.popups.push({
          x,
          y,
          vy: -55,
          text,
          color: color || '#ffffff',
          life: 0,
          maxLife: 0.9
        });
      }

      function dropFruit() {
        if (state.phase !== 'playing' || state.dropCooldown > 0) return;
        if (!hintFaded) {
          hintFaded = true;
          hint.style.opacity = '0';
        }
        const tier = state.currentTier;
        const x = clampDropX(state.dropX, tier);
        state.fruits.push({
          id: state.nextId++,
          tier,
          x,
          y: DROP_Y,
          vx: (Math.random() - 0.5) * 8,
          vy: 40,
          r: FRUITS[tier].r,
          rot: (Math.random() - 0.5) * 0.12,
          vrot: 0,
          scaleX: 0.88,
          scaleY: 1.14,
          age: 0,
          blinkTimer: 1.5 + Math.random() * 3.5,
          blinking: 0,
          merging: false
        });
        state.currentTier = state.nextTier;
        state.nextTier = randomSpawnTier();
        state.dropX = clampDropX(state.dropX, state.currentTier);
        state.dropCooldown = DROP_COOLDOWN;
        if (audio && audio.playBubble) audio.playBubble();
      }

      function resetGame() {
        state.score = 0;
        state.fruits = [];
        state.particles = [];
        state.popups = [];
        state.rings = [];
        state.dropX = WORLD_W * 0.5;
        state.currentTier = 0;
        state.nextTier = 1;
        state.dropCooldown = 0.2;
        state.dangerTimer = 0;
        state.dangerActive = false;
        state.comboCount = 0;
        state.comboTimer = 0;
        state.phase = 'playing';
        overlay.classList.add('hidden');
        overlay.innerHTML = '';
        refreshHud();
      }

      function showGameOver() {
        state.phase = 'gameover';
        if (state.score > state.bestScore) state.bestScore = state.score;
        persistStats();
        refreshHud();
        if (audio && audio.playBonk) audio.playBonk();
        const topFruit = FRUITS[Math.min(FRUITS.length - 1, state.bestTier)];
        overlay.innerHTML = `
          <div class="overlay-card">
            <div class="overlay-emoji">🧺</div>
            <h2 class="overlay-title">Crate Full!</h2>
            <p class="overlay-sub">Awesome stacking! Your highest fruit is <strong>${topFruit.name}</strong>.</p>
            <div class="overlay-stats">
              <span>🍓 Score: <strong>${state.score}</strong></span>
              <span>🏆 Best: <strong>${state.bestScore}</strong></span>
              <span>✨ Merges: <strong>${state.merges}</strong></span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="play-again">Play Again!</button>
            </div>
          </div>
        `;
        overlay.classList.remove('hidden');
        const btn = overlay.querySelector('[data-role="play-again"]');
        if (btn) {
          btn.addEventListener('click', () => {
            if (audio) {
              audio.unlock();
              audio.playClick();
            }
            resetGame();
          });
        }
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        const w = Math.max(300, Math.floor(rect.width));
        const h = Math.max(260, Math.floor(rect.height));
        state.width = w;
        state.height = h;
        state.dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(w * state.dpr);
        canvas.height = Math.floor(h * state.dpr);
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

        const topPad = 66;
        const botPad = 24;
        const sidePad = w >= 720 ? 150 : 20;
        const scale = Math.min((w - sidePad * 2) / WORLD_W, (h - topPad - botPad) / WORLD_H);
        const bw = WORLD_W * scale;
        const bh = WORLD_H * scale;
        state.box = {
          x: Math.floor((w - bw) * 0.5),
          y: Math.floor(topPad + (h - topPad - botPad - bh) * 0.5),
          w: bw,
          h: bh,
          scale
        };
      }

      function pointerToWorldX(clientX) {
        const rect = canvas.getBoundingClientRect();
        const lx = clientX - rect.left;
        return (lx - state.box.x) / state.box.scale;
      }

      function onPointerDown(e) {
        if (state.phase !== 'playing') return;
        if (audio) audio.unlock();
        e.preventDefault();
        state.dragging = true;
        state.dropX = clampDropX(pointerToWorldX(e.clientX), state.currentTier);
      }

      function onPointerMove(e) {
        if (state.phase !== 'playing') return;
        if (state.dragging || e.pointerType === 'mouse') {
          state.dropX = clampDropX(pointerToWorldX(e.clientX), state.currentTier);
        }
      }

      function onPointerUp(e) {
        if (!state.dragging) return;
        state.dragging = false;
        if (state.phase !== 'playing') return;
        state.dropX = clampDropX(pointerToWorldX(e.clientX), state.currentTier);
        dropFruit();
      }

      function onKeyDown(e) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.keys.left = true;
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') state.keys.right = true;
        else if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') {
          e.preventDefault();
          if (audio) audio.unlock();
          if (state.phase === 'gameover') resetGame();
          else dropFruit();
        } else if (e.code === 'KeyR') {
          resetGame();
        }
      }

      function onKeyUp(e) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.keys.left = false;
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') state.keys.right = false;
      }

      restartBtn.addEventListener('click', () => {
        if (audio) {
          audio.unlock();
          audio.playClick();
        }
        resetGame();
      });

      canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
      canvas.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);

      function stepPhysics(dt) {
        const subDt = dt / SUB_STEPS;
        const mergePairs = [];

        for (let step = 0; step < SUB_STEPS; step += 1) {
          // Integrate velocities & positions
          for (let i = 0; i < state.fruits.length; i += 1) {
            const f = state.fruits[i];
            f.vy += GRAVITY * subDt;
            f.x += f.vx * subDt;
            f.y += f.vy * subDt;
            f.rot += f.vrot * subDt;
            f.vrot *= 0.985;

            // Walls
            if (f.x - f.r < 0) {
              f.x = f.r;
              f.vx = Math.abs(f.vx) * 0.25;
            } else if (f.x + f.r > WORLD_W) {
              f.x = WORLD_W - f.r;
              f.vx = -Math.abs(f.vx) * 0.25;
            }
            // Floor
            if (f.y + f.r > WORLD_H) {
              f.y = WORLD_H - f.r;
              if (f.vy > 40) f.vy = -f.vy * 0.18;
              else f.vy = 0;
              f.vx *= 0.92;
              f.vrot *= 0.88;
            }
          }

          // Circle-circle collisions
          const n = state.fruits.length;
          for (let i = 0; i < n; i += 1) {
            const a = state.fruits[i];
            if (a.merging) continue;
            for (let j = i + 1; j < n; j += 1) {
              const b = state.fruits[j];
              if (b.merging) continue;
              let dx = b.x - a.x;
              let dy = b.y - a.y;
              const minDist = a.r + b.r;
              const distSq = dx * dx + dy * dy;
              if (distSq >= minDist * minDist) continue;

              // Queue same-tier merge!
              if (a.tier === b.tier) {
                a.merging = true;
                b.merging = true;
                mergePairs.push([a, b]);
                continue;
              }

              const dist = Math.sqrt(distSq) || 0.001;
              dx /= dist;
              dy /= dist;
              const overlap = minDist - dist;

              const ma = a.r * a.r;
              const mb = b.r * b.r;
              const invSum = 1 / (ma + mb);
              const wa = mb * invSum;
              const wb = ma * invSum;

              // Soft positional separation
              const sep = overlap * 0.82;
              a.x -= dx * sep * wa;
              a.y -= dy * sep * wa;
              b.x += dx * sep * wb;
              b.y += dy * sep * wb;

              // Relative velocity impulse
              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const vn = rvx * dx + rvy * dy;
              if (vn < 0) {
                const restitution = 0.18;
                const imp = (-(1 + restitution) * vn) / (1 / ma + 1 / mb);
                a.vx -= (imp / ma) * dx;
                a.vy -= (imp / ma) * dy;
                b.vx += (imp / mb) * dx;
                b.vy += (imp / mb) * dy;

                // Gentle tangential friction & rolling feel
                const tx = -dy;
                const ty = dx;
                const vt = rvx * tx + rvy * ty;
                const fric = Math.min(Math.abs(vt) * 0.25, 18) * (vt >= 0 ? 1 : -1);
                a.vx += fric * wa * tx * 0.12;
                b.vx -= fric * wb * tx * 0.12;
                a.vrot -= vt * 0.0025;
                b.vrot += vt * 0.0025;
              }
            }
          }
        }

        // Execute queued merges
        if (mergePairs.length > 0) {
          const removeIds = new Set();
          mergePairs.forEach(([a, b]) => {
            removeIds.add(a.id);
            removeIds.add(b.id);
            const mx = (a.x + b.x) * 0.5;
            const my = (a.y + b.y) * 0.5;
            const tier = a.tier;

            state.comboCount = state.comboTimer > 0 ? state.comboCount + 1 : 1;
            state.comboTimer = 1.6;
            const mult = Math.min(4, state.comboCount);
            state.merges += 1;

            if (tier >= FRUITS.length - 1) {
              // Twin Watermelons mega celebration!
              const pts = 500 * mult;
              state.score += pts;
              spawnParticles(mx, my, '#fde047', 16);
              spawnParticles(mx, my, '#4ade80', 12);
              spawnPopup(mx, my, `MEGA +${pts}!`, '#fde047');
              state.rings.push({ x: mx, y: my, r: 24, maxR: 130, color: '#fde047', life: 0, maxLife: 0.55 });
              if (audio && audio.playWin) audio.playWin();
            } else {
              const nextTier = tier + 1;
              const nf = FRUITS[nextTier];
              const pts = nf.score * mult;
              state.score += pts;
              if (nextTier > state.bestTier) state.bestTier = nextTier;
              state.fruits.push({
                id: state.nextId++,
                tier: nextTier,
                x: clampDropX(mx, nextTier),
                y: Math.min(WORLD_H - nf.r, Math.max(nf.r + 12, my)),
                vx: (a.vx + b.vx) * 0.25,
                vy: -95,
                r: nf.r,
                rot: 0,
                vrot: (Math.random() - 0.5) * 0.6,
                scaleX: 1.28,
                scaleY: 0.76,
                age: 0.5,
                blinkTimer: 1.5 + Math.random() * 2.5,
                blinking: 0,
                merging: false
              });
              spawnParticles(mx, my, nf.fill, 10);
              spawnParticles(mx, my, '#fef08a', 6);
              state.rings.push({ x: mx, y: my, r: nf.r * 0.5, maxR: nf.r * 1.9, color: nf.light, life: 0, maxLife: 0.35 });
              spawnPopup(mx, my - nf.r * 0.4, mult > 1 ? `+${pts} ×${mult}!` : `+${pts}`, mult > 1 ? '#fde047' : '#ffffff');
              if (nextTier >= 7 && audio && audio.playSparkle) audio.playSparkle();
              else if (audio && audio.playCoin) audio.playCoin();
            }
          });
          state.fruits = state.fruits.filter((f) => !removeIds.has(f.id));
          if (state.score > state.bestScore) state.bestScore = state.score;
          persistStats();
          refreshHud();
        }
      }

      function update(dt) {
        state.time += dt;

        // Gamepad polling
        const gp = readGamepadInput();
        let moveDir = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0);
        if (gp) {
          if (Math.abs(gp.moveX) > 0.05) moveDir = gp.moveX;
          if (gp.action && !state.gpPrevAction) {
            if (state.phase === 'gameover') resetGame();
            else dropFruit();
          }
          if (gp.restart && !state.gpPrevRestart) resetGame();
          state.gpPrevAction = gp.action;
          state.gpPrevRestart = gp.restart;
        } else {
          state.gpPrevAction = false;
          state.gpPrevRestart = false;
        }

        if (state.phase === 'playing') {
          if (Math.abs(moveDir) > 0.01) {
            state.dropX = clampDropX(state.dropX + moveDir * 290 * dt, state.currentTier);
          }
          state.dropCooldown = Math.max(0, state.dropCooldown - dt);
          if (state.comboTimer > 0) {
            state.comboTimer -= dt;
            if (state.comboTimer <= 0) state.comboCount = 0;
          }

          stepPhysics(dt);

          // Update fruit spring animations & check danger line
          let aboveLine = false;
          for (let i = 0; i < state.fruits.length; i += 1) {
            const f = state.fruits[i];
            f.age += dt;
            f.scaleX += (1 - f.scaleX) * Math.min(1, dt * 14);
            f.scaleY += (1 - f.scaleY) * Math.min(1, dt * 14);
            f.blinkTimer -= dt;
            if (f.blinkTimer <= 0) {
              f.blinking = 0.14;
              f.blinkTimer = 2.6 + Math.random() * 3.8;
            }
            if (f.blinking > 0) f.blinking -= dt;

            const speed = Math.hypot(f.vx, f.vy);
            if (f.age > 1.1 && f.y - f.r < DANGER_Y && speed < 95) {
              aboveLine = true;
            }
          }

          state.dangerActive = aboveLine;
          if (aboveLine) {
            state.dangerTimer += dt;
            if (state.dangerTimer >= GRACE_TIME) showGameOver();
          } else {
            state.dangerTimer = Math.max(0, state.dangerTimer - dt * 1.8);
          }
        }

        // Particles
        for (let i = state.particles.length - 1; i >= 0; i -= 1) {
          const p = state.particles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            state.particles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 420 * dt;
        }
        // Rings
        for (let i = state.rings.length - 1; i >= 0; i -= 1) {
          const rg = state.rings[i];
          rg.life += dt;
          if (rg.life >= rg.maxLife) state.rings.splice(i, 1);
        }
        // Popups
        for (let i = state.popups.length - 1; i >= 0; i -= 1) {
          const pp = state.popups[i];
          pp.life += dt;
          pp.y += pp.vy * dt;
          if (pp.life >= pp.maxLife) state.popups.splice(i, 1);
        }
      }

      function render() {
        const w = state.width;
        const h = state.height;
        const b = state.box;

        // Warm sunny orchard background
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#7dd3fc');
        bg.addColorStop(0.55, '#fef3c7');
        bg.addColorStop(1, '#bbf7d0');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Soft decorative hills
        ctx.fillStyle = 'rgba(74, 222, 128, 0.32)';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.78);
        ctx.quadraticCurveTo(w * 0.25, h * 0.68, w * 0.52, h * 0.77);
        ctx.quadraticCurveTo(w * 0.8, h * 0.66, w, h * 0.75);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        // Decorative clouds
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        [0.14, 0.86].forEach((fx, idx) => {
          const cx = w * fx + Math.sin(state.time * 0.25 + idx) * 14;
          const cy = h * (0.2 + idx * 0.08);
          ctx.beginPath();
          ctx.arc(cx - 24, cy, 18, 0, Math.PI * 2);
          ctx.arc(cx, cy - 10, 24, 0, Math.PI * 2);
          ctx.arc(cx + 24, cy, 18, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(b.scale, b.scale);

        // Drop shadow behind wooden crate
        ctx.fillStyle = 'rgba(120, 53, 15, 0.18)';
        ctx.beginPath();
        rr(ctx, -8, 12, WORLD_W + 16, WORLD_H + 8, 18);
        ctx.fill();

        // Cream interior back wall
        const crateBg = ctx.createLinearGradient(0, 0, 0, WORLD_H);
        crateBg.addColorStop(0, 'rgba(255, 251, 235, 0.92)');
        crateBg.addColorStop(1, 'rgba(254, 243, 199, 0.96)');
        ctx.fillStyle = crateBg;
        ctx.beginPath();
        rr(ctx, 0, 0, WORLD_W, WORLD_H, [12, 12, 18, 18]);
        ctx.fill();

        // Subtle plank lines
        ctx.strokeStyle = 'rgba(180, 83, 9, 0.08)';
        ctx.lineWidth = 2;
        for (let py = 80; py < WORLD_H; py += 85) {
          ctx.beginPath();
          ctx.moveTo(0, py);
          ctx.lineTo(WORLD_W, py);
          ctx.stroke();
        }

        // Dotted drop guide line
        if (state.phase === 'playing' && state.dropCooldown <= 0.12) {
          ctx.save();
          ctx.setLineDash([7, 8]);
          ctx.strokeStyle = 'rgba(146, 64, 14, 0.35)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(state.dropX, DROP_Y + FRUITS[state.currentTier].r);
          ctx.lineTo(state.dropX, WORLD_H - 4);
          ctx.stroke();
          ctx.restore();
        }

        // Danger line (pulses red only when a resting fruit is above it!)
        ctx.save();
        const pulse = state.dangerActive ? 0.55 + Math.sin(state.time * 12) * 0.4 : 0.25;
        ctx.setLineDash([8, 8]);
        ctx.strokeStyle = state.dangerActive ? `rgba(225, 29, 72, ${pulse})` : 'rgba(234, 88, 12, 0.3)';
        ctx.lineWidth = state.dangerActive ? 3.5 : 2;
        ctx.beginPath();
        ctx.moveTo(4, DANGER_Y);
        ctx.lineTo(WORLD_W - 4, DANGER_Y);
        ctx.stroke();
        ctx.restore();

        // Grace countdown ring if danger active
        if (state.dangerTimer > 0.05) {
          const frac = Math.min(1, state.dangerTimer / GRACE_TIME);
          const rx = WORLD_W - 28;
          const ry = DANGER_Y - 22;
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.beginPath();
          ctx.arc(rx, ry, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(rx, ry, 12, -Math.PI * 0.5, -Math.PI * 0.5 + frac * Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#be123c';
          ctx.font = '900 10px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(Math.max(0.1, GRACE_TIME - state.dangerTimer).toFixed(1), rx, ry + 0.5);
        }

        // Draw settled & falling fruits
        for (let i = 0; i < state.fruits.length; i += 1) {
          const f = state.fruits[i];
          drawCuteFruit(ctx, f.x, f.y, f.r, f.tier, {
            scaleX: f.scaleX,
            scaleY: f.scaleY,
            rot: f.rot,
            blink: f.blinking > 0
          });
        }

        // Dropper fruit preview
        if (state.phase === 'playing' && state.dropCooldown <= 0.12) {
          const bounceY = Math.sin(state.time * 4) * 2;
          drawCuteFruit(ctx, state.dropX, DROP_Y + bounceY, FRUITS[state.currentTier].r, state.currentTier, {
            happy: true
          });
        }

        // Wooden crate walls (on top for crisp framing)
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.lineTo(0, WORLD_H - 12);
        ctx.quadraticCurveTo(0, WORLD_H + 2, 14, WORLD_H + 2);
        ctx.lineTo(WORLD_W - 14, WORLD_H + 2);
        ctx.quadraticCurveTo(WORLD_W, WORLD_H + 2, WORLD_W, WORLD_H - 12);
        ctx.lineTo(WORLD_W, 12);
        ctx.stroke();

        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Merge rings
        for (let i = 0; i < state.rings.length; i += 1) {
          const rg = state.rings[i];
          const t = rg.life / rg.maxLife;
          ctx.save();
          ctx.globalAlpha = 1 - t;
          ctx.strokeStyle = rg.color;
          ctx.lineWidth = 5 * (1 - t);
          ctx.beginPath();
          ctx.arc(rg.x, rg.y, rg.r + (rg.maxR - rg.r) * t, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Sparkle particles
        for (let i = 0; i < state.particles.length; i += 1) {
          const p = state.particles[i];
          const a = 1 - p.life / p.maxLife;
          ctx.save();
          ctx.globalAlpha = a;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * a + 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Floating score popups
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < state.popups.length; i += 1) {
          const pp = state.popups[i];
          const a = 1 - pp.life / pp.maxLife;
          ctx.save();
          ctx.globalAlpha = a;
          ctx.font = '900 20px system-ui, sans-serif';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 4;
          ctx.strokeText(pp.text, pp.x, pp.y);
          ctx.fillStyle = pp.color;
          ctx.fillText(pp.text, pp.x, pp.y);
          ctx.restore();
        }

        ctx.restore();

        // Side panels on wide screens (Next bubble + Merge Order chart)
        if (w >= 660) {
          const rightX = b.x + b.w + 24;
          const panelW = Math.min(126, w - rightX - 14);
          if (panelW >= 82) {
            // Next fruit bubble
            const ncx = rightX + panelW * 0.5;
            const ncy = b.y + 62;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            rr(ctx, rightX, b.y + 6, panelW, 108, 22);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#92400e';
            ctx.font = '900 13px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('NEXT', ncx, b.y + 24);
            const nextR = Math.min(28, FRUITS[state.nextTier].r * 0.9);
            drawCuteFruit(ctx, ncx, ncy + 6, nextR, state.nextTier, { happy: true });
          }

          // Left evolution order strip
          const leftW = Math.min(118, b.x - 28);
          if (leftW >= 78) {
            const lx = b.x - leftW - 18;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 3;
            ctx.beginPath();
            rr(ctx, lx, b.y + 6, leftW, Math.min(b.h - 12, 410), 22);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#92400e';
            ctx.font = '900 11px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('MERGE ORDER', lx + leftW * 0.5, b.y + 24);

            const panelH = Math.min(b.h - 12, 410) - 42;
            const stepY = panelH / 10;
            for (let i = 0; i < FRUITS.length; i += 1) {
              const fy = b.y + 42 + i * stepY + stepY * 0.5;
              const unlocked = i <= state.bestTier;
              ctx.save();
              ctx.globalAlpha = unlocked ? 1 : 0.35;
              drawCuteFruit(ctx, lx + 24, fy, 9 + i * 0.7, i, {});
              ctx.restore();
              ctx.fillStyle = unlocked ? '#78350f' : '#94a3b8';
              ctx.font = '800 11px system-ui, sans-serif';
              ctx.textAlign = 'left';
              ctx.fillText(FRUITS[i].name, lx + 42, fy + 4);
            }
          }
        } else {
          // Compact Next bubble in top-right below HUD on narrow screens
          const nx = b.x + b.w - 30;
          const ny = b.y - 2;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(nx, ny, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          drawCuteFruit(ctx, nx, ny, Math.min(15, FRUITS[state.nextTier].r * 0.6), state.nextTier, {});
        }
      }

      function loop(ts) {
        if (state.destroyed) return;
        const dt = state.lastTs ? Math.min(0.033, Math.max(0.001, (ts - state.lastTs) / 1000)) : 0.016;
        state.lastTs = ts;
        update(dt);
        render();
        state.rafId = window.requestAnimationFrame(loop);
      }

      resize();
      refreshHud();
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          if (state.rafId) window.cancelAnimationFrame(state.rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('pointercancel', onPointerUp);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          container.innerHTML = '';
        }
      };
    }
  };
})();
