(function () {
  'use strict';

  window.Games = window.Games || {};

  const WORLD_W = 2200;
  const WORLD_H = 1600;
  const MAX_PARTICLES = 60;
  const MAX_ORBS = 220;
  const MAX_MEGA_ORBS = 6;
  const BOT_COUNT = 10;
  const SEGMENT_SPACING = 9;
  const BASE_SPEED = 205;
  const BOOST_SPEED = 355;
  const MIN_BOOST_LENGTH = 10;

  const BOT_NAMES = [
    'NoodleBot',
    'TacoRex',
    'SparkleFox',
    'SirWiggles',
    'PixelPup',
    'BouncyBean',
    'WaffleCat',
    'TurboDuck',
    'ZestyWorm',
    'MochiZap'
  ];

  const SKINS = [
    {
      id: 'neon',
      name: 'Neon Pulse',
      emoji: '💚',
      cost: 0,
      colors: ['#22d3ee', '#4ade80', '#38bdf8'],
      glow: '#22d3ee',
      stripe: false
    },
    {
      id: 'rainbow',
      name: 'Rainbow Pop',
      emoji: '🌈',
      cost: 40,
      colors: ['#fb7185', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#c084fc'],
      glow: '#facc15',
      stripe: true
    },
    {
      id: 'lava',
      name: 'Lava Ember',
      emoji: '🌋',
      cost: 80,
      colors: ['#ef4444', '#f97316', '#fde047'],
      glow: '#fb923c',
      stripe: false
    },
    {
      id: 'galaxy',
      name: 'Cosmic Star',
      emoji: '🌌',
      cost: 130,
      colors: ['#6366f1', '#a855f7', '#38bdf8', '#f472b6'],
      glow: '#a855f7',
      stripe: true
    },
    {
      id: 'candy',
      name: 'Candy Swirl',
      emoji: '🍭',
      cost: 180,
      colors: ['#f472b6', '#ffffff', '#67e8f9', '#fde68a'],
      glow: '#f472b6',
      stripe: true
    }
  ];

  const BOT_PALETTES = [
    ['#fb7185', '#fda4af'],
    ['#fb923c', '#fde047'],
    ['#a78bfa', '#c4b5fd'],
    ['#34d399', '#6ee7b7'],
    ['#38bdf8', '#7dd3fc'],
    ['#f472b6', '#f9a8d4'],
    ['#facc15', '#fef08a'],
    ['#2dd4bf', '#99f6e4'],
    ['#818cf8', '#a5b4fc'],
    ['#fbbf24', '#fb7185']
  ];

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerpAngle(current, target, maxTurn) {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) <= maxTurn) return target;
    return current + Math.sign(diff) * maxTurn;
  }

  function getSkin(id) {
    return SKINS.find((s) => s.id === id) || SKINS[0];
  }

  function segRadius(length) {
    return clamp(11 + Math.min(length, 160) * 0.085, 11, 24);
  }

  function createSnake(opts) {
    const startLen = opts.length || 12;
    const angle = opts.angle !== undefined ? opts.angle : Math.random() * Math.PI * 2;
    const x = opts.x;
    const y = opts.y;
    const points = [];
    for (let i = 0; i < startLen * 2; i += 1) {
      points.push({
        x: x - Math.cos(angle) * i * (SEGMENT_SPACING * 0.5),
        y: y - Math.sin(angle) * i * (SEGMENT_SPACING * 0.5)
      });
    }
    return {
      id: opts.id,
      name: opts.name,
      isPlayer: !!opts.isPlayer,
      skinId: opts.skinId || 'neon',
      palette: opts.palette || ['#22d3ee', '#4ade80'],
      x,
      y,
      angle,
      targetAngle: angle,
      speed: BASE_SPEED,
      length: startLen,
      radius: segRadius(startLen),
      boosting: false,
      boostTimer: 0,
      alive: true,
      respawnTimer: 0,
      invuln: opts.isPlayer ? 2.0 : 1.0,
      points,
      aiTimer: 0.4 + Math.random() * 0.9,
      aiGoalAngle: angle,
      aiBoostCd: 2 + Math.random() * 4,
      eliminations: 0
    };
  }

  window.Games.snakeArena = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = storage.getSection('snakeArena') || {
        bestLength: 0,
        coins: 0,
        unlockedSkins: ['neon'],
        equippedSkin: 'neon'
      };

      const state = {
        mode: 'menu', // 'menu' | 'playing' | 'gameover'
        bestLength: saved.bestLength || 0,
        coins: saved.coins || 0,
        unlockedSkins: Array.isArray(saved.unlockedSkins) ? saved.unlockedSkins.slice() : ['neon'],
        equippedSkin: saved.equippedSkin || 'neon',
        shopOpen: false,
        runCoins: 0,
        runPeakLength: 12,
        runElims: 0,
        width: 800,
        height: 500,
        dpr: 1,
        time: 0,
        camX: WORLD_W / 2,
        camY: WORLD_H / 2,
        camZoom: 1,
        shake: 0,
        destroyed: false,
        rafId: 0,
        lastTs: 0,
        botSeq: 0,
        lastHudLen: -1,
        lastHudCoins: -1,
        lastHudBest: -1
      };

      if (!state.unlockedSkins.includes('neon')) state.unlockedSkins.push('neon');
      if (!state.unlockedSkins.includes(state.equippedSkin)) state.equippedSkin = 'neon';

      const orbs = [];
      const bots = [];
      const particles = [];
      const floatTexts = [];
      let player = createSnake({
        id: 'player',
        name: 'You',
        isPlayer: true,
        skinId: state.equippedSkin,
        x: WORLD_W / 2,
        y: WORLD_H / 2,
        length: 12
      });

      const input = {
        pointerId: null,
        joyOriginX: 0,
        joyOriginY: 0,
        joyCurrX: 0,
        joyCurrY: 0,
        joyActive: false,
        boostPointerId: null,
        boostHeld: false,
        keys: new Set()
      };

      // DOM Setup
      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage';
      stage.style.background = '#090f24';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Snake Arena glowing arcade game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-cyan">🐍 <span data-role="len">12</span></div>
          <div class="hud-pill hud-gold">🪙 <span data-role="coins">${state.coins}</span></div>
          <div class="hud-pill hud-pink">🏆 <span data-role="best">${state.bestLength}</span></div>
        </div>
        <button type="button" class="hud-action-btn" data-role="shop-btn">🎨 Skins</button>
      `;
      stage.appendChild(hud);

      const boostBtn = document.createElement('button');
      boostBtn.type = 'button';
      boostBtn.className = 'touch-pad-btn accent hidden';
      boostBtn.style.position = 'absolute';
      boostBtn.style.right = 'max(18px, env(safe-area-inset-right))';
      boostBtn.style.bottom = 'max(18px, env(safe-area-inset-bottom))';
      boostBtn.style.width = '90px';
      boostBtn.style.height = '90px';
      boostBtn.style.borderRadius = '50%';
      boostBtn.style.zIndex = '6';
      boostBtn.innerHTML = '⚡<span>BOOST</span>';
      stage.appendChild(boostBtn);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const ctx = canvas.getContext('2d');
      const lenEl = hud.querySelector('[data-role="len"]');
      const coinsEl = hud.querySelector('[data-role="coins"]');
      const bestEl = hud.querySelector('[data-role="best"]');
      const shopBtn = hud.querySelector('[data-role="shop-btn"]');

      function saveProgress() {
        storage.updateSection('snakeArena', {
          bestLength: state.bestLength,
          coins: state.coins,
          unlockedSkins: state.unlockedSkins.slice(),
          equippedSkin: state.equippedSkin
        });
        if (onStatsChange) onStatsChange();
      }

      function updateHud(force) {
        const curLen = Math.floor(player.length);
        if (force || curLen !== state.lastHudLen) {
          state.lastHudLen = curLen;
          lenEl.textContent = curLen;
        }
        if (force || state.coins !== state.lastHudCoins) {
          state.lastHudCoins = state.coins;
          coinsEl.textContent = state.coins;
        }
        if (force || state.bestLength !== state.lastHudBest) {
          state.lastHudBest = state.bestLength;
          bestEl.textContent = state.bestLength;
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
      }

      function spawnOrb(x, y, value, color, isMega, isTrail) {
        if (orbs.length >= MAX_ORBS && !isMega) return;
        const huePalette = ['#22d3ee', '#4ade80', '#facc15', '#fb7185', '#c084fc', '#fb923c'];
        orbs.push({
          x: clamp(x, 60, WORLD_W - 60),
          y: clamp(y, 60, WORLD_H - 60),
          r: isMega ? 16 : isTrail ? 5.5 : 5 + Math.min(value, 5) * 1.4,
          value: value || 1,
          color: color || huePalette[Math.floor(Math.random() * huePalette.length)],
          isMega: !!isMega,
          isTrail: !!isTrail,
          phase: Math.random() * Math.PI * 2,
          life: isTrail ? 26 : 999
        });
      }

      function refillOrbs() {
        let regularCount = 0;
        let megaCount = 0;
        for (let i = 0; i < orbs.length; i += 1) {
          if (orbs[i].isMega) megaCount += 1;
          else if (!orbs[i].isTrail) regularCount += 1;
        }
        while (regularCount < 125) {
          spawnOrb(
            80 + Math.random() * (WORLD_W - 160),
            80 + Math.random() * (WORLD_H - 160),
            Math.random() < 0.16 ? 2 : 1,
            null,
            false,
            false
          );
          regularCount += 1;
        }
        while (megaCount < MAX_MEGA_ORBS) {
          spawnOrb(
            180 + Math.random() * (WORLD_W - 360),
            180 + Math.random() * (WORLD_H - 360),
            6,
            '#fde047',
            true,
            false
          );
          megaCount += 1;
        }
      }

      function spawnBurst(x, y, color, count) {
        const n = Math.min(count, 12);
        for (let i = 0; i < n; i += 1) {
          if (particles.length >= MAX_PARTICLES) particles.shift();
          const a = Math.random() * Math.PI * 2;
          const sp = 55 + Math.random() * 170;
          particles.push({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            r: 3 + Math.random() * 4.5,
            color,
            life: 0.45 + Math.random() * 0.35,
            maxLife: 0.8
          });
        }
      }

      function addFloatText(x, y, text, color) {
        if (floatTexts.length > 14) floatTexts.shift();
        floatTexts.push({ x, y, text, color: color || '#fef08a', life: 1.0, maxLife: 1.0 });
      }

      function spawnBot(index) {
        state.botSeq += 1;
        let x = 200 + Math.random() * (WORLD_W - 400);
        let y = 200 + Math.random() * (WORLD_H - 400);
        for (let tries = 0; tries < 6; tries += 1) {
          const dx = x - player.x;
          const dy = y - player.y;
          if (dx * dx + dy * dy > 280 * 280) break;
          x = 180 + Math.random() * (WORLD_W - 360);
          y = 180 + Math.random() * (WORLD_H - 360);
        }
        const pal = BOT_PALETTES[index % BOT_PALETTES.length];
        return createSnake({
          id: 'bot-' + state.botSeq,
          name: BOT_NAMES[index % BOT_NAMES.length],
          isPlayer: false,
          palette: pal,
          x,
          y,
          length: 10 + Math.floor(Math.random() * 18)
        });
      }

      function initArena(resetPlayer) {
        orbs.length = 0;
        particles.length = 0;
        floatTexts.length = 0;
        bots.length = 0;
        if (resetPlayer) {
          player = createSnake({
            id: 'player',
            name: 'You',
            isPlayer: true,
            skinId: state.equippedSkin,
            x: WORLD_W / 2,
            y: WORLD_H / 2,
            length: 12,
            angle: 0
          });
        }
        for (let i = 0; i < BOT_COUNT; i += 1) {
          bots.push(spawnBot(i));
        }
        refillOrbs();
        state.camX = player.x;
        state.camY = player.y;
      }

      function dropSnakeOrbs(snake) {
        const step = Math.max(2, Math.floor(snake.points.length / Math.min(26, Math.max(8, Math.floor(snake.length * 0.7)))));
        const skinColor = snake.isPlayer ? getSkin(snake.skinId).colors[0] : snake.palette[0];
        for (let i = 0; i < snake.points.length; i += step) {
          const p = snake.points[i];
          spawnOrb(
            p.x + (Math.random() - 0.5) * 18,
            p.y + (Math.random() - 0.5) * 18,
            2,
            skinColor,
            false,
            false
          );
        }
        spawnBurst(snake.x, snake.y, skinColor, 12);
      }

      function eliminateSnake(snake, killer) {
        if (!snake.alive) return;
        snake.alive = false;
        dropSnakeOrbs(snake);
        if (killer && killer.isPlayer) {
          state.runElims += 1;
          const bonusCoins = 5;
          state.coins += bonusCoins;
          state.runCoins += bonusCoins;
          addFloatText(snake.x, snake.y - 20, '+5 🪙 KO!', '#fde047');
          audio.playSparkle();
          saveProgress();
        }
        if (snake.isPlayer) {
          state.shake = 0.35;
          audio.playBonk();
          const finalLen = Math.floor(Math.max(state.runPeakLength, player.length));
          if (finalLen > state.bestLength) {
            state.bestLength = finalLen;
          }
          saveProgress();
          state.mode = 'gameover';
          boostBtn.classList.add('hidden');
          input.joyActive = false;
          input.boostHeld = false;
          boostBtn.classList.remove('pressed');
          renderOverlay();
          updateHud(true);
        } else {
          snake.respawnTimer = 2.6 + Math.random() * 1.6;
        }
      }

      function startGame() {
        audio.unlock();
        audio.playClick();
        state.shopOpen = false;
        state.runCoins = 0;
        state.runElims = 0;
        state.runPeakLength = 12;
        state.mode = 'playing';
        initArena(true);
        boostBtn.classList.remove('hidden');
        overlay.classList.add('hidden');
        updateHud(true);
      }

      function renderShopOverlay() {
        const tilesHtml = SKINS.map((skin) => {
          const unlocked = state.unlockedSkins.includes(skin.id);
          const equipped = state.equippedSkin === skin.id;
          const affordable = state.coins >= skin.cost;
          const cls = equipped ? 'equipped' : (!unlocked && !affordable ? 'locked' : '');
          const meta = equipped ? 'Equipped' : unlocked ? 'Tap to wear' : `🪙 ${skin.cost}`;
          return `
            <button type="button" class="shop-tile ${cls}" data-skin="${skin.id}">
              <span class="shop-emoji">${skin.emoji}</span>
              <span class="shop-name">${skin.name}</span>
              <span class="shop-meta">${meta}</span>
            </button>
          `;
        }).join('');

        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card wide">
            <div class="overlay-emoji">🎨</div>
            <h2 class="overlay-title">Snake Skins Shop</h2>
            <p class="overlay-sub">Collect coins from glowing orbs &amp; friendly KOs!</p>
            <div class="overlay-stats">
              <span>🪙 Coins: <strong>${state.coins}</strong></span>
              <span>🏆 Best Length: <strong>${state.bestLength}</strong></span>
            </div>
            <div class="shop-grid">${tilesHtml}</div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-action="close-shop">${state.mode === 'menu' ? '▶ Play!' : 'Done'}</button>
            </div>
          </div>
        `;

        overlay.querySelectorAll('[data-skin]').forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            const id = btn.getAttribute('data-skin');
            const skin = getSkin(id);
            if (state.unlockedSkins.includes(id)) {
              state.equippedSkin = id;
              player.skinId = id;
              audio.playClick();
              saveProgress();
              renderShopOverlay();
            } else if (state.coins >= skin.cost) {
              state.coins -= skin.cost;
              state.unlockedSkins.push(id);
              state.equippedSkin = id;
              player.skinId = id;
              audio.playWin();
              saveProgress();
              updateHud(true);
              renderShopOverlay();
            } else {
              audio.playBonk();
            }
          });
        });

        overlay.querySelector('[data-action="close-shop"]').addEventListener('click', () => {
          audio.unlock();
          state.shopOpen = false;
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
        if (state.shopOpen) {
          renderShopOverlay();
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
              <div class="overlay-emoji">🐍✨</div>
              <h2 class="overlay-title">Snake Arena</h2>
              <p class="overlay-sub">Drag anywhere to steer, hold ⚡ BOOST to dash! Grab glowing orbs &amp; crown mega-orbs. Never bump your own tail!</p>
              <div class="overlay-stats">
                <span>🏆 Best: <strong>${state.bestLength}</strong></span>
                <span>🪙 Coins: <strong>${state.coins}</strong></span>
              </div>
              <div class="overlay-actions">
                <button type="button" class="big-play-btn" data-action="play">▶ Play!</button>
                <button type="button" class="secondary-btn" data-action="shop">🎨 Skins</button>
              </div>
            </div>
          `;
        } else {
          overlay.innerHTML = `
            <div class="overlay-card">
              <div class="overlay-emoji">🌟</div>
              <h2 class="overlay-title">Awesome Run!</h2>
              <p class="overlay-sub">Out-wiggle the bots and grow even bigger next time!</p>
              <div class="overlay-stats">
                <span>📏 Peak: <strong>${Math.floor(state.runPeakLength)}</strong></span>
                <span>🏆 Best: <strong>${state.bestLength}</strong></span>
                <span>🪙 Earned: <strong>+${state.runCoins}</strong></span>
                <span>💥 KOs: <strong>${state.runElims}</strong></span>
              </div>
              <div class="overlay-actions">
                <button type="button" class="big-play-btn" data-action="play">↻ Play Again</button>
                <button type="button" class="secondary-btn" data-action="shop">🎨 Skins</button>
              </div>
            </div>
          `;
        }

        overlay.querySelector('[data-action="play"]').addEventListener('click', startGame);
        overlay.querySelector('[data-action="shop"]').addEventListener('click', () => {
          audio.unlock();
          audio.playClick();
          state.shopOpen = true;
          renderShopOverlay();
        });
      }

      function updateBotAI(bot, dt) {
        bot.aiTimer -= dt;
        bot.aiBoostCd -= dt;

        // Avoid arena boundary gently
        const margin = 175;
        let steerWall = false;
        let desired = bot.aiGoalAngle;
        if (bot.x < margin) {
          desired = 0;
          steerWall = true;
        } else if (bot.x > WORLD_W - margin) {
          desired = Math.PI;
          steerWall = true;
        } else if (bot.y < margin) {
          desired = Math.PI * 0.5;
          steerWall = true;
        } else if (bot.y > WORLD_H - margin) {
          desired = -Math.PI * 0.5;
          steerWall = true;
        }

        if (!steerWall && bot.aiTimer <= 0) {
          bot.aiTimer = 0.25 + Math.random() * 0.45;
          // Seek nearest attractive orb
          let bestOrb = null;
          let bestScore = Infinity;
          for (let i = 0; i < orbs.length; i += 1) {
            const o = orbs[i];
            const dx = o.x - bot.x;
            const dy = o.y - bot.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > 360 * 360 && !o.isMega) continue;
            const weight = o.isMega ? 0.28 : 1 / (o.value || 1);
            const sc = d2 * weight;
            if (sc < bestScore) {
              bestScore = sc;
              bestOrb = o;
            }
          }
          if (bestOrb) {
            desired = Math.atan2(bestOrb.y - bot.y, bestOrb.x - bot.x);
          } else {
            desired = bot.angle + (Math.random() - 0.5) * 1.4;
          }
          bot.aiGoalAngle = desired;
        }

        // Dodge nearby snake bodies ahead
        const lookX = bot.x + Math.cos(bot.angle) * 68;
        const lookY = bot.y + Math.sin(bot.angle) * 68;
        const all = [player].concat(bots);
        let danger = false;
        for (let s = 0; s < all.length && !danger; s += 1) {
          const other = all[s];
          if (!other.alive || other.id === bot.id) continue;
          const step = 3;
          for (let j = 0; j < other.points.length; j += step) {
            const p = other.points[j];
            const dx = lookX - p.x;
            const dy = lookY - p.y;
            if (dx * dx + dy * dy < (other.radius + bot.radius + 26) * (other.radius + bot.radius + 26)) {
              const away = Math.atan2(bot.y - p.y, bot.x - p.x);
              desired = away;
              bot.aiGoalAngle = away;
              danger = true;
              break;
            }
          }
        }

        bot.targetAngle = desired;
        bot.boosting = danger && bot.length > 16 && bot.aiBoostCd <= 0;
        if (bot.boosting) {
          bot.aiBoostCd = 3 + Math.random() * 3;
        }
      }

      function stepSnake(snake, dt) {
        if (!snake.alive) return;
        if (snake.invuln > 0) snake.invuln = Math.max(0, snake.invuln - dt);

        const canBoost = snake.boosting && snake.length > MIN_BOOST_LENGTH;
        const targetSpeed = canBoost ? BOOST_SPEED : BASE_SPEED;
        snake.speed += (targetSpeed - snake.speed) * Math.min(1, dt * 8);

        const turnRate = canBoost ? 3.5 : 4.2;
        snake.angle = lerpAngle(snake.angle, snake.targetAngle, turnRate * dt);

        snake.x += Math.cos(snake.angle) * snake.speed * dt;
        snake.y += Math.sin(snake.angle) * snake.speed * dt;

        // Soft bounce inside wall for bots; wall bonk for player only at hard outer rim
        const pad = snake.radius + 6;
        if (snake.x < pad || snake.x > WORLD_W - pad || snake.y < pad || snake.y > WORLD_H - pad) {
          if (snake.isPlayer) {
            if (snake.invuln > 0) {
              snake.x = clamp(snake.x, pad, WORLD_W - pad);
              snake.y = clamp(snake.y, pad, WORLD_H - pad);
            } else {
              // Gentle wall slide for kids instead of instant rage death!
              snake.x = clamp(snake.x, pad, WORLD_W - pad);
              snake.y = clamp(snake.y, pad, WORLD_H - pad);
              const centerAngle = Math.atan2(WORLD_H / 2 - snake.y, WORLD_W / 2 - snake.x);
              snake.angle = lerpAngle(snake.angle, centerAngle, dt * 5);
            }
          } else {
            snake.x = clamp(snake.x, pad, WORLD_W - pad);
            snake.y = clamp(snake.y, pad, WORLD_H - pad);
            snake.angle = Math.atan2(WORLD_H / 2 - snake.y, WORLD_W / 2 - snake.x);
          }
        }

        // Boost drops glowing trail orbs
        if (canBoost) {
          snake.boostTimer += dt;
          if (snake.boostTimer >= 0.14) {
            snake.boostTimer = 0;
            snake.length = Math.max(MIN_BOOST_LENGTH, snake.length - 0.35);
            const tail = snake.points[snake.points.length - 1];
            if (tail) {
              const col = snake.isPlayer ? getSkin(snake.skinId).glow : snake.palette[1];
              spawnOrb(tail.x, tail.y, 1, col, false, true);
            }
          }
        }

        snake.radius = segRadius(snake.length);

        // Update body follow chain
        const points = snake.points;
        points[0].x = snake.x;
        points[0].y = snake.y;
        const desiredPoints = Math.min(260, Math.max(12, Math.floor(snake.length * 2)));
        while (points.length < desiredPoints) {
          const last = points[points.length - 1];
          points.push({ x: last.x, y: last.y });
        }
        if (points.length > desiredPoints) {
          points.length = desiredPoints;
        }
        const segLen = SEGMENT_SPACING * 0.55;
        for (let i = 1; i < points.length; i += 1) {
          const prev = points[i - 1];
          const cur = points[i];
          const dx = cur.x - prev.x;
          const dy = cur.y - prev.y;
          const dist = Math.hypot(dx, dy);
          if (dist > segLen) {
            const inv = segLen / dist;
            cur.x = prev.x + dx * inv;
            cur.y = prev.y + dy * inv;
          }
        }

        // Eat orbs
        const eatR = snake.radius + 14;
        for (let i = orbs.length - 1; i >= 0; i -= 1) {
          const o = orbs[i];
          const dx = o.x - snake.x;
          const dy = o.y - snake.y;
          const distSq = dx * dx + dy * dy;
          // Gentle magnetic pull when close
          if (distSq < (eatR + 36) * (eatR + 36)) {
            const d = Math.max(1, Math.sqrt(distSq));
            o.x -= (dx / d) * 260 * dt;
            o.y -= (dy / d) * 260 * dt;
          }
          if (distSq < (eatR + o.r) * (eatR + o.r)) {
            snake.length = Math.min(220, snake.length + o.value * 0.65);
            if (snake.isPlayer) {
              if (player.length > state.runPeakLength) state.runPeakLength = player.length;
              if (Math.floor(player.length) > state.bestLength) {
                state.bestLength = Math.floor(player.length);
              }
              if (o.isMega) {
                state.coins += 3;
                state.runCoins += 3;
                addFloatText(o.x, o.y - 12, '👑 +3 🪙', '#fde047');
                audio.playSparkle();
                spawnBurst(o.x, o.y, '#fde047', 10);
                saveProgress();
              } else if (!o.isTrail) {
                state.coins += 1;
                state.runCoins += 1;
                audio.playCoin();
                spawnBurst(o.x, o.y, o.color, 4);
              }
            }
            orbs.splice(i, 1);
          }
        }
      }

      function checkCollisions() {
        const all = [player].concat(bots);
        for (let a = 0; a < all.length; a += 1) {
          const attacker = all[a];
          if (!attacker.alive || attacker.invuln > 0) continue;
          // Skip player death when not playing
          if (attacker.isPlayer && state.mode !== 'playing') continue;

          for (let b = 0; b < all.length; b += 1) {
            const target = all[b];
            if (!target.alive || target.id === attacker.id) continue; // NEVER collide with own tail!
            const startIdx = 4;
            for (let j = startIdx; j < target.points.length; j += 2) {
              const p = target.points[j];
              const dx = attacker.x - p.x;
              const dy = attacker.y - p.y;
              const hitR = attacker.radius * 0.68 + target.radius * 0.72;
              if (dx * dx + dy * dy < hitR * hitR) {
                eliminateSnake(attacker, target);
                break;
              }
            }
            if (!attacker.alive) break;
          }
        }
      }

      function update(dt) {
        state.time += dt;
        if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);

        // Update keyboard steering for player
        if (state.mode === 'playing' && !state.shopOpen) {
          let kx = 0;
          let ky = 0;
          if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) kx -= 1;
          if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) kx += 1;
          if (input.keys.has('ArrowUp') || input.keys.has('KeyW')) ky -= 1;
          if (input.keys.has('ArrowDown') || input.keys.has('KeyS')) ky += 1;

          if (input.joyActive) {
            const dx = input.joyCurrX - input.joyOriginX;
            const dy = input.joyCurrY - input.joyOriginY;
            if (dx * dx + dy * dy > 36) {
              player.targetAngle = Math.atan2(dy, dx);
            }
          } else if (kx !== 0 || ky !== 0) {
            player.targetAngle = Math.atan2(ky, kx);
          }

          player.boosting = input.boostHeld || input.keys.has('Space') || input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
          stepSnake(player, dt);
        } else if (state.mode === 'menu') {
          // Animated attract demo snake
          player.targetAngle = Math.sin(state.time * 0.55) * 0.9 + state.time * 0.28;
          player.boosting = false;
          stepSnake(player, dt);
        }

        // Update bots
        for (let i = 0; i < bots.length; i += 1) {
          const b = bots[i];
          if (b.alive) {
            updateBotAI(b, dt);
            stepSnake(b, dt);
          } else {
            b.respawnTimer -= dt;
            if (b.respawnTimer <= 0) {
              bots[i] = spawnBot(i);
            }
          }
        }

        if (state.mode === 'playing' && !state.shopOpen) {
          checkCollisions();
        }

        // Expire trail orbs
        for (let i = orbs.length - 1; i >= 0; i -= 1) {
          if (orbs[i].isTrail) {
            orbs[i].life -= dt;
            if (orbs[i].life <= 0) orbs.splice(i, 1);
          }
        }
        if (Math.random() < dt * 2.5) refillOrbs();

        // Particles
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            particles.splice(i, 1);
          } else {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.92;
            p.vy *= 0.92;
          }
        }

        // Float texts
        for (let i = floatTexts.length - 1; i >= 0; i -= 1) {
          const f = floatTexts[i];
          f.life -= dt;
          f.y -= 36 * dt;
          if (f.life <= 0) floatTexts.splice(i, 1);
        }

        // Camera smooth follow + slight zoom out as snake grows
        const targetZoom = clamp(1.06 - (player.length - 12) * 0.0022, 0.72, 1.06);
        state.camZoom += (targetZoom - state.camZoom) * Math.min(1, dt * 3);
        state.camX += (player.x - state.camX) * Math.min(1, dt * 7);
        state.camY += (player.y - state.camY) * Math.min(1, dt * 7);

        if (state.mode === 'playing') updateHud(false);
      }

      function drawBackground() {
        const w = state.width;
        const h = state.height;
        ctx.fillStyle = '#070b1a';
        ctx.fillRect(0, 0, w, h);

        // World transform
        ctx.save();
        const shakeX = state.shake > 0 ? (Math.random() - 0.5) * 14 * state.shake : 0;
        const shakeY = state.shake > 0 ? (Math.random() - 0.5) * 14 * state.shake : 0;
        ctx.translate(w / 2 + shakeX, h / 2 + shakeY);
        ctx.scale(state.camZoom, state.camZoom);
        ctx.translate(-state.camX, -state.camY);

        // Arena floor gradient
        const grad = ctx.createRadialGradient(WORLD_W / 2, WORLD_H / 2, 100, WORLD_W / 2, WORLD_H / 2, WORLD_W * 0.65);
        grad.addColorStop(0, '#131d40');
        grad.addColorStop(1, '#090f24');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Crisp subtle dot/hex grid
        const grid = 64;
        const halfW = (w / 2) / state.camZoom + grid;
        const halfH = (h / 2) / state.camZoom + grid;
        const minX = Math.max(0, Math.floor((state.camX - halfW) / grid) * grid);
        const maxX = Math.min(WORLD_W, Math.ceil((state.camX + halfW) / grid) * grid);
        const minY = Math.max(0, Math.floor((state.camY - halfH) / grid) * grid);
        const maxY = Math.min(WORLD_H, Math.ceil((state.camY + halfH) / grid) * grid);

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let gx = minX; gx <= maxX; gx += grid) {
          ctx.moveTo(gx, minY);
          ctx.lineTo(gx, maxY);
        }
        for (let gy = minY; gy <= maxY; gy += grid) {
          ctx.moveTo(minX, gy);
          ctx.lineTo(maxX, gy);
        }
        ctx.stroke();

        // Subtle glowing intersection dots
        ctx.fillStyle = 'rgba(125, 211, 252, 0.16)';
        for (let gx = minX; gx <= maxX; gx += grid) {
          for (let gy = minY; gy <= maxY; gy += grid) {
            ctx.beginPath();
            ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Glowing arena boundary wall
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 8;
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 18;
        ctx.strokeRect(4, 4, WORLD_W - 8, WORLD_H - 8);
        ctx.shadowBlur = 0;

        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 2;
        ctx.strokeRect(4, 4, WORLD_W - 8, WORLD_H - 8);

        // Draw Orbs
        const viewLeft = state.camX - halfW - 24;
        const viewRight = state.camX + halfW + 24;
        const viewTop = state.camY - halfH - 24;
        const viewBottom = state.camY + halfH + 24;
        for (let i = 0; i < orbs.length; i += 1) {
          const o = orbs[i];
          if (o.x < viewLeft || o.x > viewRight || o.y < viewTop || o.y > viewBottom) continue;
          const pulse = 1 + Math.sin(state.time * (o.isMega ? 6 : 4) + o.phase) * (o.isMega ? 0.16 : 0.1);
          const rr = o.r * pulse;
          ctx.fillStyle = o.color;
          ctx.globalAlpha = o.isMega ? 0.35 : 0.25;
          ctx.beginPath();
          ctx.arc(o.x, o.y, rr * 1.9, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(o.x, o.y, rr, 0, Math.PI * 2);
          ctx.fill();

          // Gloss highlight
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath();
          ctx.arc(o.x - rr * 0.28, o.y - rr * 0.28, rr * 0.34, 0, Math.PI * 2);
          ctx.fill();

          if (o.isMega) {
            ctx.font = 'bold 16px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('👑', o.x, o.y + 1);
          }
        }

        // Draw Bots then Player
        for (let i = 0; i < bots.length; i += 1) {
          if (bots[i].alive) drawSnake(bots[i]);
        }
        if (player.alive) drawSnake(player);

        // Draw Particles
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Draw Floating Texts
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < floatTexts.length; i += 1) {
          const f = floatTexts[i];
          ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
          ctx.font = '900 18px system-ui, sans-serif';
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.lineWidth = 4;
          ctx.strokeText(f.text, f.x, f.y);
          ctx.fillStyle = f.color;
          ctx.fillText(f.text, f.x, f.y);
        }
        ctx.globalAlpha = 1;

        ctx.restore();
      }

      function drawSnake(snake) {
        const skin = snake.isPlayer ? getSkin(snake.skinId) : null;
        const pts = snake.points;
        const r = snake.radius;
        const isInvulnBlink = snake.invuln > 0 && Math.floor(state.time * 10) % 2 === 0;
        if (isInvulnBlink && snake.isPlayer) ctx.globalAlpha = 0.65;

        // Draw from tail to head
        for (let i = pts.length - 1; i >= 0; i -= 1) {
          const p = pts[i];
          const t = i / pts.length;
          const sr = r * (0.68 + (1 - t) * 0.34);
          let color;
          if (skin) {
            const idx = skin.stripe ? Math.floor(i / 2) % skin.colors.length : Math.floor((i / 6 + state.time * 1.5) % skin.colors.length);
            color = skin.colors[idx];
          } else {
            color = i % 4 < 2 ? snake.palette[0] : snake.palette[1];
          }

          if (snake.boosting && i % 3 === 0) {
            ctx.fillStyle = skin ? skin.glow : snake.palette[0];
            ctx.globalAlpha = isInvulnBlink ? 0.16 : 0.28;
            ctx.beginPath();
            ctx.arc(p.x, p.y, sr * 1.48, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = isInvulnBlink && snake.isPlayer ? 0.65 : 1;
          }

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, sr, 0, Math.PI * 2);
          ctx.fill();

          // Gloss top highlight on every 2nd segment
          if (i % 2 === 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.beginPath();
            ctx.arc(p.x - sr * 0.22, p.y - sr * 0.24, sr * 0.44, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Cute glossy eyes on head
        const hx = pts[0].x;
        const hy = pts[0].y;
        const eyeDist = r * 0.46;
        const eyeFwd = r * 0.34;
        const eyeR = Math.max(4, r * 0.34);
        for (let side = -1; side <= 1; side += 2) {
          const ex = hx + Math.cos(snake.angle) * eyeFwd + Math.cos(snake.angle + side * Math.PI * 0.5) * eyeDist;
          const ey = hy + Math.sin(snake.angle) * eyeFwd + Math.sin(snake.angle + side * Math.PI * 0.5) * eyeDist;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
          ctx.fill();

          const px = ex + Math.cos(snake.angle) * (eyeR * 0.36);
          const py = ey + Math.sin(snake.angle) * (eyeR * 0.36);
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(px, py, eyeR * 0.54, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(px - eyeR * 0.16, py - eyeR * 0.16, eyeR * 0.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Little cute smile / tongue flicker on player
        if (snake.isPlayer && snake.boosting) {
          const tx = hx + Math.cos(snake.angle) * (r + 8);
          const ty = hy + Math.sin(snake.angle) * (r + 8);
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(hx + Math.cos(snake.angle) * (r * 0.8), hy + Math.sin(snake.angle) * (r * 0.8));
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }

        ctx.globalAlpha = 1;

        // Nameplate for bots
        if (!snake.isPlayer) {
          ctx.font = '800 12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.strokeStyle = 'rgba(15,23,42,0.75)';
          ctx.lineWidth = 3;
          ctx.strokeText(snake.name, hx, hy - r - 10);
          ctx.fillText(snake.name, hx, hy - r - 10);
        }
      }

      function drawOverlaysOnCanvas() {
        if (state.mode !== 'playing') return;
        const w = state.width;
        const h = state.height;

        // Top-Right Live Top-5 Leaderboard
        const ranked = [player].concat(bots).filter((s) => s.alive).sort((a, b) => b.length - a.length).slice(0, 5);
        const lbW = Math.min(176, Math.max(138, w * 0.2));
        const lbH = 26 + ranked.length * 20;
        const lbX = w - lbW - 12;
        const lbY = 58;

        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
        ctx.lineWidth = 1.5;
        roundRect(ctx, lbX, lbY, lbW, lbH, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.font = '900 11px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('🏆 TOP 5', lbX + 10, lbY + 16);

        ranked.forEach((s, idx) => {
          const yy = lbY + 34 + idx * 20;
          ctx.fillStyle = s.isPlayer ? '#4ade80' : '#e2e8f0';
          ctx.font = s.isPlayer ? '900 11px system-ui, sans-serif' : '700 11px system-ui, sans-serif';
          const label = `${idx + 1}. ${s.name}`;
          ctx.textAlign = 'left';
          ctx.fillText(label.slice(0, 14), lbX + 10, yy);
          ctx.textAlign = 'right';
          ctx.fillText(String(Math.floor(s.length)), lbX + lbW - 10, yy);
        });
        ctx.restore();

        // Bottom-Left Corner Mini-Map
        const mmW = Math.min(126, Math.max(96, w * 0.16));
        const mmH = mmW * (WORLD_H / WORLD_W);
        const mmX = 12;
        const mmY = h - mmH - 12;

        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
        ctx.lineWidth = 2;
        roundRect(ctx, mmX, mmY, mmW, mmH, 10);
        ctx.fill();
        ctx.stroke();

        // Bot dots
        for (let i = 0; i < bots.length; i += 1) {
          const b = bots[i];
          if (!b.alive) continue;
          ctx.fillStyle = b.palette[0];
          ctx.beginPath();
          ctx.arc(mmX + (b.x / WORLD_W) * mmW, mmY + (b.y / WORLD_H) * mmH, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Player dot
        if (player.alive) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(mmX + (player.x / WORLD_W) * mmW, mmY + (player.y / WORLD_H) * mmH, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22d3ee';
          ctx.beginPath();
          ctx.arc(mmX + (player.x / WORLD_W) * mmW, mmY + (player.y / WORLD_H) * mmH, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Virtual Floating Joystick Ring
        if (input.joyActive) {
          const ox = input.joyOriginX;
          const oy = input.joyOriginY;
          const dx = input.joyCurrX - ox;
          const dy = input.joyCurrY - oy;
          const maxR = 46;
          const dist = Math.hypot(dx, dy);
          const kx = dist > maxR ? ox + (dx / dist) * maxR : input.joyCurrX;
          const ky = dist > maxR ? oy + (dy / dist) * maxR : input.joyCurrY;

          ctx.save();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(ox, oy, maxR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
          ctx.beginPath();
          ctx.arc(kx, ky, 19, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      function roundRect(c, x, y, w, h, r) {
        c.beginPath();
        c.moveTo(x + r, y);
        c.arcTo(x + w, y, x + w, y + h, r);
        c.arcTo(x + w, y + h, x, y + h, r);
        c.arcTo(x, y + h, x, y, r);
        c.arcTo(x, y, x + w, y, r);
        c.closePath();
      }

      function draw() {
        drawBackground();
        drawOverlaysOnCanvas();
      }

      function loop(ts) {
        if (state.destroyed) return;
        const dt = Math.min(0.05, Math.max(0.001, (ts - (state.lastTs || ts)) / 1000));
        state.lastTs = ts;
        update(dt);
        draw();
        state.rafId = requestAnimationFrame(loop);
      }

      // Pointer & keyboard handlers
      function onCanvasPointerDown(e) {
        if (state.mode !== 'playing' || state.shopOpen) return;
        e.preventDefault();
        audio.unlock();
        if (input.pointerId === null) {
          const rect = canvas.getBoundingClientRect();
          input.pointerId = e.pointerId;
          input.joyOriginX = e.clientX - rect.left;
          input.joyOriginY = e.clientY - rect.top;
          input.joyCurrX = input.joyOriginX;
          input.joyCurrY = input.joyOriginY;
          input.joyActive = true;
          try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        }
      }

      function onCanvasPointerMove(e) {
        if (e.pointerId !== input.pointerId || !input.joyActive) return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        input.joyCurrX = e.clientX - rect.left;
        input.joyCurrY = e.clientY - rect.top;
      }

      function onCanvasPointerUp(e) {
        if (e.pointerId === input.pointerId) {
          input.pointerId = null;
          input.joyActive = false;
        }
      }

      function onBoostDown(e) {
        e.preventDefault();
        e.stopPropagation();
        audio.unlock();
        input.boostPointerId = e.pointerId;
        input.boostHeld = true;
        boostBtn.classList.add('pressed');
        try { boostBtn.setPointerCapture(e.pointerId); } catch (_) {}
      }

      function onBoostUp(e) {
        if (input.boostPointerId === null || e.pointerId === input.boostPointerId) {
          input.boostPointerId = null;
          input.boostHeld = false;
          boostBtn.classList.remove('pressed');
        }
      }

      function onKeyDown(e) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          e.preventDefault();
        }
        input.keys.add(e.code);
      }

      function onKeyUp(e) {
        input.keys.delete(e.code);
      }

      function onShopClick() {
        audio.unlock();
        audio.playClick();
        state.shopOpen = true;
        renderShopOverlay();
      }

      shopBtn.addEventListener('click', onShopClick);
      canvas.addEventListener('pointerdown', onCanvasPointerDown);
      canvas.addEventListener('pointermove', onCanvasPointerMove);
      canvas.addEventListener('pointerup', onCanvasPointerUp);
      canvas.addEventListener('pointercancel', onCanvasPointerUp);
      boostBtn.addEventListener('pointerdown', onBoostDown);
      boostBtn.addEventListener('pointerup', onBoostUp);
      boostBtn.addEventListener('pointercancel', onBoostUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);

      resize();
      initArena(true);
      updateHud(true);
      renderOverlay();
      state.rafId = requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          cancelAnimationFrame(state.rafId);
          shopBtn.removeEventListener('click', onShopClick);
          canvas.removeEventListener('pointerdown', onCanvasPointerDown);
          canvas.removeEventListener('pointermove', onCanvasPointerMove);
          canvas.removeEventListener('pointerup', onCanvasPointerUp);
          canvas.removeEventListener('pointercancel', onCanvasPointerUp);
          boostBtn.removeEventListener('pointerdown', onBoostDown);
          boostBtn.removeEventListener('pointerup', onBoostUp);
          boostBtn.removeEventListener('pointercancel', onBoostUp);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          container.innerHTML = '';
        }
      };
    }
  };
})();
