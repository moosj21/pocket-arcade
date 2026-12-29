(function () {
  'use strict';

  window.Games = window.Games || {};

  const SKINS = [
    { id: 'builder', name: 'Builder Cub', emoji: '🧱', cost: 0, head: '#fde68a', body: '#38bdf8', accent: '#f97316', eyes: '#1e293b' },
    { id: 'robocat', name: 'Robo-Cat', emoji: '🐱', cost: 25, head: '#e2e8f0', body: '#64748b', accent: '#22d3ee', eyes: '#06b6d4' },
    { id: 'knight', name: 'Mini Knight', emoji: '🛡️', cost: 50, head: '#cbd5e1', body: '#475569', accent: '#facc15', eyes: '#fef08a' },
    { id: 'dragon', name: 'Baby Dragon', emoji: '🐉', cost: 80, head: '#4ade80', body: '#16a34a', accent: '#f97316', eyes: '#fef08a' },
    { id: 'llama', name: 'Golden Llama', emoji: '🦙', cost: 110, head: '#fef08a', body: '#f59e0b', accent: '#a855f7', eyes: '#1e1b4b' }
  ];

  const MAX_PARTICLES = 60;

  window.Games.blockyDash = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = storage.getSection('blockyDash') || {
        bestScore: 0,
        emeralds: 0,
        unlockedSkins: ['builder'],
        equippedSkin: 'builder'
      };

      const state = {
        mode: 'menu', // 'menu' | 'playing' | 'gameover'
        score: 0,
        runEmeralds: 0,
        bestScore: saved.bestScore || 0,
        emeralds: saved.emeralds || 0,
        unlockedSkins: Array.isArray(saved.unlockedSkins) ? saved.unlockedSkins.slice() : ['builder'],
        equippedSkin: saved.equippedSkin || 'builder',
        width: 800,
        height: 500,
        groundY: 400,
        dpr: 1,
        time: 0,
        speed: 290,
        turboTimer: 0,
        shield: false,
        combo: 0,
        comboTimer: 0,
        spawnTimer: 0.9,
        lootTimer: 0.65,
        shopOpen: false,
        destroyed: false,
        rafId: 0,
        lastTs: 0
      };

      const player = {
        x: 150,
        y: 350,
        w: 42,
        h: 46,
        vy: 0,
        jumps: 0,
        onGround: true,
        fastDrop: false,
        runPhase: 0
      };

      const obstacles = [];
      const loot = [];
      const supplyDrops = [];
      const particles = [];
      const popups = [];
      const clouds = [
        { x: 0.12, y: 0.16, w: 72 },
        { x: 0.45, y: 0.12, w: 96 },
        { x: 0.78, y: 0.2, w: 68 }
      ];
      const stars = [];
      for (let i = 0; i < 28; i += 1) {
        stars.push({ rx: Math.random(), ry: Math.random() * 0.55 });
      }

      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage blocky-stage';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Blocky Dash runner game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-green"><span class="hud-icon">💎</span><span class="hud-val" data-role="emeralds">${state.emeralds}</span></div>
          <div class="hud-pill hud-blue"><span class="hud-icon">🏁</span><span class="hud-val" data-role="score">0</span></div>
          <div class="hud-pill hud-cyan hidden" data-role="shield-pill">🛡️ Shield</div>
        </div>
        <button type="button" class="hud-action-btn" data-role="skins-btn">🧱 Skins</button>
      `;
      stage.appendChild(hud);

      const stompBtn = document.createElement('button');
      stompBtn.type = 'button';
      stompBtn.className = 'stomp-btn hidden';
      stompBtn.innerHTML = '⬇<span>STOMP</span>';
      stage.appendChild(stompBtn);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const emeraldsEl = hud.querySelector('[data-role="emeralds"]');
      const scoreEl = hud.querySelector('[data-role="score"]');
      const shieldPill = hud.querySelector('[data-role="shield-pill"]');
      const skinsBtn = hud.querySelector('[data-role="skins-btn"]');
      const ctx = canvas.getContext('2d');

      function getSkin() {
        return SKINS.find((s) => s.id === state.equippedSkin) || SKINS[0];
      }

      function save() {
        storage.updateSection('blockyDash', {
          bestScore: state.bestScore,
          emeralds: state.emeralds,
          unlockedSkins: state.unlockedSkins,
          equippedSkin: state.equippedSkin
        });
        if (typeof onStatsChange === 'function') onStatsChange();
      }

      function updateHud() {
        emeraldsEl.textContent = String(state.emeralds);
        scoreEl.textContent = String(Math.floor(state.score));
        shieldPill.classList.toggle('hidden', !state.shield);
      }

      function spawnParticle(p) {
        if (particles.length >= MAX_PARTICLES) particles.shift();
        particles.push(p);
      }

      function burstBlocks(x, y, color, count) {
        for (let i = 0; i < count; i += 1) {
          spawnParticle({
            x,
            y,
            vx: (Math.random() - 0.5) * 260,
            vy: -90 - Math.random() * 210,
            s: 7 + Math.random() * 6,
            color,
            life: 0,
            maxLife: 0.5 + Math.random() * 0.25
          });
        }
      }

      function addPopup(x, y, text, color) {
        if (popups.length >= 8) popups.shift();
        popups.push({ x, y, text, color: color || '#fef08a', life: 0, maxLife: 0.85 });
      }

      function renderStartOverlay() {
        stompBtn.classList.add('hidden');
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card blocky-card">
            <div class="overlay-emoji">🧱⚡</div>
            <h2 class="overlay-title">Blocky Dash</h2>
            <p class="overlay-sub">Tap to Jump & Double Jump • Hit STOMP to smash crates & slimes!</p>
            <div class="overlay-stats">
              <span>🏆 Best: <strong>${state.bestScore}</strong></span>
              <span>💎 Cubes: <strong>${state.emeralds}</strong></span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="start">Run!</button>
              <button type="button" class="secondary-btn" data-role="open-skins">🧱 Skins</button>
            </div>
          </div>
        `;
        overlay.querySelector('[data-role="start"]').addEventListener('click', startRun);
        overlay.querySelector('[data-role="open-skins"]').addEventListener('click', () => {
          audio.playClick();
          openShop();
        });
      }

      function renderGameOverOverlay() {
        stompBtn.classList.add('hidden');
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card blocky-card">
            <div class="overlay-emoji">💥🏁</div>
            <h2 class="overlay-title">Awesome Run!</h2>
            <div class="overlay-stats">
              <span>🏁 Score: <strong>${Math.floor(state.score)}</strong></span>
              <span>💎 +${state.runEmeralds}</span>
              <span>🏆 Best: <strong>${state.bestScore}</strong></span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="retry">Run Again!</button>
              <button type="button" class="secondary-btn" data-role="open-skins">🧱 Skins</button>
            </div>
          </div>
        `;
        overlay.querySelector('[data-role="retry"]').addEventListener('click', startRun);
        overlay.querySelector('[data-role="open-skins"]').addEventListener('click', () => {
          audio.playClick();
          openShop();
        });
      }

      function openShop() {
        state.shopOpen = true;
        stompBtn.classList.add('hidden');
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card wide">
            <h2 class="overlay-title">Blocky Locker • 💎 ${state.emeralds}</h2>
            <div class="shop-grid">
              ${SKINS.map((sk) => {
                const unlocked = state.unlockedSkins.includes(sk.id);
                const equipped = state.equippedSkin === sk.id;
                const canBuy = !unlocked && state.emeralds >= sk.cost;
                return `
                  <button type="button" class="shop-tile ${equipped ? 'equipped' : ''} ${unlocked || canBuy ? '' : 'locked'}" data-skin="${sk.id}" ${unlocked || canBuy ? '' : 'disabled'}>
                    <span class="shop-emoji">${sk.emoji}</span>
                    <span class="shop-name">${sk.name}</span>
                    <span class="shop-meta">${equipped ? 'Equipped!' : unlocked ? 'Tap to wear' : `💎 ${sk.cost}`}</span>
                  </button>
                `;
              }).join('')}
            </div>
            <button type="button" class="big-play-btn" data-role="close-shop">Back</button>
          </div>
        `;
        overlay.querySelectorAll('[data-skin]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-skin');
            const sk = SKINS.find((s) => s.id === id);
            if (!sk) return;
            if (!state.unlockedSkins.includes(id)) {
              if (state.emeralds < sk.cost) return;
              state.emeralds -= sk.cost;
              state.unlockedSkins.push(id);
              audio.playWin();
            } else {
              audio.playSparkle();
            }
            state.equippedSkin = id;
            save();
            updateHud();
            openShop();
          });
        });
        overlay.querySelector('[data-role="close-shop"]').addEventListener('click', () => {
          audio.playClick();
          state.shopOpen = false;
          if (state.mode === 'playing') {
            overlay.classList.add('hidden');
            stompBtn.classList.remove('hidden');
          } else if (state.mode === 'gameover') {
            renderGameOverOverlay();
          } else {
            renderStartOverlay();
          }
        });
      }

      function startRun() {
        audio.unlock();
        audio.playJump();
        state.mode = 'playing';
        state.shopOpen = false;
        state.score = 0;
        state.runEmeralds = 0;
        state.speed = 290;
        state.turboTimer = 0;
        state.shield = false;
        state.combo = 0;
        state.comboTimer = 0;
        state.spawnTimer = 0.85;
        state.lootTimer = 0.5;
        player.y = state.groundY - player.h;
        player.vy = 0;
        player.jumps = 0;
        player.onGround = true;
        player.fastDrop = false;
        obstacles.length = 0;
        loot.length = 0;
        supplyDrops.length = 0;
        popups.length = 0;
        overlay.classList.add('hidden');
        stompBtn.classList.remove('hidden');
        updateHud();
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        state.width = Math.max(300, Math.floor(rect.width || window.innerWidth));
        state.height = Math.max(300, Math.floor(rect.height || window.innerHeight - 56));
        state.dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(state.width * state.dpr);
        canvas.height = Math.floor(state.height * state.dpr);
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        state.groundY = Math.round(state.height * 0.78);
        player.x = Math.min(180, Math.max(78, state.width * 0.19));
        if (player.onGround) {
          player.y = state.groundY - player.h;
        }
      }

      function doJump() {
        if (state.mode !== 'playing' || state.shopOpen) return;
        if (player.onGround) {
          player.vy = -565;
          player.onGround = false;
          player.jumps = 1;
          player.fastDrop = false;
          audio.playJump();
          burstBlocks(player.x + player.w * 0.5, state.groundY, '#bbf7d0', 5);
        } else if (player.jumps < 2) {
          player.vy = -515;
          player.jumps = 2;
          player.fastDrop = false;
          audio.playDoubleJump();
          burstBlocks(player.x + player.w * 0.5, player.y + player.h, '#ffffff', 8);
        }
      }

      function doStomp() {
        if (state.mode !== 'playing' || state.shopOpen) return;
        if (!player.onGround) {
          player.fastDrop = true;
          player.vy = Math.max(player.vy, 760);
          audio.playClick();
        }
      }

      function spawnObstacle() {
        const roll = Math.random();
        if (roll < 0.34) {
          // Cute bouncy Slime Cube
          obstacles.push({ kind: 'slime', x: state.width + 40, y: state.groundY - 38, w: 42, h: 38, bounce: Math.random() * 6 });
        } else if (roll < 0.68) {
          // Wooden Crate (smashable with stomp!)
          const stacked = Math.random() < 0.28 && state.score > 120;
          const h = stacked ? 68 : 44;
          obstacles.push({ kind: 'crate', x: state.width + 40, y: state.groundY - h, w: 44, h });
        } else {
          // Glowing lava pit
          obstacles.push({ kind: 'lava', x: state.width + 40, y: state.groundY, w: 68 + Math.random() * 24, h: 28 });
        }

        // Occasional parachuting Supply Crate
        if (Math.random() < 0.14 && supplyDrops.length === 0) {
          supplyDrops.push({
            x: state.width + 60,
            y: 78 + Math.random() * 60,
            w: 44,
            h: 40,
            vy: 38
          });
        }
      }

      function spawnLoot() {
        const roll = Math.random();
        const high = Math.random() < 0.55;
        const y = high ? state.groundY - 125 - Math.random() * 35 : state.groundY - 46;
        if (roll < 0.12 && !state.shield) {
          loot.push({ kind: 'shield', x: state.width + 30, y, r: 17 });
        } else {
          const count = 3;
          for (let i = 0; i < count; i += 1) {
            loot.push({ kind: 'emerald', x: state.width + 30 + i * 38, y: y - (i === 1 ? 16 : 0), r: 13 });
          }
        }
      }

      function hitPlayer() {
        if (state.shield) {
          state.shield = false;
          audio.playShield();
          burstBlocks(player.x + player.w * 0.5, player.y + player.h * 0.5, '#22d3ee', 16);
          addPopup(player.x + 20, player.y - 16, 'SHIELD SAVED!', '#67e8f9');
          updateHud();
          return;
        }
        audio.playBonk();
        burstBlocks(player.x + player.w * 0.5, player.y + player.h * 0.5, '#fb7185', 16);
        state.mode = 'gameover';
        if (Math.floor(state.score) > state.bestScore) {
          state.bestScore = Math.floor(state.score);
        }
        save();
        updateHud();
        renderGameOverOverlay();
      }

      function drawSky() {
        const w = state.width;
        const h = state.height;
        const phase = Math.floor(state.score / 300) % 3;
        const grad = ctx.createLinearGradient(0, 0, 0, state.groundY);
        if (phase === 0) {
          // Sunny Blocky Day
          grad.addColorStop(0, '#38bdf8');
          grad.addColorStop(1, '#bae6fd');
        } else if (phase === 1) {
          // Golden Sunset
          grad.addColorStop(0, '#f97316');
          grad.addColorStop(0.6, '#fb923c');
          grad.addColorStop(1, '#fde047');
        } else {
          // Starry Night
          grad.addColorStop(0, '#0f172a');
          grad.addColorStop(1, '#312e81');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        if (phase === 2) {
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          stars.forEach((st) => {
            ctx.fillRect(st.rx * w, st.ry * state.groundY, 4, 4);
          });
          // Square moon
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(w * 0.82, 54, 40, 40);
        } else {
          // Square sun
          ctx.fillStyle = phase === 1 ? '#fef08a' : '#fde047';
          ctx.fillRect(w * 0.82, 50, 44, 44);
        }

        // Blocky clouds
        ctx.fillStyle = phase === 2 ? 'rgba(148,163,184,0.35)' : 'rgba(255,255,255,0.88)';
        clouds.forEach((cl) => {
          const cx = ((cl.x * w - state.time * 24) % (w + 140) + (w + 140)) % (w + 140) - 100;
          const cy = cl.y * state.groundY;
          ctx.fillRect(cx, cy, cl.w, 20);
          ctx.fillRect(cx + 16, cy - 12, cl.w - 32, 14);
        });

        // Parallax blocky hills & trees
        const hillShift = (state.time * 42) % 180;
        ctx.fillStyle = phase === 2 ? '#1e3a2f' : '#4ade80';
        for (let i = -1; i < Math.ceil(w / 180) + 2; i += 1) {
          const hx = i * 180 - hillShift;
          ctx.fillRect(hx, state.groundY - 56, 120, 56);
          ctx.fillRect(hx + 24, state.groundY - 82, 72, 26);
          // Blocky tree
          ctx.fillStyle = phase === 2 ? '#451a03' : '#92400e';
          ctx.fillRect(hx + 140, state.groundY - 38, 14, 38);
          ctx.fillStyle = phase === 2 ? '#14532d' : '#16a34a';
          ctx.fillRect(hx + 124, state.groundY - 68, 46, 32);
          ctx.fillStyle = phase === 2 ? '#1e3a2f' : '#4ade80';
        }
      }

      function drawGround() {
        const w = state.width;
        const h = state.height;
        const gy = state.groundY;
        const tile = 44;
        const shift = (state.time * state.speed) % tile;

        // Dirt fill
        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, gy, w, h - gy);

        for (let i = -1; i < Math.ceil(w / tile) + 2; i += 1) {
          const tx = i * tile - shift;
          // Top grass strip
          ctx.fillStyle = i % 2 === 0 ? '#22c55e' : '#16a34a';
          ctx.fillRect(tx, gy, tile, 16);
          // Subtle voxel dirt pixels
          ctx.fillStyle = '#92400e';
          ctx.fillRect(tx + 6, gy + 24, 12, 10);
          ctx.fillRect(tx + 26, gy + 44, 10, 10);
          ctx.strokeStyle = 'rgba(0,0,0,0.08)';
          ctx.strokeRect(tx, gy, tile, tile);
        }
      }

      function drawPlayer() {
        const sk = getSkin();
        const x = player.x;
        const y = player.y;
        const bob = player.onGround ? Math.sin(player.runPhase) * 3 : 0;

        ctx.save();
        ctx.translate(x, y + bob);

        // Shield bubble aura
        if (state.shield) {
          ctx.strokeStyle = '#22d3ee';
          ctx.fillStyle = 'rgba(34, 211, 238, 0.2)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(player.w * 0.5, player.h * 0.5, 36, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // Turbo aura
        if (state.turboTimer > 0) {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
          ctx.fillRect(-16, -6, 18, player.h + 10);
        }

        // Animated legs
        const swing = player.onGround ? Math.sin(player.runPhase) * 6 : 5;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(9 + swing * 0.5, 34, 10, 13);
        ctx.fillRect(23 - swing * 0.5, 34, 10, 13);

        // Blocky torso
        ctx.fillStyle = sk.body;
        ctx.fillRect(8, 18, 26, 20);
        ctx.fillStyle = sk.accent;
        ctx.fillRect(8, 24, 26, 6);

        // Blocky head
        ctx.fillStyle = sk.head;
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2.5;
        ctx.fillRect(4, -8, 34, 29);
        ctx.strokeRect(4, -8, 34, 29);

        // Cute ears/crest for themed skins
        if (sk.id === 'robocat' || sk.id === 'llama') {
          ctx.fillStyle = sk.head;
          ctx.fillRect(6, -16, 9, 8);
          ctx.fillRect(27, -16, 9, 8);
        } else if (sk.id === 'dragon') {
          ctx.fillStyle = sk.accent;
          ctx.fillRect(14, -16, 6, 8);
          ctx.fillRect(24, -14, 6, 6);
        } else if (sk.id === 'builder') {
          ctx.fillStyle = sk.accent;
          ctx.fillRect(4, -12, 34, 8);
        }

        // Eyes
        ctx.fillStyle = sk.eyes;
        ctx.fillRect(13, 3, 6, 6);
        ctx.fillRect(27, 3, 6, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(14, 4, 2, 2);
        ctx.fillRect(28, 4, 2, 2);

        // Little smile
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(19, 13, 8, 3);

        ctx.restore();
      }

      function drawObstacles() {
        obstacles.forEach((ob) => {
          if (ob.kind === 'lava') {
            ctx.fillStyle = '#ea580c';
            ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
            ctx.fillStyle = '#facc15';
            for (let lx = ob.x + 4; lx < ob.x + ob.w - 8; lx += 16) {
              const bub = Math.sin(state.time * 7 + lx) * 3;
              ctx.fillRect(lx, ob.y + 4 + bub, 10, 6);
            }
          } else if (ob.kind === 'crate') {
            ctx.fillStyle = '#b45309';
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 3;
            ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
            ctx.strokeRect(ob.x, ob.y, ob.w, ob.h);
            ctx.beginPath();
            ctx.moveTo(ob.x + 4, ob.y + 4);
            ctx.lineTo(ob.x + ob.w - 4, ob.y + ob.h - 4);
            ctx.moveTo(ob.x + ob.w - 4, ob.y + 4);
            ctx.lineTo(ob.x + 4, ob.y + ob.h - 4);
            ctx.stroke();
          } else if (ob.kind === 'slime') {
            const sq = Math.sin(state.time * 6 + ob.bounce) * 3;
            ctx.fillStyle = '#4ade80';
            ctx.strokeStyle = '#15803d';
            ctx.lineWidth = 2.5;
            ctx.fillRect(ob.x - sq * 0.5, ob.y + sq, ob.w + sq, ob.h - sq);
            ctx.strokeRect(ob.x - sq * 0.5, ob.y + sq, ob.w + sq, ob.h - sq);
            ctx.fillStyle = '#14532d';
            ctx.fillRect(ob.x + 9, ob.y + 12 + sq, 7, 7);
            ctx.fillRect(ob.x + 26, ob.y + 12 + sq, 7, 7);
          }
        });

        supplyDrops.forEach((sd) => {
          // Cute colorful parachute
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sd.x + 4, sd.y);
          ctx.lineTo(sd.x - 10, sd.y - 34);
          ctx.moveTo(sd.x + sd.w - 4, sd.y);
          ctx.lineTo(sd.x + sd.w + 10, sd.y - 34);
          ctx.stroke();
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(sd.x - 12, sd.y - 48, sd.w + 24, 16);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(sd.x + 4, sd.y - 48, sd.w - 8, 16);
          // Crate
          ctx.fillStyle = '#0ea5e9';
          ctx.strokeStyle = '#0369a1';
          ctx.lineWidth = 3;
          ctx.fillRect(sd.x, sd.y, sd.w, sd.h);
          ctx.strokeRect(sd.x, sd.y, sd.w, sd.h);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(sd.x + sd.w * 0.42, sd.y + 4, 8, sd.h - 8);
        });
      }

      function drawLoot() {
        loot.forEach((it) => {
          const bob = Math.sin(state.time * 5 + it.x * 0.05) * 3;
          const y = it.y + bob;
          if (it.kind === 'emerald') {
            ctx.save();
            ctx.translate(it.x, y);
            ctx.fillStyle = '#34d399';
            ctx.strokeStyle = '#065f46';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, -13);
            ctx.lineTo(11, 0);
            ctx.lineTo(0, 13);
            ctx.lineTo(-11, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          } else {
            ctx.save();
            ctx.translate(it.x, y);
            ctx.fillStyle = '#22d3ee';
            ctx.strokeStyle = '#0e7490';
            ctx.lineWidth = 2.5;
            ctx.fillRect(-10, -8, 20, 22);
            ctx.strokeRect(-10, -8, 20, 22);
            ctx.fillStyle = '#cffafe';
            ctx.fillRect(-5, -14, 10, 7);
            ctx.restore();
          }
        });
      }

      function update(dt) {
        state.time += dt;
        if (state.mode !== 'playing' || state.shopOpen) {
          player.runPhase += dt * 7;
          return;
        }

        if (state.turboTimer > 0) state.turboTimer = Math.max(0, state.turboTimer - dt);
        if (state.comboTimer > 0) {
          state.comboTimer -= dt;
          if (state.comboTimer <= 0) state.combo = 0;
        }

        const baseSpeed = Math.min(470, 290 + state.score * 0.34);
        state.speed = state.turboTimer > 0 ? baseSpeed * 1.28 : baseSpeed;
        state.score += dt * (state.turboTimer > 0 ? 22 : 14);
        player.runPhase += dt * (state.speed / 26);

        // Physics
        player.vy += (player.fastDrop ? 2100 : 1480) * dt;
        player.y += player.vy * dt;
        if (player.y >= state.groundY - player.h) {
          player.y = state.groundY - player.h;
          player.vy = 0;
          player.onGround = true;
          player.jumps = 0;
          player.fastDrop = false;
        }

        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          spawnObstacle();
          state.spawnTimer = Math.max(0.95, 1.65 - state.score / 850) + Math.random() * 0.45;
        }

        state.lootTimer -= dt;
        if (state.lootTimer <= 0) {
          spawnLoot();
          state.lootTimer = 1.15 + Math.random() * 0.6;
        }

        // Supply drops
        for (let i = supplyDrops.length - 1; i >= 0; i -= 1) {
          const sd = supplyDrops[i];
          sd.x -= state.speed * 0.72 * dt;
          sd.y = Math.min(state.groundY - sd.h, sd.y + sd.vy * dt);
          if (
            player.x < sd.x + sd.w &&
            player.x + player.w > sd.x &&
            player.y < sd.y + sd.h &&
            player.y + player.h > sd.y
          ) {
            supplyDrops.splice(i, 1);
            state.emeralds += 8;
            state.runEmeralds += 8;
            state.score += 50;
            state.turboTimer = 3.5;
            audio.playWin();
            burstBlocks(sd.x + 22, sd.y + 20, '#34d399', 16);
            addPopup(sd.x + 22, sd.y - 10, 'SUPPLY DROP +8!', '#fef08a');
            continue;
          }
          if (sd.x < -80) supplyDrops.splice(i, 1);
        }

        // Obstacles
        for (let i = obstacles.length - 1; i >= 0; i -= 1) {
          const ob = obstacles[i];
          ob.x -= state.speed * dt;
          const overlap =
            player.x + 6 < ob.x + ob.w - 4 &&
            player.x + player.w - 6 > ob.x + 4 &&
            player.y + 6 < ob.y + ob.h &&
            player.y + player.h > ob.y;

          if (overlap) {
            const comingFromAbove = player.vy > 0 && player.y + player.h - player.vy * dt <= ob.y + 18;
            if (ob.kind === 'slime' && (comingFromAbove || player.fastDrop)) {
              obstacles.splice(i, 1);
              player.vy = -540;
              player.jumps = 1;
              player.fastDrop = false;
              state.score += 25;
              state.emeralds += 2;
              state.runEmeralds += 2;
              audio.playDoubleJump();
              burstBlocks(ob.x + 20, ob.y + 15, '#4ade80', 12);
              addPopup(ob.x + 20, ob.y - 12, 'BOING +25!', '#86efac');
              continue;
            }
            if (ob.kind === 'crate' && (player.fastDrop || state.turboTimer > 0)) {
              obstacles.splice(i, 1);
              if (player.fastDrop) {
                player.vy = -340;
                player.fastDrop = false;
              }
              state.score += 20;
              state.emeralds += 1;
              state.runEmeralds += 1;
              audio.playCoin();
              burstBlocks(ob.x + 22, ob.y + 20, '#d97706', 12);
              addPopup(ob.x + 22, ob.y - 12, 'SMASH!', '#fde047');
              continue;
            }
            if (ob.kind === 'lava' && state.turboTimer > 0) {
              continue;
            }
            obstacles.splice(i, 1);
            hitPlayer();
            if (state.mode !== 'playing') return;
          }
          if (ob.x < -110) obstacles.splice(i, 1);
        }

        // Loot
        for (let i = loot.length - 1; i >= 0; i -= 1) {
          const it = loot[i];
          it.x -= state.speed * dt;
          if (Math.hypot(it.x - (player.x + player.w * 0.5), it.y - (player.y + player.h * 0.5)) <= it.r + 28) {
            loot.splice(i, 1);
            if (it.kind === 'shield') {
              state.shield = true;
              audio.playShield();
              addPopup(player.x + 20, player.y - 14, 'SHIELD ON!', '#67e8f9');
            } else {
              state.combo += 1;
              state.comboTimer = 2.0;
              state.emeralds += 1;
              state.runEmeralds += 1;
              state.score += 10;
              audio.playCoin();
              burstBlocks(it.x, it.y, '#34d399', 5);
              if (state.combo >= 3) {
                addPopup(it.x, it.y - 12, `${state.combo}x!`, '#fef08a');
              }
            }
            continue;
          }
          if (it.x < -50) loot.splice(i, 1);
        }

        // Particles & popups
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 680 * dt;
          if (p.life >= p.maxLife) particles.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i -= 1) {
          popups[i].life += dt;
          popups[i].y -= 44 * dt;
          if (popups[i].life >= popups[i].maxLife) popups.splice(i, 1);
        }

        updateHud();
      }

      function render() {
        drawSky();
        drawGround();
        drawLoot();
        drawObstacles();
        drawPlayer();
        particles.forEach((p) => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, p.s, p.s);
          ctx.restore();
        });
        popups.forEach((pop) => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - pop.life / pop.maxLife);
          ctx.font = '800 20px "Comic Neue", "Chalkboard SE", ui-rounded, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 4;
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.8)';
          ctx.strokeText(pop.text, pop.x, pop.y);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, pop.x, pop.y);
          ctx.restore();
        });
      }

      function loop(ts) {
        if (state.destroyed) return;
        const dt = Math.min(0.05, state.lastTs ? (ts - state.lastTs) / 1000 : 0.016);
        state.lastTs = ts;
        update(dt);
        render();
        state.rafId = window.requestAnimationFrame(loop);
      }

      function onCanvasPointerDown(e) {
        if (state.mode !== 'playing' || state.shopOpen) return;
        e.preventDefault();
        audio.unlock();
        doJump();
      }

      function onStompPointerDown(e) {
        e.preventDefault();
        e.stopPropagation();
        audio.unlock();
        doStomp();
      }

      function onKeyDown(e) {
        if (state.mode !== 'playing' || state.shopOpen) return;
        if (e.code === 'Space' || e.code === 'ArrowUp') {
          e.preventDefault();
          audio.unlock();
          doJump();
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          e.preventDefault();
          audio.unlock();
          doStomp();
        }
      }

      function onSkinsClick() {
        audio.unlock();
        audio.playClick();
        openShop();
      }

      canvas.addEventListener('pointerdown', onCanvasPointerDown);
      stompBtn.addEventListener('pointerdown', onStompPointerDown);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('resize', resize);
      skinsBtn.addEventListener('click', onSkinsClick);

      resize();
      renderStartOverlay();
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          window.cancelAnimationFrame(state.rafId);
          canvas.removeEventListener('pointerdown', onCanvasPointerDown);
          stompBtn.removeEventListener('pointerdown', onStompPointerDown);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('resize', resize);
          skinsBtn.removeEventListener('click', onSkinsClick);
          container.innerHTML = '';
        }
      };
    }
  };
})();
