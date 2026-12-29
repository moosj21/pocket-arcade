(function () {
  'use strict';

  window.Games = window.Games || {};

  const MAX_PARTICLES = 60;
  const GROUND_H = 68;
  const PIPE_W = 74;

  const MODES = {
    easy: {
      id: 'easy',
      label: 'Easy',
      gravity: 960,
      flapVy: -350,
      speed: 175,
      gap: 178,
      spawnDist: 280
    },
    classic: {
      id: 'classic',
      label: 'Classic',
      gravity: 1320,
      flapVy: -420,
      speed: 245,
      gap: 140,
      spawnDist: 255
    }
  };

  const BIRDS = [
    {
      id: 'sunny',
      name: 'Sunny Chirp',
      emoji: '🐤',
      req: 0,
      body: '#facc15',
      belly: '#fef9c3',
      wing: '#f59e0b',
      tail: '#eab308',
      beak: '#f97316',
      cheek: '#fb7185'
    },
    {
      id: 'bubblegum',
      name: 'Bubblegum',
      emoji: '🦩',
      req: 5,
      body: '#f472b6',
      belly: '#fce7f3',
      wing: '#db2777',
      tail: '#ec4899',
      beak: '#facc15',
      cheek: '#fef08a'
    },
    {
      id: 'frost',
      name: 'Frosty Jay',
      emoji: '🐧',
      req: 12,
      body: '#38bdf8',
      belly: '#e0f2fe',
      wing: '#0284c7',
      tail: '#0ea5e9',
      beak: '#fb923c',
      cheek: '#fda4af'
    },
    {
      id: 'cosmic',
      name: 'Cosmic Finch',
      emoji: '✨',
      req: 25,
      body: '#a855f7',
      belly: '#f3e8ff',
      wing: '#6366f1',
      tail: '#ec4899',
      beak: '#fde047',
      cheek: '#67e8f9'
    }
  ];

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerpColor(a, b, t) {
    const k = clamp(t, 0, 1);
    const r1 = parseInt(a.slice(1, 3), 16);
    const g1 = parseInt(a.slice(3, 5), 16);
    const b1 = parseInt(a.slice(5, 7), 16);
    const r2 = parseInt(b.slice(1, 3), 16);
    const g2 = parseInt(b.slice(3, 5), 16);
    const b2 = parseInt(b.slice(5, 7), 16);
    const rr = Math.round(r1 + (r2 - r1) * k);
    const gg = Math.round(g1 + (g2 - g1) * k);
    const bb = Math.round(b1 + (b2 - b1) * k);
    return `rgb(${rr},${gg},${bb})`;
  }

  function getBird(id) {
    return BIRDS.find((b) => b.id === id) || BIRDS[0];
  }

  function getMedal(score) {
    if (score >= 50) return { name: 'Platinum', emoji: '💎', color: '#e0f2fe' };
    if (score >= 30) return { name: 'Gold', emoji: '🥇', color: '#fde047' };
    if (score >= 15) return { name: 'Silver', emoji: '🥈', color: '#e2e8f0' };
    if (score >= 5) return { name: 'Bronze', emoji: '🥉', color: '#fdba74' };
    return null;
  }

  window.Games.flappyFizz = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = storage.getSection('flappyFizz') || {
        bestScore: 0,
        medals: 0,
        unlockedBirds: ['sunny'],
        equippedBird: 'sunny'
      };

      const state = {
        mode: 'menu', // 'menu' | 'playing' | 'gameover'
        difficulty: 'easy',
        score: 0,
        bestScore: saved.bestScore || 0,
        medals: saved.medals || 0,
        unlockedBirds: Array.isArray(saved.unlockedBirds) ? saved.unlockedBirds.slice() : ['sunny'],
        equippedBird: saved.equippedBird || 'sunny',
        closetOpen: false,
        width: 800,
        height: 520,
        dpr: 1,
        time: 0,
        groundScroll: 0,
        cloudScroll: 0,
        hillScroll: 0,
        flash: 0,
        shake: 0,
        destroyed: false,
        rafId: 0,
        lastTs: 0,
        lastHudScore: -1,
        lastHudBest: -1,
        lastHudMedals: -1
      };

      if (!state.unlockedBirds.includes('sunny')) state.unlockedBirds.push('sunny');
      if (!state.unlockedBirds.includes(state.equippedBird)) state.equippedBird = 'sunny';

      const bird = {
        x: 200,
        y: 230,
        vy: 0,
        tilt: 0,
        wingPhase: 0,
        blinkTimer: 2.2
      };

      const pipes = [];
      const particles = [];
      const stars = [];
      for (let i = 0; i < 36; i += 1) {
        stars.push({
          rx: Math.random(),
          ry: Math.random() * 0.65,
          r: 1 + Math.random() * 2,
          phase: Math.random() * Math.PI * 2
        });
      }

      // DOM
      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Flappy Fizz arcade tapping game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-gold">✨ <span data-role="score">0</span></div>
          <div class="hud-pill hud-pink">🏆 <span data-role="best">${state.bestScore}</span></div>
          <div class="hud-pill hud-cyan">🏅 <span data-role="medals">${state.medals}</span></div>
        </div>
        <button type="button" class="hud-action-btn" data-role="closet-btn">🐦 Birds</button>
      `;
      stage.appendChild(hud);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const ctx = canvas.getContext('2d');
      const scoreEl = hud.querySelector('[data-role="score"]');
      const bestEl = hud.querySelector('[data-role="best"]');
      const medalsEl = hud.querySelector('[data-role="medals"]');
      const closetBtn = hud.querySelector('[data-role="closet-btn"]');

      function saveProgress() {
        storage.updateSection('flappyFizz', {
          bestScore: state.bestScore,
          medals: state.medals,
          unlockedBirds: state.unlockedBirds.slice(),
          equippedBird: state.equippedBird
        });
        if (onStatsChange) onStatsChange();
      }

      function updateHud(force) {
        if (force || state.score !== state.lastHudScore) {
          state.lastHudScore = state.score;
          scoreEl.textContent = state.score;
        }
        if (force || state.bestScore !== state.lastHudBest) {
          state.lastHudBest = state.bestScore;
          bestEl.textContent = state.bestScore;
        }
        if (force || state.medals !== state.lastHudMedals) {
          state.lastHudMedals = state.medals;
          medalsEl.textContent = state.medals;
        }
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        state.width = Math.max(300, Math.floor(rect.width));
        state.height = Math.max(240, Math.floor(rect.height));
        state.dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.floor(state.width * state.dpr);
        canvas.height = Math.floor(state.height * state.dpr);
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        bird.x = clamp(state.width * 0.24, 72, 230);
      }

      function spawnFeathers(x, y, birdDef) {
        for (let i = 0; i < 14; i += 1) {
          if (particles.length >= MAX_PARTICLES) particles.shift();
          const a = Math.random() * Math.PI * 2;
          const sp = 70 + Math.random() * 190;
          particles.push({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 80,
            r: 4 + Math.random() * 4,
            color: i % 2 === 0 ? birdDef.body : birdDef.wing,
            life: 0.65 + Math.random() * 0.4,
            maxLife: 1.05,
            rot: Math.random() * Math.PI
          });
        }
      }

      function spawnPipe(x) {
        const cfg = MODES[state.difficulty];
        const playableH = state.height - GROUND_H;
        const margin = 58;
        const gap = Math.min(cfg.gap, playableH * 0.48);
        const topH = margin + Math.random() * Math.max(24, playableH - gap - margin * 2);
        pipes.push({
          x,
          topH,
          gap,
          scored: false
        });
      }

      function startGame() {
        audio.unlock();
        state.closetOpen = false;
        state.mode = 'playing';
        state.score = 0;
        state.flash = 0;
        state.shake = 0;
        pipes.length = 0;
        particles.length = 0;
        bird.x = clamp(state.width * 0.24, 72, 230);
        bird.y = (state.height - GROUND_H) * 0.44;
        bird.vy = MODES[state.difficulty].flapVy * 0.85;
        bird.tilt = -0.25;
        spawnPipe(state.width + 140);
        audio.playJump();
        overlay.classList.add('hidden');
        updateHud(true);
      }

      function flap() {
        if (state.mode !== 'playing' || state.closetOpen) return;
        const cfg = MODES[state.difficulty];
        bird.vy = cfg.flapVy;
        bird.wingPhase = 0;
        audio.playBubble();
      }

      function bonkGameOver() {
        if (state.mode !== 'playing') return;
        state.mode = 'gameover';
        state.flash = 0.65;
        state.shake = 0.45;
        audio.playBonk();
        spawnFeathers(bird.x, bird.y, getBird(state.equippedBird));

        if (state.score > state.bestScore) {
          state.bestScore = state.score;
        }
        // Auto-unlock birds achieved by best score
        BIRDS.forEach((b) => {
          if (state.bestScore >= b.req && !state.unlockedBirds.includes(b.id)) {
            state.unlockedBirds.push(b.id);
          }
        });
        const medal = getMedal(state.score);
        if (medal) {
          state.medals += 1;
        }
        saveProgress();
        updateHud(true);
        renderOverlay();
      }

      function renderCloset() {
        const tilesHtml = BIRDS.map((b) => {
          const eligible = state.bestScore >= b.req;
          const unlocked = state.unlockedBirds.includes(b.id) || eligible;
          const equipped = state.equippedBird === b.id;
          const cls = equipped ? 'equipped' : (!unlocked ? 'locked' : '');
          const meta = equipped ? 'Equipped' : unlocked ? 'Tap to fly' : `Best ${b.req}+`;
          return `
            <button type="button" class="shop-tile ${cls}" data-bird="${b.id}">
              <span class="shop-emoji">${b.emoji}</span>
              <span class="shop-name">${b.name}</span>
              <span class="shop-meta">${meta}</span>
            </button>
          `;
        }).join('');

        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card wide">
            <div class="overlay-emoji">🐦✨</div>
            <h2 class="overlay-title">Bird Closet</h2>
            <p class="overlay-sub">Beat your best score to unlock adorable new fliers!</p>
            <div class="overlay-stats">
              <span>🏆 Best Score: <strong>${state.bestScore}</strong></span>
              <span>🏅 Medals: <strong>${state.medals}</strong></span>
            </div>
            <div class="shop-grid compact">${tilesHtml}</div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-action="close-closet">${state.mode === 'menu' ? '▶ Play!' : 'Done'}</button>
            </div>
          </div>
        `;

        overlay.querySelectorAll('[data-bird]').forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            const id = btn.getAttribute('data-bird');
            const def = getBird(id);
            const eligible = state.bestScore >= def.req;
            if (state.unlockedBirds.includes(id) || eligible) {
              if (!state.unlockedBirds.includes(id)) state.unlockedBirds.push(id);
              state.equippedBird = id;
              audio.playSparkle();
              saveProgress();
              renderCloset();
            } else {
              audio.playBonk();
            }
          });
        });

        overlay.querySelector('[data-action="close-closet"]').addEventListener('click', () => {
          audio.unlock();
          state.closetOpen = false;
          if (state.mode === 'playing') {
            audio.playClick();
            overlay.classList.add('hidden');
          } else if (state.mode === 'menu') {
            startGame();
          } else {
            audio.playClick();
            renderOverlay();
          }
        });
      }

      function renderOverlay() {
        if (state.closetOpen) {
          renderCloset();
          return;
        }
        if (state.mode === 'playing') {
          overlay.classList.add('hidden');
          return;
        }
        overlay.classList.remove('hidden');

        if (state.mode === 'menu') {
          overlay.innerHTML = `
            <div class="overlay-card">
              <div class="overlay-emoji">🐤💨</div>
              <h2 class="overlay-title">Flappy Fizz</h2>
              <p class="overlay-sub">Tap anywhere or press Space to flap through the shiny pipes!</p>
              <div class="mode-pills">
                <button type="button" class="mode-pill ${state.difficulty === 'easy' ? 'active' : ''}" data-diff="easy">🌟 Easy</button>
                <button type="button" class="mode-pill ${state.difficulty === 'classic' ? 'active' : ''}" data-diff="classic">⚡ Classic</button>
              </div>
              <div class="overlay-stats">
                <span>🏆 Best: <strong>${state.bestScore}</strong></span>
                <span>🏅 Medals: <strong>${state.medals}</strong></span>
              </div>
              <div class="overlay-actions">
                <button type="button" class="big-play-btn" data-action="play">▶ Flap!</button>
                <button type="button" class="secondary-btn" data-action="closet">🐦 Birds</button>
              </div>
            </div>
          `;
          overlay.querySelectorAll('[data-diff]').forEach((btn) => {
            btn.addEventListener('click', () => {
              audio.unlock();
              audio.playClick();
              state.difficulty = btn.getAttribute('data-diff');
              renderOverlay();
            });
          });
        } else {
          const medal = getMedal(state.score);
          overlay.innerHTML = `
            <div class="overlay-card">
              <div class="overlay-emoji">${medal ? medal.emoji : '💫'}</div>
              <h2 class="overlay-title">${medal ? `${medal.name} Medal!` : 'Nice Flap!'}</h2>
              <p class="overlay-sub">${medal ? 'You earned a shiny medal for your trophy case!' : 'Score 5+ for Bronze, 15+ Silver, 30+ Gold, 50+ Platinum!'}</p>
              <div class="overlay-stats">
                <span>✨ Score: <strong>${state.score}</strong></span>
                <span>🏆 Best: <strong>${state.bestScore}</strong></span>
                <span>🏅 Total Medals: <strong>${state.medals}</strong></span>
              </div>
              <div class="mode-pills">
                <button type="button" class="mode-pill ${state.difficulty === 'easy' ? 'active' : ''}" data-diff="easy">🌟 Easy</button>
                <button type="button" class="mode-pill ${state.difficulty === 'classic' ? 'active' : ''}" data-diff="classic">⚡ Classic</button>
              </div>
              <div class="overlay-actions">
                <button type="button" class="big-play-btn" data-action="play">↻ Play Again</button>
                <button type="button" class="secondary-btn" data-action="closet">🐦 Birds</button>
              </div>
            </div>
          `;
          overlay.querySelectorAll('[data-diff]').forEach((btn) => {
            btn.addEventListener('click', () => {
              audio.unlock();
              audio.playClick();
              state.difficulty = btn.getAttribute('data-diff');
              renderOverlay();
            });
          });
        }

        overlay.querySelector('[data-action="play"]').addEventListener('click', startGame);
        overlay.querySelector('[data-action="closet"]').addEventListener('click', () => {
          audio.unlock();
          audio.playClick();
          state.closetOpen = true;
          renderCloset();
        });
      }

      function update(dt) {
        state.time += dt;
        if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2.2);
        if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
        bird.wingPhase += dt * (state.mode === 'playing' ? 14 : 9);
        bird.blinkTimer -= dt;
        if (bird.blinkTimer < -0.14) bird.blinkTimer = 2.0 + Math.random() * 2.6;

        // Particles
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            particles.splice(i, 1);
          } else {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 420 * dt;
            p.rot += dt * 5;
          }
        }

        const cfg = MODES[state.difficulty];
        if (state.mode === 'menu') {
          state.groundScroll = (state.groundScroll + 70 * dt) % 40;
          state.cloudScroll += 18 * dt;
          state.hillScroll += 28 * dt;
          bird.y = (state.height - GROUND_H) * 0.44 + Math.sin(state.time * 3.5) * 14;
          bird.tilt = Math.cos(state.time * 3.5) * 0.14;
          return;
        }

        if (state.mode !== 'playing' || state.closetOpen) return;

        state.groundScroll = (state.groundScroll + cfg.speed * dt) % 40;
        state.cloudScroll += cfg.speed * 0.14 * dt;
        state.hillScroll += cfg.speed * 0.32 * dt;

        // Bird physics
        bird.vy += cfg.gravity * dt;
        bird.y += bird.vy * dt;
        bird.tilt = clamp(bird.vy / 580, -0.45, 0.95);

        // Ceiling bump (soft clamp)
        if (bird.y < 18) {
          bird.y = 18;
          bird.vy = Math.max(0, bird.vy);
        }

        // Ground collision
        if (bird.y + 18 >= state.height - GROUND_H) {
          bird.y = state.height - GROUND_H - 18;
          bonkGameOver();
          return;
        }

        // Spawn next pipe when rightmost pipe is far enough left
        const lastPipe = pipes[pipes.length - 1];
        if (!lastPipe || lastPipe.x < state.width - cfg.spawnDist) {
          spawnPipe(state.width + 40);
        }

        // Pipe movement & scoring/collision
        const hitR = state.difficulty === 'easy' ? 12 : 14;
        for (let i = pipes.length - 1; i >= 0; i -= 1) {
          const p = pipes[i];
          p.x -= cfg.speed * dt;
          if (!p.scored && p.x + PIPE_W < bird.x) {
            p.scored = true;
            state.score += 1;
            if (state.score > state.bestScore) state.bestScore = state.score;
            audio.playCoin();
            updateHud(false);
          }

          // Circle vs pipe rects
          if (bird.x + hitR > p.x && bird.x - hitR < p.x + PIPE_W) {
            if (bird.y - hitR < p.topH || bird.y + hitR > p.topH + p.gap) {
              bonkGameOver();
              return;
            }
          }

          if (p.x + PIPE_W < -30) {
            pipes.splice(i, 1);
          }
        }
      }

      function drawSky() {
        const w = state.width;
        const h = state.height;
        const groundY = h - GROUND_H;
        // Dynamic sky progression: Day (0-12) -> Golden Sunset (12-26) -> Starry Twilight (26+)
        const prog = clamp(state.score / 28, 0, 1);
        let topCol;
        let botCol;
        if (prog < 0.5) {
          const k = prog / 0.5;
          topCol = lerpColor('#38bdf8', '#f97316', k);
          botCol = lerpColor('#bae6fd', '#fde047', k);
        } else {
          const k = (prog - 0.5) / 0.5;
          topCol = lerpColor('#f97316', '#1e1b4b', k);
          botCol = lerpColor('#fde047', '#6d28d9', k);
        }
        const grad = ctx.createLinearGradient(0, 0, 0, groundY);
        grad.addColorStop(0, topCol);
        grad.addColorStop(1, botCol);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, groundY);

        // Stars in twilight
        const starAlpha = clamp((prog - 0.55) * 2.2, 0, 1);
        if (starAlpha > 0.02) {
          for (let i = 0; i < stars.length; i += 1) {
            const s = stars[i];
            const tw = 0.5 + Math.sin(state.time * 3 + s.phase) * 0.5;
            ctx.fillStyle = `rgba(255,255,255,${starAlpha * tw})`;
            ctx.beginPath();
            ctx.arc(s.rx * w, s.ry * groundY, s.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Sun / Moon orb
        const sunX = w * 0.78;
        const sunY = lerpNum(groundY * 0.24, groundY * 0.72, clamp(prog * 1.4, 0, 1));
        ctx.fillStyle = prog > 0.72 ? '#e2e8f0' : '#fef08a';
        ctx.globalAlpha = prog > 0.72 ? 0.9 : 0.75;
        ctx.beginPath();
        ctx.arc(sunX, prog > 0.72 ? groundY * 0.22 : sunY, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Parallax fluffy clouds
        ctx.fillStyle = prog > 0.65 ? 'rgba(226, 232, 240, 0.26)' : 'rgba(255, 255, 255, 0.75)';
        const cloudSpan = w + 260;
        for (let i = 0; i < 6; i += 1) {
          const cx = ((i * 220 - state.cloudScroll) % cloudSpan + cloudSpan) % cloudSpan - 120;
          const cy = 58 + (i % 3) * 52;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 46, 18, 0, 0, Math.PI * 2);
          ctx.ellipse(cx - 24, cy + 4, 28, 14, 0, 0, Math.PI * 2);
          ctx.ellipse(cx + 26, cy + 4, 26, 13, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Distant rolling hills
        ctx.fillStyle = prog > 0.65 ? '#312e81' : prog > 0.35 ? '#15803d' : '#34d399';
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        for (let x = 0; x <= w + 60; x += 60) {
          const hy = groundY - 38 - Math.sin((x + state.hillScroll) * 0.008) * 28 - Math.cos((x + state.hillScroll) * 0.004) * 18;
          ctx.lineTo(x, hy);
        }
        ctx.lineTo(w, groundY);
        ctx.closePath();
        ctx.fill();
      }

      function lerpNum(a, b, t) {
        return a + (b - a) * t;
      }

      function drawPipe(p) {
        const capH = 26;
        const capOver = 6;
        const groundY = state.height - GROUND_H;

        // Top pipe body
        drawGlossyPipeRect(p.x, 0, PIPE_W, Math.max(0, p.topH - capH));
        // Top pipe cap
        drawGlossyPipeRect(p.x - capOver, p.topH - capH, PIPE_W + capOver * 2, capH, true);

        // Bottom pipe body
        const botY = p.topH + p.gap;
        drawGlossyPipeRect(p.x, botY + capH, PIPE_W, Math.max(0, groundY - botY - capH));
        // Bottom pipe cap
        drawGlossyPipeRect(p.x - capOver, botY, PIPE_W + capOver * 2, capH, true);
      }

      function drawGlossyPipeRect(x, y, w, h, isCap) {
        if (h <= 0) return;
        const grad = ctx.createLinearGradient(x, y, x + w, y);
        grad.addColorStop(0, '#047857');
        grad.addColorStop(0.26, '#34d399');
        grad.addColorStop(0.45, '#a7f3d0');
        grad.addColorStop(0.75, '#10b981');
        grad.addColorStop(1, '#065f46');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);

        ctx.strokeStyle = '#064e3b';
        ctx.lineWidth = isCap ? 3 : 2.5;
        ctx.strokeRect(x, y, w, h);
      }

      function drawGround() {
        const w = state.width;
        const groundY = state.height - GROUND_H;
        // Dirt base
        ctx.fillStyle = '#b45309';
        ctx.fillRect(0, groundY + 18, w, GROUND_H - 18);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(0, groundY + 18, w, 10);

        // Scrolling striped grass top
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(0, groundY, w, 18);
        ctx.fillStyle = '#4ade80';
        for (let x = -state.groundScroll; x < w + 40; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, groundY + 18);
          ctx.lineTo(x + 14, groundY);
          ctx.lineTo(x + 28, groundY);
          ctx.lineTo(x + 14, groundY + 18);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(w, groundY);
        ctx.stroke();
      }

      function drawBird() {
        const def = getBird(state.equippedBird);
        ctx.save();
        ctx.translate(bird.x, bird.y);
        ctx.rotate(bird.tilt);

        // Cute tail feathers
        ctx.fillStyle = def.tail;
        ctx.beginPath();
        ctx.ellipse(-20, 2, 10, 6, -0.35, 0, Math.PI * 2);
        ctx.fill();

        // Body
        ctx.fillStyle = def.body;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 20, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Belly highlight
        ctx.fillStyle = def.belly;
        ctx.beginPath();
        ctx.ellipse(2, 6, 13, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Animated wing
        const flapY = Math.sin(bird.wingPhase) * 6;
        ctx.fillStyle = def.wing;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(-5, 2 + flapY, 10, 7, flapY * 0.06, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Rosy cheek
        ctx.fillStyle = def.cheek;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(8, 3, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Blinking eye
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(9, -5, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (bird.blinkTimer < 0) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(6, -5, 7, 2);
        } else {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(11, -5, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(10, -6.5, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }

        // Beak
        ctx.fillStyle = def.beak;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(16, -2);
        ctx.lineTo(27, 2);
        ctx.lineTo(16, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }

      function draw() {
        const sx = state.shake > 0 ? (Math.random() - 0.5) * 14 * state.shake : 0;
        const sy = state.shake > 0 ? (Math.random() - 0.5) * 14 * state.shake : 0;
        ctx.save();
        ctx.translate(sx, sy);

        drawSky();
        for (let i = 0; i < pipes.length; i += 1) drawPipe(pipes[i]);
        drawGround();
        drawBird();

        // Feather burst particles
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          ctx.save();
          ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.3, p.r * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Big crisp in-flight score
        if (state.mode === 'playing') {
          ctx.font = '900 44px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.lineWidth = 7;
          ctx.strokeText(String(state.score), state.width / 2, 74);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(String(state.score), state.width / 2, 74);
        }

        ctx.restore();

        // Brief white flash on bonk
        if (state.flash > 0.01) {
          ctx.fillStyle = `rgba(255,255,255,${state.flash})`;
          ctx.fillRect(0, 0, state.width, state.height);
        }
      }

      function loop(ts) {
        if (state.destroyed) return;
        const dt = Math.min(0.05, Math.max(0.001, (ts - (state.lastTs || ts)) / 1000));
        state.lastTs = ts;
        update(dt);
        draw();
        state.rafId = requestAnimationFrame(loop);
      }

      function onCanvasPointerDown(e) {
        if (state.mode !== 'playing' || state.closetOpen) return;
        e.preventDefault();
        audio.unlock();
        flap();
      }

      function onKeyDown(e) {
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          audio.unlock();
          if (state.mode === 'playing' && !state.closetOpen) flap();
        }
      }

      function onClosetClick() {
        audio.unlock();
        audio.playClick();
        state.closetOpen = true;
        renderCloset();
      }

      closetBtn.addEventListener('click', onClosetClick);
      canvas.addEventListener('pointerdown', onCanvasPointerDown);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('resize', resize);

      resize();
      updateHud(true);
      renderOverlay();
      state.rafId = requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          cancelAnimationFrame(state.rafId);
          closetBtn.removeEventListener('click', onClosetClick);
          canvas.removeEventListener('pointerdown', onCanvasPointerDown);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('resize', resize);
          container.innerHTML = '';
        }
      };
    }
  };
})();
