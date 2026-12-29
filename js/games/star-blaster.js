(function () {
  'use strict';

  window.Games = window.Games || {};

  const MAX_PARTICLES = 60;
  const FIRE_INTERVAL = 0.16;
  const INVULN_TIME = 1.5;
  const MEGA_DURATION = 1.35;
  const MEGA_WIDTH = 92;

  const POWERUP_TYPES = [
    { id: 'triple', label: '3× SHOT', emoji: '🔱', color: '#38bdf8', bg: '#0369a1' },
    { id: 'spread', label: 'SPREAD', emoji: '✨', color: '#f472b6', bg: '#be185d' },
    { id: 'shield', label: 'SHIELD', emoji: '🛡️', color: '#4ade80', bg: '#15803d' },
    { id: 'burst', label: 'BURST', emoji: '💥', color: '#facc15', bg: '#b45309' }
  ];

  const ASTEROID_PALETTES = [
    { main: '#f9a8d4', dark: '#db2777', spot: '#fce7f3' },
    { main: '#a5b4fc', dark: '#4f46e5', spot: '#e0e7ff' },
    { main: '#6ee7b7', dark: '#059669', spot: '#d1fae5' },
    { main: '#fdba74', dark: '#ea580c', spot: '#ffedd5' },
    { main: '#7dd3fc', dark: '#0284c7', spot: '#e0f2fe' }
  ];

  const SAUCER_PALETTES = [
    { hull: '#4ade80', rim: '#15803d', dome: '#dcfce7', alien: '#a855f7' },
    { hull: '#f472b6', rim: '#be185d', dome: '#fce7f3', alien: '#38bdf8' },
    { hull: '#c084fc', rim: '#7e22ce', dome: '#f3e8ff', alien: '#facc15' },
    { hull: '#38bdf8', rim: '#0369a1', dome: '#e0f2fe', alien: '#fb7185' }
  ];

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  window.Games.starBlaster = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = (storage && storage.getSection('starBlaster')) || { bestScore: 0, maxWave: 1 };

      const state = {
        mode: 'menu', // 'menu' | 'playing' | 'gameover'
        width: 800,
        height: 500,
        dpr: 1,
        time: 0,
        score: 0,
        bestScore: saved.bestScore || 0,
        maxWave: Math.max(1, saved.maxWave || 1),
        wave: 1,
        hearts: 3,
        megaCharge: 0,
        megaTimer: 0,
        shakeTimer: 0,
        shakeAmp: 0,
        bannerText: '',
        bannerSub: '',
        bannerTimer: 0,
        waveClearTimer: 0,
        waveSpawnQueue: 0,
        spawnCooldown: 0,
        fireCooldown: 0,
        activeWeapon: 'single', // 'single' | 'triple' | 'spread'
        weaponTimer: 0,
        shield: false,
        invulnTimer: 0,
        bossWave: false,
        destroyed: false,
        rafId: 0,
        lastTs: 0,
        dragging: false,
        dragPointerId: null,
        targetX: null,
        targetY: null,
        laserSoundCooldown: 0
      };

      const ship = {
        x: 400,
        y: 400,
        tilt: 0,
        radius: 22
      };

      const keys = { left: false, right: false, up: false, down: false };
      const playerLasers = [];
      const enemyShots = [];
      const enemies = [];
      const asteroids = [];
      const powerups = [];
      const particles = [];
      const popups = [];
      let boss = null;

      // Multi-layer starfield & nebulae
      const stars = [];
      for (let layer = 0; layer < 3; layer += 1) {
        const count = layer === 0 ? 34 : layer === 1 ? 22 : 14;
        for (let i = 0; i < count; i += 1) {
          stars.push({
            rx: Math.random(),
            ry: Math.random(),
            layer,
            size: layer === 0 ? rand(1.1, 2) : layer === 1 ? rand(1.8, 2.8) : rand(2.6, 3.8),
            speed: layer === 0 ? 18 : layer === 1 ? 42 : 76,
            phase: rand(0, Math.PI * 2),
            tint: ['#ffffff', '#fef08a', '#bae6fd', '#fbcfe8'][Math.floor(Math.random() * 4)]
          });
        }
      }

      const nebulae = [
        { rx: 0.18, ry: 0.24, r: 0.28, color: 'rgba(236, 72, 153, 0.22)' },
        { rx: 0.82, ry: 0.3, r: 0.3, color: 'rgba(56, 189, 248, 0.22)' },
        { rx: 0.5, ry: 0.72, r: 0.32, color: 'rgba(168, 85, 247, 0.2)' },
        { rx: 0.7, ry: 0.82, r: 0.22, color: 'rgba(250, 204, 21, 0.13)' }
      ];

      container.innerHTML = '';
      const styleTag = document.createElement('style');
      styleTag.textContent = `
        .sb-mega-btn {
          position: absolute;
          right: max(16px, env(safe-area-inset-right));
          bottom: max(16px, env(safe-area-inset-bottom));
          width: 96px;
          height: 96px;
          border-radius: 50%;
          border: 4px solid rgba(255, 255, 255, 0.45);
          background: rgba(15, 23, 42, 0.78);
          color: #e2e8f0;
          font-family: inherit;
          font-weight: 900;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 1px;
          cursor: pointer;
          z-index: 6;
          touch-action: none;
          overflow: hidden;
          box-shadow: 0 8px 22px rgba(0, 0, 0, 0.42);
          transition: transform 0.12s ease, border-color 0.2s ease;
        }
        .sb-mega-btn .sb-mega-fill {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 0%;
          background: linear-gradient(180deg, #fde047, #f472b6, #38bdf8);
          opacity: 0.55;
          transition: height 0.12s linear;
          pointer-events: none;
        }
        .sb-mega-btn .sb-mega-icon {
          position: relative;
          font-size: 1.7rem;
          line-height: 1;
        }
        .sb-mega-btn .sb-mega-txt {
          position: relative;
          font-size: 0.68rem;
          letter-spacing: 0.04em;
          line-height: 1.1;
          text-align: center;
        }
        .sb-mega-btn.ready {
          border-color: #fef08a;
          color: #1e1b4b;
          animation: sbPulse 0.85s ease-in-out infinite alternate;
          box-shadow: 0 0 0 4px rgba(250, 204, 21, 0.35), 0 0 28px rgba(244, 114, 182, 0.8);
        }
        .sb-mega-btn.ready .sb-mega-fill {
          opacity: 1;
          height: 100% !important;
          background: linear-gradient(135deg, #fde047 0%, #fb7185 35%, #c084fc 68%, #38bdf8 100%);
        }
        .sb-mega-btn:active { transform: scale(0.92); }
        @keyframes sbPulse {
          from { transform: scale(1); }
          to { transform: scale(1.07); }
        }
        @media (max-width: 580px) {
          .sb-mega-btn { width: 82px; height: 82px; }
          .sb-mega-btn .sb-mega-icon { font-size: 1.45rem; }
        }
      `;
      container.appendChild(styleTag);

      const stage = document.createElement('div');
      stage.className = 'game-stage';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Star Blaster space shooter game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-gold" id="sb-score">⭐ 0</div>
          <div class="hud-pill hud-cyan" id="sb-wave">🌊 Wave 1</div>
          <div class="hud-pill hud-pink" id="sb-hearts">❤️❤️❤️</div>
          <div class="hud-pill hud-violet hidden" id="sb-power"></div>
        </div>
        <div class="hud-pills">
          <div class="hud-pill hud-green" id="sb-best">🏆 ${state.bestScore}</div>
        </div>
      `;
      stage.appendChild(hud);

      const megaBtn = document.createElement('button');
      megaBtn.type = 'button';
      megaBtn.className = 'sb-mega-btn hidden';
      megaBtn.setAttribute('aria-label', 'Fire Mega Beam');
      megaBtn.innerHTML = `
        <div class="sb-mega-fill" id="sb-mega-fill"></div>
        <span class="sb-mega-icon">🌈</span>
        <span class="sb-mega-txt" id="sb-mega-txt">MEGA<br>0%</span>
      `;
      stage.appendChild(megaBtn);

      const hint = document.createElement('div');
      hint.className = 'floating-hint hidden';
      hint.textContent = 'Drag to steer • Auto-fires lasers!';
      stage.appendChild(hint);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const ctx = canvas.getContext('2d');
      const scoreEl = hud.querySelector('#sb-score');
      const waveEl = hud.querySelector('#sb-wave');
      const heartsEl = hud.querySelector('#sb-hearts');
      const powerEl = hud.querySelector('#sb-power');
      const bestEl = hud.querySelector('#sb-best');
      const megaFillEl = megaBtn.querySelector('#sb-mega-fill');
      const megaTxtEl = megaBtn.querySelector('#sb-mega-txt');

      function persistStats() {
        let changed = false;
        if (state.score > state.bestScore) {
          state.bestScore = state.score;
          changed = true;
        }
        if (state.wave > state.maxWave) {
          state.maxWave = state.wave;
          changed = true;
        }
        if (changed && storage) {
          storage.updateSection('starBlaster', {
            bestScore: state.bestScore,
            maxWave: state.maxWave
          });
          if (typeof onStatsChange === 'function') onStatsChange();
        }
        bestEl.textContent = `🏆 ${state.bestScore}`;
      }

      function updateHud() {
        scoreEl.textContent = `⭐ ${state.score}`;
        waveEl.textContent = state.bossWave ? `👑 Wave ${state.wave}` : `🌊 Wave ${state.wave}`;
        heartsEl.textContent = state.hearts > 0 ? '❤️'.repeat(state.hearts) : '🤍';

        if (state.activeWeapon !== 'single' && state.weaponTimer > 0) {
          const icon = state.activeWeapon === 'triple' ? '🔱 3×' : '✨ FAN';
          powerEl.textContent = `${icon} ${Math.ceil(state.weaponTimer)}s`;
          powerEl.classList.remove('hidden');
        } else if (state.shield) {
          powerEl.textContent = '🛡️ Shield';
          powerEl.classList.remove('hidden');
        } else {
          powerEl.classList.add('hidden');
        }

        const pct = Math.floor(clamp(state.megaCharge, 0, 100));
        megaFillEl.style.height = `${pct}%`;
        if (state.megaTimer > 0) {
          megaBtn.classList.add('ready');
          megaTxtEl.innerHTML = 'BEAM<br>ON!';
        } else if (pct >= 100) {
          megaBtn.classList.add('ready');
          megaTxtEl.innerHTML = 'MEGA<br>BEAM!';
        } else {
          megaBtn.classList.remove('ready');
          megaTxtEl.innerHTML = `MEGA<br>${pct}%`;
        }
      }

      function addParticle(x, y, vx, vy, color, size, life, shape) {
        if (particles.length >= MAX_PARTICLES) {
          particles.shift();
        }
        particles.push({ x, y, vx, vy, color, size, life, maxLife: life, shape: shape || 'circle' });
      }

      function burstParticles(x, y, colors, count, speedMin, speedMax, sizeMin, sizeMax, shape) {
        for (let i = 0; i < count; i += 1) {
          const ang = rand(0, Math.PI * 2);
          const spd = rand(speedMin, speedMax);
          const col = colors[i % colors.length];
          addParticle(
            x,
            y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            col,
            rand(sizeMin, sizeMax),
            rand(0.32, 0.72),
            shape || 'circle'
          );
        }
      }

      function addPopup(x, y, text, color) {
        popups.push({ x, y, text, color: color || '#fef08a', life: 0.85, maxLife: 0.85 });
      }

      function addShake(amp, dur) {
        state.shakeAmp = Math.max(state.shakeAmp, amp);
        state.shakeTimer = Math.max(state.shakeTimer, dur);
      }

      function chargeMega(amount) {
        if (state.megaTimer > 0) return;
        const wasReady = state.megaCharge >= 100;
        state.megaCharge = clamp(state.megaCharge + amount, 0, 100);
        if (!wasReady && state.megaCharge >= 100) {
          addPopup(ship.x, ship.y - 42, 'MEGA READY!', '#fde047');
          if (audio) audio.playSparkle();
        }
      }

      function triggerMegaBeam() {
        if (state.mode !== 'playing') return;
        if (state.megaCharge < 100 || state.megaTimer > 0) return;
        state.megaCharge = 0;
        state.megaTimer = MEGA_DURATION;
        addShake(7, 0.35);
        addPopup(ship.x, ship.y - 52, '🌈 MEGA BEAM!', '#fef08a');
        if (audio) {
          audio.playSwoop();
          audio.playSparkle();
        }
        updateHud();
      }

      function showMenuOverlay() {
        overlay.classList.remove('hidden');
        megaBtn.classList.add('hidden');
        hint.classList.add('hidden');
        overlay.innerHTML = `
          <div class="overlay-card">
            <div class="overlay-emoji">🚀✨👾</div>
            <h2 class="overlay-title">Star Blaster</h2>
            <p class="overlay-sub">
              Drag your starship to steer &amp; auto-fire crisp space lasers!
              Charge up the rainbow <strong>MEGA BEAM</strong> to blast saucers, pastel asteroids &amp; goofy bosses!
            </p>
            <div class="overlay-stats">
              <span>🏆 Best: ${state.bestScore}</span>
              <span>🌊 Top Wave: ${state.maxWave}</span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" id="sb-start-btn">▶ Launch!</button>
            </div>
          </div>
        `;
        overlay.querySelector('#sb-start-btn').addEventListener('click', () => {
          if (audio) {
            audio.unlock();
            audio.playClick();
          }
          startGame();
        });
      }

      function showGameOverOverlay() {
        persistStats();
        overlay.classList.remove('hidden');
        megaBtn.classList.add('hidden');
        hint.classList.add('hidden');
        overlay.innerHTML = `
          <div class="overlay-card">
            <div class="overlay-emoji">🌟🛸🎉</div>
            <h2 class="overlay-title">Great Flight!</h2>
            <p class="overlay-sub">You defended the galaxy to Wave ${state.wave}!</p>
            <div class="overlay-stats">
              <span>⭐ Score: ${state.score}</span>
              <span>🏆 Best: ${state.bestScore}</span>
              <span>🌊 Wave: ${state.wave}</span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" id="sb-retry-btn">↻ Fly Again!</button>
            </div>
          </div>
        `;
        overlay.querySelector('#sb-retry-btn').addEventListener('click', () => {
          if (audio) audio.playClick();
          startGame();
        });
      }

      function beginWave(waveNum) {
        state.wave = waveNum;
        state.bossWave = waveNum % 3 === 0;
        if (waveNum > state.maxWave) persistStats();

        if (state.bossWave) {
          state.bannerText = `BOSS WAVE ${waveNum}!`;
          state.bannerSub = 'Pop the Giant Saucer!';
          state.bannerTimer = 2.0;
          state.waveSpawnQueue = 0;
          state.spawnCooldown = 1.6;
          const bossHp = 26 + waveNum * 12;
          boss = {
            x: state.width * 0.5,
            y: -90,
            targetY: clamp(state.height * 0.2, 86, 130),
            w: 150,
            h: 72,
            hp: bossHp,
            maxHp: bossHp,
            dir: 1,
            speed: 90 + waveNum * 10,
            fireTimer: 1.5,
            hitFlash: 0,
            phase: 0
          };
          if (audio) audio.playSwoop();
        } else {
          state.bannerText = `WAVE ${waveNum}!`;
          state.bannerSub = waveNum === 1 ? 'Ready, Pilot?' : 'Here come more aliens!';
          state.bannerTimer = 1.5;
          state.waveSpawnQueue = 6 + waveNum * 2;
          state.spawnCooldown = 0.5;
          boss = null;
          if (audio) audio.playSparkle();
        }
        updateHud();
      }

      function startGame() {
        state.mode = 'playing';
        state.score = 0;
        state.wave = 1;
        state.hearts = 3;
        state.megaCharge = 20;
        state.megaTimer = 0;
        state.shakeTimer = 0;
        state.shakeAmp = 0;
        state.waveClearTimer = 0;
        state.activeWeapon = 'single';
        state.weaponTimer = 0;
        state.shield = false;
        state.invulnTimer = 0;
        state.fireCooldown = 0.1;
        state.targetX = null;
        state.targetY = null;

        playerLasers.length = 0;
        enemyShots.length = 0;
        enemies.length = 0;
        asteroids.length = 0;
        powerups.length = 0;
        particles.length = 0;
        popups.length = 0;
        boss = null;

        ship.x = state.width * 0.5;
        ship.y = state.height * 0.8;
        ship.tilt = 0;

        overlay.classList.add('hidden');
        megaBtn.classList.remove('hidden');
        hint.classList.remove('hidden');
        hint.style.opacity = '1';
        window.setTimeout(() => {
          if (!state.destroyed && state.mode === 'playing') {
            hint.style.opacity = '0';
          }
        }, 3200);

        beginWave(1);
      }

      function spawnSaucer() {
        const pal = SAUCER_PALETTES[Math.floor(Math.random() * SAUCER_PALETTES.length)];
        const radius = rand(22, 27);
        const startX = rand(radius + 24, Math.max(radius + 30, state.width - radius - 24));
        const hp = state.wave >= 4 && Math.random() < 0.35 ? 3 : state.wave >= 2 ? 2 : 1;
        enemies.push({
          x: startX,
          y: -40,
          baseX: startX,
          vy: rand(46, 68) + state.wave * 4,
          amp: rand(34, 72),
          freq: rand(1.4, 2.5),
          phase: rand(0, Math.PI * 2),
          radius,
          hp,
          maxHp: hp,
          fireTimer: rand(1.1, 2.8),
          hitFlash: 0,
          palette: pal
        });
      }

      function spawnAsteroid(sizeTier, x, y, vx, vy) {
        const pal = ASTEROID_PALETTES[Math.floor(Math.random() * ASTEROID_PALETTES.length)];
        const tier = sizeTier || (Math.random() < 0.55 ? 'big' : 'mini');
        const radius = tier === 'big' ? rand(26, 33) : rand(14, 18);
        const sides = 8;
        const offsets = [];
        for (let i = 0; i < sides; i += 1) {
          offsets.push(rand(0.84, 1.12));
        }
        asteroids.push({
          x: x !== undefined ? x : rand(radius + 16, Math.max(radius + 20, state.width - radius - 16)),
          y: y !== undefined ? y : -radius - 20,
          vx: vx !== undefined ? vx : rand(-36, 36),
          vy: vy !== undefined ? vy : rand(58, 92) + state.wave * 4,
          radius,
          tier,
          hp: tier === 'big' ? 2 + (state.wave >= 5 ? 1 : 0) : 1,
          angle: rand(0, Math.PI * 2),
          spin: rand(-2.2, 2.2),
          hitFlash: 0,
          offsets,
          palette: pal
        });
      }

      function maybeDropPowerup(x, y, force) {
        if (!force && Math.random() > 0.16) return;
        const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
        powerups.push({
          x: clamp(x, 34, state.width - 34),
          y,
          vy: 96,
          radius: 20,
          phase: rand(0, Math.PI * 2),
          type
        });
      }

      function applyPowerup(type) {
        if (type.id === 'triple') {
          state.activeWeapon = 'triple';
          state.weaponTimer = 10;
          addPopup(ship.x, ship.y - 36, '🔱 TRIPLE SHOT!', '#38bdf8');
          if (audio) audio.playSparkle();
        } else if (type.id === 'spread') {
          state.activeWeapon = 'spread';
          state.weaponTimer = 10;
          addPopup(ship.x, ship.y - 36, '✨ SPREAD LASER!', '#f472b6');
          if (audio) audio.playSparkle();
        } else if (type.id === 'shield') {
          state.shield = true;
          addPopup(ship.x, ship.y - 36, '🛡️ BUBBLE SHIELD!', '#4ade80');
          if (audio) audio.playShield();
        } else if (type.id === 'burst') {
          enemyShots.length = 0;
          addShake(8, 0.3);
          addPopup(state.width * 0.5, state.height * 0.42, '💥 STAR BURST!', '#fde047');
          if (audio) {
            audio.playSparkle();
            audio.playExplosion();
          }
          burstParticles(ship.x, ship.y, ['#fde047', '#f472b6', '#38bdf8', '#ffffff'], 22, 120, 320, 4, 9, 'star');
          for (let i = enemies.length - 1; i >= 0; i -= 1) {
            const e = enemies[i];
            destroyEnemy(e, i);
          }
          for (let i = asteroids.length - 1; i >= 0; i -= 1) {
            const a = asteroids[i];
            destroyAsteroid(a, i, false);
          }
          if (boss) {
            damageBoss(8);
          }
        }
        updateHud();
      }

      function firePlayerLasers() {
        const y = ship.y - 26;
        if (state.activeWeapon === 'triple') {
          playerLasers.push({ x: ship.x - 16, y: y + 6, vx: 0, vy: -640, color: '#38bdf8', dmg: 1 });
          playerLasers.push({ x: ship.x, y, vx: 0, vy: -670, color: '#fef08a', dmg: 1 });
          playerLasers.push({ x: ship.x + 16, y: y + 6, vx: 0, vy: -640, color: '#38bdf8', dmg: 1 });
        } else if (state.activeWeapon === 'spread') {
          const angles = [-0.36, -0.18, 0, 0.18, 0.36];
          angles.forEach((a) => {
            playerLasers.push({
              x: ship.x,
              y,
              vx: Math.sin(a) * 630,
              vy: -Math.cos(a) * 630,
              color: '#f472b6',
              dmg: 1
            });
          });
        } else {
          playerLasers.push({ x: ship.x - 8, y: y + 4, vx: 0, vy: -650, color: '#38bdf8', dmg: 1 });
          playerLasers.push({ x: ship.x + 8, y: y + 4, vx: 0, vy: -650, color: '#38bdf8', dmg: 1 });
        }
        if (state.laserSoundCooldown <= 0 && audio) {
          audio.playLaser();
          state.laserSoundCooldown = 0.22;
        }
      }

      function destroyEnemy(e, idx) {
        enemies.splice(idx, 1);
        state.score += 100;
        chargeMega(10);
        burstParticles(
          e.x,
          e.y,
          [e.palette.hull, e.palette.alien, '#fef08a', '#ffffff'],
          10,
          70,
          210,
          3,
          7,
          'circle'
        );
        addPopup(e.x, e.y, '+100', '#fef08a');
        maybeDropPowerup(e.x, e.y, false);
        if (audio) audio.playBubble();
      }

      function destroyAsteroid(a, idx, allowSplit) {
        asteroids.splice(idx, 1);
        const pts = a.tier === 'big' ? 80 : 40;
        state.score += pts;
        chargeMega(a.tier === 'big' ? 8 : 4);
        burstParticles(
          a.x,
          a.y,
          [a.palette.main, a.palette.spot, '#ffffff'],
          a.tier === 'big' ? 9 : 6,
          60,
          170,
          3,
          6,
          'circle'
        );
        if (allowSplit && a.tier === 'big') {
          spawnAsteroid('mini', a.x - 10, a.y, -rand(45, 95), rand(55, 95));
          spawnAsteroid('mini', a.x + 10, a.y, rand(45, 95), rand(55, 95));
        }
        maybeDropPowerup(a.x, a.y, false);
        if (audio) audio.playBonk();
      }

      function damageBoss(amount) {
        if (!boss) return;
        boss.hp -= amount;
        boss.hitFlash = 0.12;
        if (boss.hp <= 0) {
          const bx = boss.x;
          const by = boss.y;
          boss = null;
          enemyShots.length = 0;
          state.score += 600 + state.wave * 100;
          chargeMega(35);
          addShake(10, 0.45);
          burstParticles(
            bx,
            by,
            ['#fde047', '#f472b6', '#4ade80', '#38bdf8', '#c084fc', '#ffffff'],
            28,
            100,
            320,
            5,
            11,
            'confetti'
          );
          addPopup(bx, by, `BOOM! +${600 + state.wave * 100}`, '#fde047');
          maybeDropPowerup(bx, by, true);
          if (audio) {
            audio.playExplosion();
            audio.playWin();
          }
          persistStats();
          state.waveClearTimer = 1.6;
        }
      }

      function hurtPlayer() {
        if (state.invulnTimer > 0 || state.megaTimer > 0) return;
        if (state.shield) {
          state.shield = false;
          state.invulnTimer = 1.0;
          addShake(5, 0.2);
          burstParticles(ship.x, ship.y, ['#4ade80', '#bbf7d0', '#ffffff'], 12, 80, 210, 3, 7, 'circle');
          addPopup(ship.x, ship.y - 34, 'SHIELD SAVED!', '#4ade80');
          if (audio) audio.playShield();
          updateHud();
          return;
        }
        state.hearts -= 1;
        state.invulnTimer = INVULN_TIME;
        addShake(9, 0.35);
        burstParticles(ship.x, ship.y, ['#fb7185', '#fde047', '#ffffff'], 14, 90, 240, 4, 8, 'circle');
        if (audio) audio.playExplosion();
        updateHud();
        if (state.hearts <= 0) {
          state.mode = 'gameover';
          showGameOverOverlay();
        }
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        const w = Math.max(300, Math.floor(rect.width));
        const h = Math.max(300, Math.floor(rect.height));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        state.width = w;
        state.height = h;
        state.dpr = dpr;
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ship.x = clamp(ship.x, 32, w - 32);
        ship.y = clamp(ship.y, h * 0.45, h - 42);
      }

      function update(dt) {
        state.time += dt;
        if (state.laserSoundCooldown > 0) state.laserSoundCooldown -= dt;
        if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
        if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);

        // Starfield always scrolls warmly
        for (let i = 0; i < stars.length; i += 1) {
          const s = stars[i];
          s.ry += (s.speed * dt) / Math.max(320, state.height);
          if (s.ry > 1.02) {
            s.ry = -0.02;
            s.rx = Math.random();
          }
        }

        // Update particles
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            particles.splice(i, 1);
          } else {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.96;
            p.vy *= 0.96;
          }
        }

        // Update popups
        for (let i = popups.length - 1; i >= 0; i -= 1) {
          const pop = popups[i];
          pop.life -= dt;
          pop.y -= 42 * dt;
          if (pop.life <= 0) popups.splice(i, 1);
        }

        if (state.mode !== 'playing') {
          ship.x = state.width * 0.5 + Math.sin(state.time * 1.4) * 44;
          ship.y = state.height * 0.78 + Math.cos(state.time * 2.1) * 10;
          ship.tilt = Math.cos(state.time * 1.4) * 0.14;
          return;
        }

        if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
        if (state.weaponTimer > 0) {
          state.weaponTimer = Math.max(0, state.weaponTimer - dt);
          if (state.weaponTimer <= 0) state.activeWeapon = 'single';
        }

        // Ship steering
        const prevX = ship.x;
        const moveSpeed = 360;
        const minY = state.height * 0.44;
        const maxY = state.height - 40;
        if (keys.left || keys.right || keys.up || keys.down) {
          state.targetX = null;
          state.targetY = null;
          if (keys.left) ship.x -= moveSpeed * dt;
          if (keys.right) ship.x += moveSpeed * dt;
          if (keys.up) ship.y -= moveSpeed * 0.85 * dt;
          if (keys.down) ship.y += moveSpeed * 0.85 * dt;
        } else if (state.targetX !== null && state.targetY !== null) {
          const follow = 1 - Math.exp(-16 * dt);
          ship.x += (state.targetX - ship.x) * follow;
          ship.y += (state.targetY - ship.y) * follow;
        }
        ship.x = clamp(ship.x, 30, state.width - 30);
        ship.y = clamp(ship.y, minY, maxY);
        const vx = (ship.x - prevX) / Math.max(0.008, dt);
        ship.tilt += (clamp(vx / 900, -0.32, 0.32) - ship.tilt) * (1 - Math.exp(-14 * dt));

        // Auto-fire
        state.fireCooldown -= dt;
        if (state.megaTimer <= 0 && state.fireCooldown <= 0) {
          firePlayerLasers();
          state.fireCooldown = state.activeWeapon === 'spread' ? 0.2 : FIRE_INTERVAL;
        }

        // MEGA BEAM active
        if (state.megaTimer > 0) {
          state.megaTimer = Math.max(0, state.megaTimer - dt);
          const halfW = MEGA_WIDTH * 0.5;
          for (let i = enemyShots.length - 1; i >= 0; i -= 1) {
            const b = enemyShots[i];
            if (Math.abs(b.x - ship.x) < halfW + b.radius && b.y < ship.y) {
              enemyShots.splice(i, 1);
            }
          }
          for (let i = enemies.length - 1; i >= 0; i -= 1) {
            const e = enemies[i];
            if (Math.abs(e.x - ship.x) < halfW + e.radius && e.y < ship.y) {
              destroyEnemy(e, i);
            }
          }
          for (let i = asteroids.length - 1; i >= 0; i -= 1) {
            const a = asteroids[i];
            if (Math.abs(a.x - ship.x) < halfW + a.radius && a.y < ship.y) {
              destroyAsteroid(a, i, false);
            }
          }
          if (boss && Math.abs(boss.x - ship.x) < halfW + boss.w * 0.48 && boss.y < ship.y) {
            damageBoss(22 * dt);
          }
          if (Math.random() < 0.45) {
            addParticle(
              ship.x + rand(-halfW * 0.8, halfW * 0.8),
              rand(20, ship.y - 24),
              rand(-40, 40),
              rand(-80, -10),
              ['#fde047', '#f472b6', '#38bdf8', '#4ade80'][Math.floor(Math.random() * 4)],
              rand(3, 6),
              0.28,
              'star'
            );
          }
        }

        // Wave spawning
        if (state.waveClearTimer > 0) {
          state.waveClearTimer -= dt;
          if (state.waveClearTimer <= 0) {
            beginWave(state.wave + 1);
          }
        } else if (state.waveSpawnQueue > 0) {
          state.spawnCooldown -= dt;
          if (state.spawnCooldown <= 0) {
            state.waveSpawnQueue -= 1;
            if (Math.random() < 0.6) {
              spawnSaucer();
            } else {
              spawnAsteroid('big');
            }
            state.spawnCooldown = Math.max(0.55, 1.35 - state.wave * 0.08);
          }
        } else if (!boss && enemies.length === 0 && asteroids.length === 0) {
          persistStats();
          state.waveClearTimer = 1.25;
          addPopup(state.width * 0.5, state.height * 0.42, `WAVE ${state.wave} CLEAR!`, '#4ade80');
          if (audio) audio.playWin();
        }

        // Update player lasers
        for (let i = playerLasers.length - 1; i >= 0; i -= 1) {
          const l = playerLasers[i];
          l.x += l.vx * dt;
          l.y += l.vy * dt;
          if (l.y < -20 || l.x < -20 || l.x > state.width + 20) {
            playerLasers.splice(i, 1);
            continue;
          }
          let hit = false;
          for (let j = enemies.length - 1; j >= 0; j -= 1) {
            const e = enemies[j];
            const dx = l.x - e.x;
            const dy = l.y - e.y;
            if (dx * dx + dy * dy < (e.radius + 7) * (e.radius + 7)) {
              e.hp -= l.dmg;
              e.hitFlash = 0.1;
              hit = true;
              if (e.hp <= 0) destroyEnemy(e, j);
              else addParticle(l.x, l.y, rand(-60, 60), rand(-60, 60), '#ffffff', 3.5, 0.2, 'circle');
              break;
            }
          }
          if (!hit) {
            for (let j = asteroids.length - 1; j >= 0; j -= 1) {
              const a = asteroids[j];
              const dx = l.x - a.x;
              const dy = l.y - a.y;
              if (dx * dx + dy * dy < (a.radius + 6) * (a.radius + 6)) {
                a.hp -= l.dmg;
                a.hitFlash = 0.1;
                hit = true;
                if (a.hp <= 0) destroyAsteroid(a, j, true);
                else addParticle(l.x, l.y, rand(-50, 50), rand(-50, 50), a.palette.spot, 3, 0.2, 'circle');
                break;
              }
            }
          }
          if (!hit && boss) {
            if (Math.abs(l.x - boss.x) < boss.w * 0.48 && Math.abs(l.y - boss.y) < boss.h * 0.48) {
              hit = true;
              damageBoss(l.dmg);
              addParticle(l.x, l.y, rand(-60, 60), rand(-20, 60), '#fde047', 4, 0.22, 'circle');
            }
          }
          if (hit) playerLasers.splice(i, 1);
        }

        // Update saucers
        for (let i = enemies.length - 1; i >= 0; i -= 1) {
          const e = enemies[i];
          e.phase += e.freq * dt;
          e.y += e.vy * dt;
          e.x = clamp(e.baseX + Math.sin(e.phase) * e.amp, e.radius + 14, state.width - e.radius - 14);
          if (e.hitFlash > 0) e.hitFlash -= dt;
          e.fireTimer -= dt;
          if (e.fireTimer <= 0 && e.y > 24 && e.y < state.height * 0.68) {
            const dx = ship.x - e.x;
            const dy = ship.y - e.y;
            const dist = Math.hypot(dx, dy) || 1;
            const spd = 165 + Math.min(70, state.wave * 8);
            enemyShots.push({
              x: e.x,
              y: e.y + e.radius * 0.6,
              vx: (dx / dist) * spd * 0.35,
              vy: Math.max(130, (dy / dist) * spd),
              radius: 8,
              color: e.palette.alien
            });
            e.fireTimer = Math.max(1.5, 3.1 - state.wave * 0.14);
          }
          if (e.y > state.height + 50) {
            enemies.splice(i, 1);
            continue;
          }
          const pdx = e.x - ship.x;
          const pdy = e.y - ship.y;
          if (pdx * pdx + pdy * pdy < (e.radius + ship.radius - 4) * (e.radius + ship.radius - 4)) {
            destroyEnemy(e, i);
            hurtPlayer();
          }
        }

        // Update asteroids
        for (let i = asteroids.length - 1; i >= 0; i -= 1) {
          const a = asteroids[i];
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.angle += a.spin * dt;
          if (a.hitFlash > 0) a.hitFlash -= dt;
          if (a.x < a.radius && a.vx < 0) a.vx *= -1;
          if (a.x > state.width - a.radius && a.vx > 0) a.vx *= -1;
          if (a.y > state.height + 60) {
            asteroids.splice(i, 1);
            continue;
          }
          const pdx = a.x - ship.x;
          const pdy = a.y - ship.y;
          if (pdx * pdx + pdy * pdy < (a.radius + ship.radius - 6) * (a.radius + ship.radius - 6)) {
            destroyAsteroid(a, i, false);
            hurtPlayer();
          }
        }

        // Update boss
        if (boss) {
          boss.phase += dt * 2.2;
          if (boss.y < boss.targetY) {
            boss.y += 120 * dt;
          } else {
            boss.x += boss.dir * boss.speed * dt;
            const margin = boss.w * 0.5 + 18;
            if (boss.x < margin) {
              boss.x = margin;
              boss.dir = 1;
            } else if (boss.x > state.width - margin) {
              boss.x = state.width - margin;
              boss.dir = -1;
            }
          }
          if (boss.hitFlash > 0) boss.hitFlash -= dt;
          boss.fireTimer -= dt;
          if (boss.fireTimer <= 0 && boss.y >= boss.targetY - 10) {
            const count = state.wave >= 6 ? 5 : 3;
            for (let k = 0; k < count; k += 1) {
              const spread = (k - (count - 1) * 0.5) * 0.28;
              const spd = 195 + Math.min(60, state.wave * 6);
              enemyShots.push({
                x: boss.x + spread * 46,
                y: boss.y + boss.h * 0.36,
                vx: Math.sin(spread) * spd,
                vy: Math.cos(spread) * spd,
                radius: 10,
                color: '#f472b6'
              });
            }
            boss.fireTimer = Math.max(1.0, 1.8 - state.wave * 0.06);
            if (audio) audio.playBubble();
          }
          if (Math.random() < 0.008 && enemies.length < 2) {
            spawnSaucer();
          }
        }

        // Update enemy plasma bubbles
        for (let i = enemyShots.length - 1; i >= 0; i -= 1) {
          const b = enemyShots[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.y > state.height + 24 || b.x < -24 || b.x > state.width + 24) {
            enemyShots.splice(i, 1);
            continue;
          }
          const dx = b.x - ship.x;
          const dy = b.y - ship.y;
          if (dx * dx + dy * dy < (b.radius + ship.radius - 7) * (b.radius + ship.radius - 7)) {
            enemyShots.splice(i, 1);
            hurtPlayer();
          }
        }

        // Update power-ups
        for (let i = powerups.length - 1; i >= 0; i -= 1) {
          const pu = powerups[i];
          pu.phase += dt * 4;
          pu.y += pu.vy * dt;
          if (pu.y > state.height + 36) {
            powerups.splice(i, 1);
            continue;
          }
          const dx = pu.x - ship.x;
          const dy = pu.y - ship.y;
          if (dx * dx + dy * dy < (pu.radius + ship.radius + 6) * (pu.radius + ship.radius + 6)) {
            powerups.splice(i, 1);
            applyPowerup(pu.type);
          }
        }

        updateHud();
      }

      function drawBackground() {
        const w = state.width;
        const h = state.height;
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#14113d');
        grad.addColorStop(0.55, '#221a5f');
        grad.addColorStop(1, '#121a3a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Soft glowing nebulae
        for (let i = 0; i < nebulae.length; i += 1) {
          const n = nebulae[i];
          const nx = n.rx * w + Math.sin(state.time * 0.2 + i) * 18;
          const ny = n.ry * h + Math.cos(state.time * 0.16 + i) * 12;
          const nr = n.r * Math.max(w, h);
          const ng = ctx.createRadialGradient(nx, ny, nr * 0.05, nx, ny, nr);
          ng.addColorStop(0, n.color);
          ng.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = ng;
          ctx.beginPath();
          ctx.arc(nx, ny, nr, 0, Math.PI * 2);
          ctx.fill();
        }

        // Distant cute ringed planet
        const px = w * 0.82;
        const py = h * 0.19;
        const pr = Math.min(w, h) * 0.055;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(-0.22);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
        ctx.lineWidth = Math.max(4, pr * 0.2);
        ctx.beginPath();
        ctx.ellipse(0, 0, pr * 1.9, pr * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
        const pg = ctx.createRadialGradient(-pr * 0.3, -pr * 0.3, pr * 0.1, 0, 0, pr);
        pg.addColorStop(0, '#fbcfe8');
        pg.addColorStop(1, '#9333ea');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(0, 0, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Twinkling multi-layer starfield
        for (let i = 0; i < stars.length; i += 1) {
          const s = stars[i];
          const twinkle = 0.55 + 0.45 * Math.sin(state.time * 2.8 + s.phase);
          ctx.globalAlpha = twinkle * (s.layer === 0 ? 0.65 : 0.95);
          ctx.fillStyle = s.tint;
          ctx.beginPath();
          ctx.arc(s.rx * w, s.ry * h, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      function drawAsteroid(a) {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.angle);
        ctx.beginPath();
        const n = a.offsets.length;
        for (let i = 0; i < n; i += 1) {
          const ang = (i / n) * Math.PI * 2;
          const r = a.radius * a.offsets[i];
          const x = Math.cos(ang) * r;
          const y = Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = a.hitFlash > 0 ? '#ffffff' : a.palette.main;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = a.palette.dark;
        ctx.stroke();

        // Soft glossy crater spots
        ctx.fillStyle = a.palette.spot;
        ctx.beginPath();
        ctx.arc(-a.radius * 0.28, -a.radius * 0.22, a.radius * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(a.radius * 0.3, a.radius * 0.16, a.radius * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawSaucer(e) {
        ctx.save();
        ctx.translate(e.x, e.y);
        const w = e.radius * 2.15;
        const h = e.radius * 0.92;
        const wob = Math.sin(state.time * 6 + e.phase) * 0.08;
        ctx.rotate(wob);

        // Glass dome
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.palette.dome;
        ctx.beginPath();
        ctx.arc(0, -h * 0.12, e.radius * 0.62, Math.PI, 0);
        ctx.fill();

        // Cute alien face inside dome
        ctx.fillStyle = e.palette.alien;
        ctx.beginPath();
        ctx.arc(0, -h * 0.18, e.radius * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-e.radius * 0.13, -h * 0.24, 3.2, 0, Math.PI * 2);
        ctx.arc(e.radius * 0.13, -h * 0.24, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-e.radius * 0.15, -h * 0.27, 1.2, 0, Math.PI * 2);
        ctx.arc(e.radius * 0.11, -h * 0.27, 1.2, 0, Math.PI * 2);
        ctx.fill();

        // Saucer body
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.palette.hull;
        ctx.beginPath();
        ctx.ellipse(0, h * 0.08, w * 0.5, h * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = e.palette.rim;
        ctx.stroke();

        // Blinking hull lights
        for (let k = -1; k <= 1; k += 1) {
          ctx.fillStyle = (Math.floor(state.time * 6) + k) % 2 === 0 ? '#fef08a' : '#ffffff';
          ctx.beginPath();
          ctx.arc(k * w * 0.24, h * 0.12, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      function drawBoss(b) {
        ctx.save();
        ctx.translate(b.x, b.y);
        const bob = Math.sin(state.time * 3.5) * 4;
        ctx.translate(0, bob);

        // Wobbly antennae
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-26, -b.h * 0.45);
        ctx.quadraticCurveTo(-40, -b.h * 0.9, -46, -b.h * 0.72 + Math.sin(state.time * 7) * 5);
        ctx.moveTo(26, -b.h * 0.45);
        ctx.quadraticCurveTo(40, -b.h * 0.9, 46, -b.h * 0.72 + Math.cos(state.time * 7) * 5);
        ctx.stroke();
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(-46, -b.h * 0.72 + Math.sin(state.time * 7) * 5, 7, 0, Math.PI * 2);
        ctx.arc(46, -b.h * 0.72 + Math.cos(state.time * 7) * 5, 7, 0, Math.PI * 2);
        ctx.fill();

        // Big dome
        ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : 'rgba(224, 242, 254, 0.9)';
        ctx.beginPath();
        ctx.arc(0, -6, 46, Math.PI, 0);
        ctx.fill();

        // Goofy boss alien
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(0, -14, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-10, -20, 8, 0, Math.PI * 2);
        ctx.arc(10, -20, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-9, -19, 4, 0, Math.PI * 2);
        ctx.arc(11, -19, 4, 0, Math.PI * 2);
        ctx.fill();
        // Silly zig smile
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -8, 10, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();

        // Saucer hull
        const hg = ctx.createLinearGradient(0, -10, 0, b.h * 0.5);
        hg.addColorStop(0, b.hitFlash > 0 ? '#ffffff' : '#f472b6');
        hg.addColorStop(1, b.hitFlash > 0 ? '#fef08a' : '#7e22ce');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.ellipse(0, 6, b.w * 0.5, b.h * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#fef08a';
        ctx.stroke();

        // Glowing lights
        for (let k = -3; k <= 3; k += 1) {
          ctx.fillStyle = (Math.floor(state.time * 8) + k) % 2 === 0 ? '#fde047' : '#38bdf8';
          ctx.beginPath();
          ctx.arc(k * 20, 9, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Chunky boss health bar at top-center
        const barW = clamp(state.width * 0.46, 180, 320);
        const barX = (state.width - barW) * 0.5;
        const barY = 58;
        ctx.save();
        roundRect(ctx, barX, barY, barW, 18, 9);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#fef08a';
        ctx.stroke();
        const ratio = clamp(b.hp / b.maxHp, 0, 1);
        if (ratio > 0) {
          const fg = ctx.createLinearGradient(barX, 0, barX + barW, 0);
          fg.addColorStop(0, '#f472b6');
          fg.addColorStop(0.5, '#facc15');
          fg.addColorStop(1, '#4ade80');
          roundRect(ctx, barX + 3, barY + 3, Math.max(6, (barW - 6) * ratio), 12, 6);
          ctx.fillStyle = fg;
          ctx.fill();
        }
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('BOSS SAUCER', state.width * 0.5, barY - 4);
        ctx.restore();
      }

      function drawShip() {
        if (state.invulnTimer > 0 && Math.floor(state.invulnTimer * 14) % 2 === 0) {
          ctx.globalAlpha = 0.4;
        }
        ctx.save();
        ctx.translate(ship.x, ship.y);
        ctx.rotate(ship.tilt);

        // Pulsing thruster flame
        const flameLen = 18 + Math.sin(state.time * 42) * 6;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(-10, 18);
        ctx.lineTo(0, 20 + flameLen);
        ctx.lineTo(10, 18);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(-5, 18);
        ctx.lineTo(0, 18 + flameLen * 0.6);
        ctx.lineTo(5, 18);
        ctx.closePath();
        ctx.fill();

        // Wings / tail fins
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.moveTo(-10, -2);
        ctx.lineTo(-27, 20);
        ctx.lineTo(-8, 16);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(10, -2);
        ctx.lineTo(27, 20);
        ctx.lineTo(8, 16);
        ctx.closePath();
        ctx.fill();

        // Sleek glossy fuselage
        const hg = ctx.createLinearGradient(-14, 0, 14, 0);
        hg.addColorStop(0, '#38bdf8');
        hg.addColorStop(0.5, '#f8fafc');
        hg.addColorStop(1, '#38bdf8');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.moveTo(0, -29);
        ctx.quadraticCurveTo(18, -4, 14, 20);
        ctx.lineTo(-14, 20);
        ctx.quadraticCurveTo(-18, -4, 0, -29);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#0284c7';
        ctx.stroke();

        // Golden cockpit dome
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.ellipse(0, -4, 7, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.ellipse(-2.5, -8, 2.5, 4, -0.2, 0, Math.PI * 2);
        ctx.fill();

        // Bubble shield
        if (state.shield) {
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 3.5;
          ctx.fillStyle = 'rgba(74, 222, 128, 0.16)';
          ctx.beginPath();
          ctx.arc(0, -2, 34 + Math.sin(state.time * 8) * 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
        ctx.globalAlpha = 1;
      }

      function drawMegaBeam() {
        if (state.megaTimer <= 0) return;
        const pulse = 0.9 + Math.sin(state.time * 40) * 0.1;
        const bw = MEGA_WIDTH * pulse;
        const x = ship.x - bw * 0.5;
        const grad = ctx.createLinearGradient(x, 0, x + bw, 0);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
        grad.addColorStop(0.2, '#4ade80');
        grad.addColorStop(0.4, '#fde047');
        grad.addColorStop(0.6, '#ffffff');
        grad.addColorStop(0.8, '#f472b6');
        grad.addColorStop(1, 'rgba(168, 85, 247, 0.85)');
        ctx.save();
        ctx.fillStyle = grad;
        ctx.fillRect(x, 0, bw, ship.y - 16);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ship.x, ship.y - 20, bw * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function render() {
        ctx.save();
        if (state.shakeTimer > 0) {
          const s = state.shakeAmp * (state.shakeTimer / 0.35);
          ctx.translate(rand(-s, s), rand(-s, s));
        }
        drawBackground();
        drawMegaBeam();

        // Player lasers
        for (let i = 0; i < playerLasers.length; i += 1) {
          const l = playerLasers[i];
          ctx.save();
          ctx.translate(l.x, l.y);
          ctx.rotate(Math.atan2(l.vx, -l.vy));
          ctx.fillStyle = l.color;
          roundRect(ctx, -3.5, -13, 7, 24, 3.5);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          roundRect(ctx, -1.6, -10, 3.2, 16, 2);
          ctx.fill();
          ctx.restore();
        }

        // Power-up capsules
        for (let i = 0; i < powerups.length; i += 1) {
          const pu = powerups[i];
          ctx.save();
          ctx.translate(pu.x, pu.y + Math.sin(pu.phase) * 3);
          ctx.fillStyle = pu.type.bg;
          ctx.strokeStyle = pu.type.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, pu.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = '18px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pu.type.emoji, 0, 1);
          ctx.restore();
        }

        // Asteroids & saucers & boss
        for (let i = 0; i < asteroids.length; i += 1) drawAsteroid(asteroids[i]);
        for (let i = 0; i < enemies.length; i += 1) drawSaucer(enemies[i]);
        if (boss) drawBoss(boss);

        // Enemy plasma bubbles
        for (let i = 0; i < enemyShots.length; i += 1) {
          const b = enemyShots[i];
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius + 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(b.x - 2.5, b.y - 2.5, b.radius * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }

        drawShip();

        // Particles
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
          ctx.fillStyle = p.color;
          if (p.shape === 'confetti') {
            ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.35, p.size, p.size * 0.7);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;

        // Floating popups
        for (let i = 0; i < popups.length; i += 1) {
          const pop = popups[i];
          ctx.globalAlpha = clamp(pop.life / pop.maxLife, 0, 1);
          ctx.font = '900 18px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 4;
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.strokeText(pop.text, pop.x, pop.y);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, pop.x, pop.y);
        }
        ctx.globalAlpha = 1;

        // Wave banner
        if (state.bannerTimer > 0 && state.mode === 'playing') {
          ctx.save();
          ctx.globalAlpha = clamp(state.bannerTimer / 0.45, 0, 1);
          ctx.textAlign = 'center';
          ctx.font = '900 34px system-ui, sans-serif';
          ctx.lineWidth = 6;
          ctx.strokeStyle = '#1e1b4b';
          ctx.strokeText(state.bannerText, state.width * 0.5, state.height * 0.43);
          ctx.fillStyle = state.bossWave ? '#f472b6' : '#fef08a';
          ctx.fillText(state.bannerText, state.width * 0.5, state.height * 0.43);
          ctx.font = '800 16px system-ui, sans-serif';
          ctx.lineWidth = 3;
          ctx.strokeText(state.bannerSub, state.width * 0.5, state.height * 0.43 + 28);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillText(state.bannerSub, state.width * 0.5, state.height * 0.43 + 28);
          ctx.restore();
        }

        ctx.restore();
      }

      function loop(ts) {
        if (state.destroyed) return;
        if (!state.lastTs) state.lastTs = ts;
        const dt = Math.min(0.05, Math.max(0.001, (ts - state.lastTs) / 1000));
        state.lastTs = ts;
        update(dt);
        render();
        state.rafId = window.requestAnimationFrame(loop);
      }

      // Pointer & keyboard handlers
      function setTargetFromPointer(e) {
        const rect = canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        state.targetX = px;
        state.targetY = e.pointerType === 'touch' ? py - 38 : py;
      }

      function onPointerDown(e) {
        if (state.mode !== 'playing') return;
        e.preventDefault();
        if (audio) audio.unlock();
        state.dragging = true;
        state.dragPointerId = e.pointerId;
        setTargetFromPointer(e);
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        }
      }

      function onPointerMove(e) {
        if (!state.dragging || e.pointerId !== state.dragPointerId) return;
        e.preventDefault();
        setTargetFromPointer(e);
      }

      function onPointerUp(e) {
        if (e.pointerId !== state.dragPointerId) return;
        state.dragging = false;
        state.dragPointerId = null;
      }

      function onMegaClick(e) {
        e.preventDefault();
        e.stopPropagation();
        if (audio) audio.unlock();
        triggerMegaBeam();
      }

      function onKeyDown(e) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
        else if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = true;
        else if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = true;
        else if (e.code === 'Space' && state.mode === 'playing') {
          e.preventDefault();
          triggerMegaBeam();
        }
      }

      function onKeyUp(e) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
        else if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
        else if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);
      megaBtn.addEventListener('pointerdown', onMegaClick);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);

      resize();
      updateHud();
      showMenuOverlay();
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          if (state.rafId) window.cancelAnimationFrame(state.rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          canvas.removeEventListener('pointerup', onPointerUp);
          canvas.removeEventListener('pointercancel', onPointerUp);
          megaBtn.removeEventListener('pointerdown', onMegaClick);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          container.innerHTML = '';
        }
      };
    }
  };
})();
