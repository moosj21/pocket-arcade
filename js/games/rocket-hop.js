(function () {
  'use strict';

  window.Games = window.Games || {};

  const MAX_PARTICLES = 60;
  const GRAVITY = 1220;
  const JUMP_VY = -660;
  const SPRING_VY = -1040;
  const JETPACK_VY = -890;
  const PLAYER_RADIUS = 20;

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

  window.Games.rocketHop = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = storage.getSection('rocketHop') || {
        bestHeight: 0,
        stars: 0
      };

      const state = {
        mode: 'menu', // 'menu' | 'playing' | 'gameover'
        bestHeight: saved.bestHeight || 0,
        stars: saved.stars || 0,
        runStars: 0,
        altitude: 0,
        bonusAlt: 0,
        width: 800,
        height: 520,
        dpr: 1,
        time: 0,
        camY: 0,
        baseY: 420,
        highestPlatY: 420,
        shake: 0,
        destroyed: false,
        rafId: 0,
        lastTs: 0,
        lastHudAlt: -1,
        lastHudStars: -1,
        lastHudBest: -1
      };

      const player = {
        x: 400,
        y: 360,
        vx: 0,
        vy: -560,
        facing: 1,
        squash: 1,
        jetpackTimer: 0,
        magnetTimer: 0,
        blinkTimer: 2.5
      };

      const platforms = [];
      const collectibles = [];
      const ufos = [];
      const particles = [];
      const bgStars = [];
      const bgClouds = [];

      for (let i = 0; i < 42; i += 1) {
        bgStars.push({
          rx: Math.random(),
          ry: Math.random(),
          r: 1 + Math.random() * 2.1,
          phase: Math.random() * Math.PI * 2
        });
      }
      for (let i = 0; i < 8; i += 1) {
        bgClouds.push({
          rx: Math.random(),
          y: Math.random() * 520,
          w: 90 + Math.random() * 90,
          speed: 8 + Math.random() * 14
        });
      }

      const input = {
        pointerId: null,
        dragging: false,
        dragTargetX: 400,
        keys: new Set(),
        leftBtn: false,
        rightBtn: false
      };

      // DOM
      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Rocket Hop vertical jumping game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-cyan">🚀 <span data-role="alt">0</span>m</div>
          <div class="hud-pill hud-gold">⭐ <span data-role="stars">${state.stars}</span></div>
          <div class="hud-pill hud-pink">🏆 <span data-role="best">${state.bestHeight}</span>m</div>
        </div>
        <div class="hud-pill hud-violet hidden" data-role="power-pill"></div>
      `;
      stage.appendChild(hud);

      // Subtle optional left/right tap zone buttons at bottom corners
      const leftPad = document.createElement('button');
      leftPad.type = 'button';
      leftPad.className = 'touch-pad-btn hidden';
      leftPad.style.position = 'absolute';
      leftPad.style.left = 'max(14px, env(safe-area-inset-left))';
      leftPad.style.bottom = 'max(14px, env(safe-area-inset-bottom))';
      leftPad.style.zIndex = '6';
      leftPad.innerHTML = '◀<span>LEFT</span>';
      stage.appendChild(leftPad);

      const rightPad = document.createElement('button');
      rightPad.type = 'button';
      rightPad.className = 'touch-pad-btn hidden';
      rightPad.style.position = 'absolute';
      rightPad.style.right = 'max(14px, env(safe-area-inset-right))';
      rightPad.style.bottom = 'max(14px, env(safe-area-inset-bottom))';
      rightPad.style.zIndex = '6';
      rightPad.innerHTML = '▶<span>RIGHT</span>';
      stage.appendChild(rightPad);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const ctx = canvas.getContext('2d');
      const altEl = hud.querySelector('[data-role="alt"]');
      const starsEl = hud.querySelector('[data-role="stars"]');
      const bestEl = hud.querySelector('[data-role="best"]');
      const powerPill = hud.querySelector('[data-role="power-pill"]');

      function saveProgress() {
        storage.updateSection('rocketHop', {
          bestHeight: state.bestHeight,
          stars: state.stars
        });
        if (onStatsChange) onStatsChange();
      }

      function updateHud(force) {
        const curAlt = Math.floor(state.altitude);
        if (force || curAlt !== state.lastHudAlt) {
          state.lastHudAlt = curAlt;
          altEl.textContent = curAlt;
        }
        if (force || state.stars !== state.lastHudStars) {
          state.lastHudStars = state.stars;
          starsEl.textContent = state.stars;
        }
        if (force || state.bestHeight !== state.lastHudBest) {
          state.lastHudBest = state.bestHeight;
          bestEl.textContent = state.bestHeight;
        }
        if (player.jetpackTimer > 0) {
          powerPill.classList.remove('hidden');
          powerPill.textContent = `🔥 JETPACK ${Math.ceil(player.jetpackTimer)}s`;
        } else if (player.magnetTimer > 0) {
          powerPill.classList.remove('hidden');
          powerPill.textContent = `🧲 MAGNET ${Math.ceil(player.magnetTimer)}s`;
        } else {
          powerPill.classList.add('hidden');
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

      function spawnBurst(x, y, color, count) {
        const n = Math.min(count, 10);
        for (let i = 0; i < n; i += 1) {
          if (particles.length >= MAX_PARTICLES) particles.shift();
          const a = Math.random() * Math.PI * 2;
          const sp = 50 + Math.random() * 160;
          particles.push({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 40,
            r: 3 + Math.random() * 4.5,
            color,
            life: 0.4 + Math.random() * 0.3,
            maxLife: 0.7
          });
        }
      }

      function addPlatform(y, forceSolid) {
        const playW = Math.min(state.width, 640);
        const offsetX = (state.width - playW) / 2;
        const altM = Math.max(0, (state.baseY - y) / 14);
        const pw = clamp(96 - altM * 0.02, 74, 104);
        const x = offsetX + 18 + Math.random() * Math.max(40, playW - pw - 36);

        let type = 'solid';
        if (!forceSolid) {
          const r = Math.random();
          if (r < 0.14) type = 'spring';
          else if (r < 0.34 && altM > 10) type = 'moving';
          else if (r < 0.5 && altM > 18) type = 'cracked';
        }

        const plat = {
          x,
          y,
          w: pw,
          h: 18,
          type,
          vx: type === 'moving' ? (Math.random() < 0.5 ? -1 : 1) * (75 + Math.min(100, altM * 0.18)) : 0,
          broken: false,
          bounceAnim: 0,
          minX: offsetX + 12,
          maxX: offsetX + playW - pw - 12
        };
        platforms.push(plat);

        // If cracked, guarantee a nearby reachable solid safety platform isn't starved
        if (type === 'cracked') {
          const altX = x < state.width / 2
            ? clamp(offsetX + playW * 0.55 + Math.random() * (playW * 0.3 - pw), offsetX + 16, offsetX + playW - pw - 16)
            : clamp(offsetX + 16 + Math.random() * (playW * 0.3), offsetX + 16, offsetX + playW - pw - 16);
          platforms.push({
            x: altX,
            y: y - 10,
            w: pw * 0.92,
            h: 18,
            type: 'solid',
            vx: 0,
            broken: false,
            bounceAnim: 0,
            minX: offsetX + 12,
            maxX: offsetX + playW - pw - 12
          });
        }

        // Stars
        if (Math.random() < 0.45) {
          collectibles.push({
            type: 'star',
            x: plat.x + plat.w / 2,
            y: plat.y - 32 - Math.random() * 24,
            r: 12,
            phase: Math.random() * Math.PI * 2
          });
        }
        // Power-ups on solid platforms
        if (plat.type === 'solid' && altM > 12) {
          const pr = Math.random();
          if (pr < 0.045) {
            collectibles.push({
              type: 'jetpack',
              x: plat.x + plat.w / 2,
              y: plat.y - 26,
              r: 16,
              phase: Math.random() * Math.PI * 2
            });
          } else if (pr < 0.09) {
            collectibles.push({
              type: 'magnet',
              x: plat.x + plat.w / 2,
              y: plat.y - 26,
              r: 15,
              phase: Math.random() * Math.PI * 2
            });
          }
        }
        // Goofy wobbling UFOs occasionally
        if (altM > 28 && Math.random() < 0.075 && ufos.length < 3) {
          ufos.push({
            x: offsetX + 50 + Math.random() * (playW - 100),
            y: y - 48,
            vx: (Math.random() < 0.5 ? -1 : 1) * (48 + Math.random() * 44),
            minX: offsetX + 34,
            maxX: offsetX + playW - 34,
            phase: Math.random() * Math.PI * 2,
            alive: true
          });
        }
      }

      function generateUpTo(targetY) {
        while (state.highestPlatY > targetY) {
          const altM = Math.max(0, (state.baseY - state.highestPlatY) / 14);
          // Max jump height = JUMP_VY^2 / (2 * GRAVITY) = 435600 / 2440 = 178.5px
          // Keep vertical spacing strictly <= 118px so every single platform is comfortably reachable!
          const minGap = 62;
          const maxGap = clamp(88 + altM * 0.06, 88, 118);
          state.highestPlatY -= minGap + Math.random() * (maxGap - minGap);
          addPlatform(state.highestPlatY, false);
        }
      }

      function resetWorld() {
        platforms.length = 0;
        collectibles.length = 0;
        ufos.length = 0;
        particles.length = 0;
        state.baseY = state.height - 80;
        state.camY = 0;
        state.highestPlatY = state.baseY;
        state.altitude = 0;
        state.bonusAlt = 0;
        state.runStars = 0;
        state.shake = 0;

        // Wide launch deck
        const deckW = Math.min(state.width - 40, 320);
        platforms.push({
          x: (state.width - deckW) / 2,
          y: state.baseY,
          w: deckW,
          h: 22,
          type: 'solid',
          vx: 0,
          broken: false,
          bounceAnim: 0,
          minX: 0,
          maxX: state.width
        });

        player.x = state.width / 2;
        player.y = state.baseY - 40;
        player.vx = 0;
        player.vy = JUMP_VY;
        player.facing = 1;
        player.squash = 1.2;
        player.jetpackTimer = 0;
        player.magnetTimer = 0;
        input.dragTargetX = player.x;

        generateUpTo(state.camY - state.height * 1.4);
      }

      function startGame() {
        audio.unlock();
        audio.playJump();
        state.mode = 'playing';
        resetWorld();
        overlay.classList.add('hidden');
        leftPad.classList.remove('hidden');
        rightPad.classList.remove('hidden');
        updateHud(true);
      }

      function gameOver() {
        if (state.mode !== 'playing') return;
        state.mode = 'gameover';
        audio.playBonk();
        leftPad.classList.add('hidden');
        rightPad.classList.add('hidden');
        input.dragging = false;
        input.leftBtn = false;
        input.rightBtn = false;
        const finalAlt = Math.floor(state.altitude);
        if (finalAlt > state.bestHeight) state.bestHeight = finalAlt;
        saveProgress();
        renderOverlay();
        updateHud(true);
      }

      function renderOverlay() {
        if (state.mode === 'playing') {
          overlay.classList.add('hidden');
          return;
        }
        overlay.classList.remove('hidden');
        if (state.mode === 'menu') {
          overlay.innerHTML = `
            <div class="overlay-card">
              <div class="overlay-emoji">🚀⭐</div>
              <h2 class="overlay-title">Rocket Hop</h2>
              <p class="overlay-sub">Drag left/right or tap arrows to steer! Bounce on springs, grab jetpacks &amp; stomp goofy UFOs on your way to deep space!</p>
              <div class="overlay-stats">
                <span>🏆 Best: <strong>${state.bestHeight}m</strong></span>
                <span>⭐ Stars: <strong>${state.stars}</strong></span>
              </div>
              <div class="overlay-actions">
                <button type="button" class="big-play-btn" data-action="play">▶ Blast Off!</button>
              </div>
            </div>
          `;
        } else {
          overlay.innerHTML = `
            <div class="overlay-card">
              <div class="overlay-emoji">🌌</div>
              <h2 class="overlay-title">Great Flight!</h2>
              <p class="overlay-sub">Can you soar even higher into the starry galaxy?</p>
              <div class="overlay-stats">
                <span>🚀 Height: <strong>${Math.floor(state.altitude)}m</strong></span>
                <span>🏆 Best: <strong>${state.bestHeight}m</strong></span>
                <span>⭐ Caught: <strong>+${state.runStars}</strong></span>
              </div>
              <div class="overlay-actions">
                <button type="button" class="big-play-btn" data-action="play">↻ Try Again</button>
              </div>
            </div>
          `;
        }
        overlay.querySelector('[data-action="play"]').addEventListener('click', startGame);
      }

      function update(dt) {
        state.time += dt;
        if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
        player.blinkTimer -= dt;
        if (player.blinkTimer < -0.14) player.blinkTimer = 2.4 + Math.random() * 2.5;
        player.squash += (1 - player.squash) * Math.min(1, dt * 10);

        // Background clouds drift
        for (let i = 0; i < bgClouds.length; i += 1) {
          bgClouds[i].rx += (bgClouds[i].speed / Math.max(300, state.width)) * dt;
          if (bgClouds[i].rx > 1.2) bgClouds[i].rx = -0.2;
        }

        if (state.mode !== 'playing') {
          // Gentle bouncing preview on menu
          player.y = state.baseY - 40 - Math.abs(Math.sin(state.time * 3.4)) * 90;
          player.x = state.width / 2;
          return;
        }

        // Steering
        let moveDir = 0;
        if (input.keys.has('ArrowLeft') || input.keys.has('KeyA') || input.leftBtn) moveDir -= 1;
        if (input.keys.has('ArrowRight') || input.keys.has('KeyD') || input.rightBtn) moveDir += 1;

        if (input.dragging) {
          const diff = input.dragTargetX - player.x;
          player.vx = clamp(diff * 9.5, -520, 520);
        } else if (moveDir !== 0) {
          player.vx += (moveDir * 390 - player.vx) * Math.min(1, dt * 12);
        } else {
          player.vx *= Math.pow(0.06, dt);
        }

        if (Math.abs(player.vx) > 20) player.facing = player.vx > 0 ? 1 : -1;

        // Jetpack / Gravity
        if (player.jetpackTimer > 0) {
          player.jetpackTimer = Math.max(0, player.jetpackTimer - dt);
          player.vy = JETPACK_VY;
          if (Math.random() < 0.7 && particles.length < MAX_PARTICLES) {
            particles.push({
              x: player.x + (Math.random() - 0.5) * 14,
              y: player.y + 22,
              vx: (Math.random() - 0.5) * 50,
              vy: 140 + Math.random() * 110,
              r: 5 + Math.random() * 5,
              color: Math.random() < 0.5 ? '#facc15' : '#fb923c',
              life: 0.35,
              maxLife: 0.35
            });
          }
        } else {
          player.vy += GRAVITY * dt;
        }

        if (player.magnetTimer > 0) {
          player.magnetTimer = Math.max(0, player.magnetTimer - dt);
        }

        const prevY = player.y;
        player.x += player.vx * dt;
        player.y += player.vy * dt;

        // Smooth horizontal wrap!
        if (player.x < -16) player.x = state.width + 16;
        if (player.x > state.width + 16) player.x = -16;

        // Update moving platforms & bounce animation
        for (let i = 0; i < platforms.length; i += 1) {
          const p = platforms[i];
          if (p.type === 'moving' && !p.broken) {
            p.x += p.vx * dt;
            if (p.x < p.minX) {
              p.x = p.minX;
              p.vx = Math.abs(p.vx);
            } else if (p.x > p.maxX) {
              p.x = p.maxX;
              p.vx = -Math.abs(p.vx);
            }
          }
          if (p.bounceAnim > 0) p.bounceAnim = Math.max(0, p.bounceAnim - dt * 5);
        }

        // Check platform landing (falling only)
        if (player.vy > 0 && player.jetpackTimer <= 0) {
          const footPrev = prevY + PLAYER_RADIUS;
          const footNow = player.y + PLAYER_RADIUS;
          for (let i = 0; i < platforms.length; i += 1) {
            const p = platforms[i];
            if (p.broken) continue;
            if (
              player.x + PLAYER_RADIUS * 0.65 > p.x &&
              player.x - PLAYER_RADIUS * 0.65 < p.x + p.w &&
              footPrev <= p.y + 12 &&
              footNow >= p.y
            ) {
              player.y = p.y - PLAYER_RADIUS;
              p.bounceAnim = 1;
              if (p.type === 'spring') {
                player.vy = SPRING_VY;
                player.squash = 1.45;
                audio.playBounce();
                spawnBurst(player.x, p.y, '#4ade80', 9);
              } else if (p.type === 'cracked') {
                player.vy = JUMP_VY;
                player.squash = 1.28;
                p.broken = true;
                audio.playJump();
                spawnBurst(p.x + p.w / 2, p.y + 8, '#e2e8f0', 8);
              } else {
                player.vy = JUMP_VY;
                player.squash = 1.26;
                audio.playJump();
                spawnBurst(player.x, p.y, '#7dd3fc', 5);
              }
              break;
            }
          }
        }

        // Collectibles
        for (let i = collectibles.length - 1; i >= 0; i -= 1) {
          const c = collectibles[i];
          const dx = c.x - player.x;
          const dy = c.y - player.y;
          const dist = Math.hypot(dx, dy);
          if (c.type === 'star' && player.magnetTimer > 0 && dist < 210) {
            c.x -= (dx / Math.max(1, dist)) * 420 * dt;
            c.y -= (dy / Math.max(1, dist)) * 420 * dt;
          }
          if (dist < PLAYER_RADIUS + c.r + 8) {
            if (c.type === 'star') {
              state.stars += 1;
              state.runStars += 1;
              state.bonusAlt += 2;
              audio.playCoin();
              spawnBurst(c.x, c.y, '#fde047', 6);
              saveProgress();
            } else if (c.type === 'jetpack') {
              player.jetpackTimer = 3.2;
              player.vy = JETPACK_VY;
              audio.playSwoop();
              spawnBurst(c.x, c.y, '#fb923c', 10);
            } else if (c.type === 'magnet') {
              player.magnetTimer = 7.0;
              audio.playShield();
              spawnBurst(c.x, c.y, '#c084fc', 9);
            }
            collectibles.splice(i, 1);
          }
        }

        // UFOs
        for (let i = ufos.length - 1; i >= 0; i -= 1) {
          const u = ufos[i];
          if (!u.alive) {
            ufos.splice(i, 1);
            continue;
          }
          u.x += u.vx * dt;
          if (u.x < u.minX || u.x > u.maxX) u.vx = -u.vx;
          const uy = u.y + Math.sin(state.time * 4 + u.phase) * 8;
          const dx = player.x - u.x;
          const dy = player.y - uy;
          if (Math.abs(dx) < 34 && Math.abs(dy) < 28) {
            if (player.jetpackTimer > 0) {
              u.alive = false;
              state.bonusAlt += 10;
              audio.playSparkle();
              spawnBurst(u.x, uy, '#c084fc', 10);
            } else if (player.vy > 0 && prevY < uy) {
              // Stomp UFO for big bounce!
              u.alive = false;
              player.vy = SPRING_VY * 0.92;
              player.squash = 1.45;
              state.bonusAlt += 12;
              state.stars += 2;
              state.runStars += 2;
              audio.playBounce();
              spawnBurst(u.x, uy, '#a855f7', 10);
              saveProgress();
            } else {
              // Soft bonk bounce sideways for kid friendliness if hitting side, or end run
              state.shake = 0.25;
              gameOver();
              return;
            }
          }
        }

        // Camera follows upward
        const targetCam = Math.min(state.camY, player.y - state.height * 0.42);
        state.camY += (targetCam - state.camY) * Math.min(1, dt * 10);

        const rawAlt = Math.max(0, (state.baseY - player.y) / 14) + state.bonusAlt;
        if (rawAlt > state.altitude) {
          state.altitude = rawAlt;
          if (Math.floor(state.altitude) > state.bestHeight) {
            state.bestHeight = Math.floor(state.altitude);
          }
        }

        generateUpTo(state.camY - state.height * 0.8);

        // Cull far below camera
        const cullY = state.camY + state.height + 90;
        for (let i = platforms.length - 1; i >= 0; i -= 1) {
          if (platforms[i].y > cullY) platforms.splice(i, 1);
        }
        for (let i = collectibles.length - 1; i >= 0; i -= 1) {
          if (collectibles[i].y > cullY) collectibles.splice(i, 1);
        }
        for (let i = ufos.length - 1; i >= 0; i -= 1) {
          if (ufos[i].y > cullY) ufos.splice(i, 1);
        }

        // Particles
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const pt = particles[i];
          pt.life -= dt;
          if (pt.life <= 0) {
            particles.splice(i, 1);
          } else {
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
          }
        }

        // Fell off bottom?
        if (player.y > state.camY + state.height + 60) {
          gameOver();
          return;
        }

        updateHud(false);
      }

      function drawSky() {
        const w = state.width;
        const h = state.height;
        const p = clamp(state.altitude / 320, 0, 1);
        // Bright sky -> clouds -> stratosphere -> starry space
        let topCol;
        let botCol;
        if (p < 0.4) {
          const k = p / 0.4;
          topCol = lerpColor('#38bdf8', '#2563eb', k);
          botCol = lerpColor('#bae6fd', '#7dd3fc', k);
        } else if (p < 0.75) {
          const k = (p - 0.4) / 0.35;
          topCol = lerpColor('#2563eb', '#312e81', k);
          botCol = lerpColor('#7dd3fc', '#818cf8', k);
        } else {
          const k = (p - 0.75) / 0.25;
          topCol = lerpColor('#312e81', '#090b1f', k);
          botCol = lerpColor('#818cf8', '#1e1b4b', k);
        }
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, topCol);
        grad.addColorStop(1, botCol);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Twinkling stars fade in as altitude increases
        const starAlpha = clamp((p - 0.32) * 1.6, 0, 1);
        if (starAlpha > 0.02) {
          for (let i = 0; i < bgStars.length; i += 1) {
            const s = bgStars[i];
            const tw = 0.55 + Math.sin(state.time * 3 + s.phase) * 0.45;
            ctx.fillStyle = `rgba(255,255,255,${starAlpha * tw})`;
            ctx.beginPath();
            ctx.arc(s.rx * w, s.ry * h, s.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Fluffy parallax clouds fade out in deep space
        const cloudAlpha = clamp(1 - (p - 0.25) * 1.7, 0, 0.78);
        if (cloudAlpha > 0.03) {
          ctx.fillStyle = `rgba(255,255,255,${cloudAlpha})`;
          for (let i = 0; i < bgClouds.length; i += 1) {
            const c = bgClouds[i];
            const cx = c.rx * w;
            const cy = ((c.y - state.camY * 0.2) % (h + 120) + h + 120) % (h + 120) - 60;
            ctx.beginPath();
            ctx.ellipse(cx, cy, c.w * 0.5, 22, 0, 0, Math.PI * 2);
            ctx.ellipse(cx - c.w * 0.24, cy + 4, c.w * 0.3, 18, 0, 0, Math.PI * 2);
            ctx.ellipse(cx + c.w * 0.26, cy + 4, c.w * 0.3, 16, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      function drawPlatform(p) {
        if (p.broken) return;
        const y = p.y - state.camY + p.bounceAnim * 5;
        if (y < -40 || y > state.height + 40) return;

        ctx.save();
        if (p.type === 'solid') {
          ctx.fillStyle = '#0ea5e9';
          roundRect(ctx, p.x, y + 4, p.w, p.h - 2, 9);
          ctx.fill();
          ctx.fillStyle = '#f0f9ff';
          roundRect(ctx, p.x, y, p.w, p.h - 5, 9);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(p.x + 12, y + 3, p.w - 24, 4);
        } else if (p.type === 'moving') {
          ctx.fillStyle = '#4f46e5';
          roundRect(ctx, p.x, y + 4, p.w, p.h - 2, 9);
          ctx.fill();
          ctx.fillStyle = '#38bdf8';
          roundRect(ctx, p.x, y, p.w, p.h - 5, 9);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(p.x + 12, y + 7, 3.5, 0, Math.PI * 2);
          ctx.arc(p.x + p.w - 12, y + 7, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'spring') {
          ctx.fillStyle = '#15803d';
          roundRect(ctx, p.x, y + 4, p.w, p.h - 2, 9);
          ctx.fill();
          ctx.fillStyle = '#4ade80';
          roundRect(ctx, p.x, y, p.w, p.h - 5, 9);
          ctx.fill();
          // Bouncy coil pad on top
          const sx = p.x + p.w / 2;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(sx - 12, y);
          ctx.lineTo(sx + 10, y - 5);
          ctx.lineTo(sx - 10, y - 10);
          ctx.lineTo(sx + 12, y - 13);
          ctx.stroke();
          ctx.fillStyle = '#ef4444';
          roundRect(ctx, sx - 16, y - 19, 32, 8, 4);
          ctx.fill();
        } else if (p.type === 'cracked') {
          ctx.fillStyle = '#94a3b8';
          roundRect(ctx, p.x, y + 4, p.w, p.h - 2, 9);
          ctx.fill();
          ctx.fillStyle = '#e2e8f0';
          roundRect(ctx, p.x, y, p.w, p.h - 5, 9);
          ctx.fill();
          // Crack zig-zag
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(p.x + p.w * 0.48, y);
          ctx.lineTo(p.x + p.w * 0.42, y + 7);
          ctx.lineTo(p.x + p.w * 0.54, y + 13);
          ctx.stroke();
        }
        ctx.restore();
      }

      function drawPlayer() {
        const px = player.x;
        const py = player.y - state.camY;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(player.facing * (1 / Math.sqrt(player.squash)), Math.sqrt(player.squash));

        // Magnet aura
        if (player.magnetTimer > 0) {
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.72)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 32 + Math.sin(state.time * 8) * 4, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Jetpack backpack
        if (player.jetpackTimer > 0) {
          ctx.fillStyle = '#ef4444';
          roundRect(ctx, -26, -12, 14, 28, 5);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.fillRect(-23, -6, 8, 6);
        }

        // Cute rounded astronaut-critter ears
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(-11, -18, 7, 0, Math.PI * 2);
        ctx.arc(11, -18, 7, 0, Math.PI * 2);
        ctx.fill();

        // Suit body
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 4, 18, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Helmet glass visor
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.arc(0, -6, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.ellipse(-5, -11, 5, 3, -0.45, 0, Math.PI * 2);
        ctx.fill();

        // Cute eyes inside visor
        const blink = player.blinkTimer < 0;
        ctx.fillStyle = '#0f172a';
        if (blink) {
          ctx.fillRect(-8, -6, 5, 2);
          ctx.fillRect(4, -6, 5, 2);
        } else {
          ctx.beginPath();
          ctx.arc(-5, -6, 3.2, 0, Math.PI * 2);
          ctx.arc(6, -6, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-6, -7, 1.2, 0, Math.PI * 2);
          ctx.arc(5, -7, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Rocket boots
        ctx.fillStyle = '#f97316';
        roundRect(ctx, -13, 19, 10, 8, 4);
        ctx.fill();
        roundRect(ctx, 3, 19, 10, 8, 4);
        ctx.fill();

        ctx.restore();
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
        drawSky();

        const sx = state.shake > 0 ? (Math.random() - 0.5) * 10 * state.shake : 0;
        ctx.save();
        ctx.translate(sx, 0);

        for (let i = 0; i < platforms.length; i += 1) {
          drawPlatform(platforms[i]);
        }

        // Collectibles
        for (let i = 0; i < collectibles.length; i += 1) {
          const c = collectibles[i];
          const cy = c.y - state.camY + Math.sin(state.time * 4 + c.phase) * 4;
          if (cy < -30 || cy > state.height + 30) continue;
          ctx.font = c.type === 'star' ? 'bold 24px sans-serif' : 'bold 28px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(c.type === 'star' ? '⭐' : c.type === 'jetpack' ? '🚀' : '🧲', c.x, cy);
        }

        // UFOs
        for (let i = 0; i < ufos.length; i += 1) {
          const u = ufos[i];
          const uy = u.y - state.camY + Math.sin(state.time * 4 + u.phase) * 8;
          if (uy < -40 || uy > state.height + 40) continue;
          ctx.save();
          ctx.translate(u.x, uy);
          ctx.fillStyle = '#c084fc';
          ctx.beginPath();
          ctx.arc(0, -6, 14, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#67e8f9';
          ctx.beginPath();
          ctx.ellipse(0, 2, 26, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          for (let k = -1; k <= 1; k += 1) {
            ctx.beginPath();
            ctx.arc(k * 12, 2, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Particles
        for (let i = 0; i < particles.length; i += 1) {
          const pt = particles[i];
          ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y - state.camY, pt.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        drawPlayer();
        ctx.restore();
      }

      function loop(ts) {
        if (state.destroyed) return;
        const dt = Math.min(0.05, Math.max(0.001, (ts - (state.lastTs || ts)) / 1000));
        state.lastTs = ts;
        update(dt);
        draw();
        state.rafId = requestAnimationFrame(loop);
      }

      function onPointerDown(e) {
        if (state.mode !== 'playing') return;
        e.preventDefault();
        audio.unlock();
        if (input.pointerId === null) {
          const rect = canvas.getBoundingClientRect();
          input.pointerId = e.pointerId;
          input.dragging = true;
          input.dragTargetX = e.clientX - rect.left;
          try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        }
      }

      function onPointerMove(e) {
        if (e.pointerId !== input.pointerId || !input.dragging) return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        input.dragTargetX = e.clientX - rect.left;
      }

      function onPointerUp(e) {
        if (e.pointerId === input.pointerId) {
          input.pointerId = null;
          input.dragging = false;
        }
      }

      function onLeftDown(e) {
        e.preventDefault();
        e.stopPropagation();
        input.leftBtn = true;
        leftPad.classList.add('pressed');
      }
      function onLeftUp() {
        input.leftBtn = false;
        leftPad.classList.remove('pressed');
      }
      function onRightDown(e) {
        e.preventDefault();
        e.stopPropagation();
        input.rightBtn = true;
        rightPad.classList.add('pressed');
      }
      function onRightUp() {
        input.rightBtn = false;
        rightPad.classList.remove('pressed');
      }

      function onKeyDown(e) {
        if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
        input.keys.add(e.code);
      }
      function onKeyUp(e) {
        input.keys.delete(e.code);
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);
      leftPad.addEventListener('pointerdown', onLeftDown);
      leftPad.addEventListener('pointerup', onLeftUp);
      leftPad.addEventListener('pointercancel', onLeftUp);
      rightPad.addEventListener('pointerdown', onRightDown);
      rightPad.addEventListener('pointerup', onRightUp);
      rightPad.addEventListener('pointercancel', onRightUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);

      resize();
      resetWorld();
      updateHud(true);
      renderOverlay();
      state.rafId = requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          cancelAnimationFrame(state.rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          canvas.removeEventListener('pointerup', onPointerUp);
          canvas.removeEventListener('pointercancel', onPointerUp);
          leftPad.removeEventListener('pointerdown', onLeftDown);
          leftPad.removeEventListener('pointerup', onLeftUp);
          leftPad.removeEventListener('pointercancel', onLeftUp);
          rightPad.removeEventListener('pointerdown', onRightDown);
          rightPad.removeEventListener('pointerup', onRightUp);
          rightPad.removeEventListener('pointercancel', onRightUp);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          container.innerHTML = '';
        }
      };
    }
  };
})();
