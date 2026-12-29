(function () {
  'use strict';

  window.Games = window.Games || {};

  const COATS = [
    { id: 'pearl', name: 'Pearl White', emoji: '🦄', cost: 0, body: '#ffffff', shade: '#e2e8f0', mane: '#f472b6' },
    { id: 'cottonCandy', name: 'Cotton Candy', emoji: '🍭', cost: 25, body: '#fbcfe8', shade: '#f472b6', mane: '#38bdf8' },
    { id: 'lavender', name: 'Lavender Glow', emoji: '💜', cost: 50, body: '#e9d5ff', shade: '#c084fc', mane: '#fde047' },
    { id: 'galaxy', name: 'Starlight Sky', emoji: '🌌', cost: 90, body: '#818cf8', shade: '#4f46e5', mane: '#67e8f9' }
  ];

  const CROWNS = [
    { id: 'tiara', name: 'Gold Tiara', emoji: '👑', cost: 0 },
    { id: 'crystal', name: 'Ice Crystal', emoji: '💎', cost: 30 },
    { id: 'flowers', name: 'Bloom Crown', emoji: '🌺', cost: 55 },
    { id: 'halo', name: 'Star Halo', emoji: '✨', cost: 80 }
  ];

  const TRAILS = [
    { id: 'rainbow', name: 'Rainbow', emoji: '🌈', cost: 0, colors: ['#fb7185', '#fbbf24', '#4ade80', '#38bdf8', '#c084fc'] },
    { id: 'pastel', name: 'Pastel Dream', emoji: '🎀', cost: 35, colors: ['#fbcfe8', '#fde68a', '#bae6fd', '#ddd6fe'] },
    { id: 'starlight', name: 'Golden Glow', emoji: '🌟', cost: 65, colors: ['#fef08a', '#facc15', '#fb923c', '#ffffff'] },
    { id: 'hearts', name: 'Pink Spark', emoji: '💖', cost: 95, colors: ['#f472b6', '#fb7185', '#fda4af', '#fef08a'] }
  ];

  const MAX_PARTICLES = 60;

  window.Games.starlightUnicorn = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = storage.getSection('starlightUnicorn') || {
        bestScore: 0,
        stars: 0,
        unlockedCoats: ['pearl'],
        equippedCoat: 'pearl',
        unlockedCrowns: ['tiara'],
        equippedCrown: 'tiara',
        unlockedTrails: ['rainbow'],
        equippedTrail: 'rainbow'
      };

      const state = {
        mode: 'menu', // 'menu' | 'playing' | 'gameover'
        score: 0,
        runStars: 0,
        bestScore: saved.bestScore || 0,
        stars: saved.stars || 0,
        unlockedCoats: Array.isArray(saved.unlockedCoats) ? saved.unlockedCoats.slice() : ['pearl'],
        equippedCoat: saved.equippedCoat || 'pearl',
        unlockedCrowns: Array.isArray(saved.unlockedCrowns) ? saved.unlockedCrowns.slice() : ['tiara'],
        equippedCrown: saved.equippedCrown || 'tiara',
        unlockedTrails: Array.isArray(saved.unlockedTrails) ? saved.unlockedTrails.slice() : ['rainbow'],
        equippedTrail: saved.equippedTrail || 'rainbow',
        hearts: 3,
        maxHearts: 3,
        invuln: 0,
        magnetTimer: 0,
        holding: false,
        width: 800,
        height: 500,
        dpr: 1,
        time: 0,
        speed: 220,
        spawnTimer: 0.7,
        cloudTimer: 1.5,
        shopOpen: false,
        destroyed: false,
        rafId: 0,
        lastTs: 0
      };

      const player = {
        x: 160,
        y: 230,
        vy: 0,
        wingPhase: 0,
        tilt: 0
      };

      const trail = [];
      const items = [];
      const storms = [];
      const particles = [];
      const bgStars = [];
      for (let i = 0; i < 36; i += 1) {
        bgStars.push({
          rx: Math.random(),
          ry: Math.random() * 0.72,
          r: 1 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2
        });
      }

      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage unicorn-stage';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Starlight Unicorn flying game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-pink" data-role="hearts">❤️❤️❤️</div>
          <div class="hud-pill hud-gold"><span class="hud-icon">⭐</span><span class="hud-val" data-role="stars">${state.stars}</span></div>
          <div class="hud-pill hud-violet"><span class="hud-icon">✨</span><span class="hud-val" data-role="score">0</span></div>
        </div>
        <button type="button" class="hud-action-btn" data-role="shop-btn">👗 Wardrobe</button>
      `;
      stage.appendChild(hud);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const heartsEl = hud.querySelector('[data-role="hearts"]');
      const starsEl = hud.querySelector('[data-role="stars"]');
      const scoreEl = hud.querySelector('[data-role="score"]');
      const shopBtn = hud.querySelector('[data-role="shop-btn"]');
      const ctx = canvas.getContext('2d');

      function getCoat() {
        return COATS.find((c) => c.id === state.equippedCoat) || COATS[0];
      }

      function getTrail() {
        return TRAILS.find((t) => t.id === state.equippedTrail) || TRAILS[0];
      }

      function save() {
        storage.updateSection('starlightUnicorn', {
          bestScore: state.bestScore,
          stars: state.stars,
          unlockedCoats: state.unlockedCoats,
          equippedCoat: state.equippedCoat,
          unlockedCrowns: state.unlockedCrowns,
          equippedCrown: state.equippedCrown,
          unlockedTrails: state.unlockedTrails,
          equippedTrail: state.equippedTrail
        });
        if (typeof onStatsChange === 'function') onStatsChange();
      }

      function updateHud() {
        heartsEl.textContent = '❤️'.repeat(state.hearts) + '🤍'.repeat(Math.max(0, state.maxHearts - state.hearts));
        starsEl.textContent = String(state.stars);
        scoreEl.textContent = String(Math.floor(state.score));
      }

      function spawnParticle(p) {
        if (particles.length >= MAX_PARTICLES) particles.shift();
        particles.push(p);
      }

      function renderStartOverlay() {
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card unicorn-card">
            <div class="overlay-emoji">🦄✨</div>
            <h2 class="overlay-title">Starlight Unicorn</h2>
            <p class="overlay-sub">Hold to fly up • Let go to glide • Dodge grumpy storm clouds!</p>
            <div class="overlay-stats">
              <span>🏆 Best: <strong>${state.bestScore}</strong></span>
              <span>⭐ Stars: <strong>${state.stars}</strong></span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="start">Fly!</button>
              <button type="button" class="secondary-btn" data-role="open-shop">👗 Wardrobe</button>
            </div>
          </div>
        `;
        overlay.querySelector('[data-role="start"]').addEventListener('click', startRun);
        overlay.querySelector('[data-role="open-shop"]').addEventListener('click', () => {
          audio.playClick();
          openShop();
        });
      }

      function renderGameOverOverlay() {
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card unicorn-card">
            <div class="overlay-emoji">🌟👑</div>
            <h2 class="overlay-title">Sparkly Flight!</h2>
            <div class="overlay-stats">
              <span>✨ Score: <strong>${Math.floor(state.score)}</strong></span>
              <span>⭐ +${state.runStars} Stars</span>
              <span>🏆 Best: <strong>${state.bestScore}</strong></span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="retry">Fly Again!</button>
              <button type="button" class="secondary-btn" data-role="open-shop">👗 Wardrobe</button>
            </div>
          </div>
        `;
        overlay.querySelector('[data-role="retry"]').addEventListener('click', startRun);
        overlay.querySelector('[data-role="open-shop"]').addEventListener('click', () => {
          audio.playClick();
          openShop();
        });
      }

      function openShop() {
        state.shopOpen = true;
        state.holding = false;
        overlay.classList.remove('hidden');

        const section = (title, list, unlockedKey, equippedKey, kind) => `
          <div class="shop-section-title">${title}</div>
          <div class="shop-grid compact">
            ${list.map((it) => {
              const unlocked = state[unlockedKey].includes(it.id);
              const equipped = state[equippedKey] === it.id;
              const canBuy = !unlocked && state.stars >= it.cost;
              return `
                <button type="button" class="shop-tile ${equipped ? 'equipped' : ''} ${unlocked || canBuy ? '' : 'locked'}" data-kind="${kind}" data-id="${it.id}" ${unlocked || canBuy ? '' : 'disabled'}>
                  <span class="shop-emoji">${it.emoji}</span>
                  <span class="shop-name">${it.name}</span>
                  <span class="shop-meta">${equipped ? 'Wearing!' : unlocked ? 'Wear' : `⭐ ${it.cost}`}</span>
                </button>
              `;
            }).join('')}
          </div>
        `;

        overlay.innerHTML = `
          <div class="overlay-card wide">
            <h2 class="overlay-title">Royal Wardrobe • ⭐ ${state.stars}</h2>
            ${section('Unicorn Coat', COATS, 'unlockedCoats', 'equippedCoat', 'coat')}
            ${section('Princess Crown', CROWNS, 'unlockedCrowns', 'equippedCrown', 'crown')}
            ${section('Magic Trail', TRAILS, 'unlockedTrails', 'equippedTrail', 'trail')}
            <button type="button" class="big-play-btn" data-role="close-shop">Done</button>
          </div>
        `;

        overlay.querySelectorAll('[data-kind]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const kind = btn.getAttribute('data-kind');
            const id = btn.getAttribute('data-id');
            const map = {
              coat: { list: COATS, u: 'unlockedCoats', e: 'equippedCoat' },
              crown: { list: CROWNS, u: 'unlockedCrowns', e: 'equippedCrown' },
              trail: { list: TRAILS, u: 'unlockedTrails', e: 'equippedTrail' }
            }[kind];
            const item = map.list.find((x) => x.id === id);
            if (!item) return;
            if (!state[map.u].includes(id)) {
              if (state.stars < item.cost) return;
              state.stars -= item.cost;
              state[map.u].push(id);
              audio.playWin();
            } else {
              audio.playSparkle();
            }
            state[map.e] = id;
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
          } else if (state.mode === 'gameover') {
            renderGameOverOverlay();
          } else {
            renderStartOverlay();
          }
        });
      }

      function startRun() {
        audio.unlock();
        audio.playSparkle();
        state.mode = 'playing';
        state.shopOpen = false;
        state.score = 0;
        state.runStars = 0;
        state.hearts = 3;
        state.invuln = 0;
        state.magnetTimer = 0;
        state.speed = 220;
        state.spawnTimer = 0.45;
        state.cloudTimer = 1.6;
        state.holding = false;
        player.y = state.height * 0.45;
        player.vy = 0;
        items.length = 0;
        storms.length = 0;
        trail.length = 0;
        overlay.classList.add('hidden');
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
        player.x = Math.min(185, Math.max(96, state.width * 0.22));
        player.y = Math.min(Math.max(70, player.y), state.height - 70);
      }

      function spawnCollectible() {
        const roll = Math.random();
        const y = 76 + Math.random() * Math.max(80, state.height - 156);
        if (roll < 0.08 && state.hearts < state.maxHearts) {
          items.push({ x: state.width + 40, y, kind: 'heart', r: 19, phase: Math.random() * 6 });
        } else if (roll < 0.16) {
          items.push({ x: state.width + 40, y, kind: 'wand', r: 20, phase: Math.random() * 6 });
        } else if (roll < 0.34) {
          items.push({ x: state.width + 40, y, kind: 'gem', r: 18, phase: Math.random() * 6 });
        } else {
          // Friendly arc of 3 stars
          for (let i = 0; i < 3; i += 1) {
            const sy = Math.min(state.height - 72, Math.max(72, y + Math.sin(i * 1.1) * 28));
            items.push({ x: state.width + 40 + i * 54, y: sy, kind: 'star', r: 16, phase: i });
          }
        }
      }

      function spawnStorm() {
        const y = 84 + Math.random() * Math.max(80, state.height - 168);
        storms.push({
          x: state.width + 70,
          y,
          baseY: y,
          r: 28,
          phase: Math.random() * Math.PI * 2,
          bob: 14 + Math.random() * 18
        });
      }

      function burst(x, y, color, count) {
        for (let i = 0; i < count; i += 1) {
          const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
          const spd = 70 + Math.random() * 130;
          spawnParticle({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 4 + Math.random() * 4,
            color,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.25
          });
        }
      }

      function drawBackground() {
        const w = state.width;
        const h = state.height;
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#3b0764');
        grad.addColorStop(0.42, '#7e22ce');
        grad.addColorStop(0.75, '#f472b6');
        grad.addColorStop(1, '#fde68a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Twinkling sky stars
        bgStars.forEach((st) => {
          const a = 0.4 + Math.sin(state.time * 3 + st.phase) * 0.35;
          ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
          ctx.beginPath();
          ctx.arc(st.rx * w, st.ry * h, st.r, 0, Math.PI * 2);
          ctx.fill();
        });

        // Distant crystal castle parallax
        const scroll = (state.time * 24) % (w + 260);
        const cx = w - scroll + 80;
        const cy = h - 42;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
        ctx.fillRect(cx, cy - 80, 96, 80);
        ctx.fillRect(cx - 24, cy - 110, 30, 110);
        ctx.fillRect(cx + 86, cy - 110, 30, 110);
        ctx.fillRect(cx + 28, cy - 140, 40, 140);
        // Spires
        [
          [cx - 9, cy - 142, 18],
          [cx + 48, cy - 182, 24],
          [cx + 101, cy - 142, 18]
        ].forEach(([tx, ty, tw]) => {
          ctx.beginPath();
          ctx.moveTo(tx - tw, ty + 36);
          ctx.lineTo(tx, ty);
          ctx.lineTo(tx + tw, ty + 36);
          ctx.closePath();
          ctx.fill();
        });

        // Soft cloud floor
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        for (let i = -1; i < Math.ceil(w / 90) + 2; i += 1) {
          const ox = ((i * 92 - (state.time * 48) % 92));
          ctx.beginPath();
          ctx.arc(ox, h + 6, 48, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      function drawTrail() {
        const colors = getTrail().colors;
        if (trail.length < 2) return;
        for (let c = 0; c < colors.length; c += 1) {
          ctx.strokeStyle = colors[c];
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          const offset = (c - (colors.length - 1) / 2) * 5.2;
          trail.forEach((pt, idx) => {
            const x = pt.x - idx * 7;
            const y = pt.y + offset + Math.sin(state.time * 8 + idx * 0.4) * 2;
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
        }
      }

      function drawCrownIcon(x, y, id) {
        ctx.save();
        ctx.translate(x, y);
        if (id === 'crystal') {
          ctx.fillStyle = '#67e8f9';
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-10, 4);
          ctx.lineTo(-5, -9);
          ctx.lineTo(0, -13);
          ctx.lineTo(5, -9);
          ctx.lineTo(10, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (id === 'flowers') {
          ['#fb7185', '#fde047', '#38bdf8'].forEach((col, i) => {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc((i - 1) * 7, 0, 5, 0, Math.PI * 2);
            ctx.fill();
          });
        } else if (id === 'halo') {
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(0, -5, 11, 4.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-10, 5);
          ctx.lineTo(-10, -6);
          ctx.lineTo(-3, 0);
          ctx.lineTo(0, -9);
          ctx.lineTo(3, 0);
          ctx.lineTo(10, -6);
          ctx.lineTo(10, 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      function drawPlayer() {
        const coat = getCoat();
        const flash = state.invuln > 0 && Math.floor(state.invuln * 14) % 2 === 0;
        if (flash) return;

        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.rotate(player.tilt);

        // Rainbow magnet sparkle aura
        if (state.magnetTimer > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, -4, 48 + Math.sin(state.time * 12) * 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Back wing
        const wingFlap = Math.sin(player.wingPhase) * 18;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-8, -4);
        ctx.quadraticCurveTo(-30, -34 + wingFlap, -6, -32 + wingFlap * 0.6);
        ctx.quadraticCurveTo(6, -24 + wingFlap * 0.3, 6, -4);
        ctx.fill();
        ctx.stroke();

        // Princess rider sitting cheerfully on top
        // Dress
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.moveTo(-14, -12);
        ctx.lineTo(6, -12);
        ctx.lineTo(-2, -31);
        ctx.closePath();
        ctx.fill();
        // Hair
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(-6, -37, 10, 0, Math.PI * 2);
        ctx.fill();
        // Face
        ctx.fillStyle = '#ffedd5';
        ctx.beginPath();
        ctx.arc(-2, -36, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1f2937';
        ctx.beginPath();
        ctx.arc(1, -37, 1.5, 0, Math.PI * 2);
        ctx.fill();
        drawCrownIcon(-2, -46, state.equippedCrown);

        // Unicorn body
        ctx.fillStyle = coat.body;
        ctx.strokeStyle = coat.shade;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(-2, 0, 28, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Cute hooves
        ctx.fillStyle = coat.body;
        ctx.fillRect(-19, 10, 7, 12);
        ctx.fillRect(10, 10, 7, 12);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-19, 19, 7, 5);
        ctx.fillRect(10, 19, 7, 5);

        // Neck & head
        ctx.fillStyle = coat.body;
        ctx.beginPath();
        ctx.ellipse(24, -12, 14, 11, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Mane
        ctx.fillStyle = coat.mane;
        ctx.beginPath();
        ctx.arc(13, -18, 7, 0, Math.PI * 2);
        ctx.arc(10, -10, 6.5, 0, Math.PI * 2);
        ctx.fill();

        // Spiral golden horn
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(27, -21);
        ctx.lineTo(44, -36);
        ctx.lineTo(34, -16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Eye & smile
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath();
        ctx.arc(27, -14, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(27.8, -14.8, 0.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      function drawStarShape(x, y, r, color, stroke) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = color;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 10; i += 1) {
          const rad = i % 2 === 0 ? r : r * 0.45;
          const ang = (i * Math.PI) / 5 - Math.PI / 2;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      function drawItems() {
        items.forEach((it) => {
          const bob = Math.sin(state.time * 4 + it.phase) * 4;
          const y = it.y + bob;
          if (it.kind === 'star') {
            drawStarShape(it.x, y, it.r, '#fde047', '#ca8a04');
          } else if (it.kind === 'gem') {
            ctx.save();
            ctx.translate(it.x, y);
            ctx.fillStyle = '#67e8f9';
            ctx.strokeStyle = '#0284c7';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(0, -18);
            ctx.lineTo(15, 0);
            ctx.lineTo(0, 18);
            ctx.lineTo(-15, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          } else if (it.kind === 'wand') {
            ctx.save();
            ctx.translate(it.x, y);
            ctx.rotate(-0.4);
            ctx.fillStyle = '#f472b6';
            ctx.fillRect(-3, -2, 6, 22);
            drawStarShape(0, -6, 13, '#fef08a', '#ec4899');
            ctx.restore();
          } else if (it.kind === 'heart') {
            ctx.save();
            ctx.translate(it.x, y);
            ctx.font = '30px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('💖', 0, 0);
            ctx.restore();
          }
        });
      }

      function drawStorms() {
        storms.forEach((st) => {
          ctx.save();
          ctx.translate(st.x, st.y);
          ctx.fillStyle = '#64748b';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(-18, 4, 18, 0, Math.PI * 2);
          ctx.arc(0, -8, 22, 0, Math.PI * 2);
          ctx.arc(20, 4, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.roundRect(-22, 4, 44, 15, 8);
          ctx.fill();

          // Sleepy grumpy brows & eyes
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-12, -5);
          ctx.lineTo(-4, -2);
          ctx.moveTo(12, -5);
          ctx.lineTo(4, -2);
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(-7, 2, 2.5, 0, Math.PI * 2);
          ctx.arc(7, 2, 2.5, 0, Math.PI * 2);
          ctx.fill();

          // Little cartoon zigzag bolt
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.moveTo(0, 17);
          ctx.lineTo(-6, 28);
          ctx.lineTo(1, 28);
          ctx.lineTo(-4, 38);
          ctx.lineTo(7, 24);
          ctx.lineTo(1, 24);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
      }

      function update(dt) {
        state.time += dt;
        player.wingPhase += dt * (state.holding ? 18 : 8);

        if (state.mode !== 'playing' || state.shopOpen) {
          player.y = state.height * 0.45 + Math.sin(state.time * 2.5) * 14;
          player.tilt = Math.sin(state.time * 2.5) * 0.08;
          trail.unshift({ x: player.x - 24, y: player.y + 4 });
          if (trail.length > 16) trail.pop();
          return;
        }

        // Smooth, kid-friendly flutter physics
        const accel = state.holding ? -980 : 760;
        player.vy = Math.max(-340, Math.min(320, player.vy + accel * dt));
        player.y += player.vy * dt;
        const minY = 58;
        const maxY = state.height - 60;
        if (player.y < minY) {
          player.y = minY;
          player.vy = Math.max(0, player.vy);
        } else if (player.y > maxY) {
          player.y = maxY;
          player.vy = Math.min(0, player.vy);
        }
        player.tilt = Math.max(-0.32, Math.min(0.32, player.vy / 850));

        trail.unshift({ x: player.x - 24, y: player.y + 4 });
        if (trail.length > 18) trail.pop();

        // Speed ramps gently with score
        state.speed = Math.min(365, 220 + state.score * 0.25);
        state.score += dt * 12;

        if (state.invuln > 0) state.invuln = Math.max(0, state.invuln - dt);
        if (state.magnetTimer > 0) state.magnetTimer = Math.max(0, state.magnetTimer - dt);

        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          spawnCollectible();
          state.spawnTimer = 1.05 + Math.random() * 0.55;
        }

        state.cloudTimer -= dt;
        if (state.cloudTimer <= 0) {
          spawnStorm();
          state.cloudTimer = Math.max(1.35, 2.35 - state.score / 550) + Math.random() * 0.65;
        }

        // Update collectibles
        for (let i = items.length - 1; i >= 0; i -= 1) {
          const it = items[i];
          it.x -= state.speed * dt;
          if (state.magnetTimer > 0 && it.kind !== 'heart') {
            const dx = player.x - it.x;
            const dy = player.y - it.y;
            const d = Math.hypot(dx, dy);
            if (d < 230 && d > 1) {
              it.x += (dx / d) * 460 * dt;
              it.y += (dy / d) * 460 * dt;
            }
          }
          if (Math.hypot(it.x - player.x, it.y - player.y) <= it.r + 32) {
            items.splice(i, 1);
            if (it.kind === 'star') {
              state.stars += 1;
              state.runStars += 1;
              state.score += 10;
              audio.playCoin();
              burst(it.x, it.y, '#fde047', 6);
            } else if (it.kind === 'gem') {
              state.stars += 5;
              state.runStars += 5;
              state.score += 30;
              audio.playSparkle();
              burst(it.x, it.y, '#67e8f9', 10);
            } else if (it.kind === 'wand') {
              state.magnetTimer = 6.0;
              audio.playWin();
              burst(it.x, it.y, '#f472b6', 14);
            } else if (it.kind === 'heart') {
              state.hearts = Math.min(state.maxHearts, state.hearts + 1);
              audio.playSparkle();
              burst(it.x, it.y, '#fb7185', 10);
            }
            continue;
          }
          if (it.x < -50) items.splice(i, 1);
        }

        // Update storm clouds
        for (let i = storms.length - 1; i >= 0; i -= 1) {
          const st = storms[i];
          st.x -= (state.speed * 1.08) * dt;
          st.y = st.baseY + Math.sin(state.time * 2.2 + st.phase) * st.bob;
          if (Math.hypot(st.x - player.x, st.y - player.y) <= st.r + 22) {
            if (state.magnetTimer > 0) {
              storms.splice(i, 1);
              state.score += 20;
              audio.playBubble();
              burst(st.x, st.y, '#fde047', 10);
              continue;
            }
            if (state.invuln <= 0) {
              state.hearts -= 1;
              state.invuln = 1.8;
              audio.playBonk();
              burst(player.x, player.y, '#cbd5e1', 12);
              if (state.hearts <= 0) {
                state.mode = 'gameover';
                state.holding = false;
                if (Math.floor(state.score) > state.bestScore) {
                  state.bestScore = Math.floor(state.score);
                }
                save();
                updateHud();
                renderGameOverOverlay();
                return;
              }
            }
          }
          if (st.x < -80) storms.splice(i, 1);
        }

        // Particles
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.life >= p.maxLife) particles.splice(i, 1);
        }

        updateHud();
      }

      function render() {
        drawBackground();
        drawTrail();
        drawItems();
        drawStorms();
        drawPlayer();
        particles.forEach((p) => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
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

      function onPointerDown(e) {
        if (state.mode !== 'playing' || state.shopOpen) return;
        e.preventDefault();
        audio.unlock();
        state.holding = true;
      }

      function onPointerUp() {
        state.holding = false;
      }

      function onKeyDown(e) {
        if (e.code === 'Space' || e.code === 'ArrowUp') {
          if (state.mode === 'playing' && !state.shopOpen) {
            e.preventDefault();
            audio.unlock();
            state.holding = true;
          }
        }
      }

      function onKeyUp(e) {
        if (e.code === 'Space' || e.code === 'ArrowUp') {
          state.holding = false;
        }
      }

      function onShopClick() {
        audio.unlock();
        audio.playClick();
        openShop();
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);
      shopBtn.addEventListener('click', onShopClick);

      resize();
      renderStartOverlay();
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          window.cancelAnimationFrame(state.rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('pointercancel', onPointerUp);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          shopBtn.removeEventListener('click', onShopClick);
          container.innerHTML = '';
        }
      };
    }
  };
})();
