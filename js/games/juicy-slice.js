(function () {
  'use strict';

  window.Games = window.Games || {};

  const MAX_PARTICLES = 60;
  const MAX_SPLATTERS = 24;
  const FREEZE_DURATION = 4.0;
  const ZEN_DURATION = 60.0;

  const FRUITS = [
    { id: 'watermelon', name: 'Watermelon', r: 42, juice: '#f43f5e', pts: 10 },
    { id: 'strawberry', name: 'Strawberry', r: 33, juice: '#fb7185', pts: 15 },
    { id: 'orange', name: 'Orange', r: 35, juice: '#fb923c', pts: 10 },
    { id: 'kiwi', name: 'Kiwi', r: 34, juice: '#84cc16', pts: 12 },
    { id: 'pineapple', name: 'Pineapple', r: 40, juice: '#facc15', pts: 15 },
    { id: 'starfruit', name: 'Starfruit', r: 38, juice: '#fde047', pts: 25 }
  ];

  function segCircleHit(x1, y1, x2, y2, cx, cy, r) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 0.0001) {
      t = Math.max(0, Math.min(1, ((cx - x1) * dx + (cy - y1) * dy) / lenSq));
    }
    const nx = x1 + t * dx;
    const ny = y1 + t * dy;
    const distX = cx - nx;
    const distY = cy - ny;
    return distX * distX + distY * distY <= r * r;
  }

  function drawFruitShape(ctx, id, r) {
    if (id === 'watermelon') {
      // Dark green striped rind
      const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#4ade80');
      g.addColorStop(0.55, '#16a34a');
      g.addColorStop(1, '#14532d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      // Stripes
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = r * 0.12;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.abs(i) === 0 ? r * 0.12 : r * 0.56, r * 0.94, 0, -Math.PI * 0.42, Math.PI * 0.42);
        if (i < 0) ctx.scale(-1, 1);
        ctx.stroke();
        if (i < 0) ctx.scale(-1, 1);
      }
      ctx.strokeStyle = '#bbf7d0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
      ctx.stroke();
    } else if (id === 'strawberry') {
      // Plump heart-like berry
      const g = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#fda4af');
      g.addColorStop(0.5, '#f43f5e');
      g.addColorStop(1, '#9f1239');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, r * 1.02);
      ctx.bezierCurveTo(-r * 1.05, r * 0.42, -r * 0.98, -r * 0.72, 0, -r * 0.58);
      ctx.bezierCurveTo(r * 0.98, -r * 0.72, r * 1.05, r * 0.42, 0, r * 1.02);
      ctx.closePath();
      ctx.fill();
      // Seeds
      ctx.fillStyle = '#fef08a';
      const seeds = [[-0.35, -0.15], [0, -0.2], [0.35, -0.15], [-0.28, 0.2], [0.05, 0.18], [0.32, 0.22], [-0.12, 0.55], [0.16, 0.52]];
      for (let i = 0; i < seeds.length; i += 1) {
        ctx.beginPath();
        ctx.ellipse(seeds[i][0] * r, seeds[i][1] * r, r * 0.055, r * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Leafy green cap
      ctx.fillStyle = '#22c55e';
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.ellipse(i * r * 0.22, -r * 0.62, r * 0.18, r * 0.26, i * 0.38, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'orange') {
      const g = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#fde047');
      g.addColorStop(0.45, '#f97316');
      g.addColorStop(1, '#c2410c');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      // Dimples
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let i = 0; i < 8; i += 1) {
        const a = i * 0.8 + 0.2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Little leaf
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.ellipse(r * 0.18, -r * 0.92, r * 0.32, r * 0.16, -0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'kiwi') {
      // Fuzzy brown outer skin
      const g = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#a16207');
      g.addColorStop(0.65, '#78350f');
      g.addColorStop(1, '#451a03');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.94, r * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
      // Peek of bright green sliced look in center
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.66, r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ecfccb';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.24, r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f2937';
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.46, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'pineapple') {
      // Crown leaves
      ctx.fillStyle = '#16a34a';
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * r * 0.12, -r * 0.55);
        ctx.lineTo(i * r * 0.34, -r * 1.32 + Math.abs(i) * r * 0.15);
        ctx.lineTo(i * r * 0.04, -r * 0.75);
        ctx.closePath();
        ctx.fill();
      }
      // Golden body
      const g = ctx.createRadialGradient(-r * 0.25, -r * 0.1, r * 0.12, 0, r * 0.1, r * 0.95);
      g.addColorStop(0, '#fef08a');
      g.addColorStop(0.55, '#eab308');
      g.addColorStop(1, '#a16207');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.12, r * 0.78, r * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
      // Crosshatch diamonds
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
      ctx.lineWidth = 2;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, r * 0.12, r * 0.76, r * 0.86, 0, 0, Math.PI * 2);
      ctx.clip();
      for (let k = -4; k <= 4; k += 1) {
        ctx.beginPath();
        ctx.moveTo(k * r * 0.36 - r, -r);
        ctx.lineTo(k * r * 0.36 + r, r);
        ctx.moveTo(k * r * 0.36 + r, -r);
        ctx.lineTo(k * r * 0.36 - r, r);
        ctx.stroke();
      }
      ctx.restore();
    } else if (id === 'starfruit') {
      // Glowing 5-point golden starfruit
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 16;
      const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.05);
      g.addColorStop(0, '#fefce8');
      g.addColorStop(0.45, '#fde047');
      g.addColorStop(1, '#ca8a04');
      ctx.fillStyle = g;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const a = -Math.PI * 0.5 + (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? r * 1.05 : r * 0.52;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (id === 'freezeBanana') {
      // Icy crystalline banana
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 18;
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, '#e0f2fe');
      g.addColorStop(0.5, '#38bdf8');
      g.addColorStop(1, '#0284c7');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, -r * 0.6);
      ctx.quadraticCurveTo(-r * 0.9, r * 0.78, r * 0.78, r * 0.62);
      ctx.quadraticCurveTo(-r * 0.05, r * 0.36, -r * 0.42, -r * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      // Snowflake icon in center
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(r * 0.6)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('❄️', -r * 0.08, r * 0.2);
    }

    // Crisp glossy highlight across top-left of every fruit
    if (id !== 'freezeBanana') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.3, -r * 0.34, r * 0.28, r * 0.14, -0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBomb(ctx, r, t) {
    // Glossy cartoon bomb with sizzling spark
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#64748b');
    g.addColorStop(0.45, '#1e293b');
    g.addColorStop(1, '#020617');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Red warning stripe
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, -0.6, 0.6);
    ctx.stroke();

    // Gloss shine
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, -r * 0.35, r * 0.26, r * 0.14, -0.6, 0, Math.PI * 2);
    ctx.fill();

    // Cap & curving fuse
    ctx.fillStyle = '#475569';
    ctx.fillRect(-r * 0.22, -r * 1.12, r * 0.44, r * 0.26);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.12);
    ctx.quadraticCurveTo(r * 0.32, -r * 1.48, r * 0.56, -r * 1.24);
    ctx.stroke();

    // Sizzling spark star
    const sx = r * 0.56;
    const sy = -r * 1.24;
    const pulse = 0.8 + 0.45 * Math.sin(t * 28);
    ctx.fillStyle = Math.sin(t * 36) > 0 ? '#fef08a' : '#fb923c';
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = t * 8 + (i * Math.PI) / 4;
      const rad = (i % 2 === 0 ? 12 : 4) * pulse;
      if (i === 0) ctx.moveTo(sx + Math.cos(a) * rad, sy + Math.sin(a) * rad);
      else ctx.lineTo(sx + Math.cos(a) * rad, sy + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();

    // Cute goofy X eyes so kids know not to slice it!
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.32, -r * 0.1);
    ctx.lineTo(-r * 0.12, r * 0.1);
    ctx.moveTo(-r * 0.12, -r * 0.1);
    ctx.lineTo(-r * 0.32, r * 0.1);
    ctx.moveTo(r * 0.12, -r * 0.1);
    ctx.lineTo(r * 0.32, r * 0.1);
    ctx.moveTo(r * 0.32, -r * 0.1);
    ctx.lineTo(r * 0.12, r * 0.1);
    ctx.stroke();
  }

  window.Games.juicySlice = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = storage.getSection('juicySlice') || {
        bestScore: 0,
        totalSliced: 0
      };

      const state = {
        screen: 'menu', // 'menu' | 'playing' | 'gameover'
        mode: 'zen', // 'zen' | 'arcade'
        bestScore: saved.bestScore || 0,
        totalSliced: saved.totalSliced || 0,

        width: 800,
        height: 520,
        dpr: 1,
        rafId: 0,
        lastTs: 0,
        destroyed: false,

        score: 0,
        runSliced: 0,
        hearts: 3,
        timeLeft: ZEN_DURATION,
        spawnTimer: 0.7,
        freezeTimer: 0,
        shakeTimer: 0,
        bombFlash: 0,
        hurtTimer: 0,
        visualTime: 0,

        // Multi-slice combo tracking
        comboCount: 0,
        comboTimer: 0,
        comboX: 0,
        comboY: 0,

        entities: [],
        halves: [],
        splatters: [],
        particles: [],
        popups: [],
        trail: [],
        slicing: false,
        lastPx: 0,
        lastPy: 0
      };

      // Cached dark wood board offscreen canvas
      const woodCanvas = document.createElement('canvas');
      const woodCtx = woodCanvas.getContext('2d');

      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage juicy-stage';
      stage.style.background = '#2b180e';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Juicy Slice fruit slicing game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-gold">🍉 <span data-role="score">0</span></div>
          <div class="hud-pill hud-pink" data-role="mode-stat">⏱️ 60s</div>
          <div class="hud-pill hud-cyan hidden" data-role="freeze-pill">❄️ FREEZE!</div>
        </div>
        <button type="button" class="hud-action-btn" data-role="mode-btn">🎮 Modes</button>
      `;
      stage.appendChild(hud);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const scoreEl = hud.querySelector('[data-role="score"]');
      const modeStatEl = hud.querySelector('[data-role="mode-stat"]');
      const freezePill = hud.querySelector('[data-role="freeze-pill"]');
      const modeBtn = hud.querySelector('[data-role="mode-btn"]');
      const ctx = canvas.getContext('2d');

      function buildWoodBoard() {
        const w = state.width;
        const h = state.height;
        woodCanvas.width = w;
        woodCanvas.height = h;

        // Warm glossy dark wood base
        const base = woodCtx.createLinearGradient(0, 0, w, h);
        base.addColorStop(0, '#5a3219');
        base.addColorStop(0.5, '#3d2010');
        base.addColorStop(1, '#261208');
        woodCtx.fillStyle = base;
        woodCtx.fillRect(0, 0, w, h);

        // Horizontal plank seams
        const planks = 6;
        const ph = h / planks;
        for (let i = 0; i < planks; i += 1) {
          const py = i * ph;
          woodCtx.fillStyle = i % 2 === 0 ? 'rgba(255,215,170,0.035)' : 'rgba(0,0,0,0.08)';
          woodCtx.fillRect(0, py, w, ph);

          // Subtle wood grain waves per plank
          woodCtx.strokeStyle = 'rgba(28, 12, 4, 0.28)';
          woodCtx.lineWidth = 1.6;
          for (let g = 0; g < 6; g += 1) {
            const gy = py + (g + 0.5) * (ph / 6);
            woodCtx.beginPath();
            for (let x = 0; x <= w; x += 40) {
              const wy = gy + Math.sin(x * 0.008 + i * 2.1 + g) * 4.5;
              if (x === 0) woodCtx.moveTo(x, wy);
              else woodCtx.lineTo(x, wy);
            }
            woodCtx.stroke();
          }

          // Plank seam divider
          woodCtx.strokeStyle = 'rgba(15, 6, 2, 0.55)';
          woodCtx.lineWidth = 2;
          woodCtx.beginPath();
          woodCtx.moveTo(0, py);
          woodCtx.lineTo(w, py);
          woodCtx.stroke();
        }

        // Subtle warm wood rings (knots)
        const knots = [
          { x: w * 0.22, y: h * 0.3, rx: 58, ry: 22 },
          { x: w * 0.78, y: h * 0.66, rx: 72, ry: 26 },
          { x: w * 0.52, y: h * 0.16, rx: 44, ry: 16 }
        ];
        knots.forEach((k) => {
          for (let r = 1; r <= 4; r += 1) {
            woodCtx.strokeStyle = `rgba(30, 14, 5, ${0.18 - r * 0.03})`;
            woodCtx.lineWidth = 1.5;
            woodCtx.beginPath();
            woodCtx.ellipse(k.x, k.y, k.rx * (r / 4), k.ry * (r / 4), 0.12, 0, Math.PI * 2);
            woodCtx.stroke();
          }
        });

        // Warm overhead spotlight
        const light = woodCtx.createRadialGradient(w * 0.5, h * 0.38, 30, w * 0.5, h * 0.45, Math.max(w, h) * 0.68);
        light.addColorStop(0, 'rgba(255, 224, 178, 0.18)');
        light.addColorStop(0.55, 'rgba(255, 196, 125, 0.04)');
        light.addColorStop(1, 'rgba(0, 0, 0, 0.52)');
        woodCtx.fillStyle = light;
        woodCtx.fillRect(0, 0, w, h);

        // Beveled board edge
        woodCtx.strokeStyle = 'rgba(255, 220, 180, 0.14)';
        woodCtx.lineWidth = 6;
        woodCtx.strokeRect(3, 3, w - 6, h - 6);
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        state.width = Math.max(300, Math.floor(rect.width));
        state.height = Math.max(240, Math.floor(rect.height));
        state.dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(state.width * state.dpr);
        canvas.height = Math.floor(state.height * state.dpr);
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        buildWoodBoard();
      }

      function updateHud() {
        scoreEl.textContent = String(state.score);
        if (state.mode === 'zen') {
          modeStatEl.textContent = `⏱️ ${Math.max(0, Math.ceil(state.timeLeft))}s`;
        } else {
          modeStatEl.textContent = '❤️'.repeat(Math.max(0, state.hearts)) + '🖤'.repeat(Math.max(0, 3 - state.hearts));
        }
        if (state.freezeTimer > 0) {
          freezePill.classList.remove('hidden');
          freezePill.textContent = `❄️ ${Math.ceil(state.freezeTimer)}s`;
        } else {
          freezePill.classList.add('hidden');
        }
        modeBtn.style.display = state.screen === 'playing' ? 'inline-flex' : 'none';
      }

      function spawnParticles(x, y, color, count) {
        for (let i = 0; i < count; i += 1) {
          if (state.particles.length >= MAX_PARTICLES) {
            state.particles.shift();
          }
          const angle = Math.random() * Math.PI * 2;
          const speed = 90 + Math.random() * 260;
          state.particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 80,
            r: 3 + Math.random() * 5.5,
            color,
            life: 0,
            maxLife: 0.48 + Math.random() * 0.34
          });
        }
      }

      function spawnSplatter(x, y, color) {
        if (state.splatters.length >= MAX_SPLATTERS) state.splatters.shift();
        const drops = [];
        for (let i = 0; i < 6; i += 1) {
          const a = Math.random() * Math.PI * 2;
          const dist = 10 + Math.random() * 26;
          drops.push({ ox: Math.cos(a) * dist, oy: Math.sin(a) * dist, r: 4 + Math.random() * 8 });
        }
        state.splatters.push({ x, y, color, drops, life: 0, maxLife: 9.0 });
      }

      function spawnPopup(x, y, text, color, big) {
        if (state.popups.length >= 10) state.popups.shift();
        state.popups.push({ x, y, text, color, big: !!big, life: 0, maxLife: 0.85 });
      }

      function showMenuOverlay() {
        state.screen = 'menu';
        updateHud();
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card" style="background:linear-gradient(160deg,#451a03,#7c2d12);">
            <div class="overlay-emoji">🍉</div>
            <h3 class="overlay-title">Juicy Slice</h3>
            <p class="overlay-sub">Swipe fast across flying fruit for juicy combos &amp; icy Freeze Bananas!</p>
            <div class="overlay-stats">
              <span>🏆 Best: ${state.bestScore}</span>
              <span>🔪 Sliced: ${state.totalSliced}</span>
            </div>
            <div class="mode-pills">
              <button type="button" class="mode-pill${state.mode === 'zen' ? ' active' : ''}" data-mode="zen">🌿 Kids Zen (60s)</button>
              <button type="button" class="mode-pill${state.mode === 'arcade' ? ' active' : ''}" data-mode="arcade">💣 Arcade (3 Hearts)</button>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="play-btn">▶ Start Slicing</button>
            </div>
          </div>
        `;

        overlay.querySelectorAll('[data-mode]').forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            audio.playClick();
            state.mode = btn.dataset.mode;
            showMenuOverlay();
          });
        });
        overlay.querySelector('[data-role="play-btn"]').addEventListener('click', () => {
          audio.unlock();
          audio.playClick();
          startGame();
        });
      }

      function finishGame() {
        state.screen = 'gameover';
        state.totalSliced += state.runSliced;
        if (state.score > state.bestScore) state.bestScore = state.score;
        storage.updateSection('juicySlice', {
          bestScore: state.bestScore,
          totalSliced: state.totalSliced
        });
        if (onStatsChange) onStatsChange();

        audio.playWin();
        updateHud();
        overlay.classList.remove('hidden');

        const isZen = state.mode === 'zen';
        overlay.innerHTML = `
          <div class="overlay-card" style="background:linear-gradient(160deg,#451a03,#9a3412);">
            <div class="overlay-emoji">${isZen ? '🍹' : '🎉'}</div>
            <h3 class="overlay-title">${isZen ? 'Fresh Juice Feast!' : 'Awesome Run!'}</h3>
            <p class="overlay-sub">You sliced ${state.runSliced} juicy fruits!</p>
            <div class="overlay-stats">
              <span>🏆 Score: ${state.score}</span>
              <span>⭐ Best: ${state.bestScore}</span>
              <span>🍉 Total: ${state.totalSliced}</span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="again-btn">↻ Slice Again</button>
              <button type="button" class="secondary-btn" data-role="modes-btn">🎮 Modes</button>
            </div>
          </div>
        `;

        overlay.querySelector('[data-role="again-btn"]').addEventListener('click', () => {
          audio.unlock();
          audio.playClick();
          startGame();
        });
        overlay.querySelector('[data-role="modes-btn"]').addEventListener('click', () => {
          audio.unlock();
          audio.playClick();
          showMenuOverlay();
        });
      }

      function startGame() {
        state.screen = 'playing';
        state.score = 0;
        state.runSliced = 0;
        state.hearts = 3;
        state.timeLeft = ZEN_DURATION;
        state.spawnTimer = 0.45;
        state.freezeTimer = 0;
        state.shakeTimer = 0;
        state.bombFlash = 0;
        state.hurtTimer = 0;
        state.comboCount = 0;
        state.comboTimer = 0;
        state.entities.length = 0;
        state.halves.length = 0;
        state.splatters.length = 0;
        state.particles.length = 0;
        state.popups.length = 0;
        state.trail.length = 0;
        overlay.classList.add('hidden');
        updateHud();
      }

      function spawnWave() {
        const w = state.width;
        const h = state.height;
        const count = Math.random() < 0.35 ? 3 : Math.random() < 0.72 ? 2 : 1;
        const maxPeakY = h * 0.24;
        const gravity = 540;

        for (let i = 0; i < count; i += 1) {
          const margin = 76;
          const x = margin + Math.random() * Math.max(80, w - margin * 2);
          const peakTarget = maxPeakY + Math.random() * (h * 0.24);
          const riseDist = Math.max(180, h + 40 - peakTarget);
          const vy = -Math.sqrt(2 * gravity * riseDist);
          const driftToCenter = (w * 0.5 - x) * (0.28 + Math.random() * 0.32);

          const isBomb = state.mode === 'arcade' && i === count - 1 && Math.random() < 0.28 && state.entities.every((e) => e.kind !== 'bomb');
          const isFreeze = !isBomb && Math.random() < 0.08 && state.freezeTimer <= 0;

          if (isBomb) {
            state.entities.push({
              kind: 'bomb',
              id: 'bomb',
              x,
              y: h + 48,
              vx: driftToCenter,
              vy,
              r: 34,
              rot: 0,
              vrot: (Math.random() - 0.5) * 4,
              sliced: false
            });
          } else if (isFreeze) {
            state.entities.push({
              kind: 'freeze',
              id: 'freezeBanana',
              x,
              y: h + 48,
              vx: driftToCenter,
              vy,
              r: 38,
              juice: '#38bdf8',
              pts: 20,
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 4.5,
              sliced: false
            });
          } else {
            const roll = Math.random();
            const f = roll < 0.12 ? FRUITS[5] : FRUITS[Math.floor(Math.random() * 5)];
            state.entities.push({
              kind: 'fruit',
              id: f.id,
              x,
              y: h + 52,
              vx: driftToCenter,
              vy,
              r: f.r,
              juice: f.juice,
              pts: f.pts,
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 4.6,
              sliced: false
            });
          }
        }
      }

      function handleSliceSegment(x1, y1, x2, y2) {
        if (state.screen !== 'playing') return;
        const dx = x2 - x1;
        const dy = y2 - y1;
        const speed = Math.hypot(dx, dy);
        if (speed < 4) return;
        const sliceAngle = Math.atan2(dy, dx);
        const perpX = -Math.sin(sliceAngle);
        const perpY = Math.cos(sliceAngle);

        for (let i = state.entities.length - 1; i >= 0; i -= 1) {
          const ent = state.entities[i];
          if (ent.sliced) continue;
          if (!segCircleHit(x1, y1, x2, y2, ent.x, ent.y, ent.r + 12)) continue;

          ent.sliced = true;
          state.entities.splice(i, 1);

          if (ent.kind === 'bomb') {
            if (state.hurtTimer > 0) continue;
            audio.playExplosion();
            state.hearts -= 1;
            state.shakeTimer = 0.45;
            state.bombFlash = 0.85;
            state.hurtTimer = 1.1;
            state.comboCount = 0;
            spawnParticles(ent.x, ent.y, '#fb923c', 18);
            spawnPopup(ent.x, ent.y - 20, 'BOOM!', '#fca5a5', true);
            updateHud();
            if (state.hearts <= 0) {
              finishGame();
              return;
            }
            continue;
          }

          audio.playSlice();
          state.runSliced += 1;
          state.score += ent.pts;
          spawnSplatter(ent.x, ent.y, ent.juice);
          spawnParticles(ent.x, ent.y, ent.juice, 12);

          // Split into TWO rotating halves flying apart perpendicular to slice vector
          for (let side = -1; side <= 1; side += 2) {
            state.halves.push({
              id: ent.id,
              r: ent.r,
              x: ent.x + perpX * side * 8,
              y: ent.y + perpY * side * 8,
              vx: ent.vx * 0.5 + perpX * side * (120 + Math.random() * 55),
              vy: ent.vy * 0.4 + perpY * side * 70 - 65,
              rot: sliceAngle,
              vrot: side * (4.5 + Math.random() * 2.5),
              side,
              life: 0,
              maxLife: 1.4
            });
          }

          if (ent.kind === 'freeze') {
            state.freezeTimer = FREEZE_DURATION;
            audio.playSparkle();
            spawnPopup(ent.x, ent.y - 24, 'FREEZE! ❄️', '#7dd3fc', true);
            updateHud();
          } else {
            if (ent.id === 'starfruit') {
              audio.playSparkle();
              spawnPopup(ent.x, ent.y - 18, '+25 ★', '#fef08a', false);
            }
            // Combo tracking
            state.comboCount += 1;
            state.comboTimer = 0.34;
            state.comboX = ent.x;
            state.comboY = ent.y;
            if (state.comboCount >= 2) {
              const bonus = state.comboCount * 10;
              state.score += bonus;
              if (state.comboCount >= 3) audio.playSparkle();
              spawnPopup(
                ent.x,
                ent.y - 44,
                state.comboCount >= 4 ? `${state.comboCount}x MEGA! +${bonus}` : `${state.comboCount}x JUICY! +${bonus}`,
                '#fef08a',
                true
              );
            }
            updateHud();
          }
        }
      }

      // Pointer events
      function onPointerDown(e) {
        e.preventDefault();
        audio.unlock();
        if (state.screen !== 'playing') return;
        const rect = canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        state.slicing = true;
        state.lastPx = px;
        state.lastPy = py;
        state.trail.push({ x: px, y: py, life: 0.22 });
      }

      function onPointerMove(e) {
        if (!state.slicing || state.screen !== 'playing') return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        handleSliceSegment(state.lastPx, state.lastPy, px, py);
        state.trail.push({ x: px, y: py, life: 0.22 });
        if (state.trail.length > 26) state.trail.shift();
        state.lastPx = px;
        state.lastPy = py;
      }

      function onPointerUp() {
        state.slicing = false;
      }

      modeBtn.addEventListener('click', () => {
        audio.unlock();
        audio.playClick();
        showMenuOverlay();
      });
      canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
      canvas.addEventListener('pointermove', onPointerMove, { passive: false });
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('resize', resize);

      function update(dt) {
        state.visualTime += dt;
        state.shakeTimer = Math.max(0, state.shakeTimer - dt);
        state.bombFlash = Math.max(0, state.bombFlash - dt * 2.2);
        state.hurtTimer = Math.max(0, state.hurtTimer - dt);

        if (state.comboTimer > 0) {
          state.comboTimer -= dt;
          if (state.comboTimer <= 0) state.comboCount = 0;
        }

        // Blade trail decay
        for (let i = state.trail.length - 1; i >= 0; i -= 1) {
          state.trail[i].life -= dt;
          if (state.trail[i].life <= 0) state.trail.splice(i, 1);
        }

        // Splatters fade slowly
        for (let i = state.splatters.length - 1; i >= 0; i -= 1) {
          state.splatters[i].life += dt;
          if (state.splatters[i].life >= state.splatters[i].maxLife) state.splatters.splice(i, 1);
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

        // Popups
        for (let i = state.popups.length - 1; i >= 0; i -= 1) {
          const pop = state.popups[i];
          pop.life += dt;
          if (pop.life >= pop.maxLife) {
            state.popups.splice(i, 1);
            continue;
          }
          pop.y -= 48 * dt;
        }

        const timeScale = state.freezeTimer > 0 ? 0.38 : 1;
        const simDt = dt * timeScale;

        // Halves flying apart
        for (let i = state.halves.length - 1; i >= 0; i -= 1) {
          const hf = state.halves[i];
          hf.life += dt;
          if (hf.life >= hf.maxLife || hf.y > state.height + 120) {
            state.halves.splice(i, 1);
            continue;
          }
          hf.x += hf.vx * simDt;
          hf.y += hf.vy * simDt;
          hf.vy += 580 * simDt;
          hf.rot += hf.vrot * simDt;
        }

        if (state.screen !== 'playing') return;

        if (state.freezeTimer > 0) {
          state.freezeTimer = Math.max(0, state.freezeTimer - dt);
          updateHud();
        }

        if (state.mode === 'zen') {
          const prevSec = Math.ceil(state.timeLeft);
          state.timeLeft -= dt;
          if (Math.ceil(state.timeLeft) !== prevSec) updateHud();
          if (state.timeLeft <= 0) {
            finishGame();
            return;
          }
        }

        state.spawnTimer -= simDt;
        if (state.spawnTimer <= 0) {
          spawnWave();
          state.spawnTimer = state.mode === 'zen' ? 1.15 + Math.random() * 0.55 : 0.95 + Math.random() * 0.6;
        }

        for (let i = state.entities.length - 1; i >= 0; i -= 1) {
          const ent = state.entities[i];
          ent.x += ent.vx * simDt;
          ent.y += ent.vy * simDt;
          ent.vy += 540 * simDt;
          ent.rot += ent.vrot * simDt;
          if (ent.y > state.height + 110) {
            state.entities.splice(i, 1);
          }
        }
      }

      function render() {
        ctx.save();
        if (state.shakeTimer > 0) {
          const mag = state.shakeTimer * 24;
          ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
        }

        // Cached dark wood board
        ctx.drawImage(woodCanvas, 0, 0);

        // Juice splatter decals on board
        for (let i = 0; i < state.splatters.length; i += 1) {
          const s = state.splatters[i];
          const fade = s.life > s.maxLife - 2.5 ? Math.max(0, (s.maxLife - s.life) / 2.5) : 1;
          ctx.save();
          ctx.globalAlpha = 0.42 * fade;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 16, 0, Math.PI * 2);
          ctx.fill();
          for (let d = 0; d < s.drops.length; d += 1) {
            const dr = s.drops[d];
            ctx.beginPath();
            ctx.arc(s.x + dr.ox, s.y + dr.oy, dr.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Split rotating fruit halves
        for (let i = 0; i < state.halves.length; i += 1) {
          const hf = state.halves[i];
          const alpha = hf.life > 1.0 ? Math.max(0, 1 - (hf.life - 1.0) / 0.4) : 1;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(hf.x, hf.y);
          ctx.rotate(hf.rot);
          ctx.beginPath();
          if (hf.side < 0) {
            ctx.rect(-hf.r * 1.6, -hf.r * 1.6, hf.r * 3.2, hf.r * 1.6);
          } else {
            ctx.rect(-hf.r * 1.6, 0, hf.r * 3.2, hf.r * 1.6);
          }
          ctx.clip();
          drawFruitShape(ctx, hf.id, hf.r);
          // Juicy cut rim line
          ctx.strokeStyle = 'rgba(255,255,255,0.68)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-hf.r, 0);
          ctx.lineTo(hf.r, 0);
          ctx.stroke();
          ctx.restore();
        }

        // Whole flying fruits & bombs
        for (let i = 0; i < state.entities.length; i += 1) {
          const ent = state.entities[i];
          ctx.save();
          ctx.translate(ent.x, ent.y);
          ctx.rotate(ent.rot);
          // Subtle drop shadow
          ctx.save();
          ctx.translate(6, 10);
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.arc(0, 0, ent.r * 0.92, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (ent.kind === 'bomb') drawBomb(ctx, ent.r, state.visualTime);
          else drawFruitShape(ctx, ent.id, ent.r);
          ctx.restore();
        }

        // Droplet particles
        for (let i = 0; i < state.particles.length; i += 1) {
          const p = state.particles[i];
          const a = 1 - p.life / p.maxLife;
          ctx.save();
          ctx.globalAlpha = a;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * a + 1.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Smooth tapered glowing blade swipe trail
        if (state.trail.length >= 2) {
          for (let i = 1; i < state.trail.length; i += 1) {
            const p0 = state.trail[i - 1];
            const p1 = state.trail[i];
            const t = i / state.trail.length;
            const alpha = Math.max(0, Math.min(1, p1.life / 0.22));
            ctx.save();
            ctx.lineCap = 'round';
            // Outer glow
            ctx.strokeStyle = state.freezeTimer > 0
              ? `rgba(56, 189, 248, ${(alpha * 0.72).toFixed(2)})`
              : `rgba(250, 204, 21, ${(alpha * 0.65).toFixed(2)})`;
            ctx.lineWidth = 4 + t * 18;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
            // Bright blade core
            ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(2)})`;
            ctx.lineWidth = 1.5 + t * 7;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Freeze icy blue slow-mo overlay
        if (state.freezeTimer > 0) {
          const strength = Math.min(1, state.freezeTimer / 0.8);
          const fg = ctx.createRadialGradient(
            state.width * 0.5, state.height * 0.5, Math.min(state.width, state.height) * 0.2,
            state.width * 0.5, state.height * 0.5, Math.max(state.width, state.height) * 0.65
          );
          fg.addColorStop(0, `rgba(125, 211, 252, ${(0.06 * strength).toFixed(2)})`);
          fg.addColorStop(1, `rgba(14, 165, 233, ${(0.42 * strength).toFixed(2)})`);
          ctx.fillStyle = fg;
          ctx.fillRect(0, 0, state.width, state.height);
        }

        // Bomb damage red flash
        if (state.bombFlash > 0) {
          ctx.fillStyle = `rgba(239, 68, 68, ${(state.bombFlash * 0.45).toFixed(2)})`;
          ctx.fillRect(0, 0, state.width, state.height);
        }

        // Floating popups
        for (let i = 0; i < state.popups.length; i += 1) {
          const pop = state.popups[i];
          const t = pop.life / pop.maxLife;
          const a = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
          ctx.save();
          ctx.translate(pop.x, pop.y);
          ctx.globalAlpha = Math.max(0, a);
          ctx.font = pop.big ? '900 28px system-ui, sans-serif' : '900 21px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#1e1b4b';
          ctx.strokeText(pop.text, 0, 0);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, 0, 0);
          ctx.restore();
        }

        ctx.restore();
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
      showMenuOverlay();
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          if (state.rafId) window.cancelAnimationFrame(state.rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('pointercancel', onPointerUp);
          window.removeEventListener('resize', resize);
          container.innerHTML = '';
        }
      };
    }
  };
})();
