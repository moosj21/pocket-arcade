(function () {
  'use strict';

  window.Games = window.Games || {};

  const MAX_PARTICLES = 60;
  const ISLAND_LEN = 2600;
  const START_DAYLIGHT = 48;
  const MAX_DAYLIGHT = 56;
  const ISLAND_BONUS_SEC = 14;
  const HIGH_FLY_Y = 95;
  const BIRD_R = 19;

  const PALETTES = [
    { name: 'Sunny Meadow', rim: '#86efac', bandA: '#22c55e', bandB: '#16a34a', deep: '#14532d', stripe: 'rgba(254,240,138,0.16)', flower: '#f472b6' },
    { name: 'Peach Dunes', rim: '#fed7aa', bandA: '#fb923c', bandB: '#f97316', deep: '#9a3412', stripe: 'rgba(255,255,255,0.16)', flower: '#fef08a' },
    { name: 'Berry Lagoon', rim: '#f9a8d4', bandA: '#ec4899', bandB: '#db2777', deep: '#831843', stripe: 'rgba(186,230,253,0.16)', flower: '#fde047' },
    { name: 'Mint Cove', rim: '#99f6e4', bandA: '#14b8a6', bandB: '#0d9488', deep: '#115e59', stripe: 'rgba(255,255,255,0.15)', flower: '#fda4af' },
    { name: 'Golden Hills', rim: '#fef08a', bandA: '#eab308', bandB: '#ca8a04', deep: '#713f12', stripe: 'rgba(255,255,255,0.18)', flower: '#38bdf8' },
    { name: 'Coral Reef', rim: '#fecaca', bandA: '#f43f5e', bandB: '#e11d48', deep: '#881337', stripe: 'rgba(253,224,71,0.16)', flower: '#a5f3fc' }
  ];

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(hexA, hexB, t) {
    const k = Math.max(0, Math.min(1, t));
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const ar = (a >> 16) & 255;
    const ag = (a >> 8) & 255;
    const ab = a & 255;
    const br = (b >> 16) & 255;
    const bg = (b >> 8) & 255;
    const bb = b & 255;
    const r = Math.round(lerp(ar, br, k));
    const g = Math.round(lerp(ag, bg, k));
    const bl = Math.round(lerp(ab, bb, k));
    return `rgb(${r},${g},${bl})`;
  }

  // Smooth C1 continuous rolling hills terrain in virtual Y coordinates
  function hillHeight(x) {
    const islandProg = Math.min(1, Math.max(0, x) / (ISLAND_LEN * 4.5));
    const amp = 78 + islandProg * 36;
    const w1 = 0.0044;
    const w2 = 0.00215;
    // Gentle valley right at start so player immediately swoops smoothly
    const intro = Math.min(1, Math.max(0, (x - 80) / 480));
    const base = 392;
    return base + intro * (
      Math.sin(x * w1) * amp * 0.72 +
      Math.sin(x * w2 + 0.9) * amp * 0.42 +
      Math.sin(x * 0.0086 + 2.1) * 14
    );
  }

  function hillSlope(x) {
    const eps = 2;
    return (hillHeight(x + eps) - hillHeight(x - eps)) / (eps * 2);
  }

  window.Games.swoopHills = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = storage.getSection('swoopHills') || { bestScore: 0, maxIslands: 0 };

      const state = {
        mode: 'menu', // 'menu' | 'playing' | 'summary'
        bestScore: saved.bestScore || 0,
        maxIslands: saved.maxIslands || 0,
        score: 0,
        coins: 0,
        islands: 1,
        daylight: START_DAYLIGHT,
        fever: 0,
        feverStreak: 0,
        feverCount: 0,
        diveHeld: false,
        holdingOnDownslope: false,
        highFlyTimer: 0,
        highFlyNotified: false,
        lastGlideTimer: 0,
        time: 0,
        camX: 0,
        camY: 220,
        camZoom: 1,
        width: 800,
        height: 500,
        dpr: 1,
        rafId: 0,
        lastTs: 0,
        destroyed: false,
        spawnedUpTo: 500,
        toastTimer: 0
      };

      const bird = {
        x: 120,
        y: 260,
        vx: 310,
        vy: 0,
        angle: 0,
        onGround: false,
        wasOnGround: false,
        wingPhase: 0,
        squashX: 1,
        squashY: 1,
        happyTimer: 0
      };

      let trail = [];
      let coins = [];
      let rings = [];
      let particles = [];
      let popups = [];
      let clouds = [];
      let stars = [];

      for (let i = 0; i < 8; i += 1) {
        clouds.push({
          x: i * 190 + Math.random() * 80,
          y: 35 + Math.random() * 145,
          scale: 0.7 + Math.random() * 0.75,
          speed: 12 + Math.random() * 18
        });
      }
      for (let i = 0; i < 36; i += 1) {
        stars.push({ rx: Math.random(), ry: Math.random() * 0.52, phase: Math.random() * Math.PI * 2 });
      }

      // DOM setup
      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Swoop Hills momentum gliding game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-gold" data-role="score-pill">🏁 0</div>
          <div class="hud-pill hud-cyan" data-role="island-pill">🏝️ Island 1</div>
          <div class="hud-pill hud-pink hidden" data-role="fever-pill">🔥 FEVER!</div>
          <div class="hud-pill hud-blue" data-role="sun-pill">☀️ 100%</div>
        </div>
        <button type="button" class="hud-action-btn" data-role="restart-btn">↺ Restart</button>
      `;
      stage.appendChild(hud);

      const toast = document.createElement('div');
      toast.className = 'game-toast hidden';
      stage.appendChild(toast);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const scorePill = hud.querySelector('[data-role="score-pill"]');
      const islandPill = hud.querySelector('[data-role="island-pill"]');
      const feverPill = hud.querySelector('[data-role="fever-pill"]');
      const sunPill = hud.querySelector('[data-role="sun-pill"]');
      const restartBtn = hud.querySelector('[data-role="restart-btn"]');
      const ctx = canvas.getContext('2d');

      function showToast(msg, dur) {
        toast.textContent = msg;
        toast.classList.remove('hidden');
        state.toastTimer = dur || 1.8;
      }

      function addPopup(x, y, text, color) {
        if (popups.length > 10) popups.shift();
        popups.push({ x, y, text, color: color || '#fef08a', life: 1.0 });
      }

      function spawnParticles(x, y, count, colors, speedMin, speedMax, grav, size) {
        for (let i = 0; i < count; i += 1) {
          if (particles.length >= MAX_PARTICLES) particles.shift();
          const ang = Math.random() * Math.PI * 2;
          const spd = speedMin + Math.random() * (speedMax - speedMin);
          particles.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 40,
            life: 0.4 + Math.random() * 0.5,
            size: (size || 6) * (0.65 + Math.random() * 0.6),
            color: colors[i % colors.length],
            grav: grav !== undefined ? grav : 190
          });
        }
      }

      function populateWorldAhead() {
        const target = bird.x + 2200;
        while (state.spawnedUpTo < target) {
          const x = state.spawnedUpTo;
          const s = hillSlope(x);
          const sNext = hillSlope(x + 90);
          // Place coin arcs gracefully above peaks
          if (s < -0.15 && sNext > s && Math.random() < 0.72) {
            const peakY = hillHeight(x + 120);
            const count = 4 + Math.floor(Math.random() * 2);
            for (let i = 0; i < count; i += 1) {
              const t = i / (count - 1);
              coins.push({
                x: x + 40 + i * 54,
                y: peakY - 125 - Math.sin(t * Math.PI) * 95,
                taken: false,
                phase: i * 0.6
              });
            }
            if (Math.random() < 0.55) {
              rings.push({
                x: x + 150,
                y: peakY - 215,
                r: 42,
                hit: false
              });
            }
          }
          state.spawnedUpTo += 240 + Math.random() * 140;
        }
        // Cull old collectibles far behind camera
        coins = coins.filter((c) => !c.taken && c.x > bird.x - 500);
        rings = rings.filter((r) => !r.hit && r.x > bird.x - 500);
      }

      function resetRun(autoStart) {
        state.mode = autoStart ? 'playing' : 'menu';
        state.score = 0;
        state.coins = 0;
        state.islands = 1;
        state.daylight = START_DAYLIGHT;
        state.fever = 0;
        state.feverStreak = 0;
        state.feverCount = 0;
        state.diveHeld = false;
        state.holdingOnDownslope = false;
        state.highFlyTimer = 0;
        state.highFlyNotified = false;
        state.lastGlideTimer = 0;
        state.spawnedUpTo = 480;

        bird.x = 120;
        bird.y = hillHeight(120) - 90;
        bird.vx = 320;
        bird.vy = 0;
        bird.angle = 0;
        bird.onGround = false;
        bird.wasOnGround = false;
        bird.squashX = 1;
        bird.squashY = 1;
        bird.happyTimer = 0;

        state.camX = bird.x + 170;
        state.camY = 230;
        state.camZoom = 1;

        trail = [];
        coins = [];
        rings = [];
        particles = [];
        popups = [];
        populateWorldAhead();

        updateHud();
        if (autoStart) {
          overlay.classList.add('hidden');
          showToast('Hold to dive down slopes, release to SOAR!', 2.8);
        } else {
          showMenuOverlay();
        }
      }

      function saveBest() {
        let changed = false;
        const patch = {};
        if (state.score > state.bestScore) {
          state.bestScore = state.score;
          patch.bestScore = state.bestScore;
          changed = true;
        }
        if (state.islands > state.maxIslands) {
          state.maxIslands = state.islands;
          patch.maxIslands = state.maxIslands;
          changed = true;
        }
        if (changed) {
          storage.updateSection('swoopHills', patch);
          if (onStatsChange) onStatsChange();
        }
      }

      function showMenuOverlay() {
        state.mode = 'menu';
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card" style="background:linear-gradient(160deg,#0369a1,#1e3a8a);">
            <div class="overlay-emoji">🐦</div>
            <h2 class="overlay-title">Swoop Hills</h2>
            <p class="overlay-sub">Hold anywhere to tuck &amp; dive down hills. Release on upslopes to launch sky-high and beat the sunset!</p>
            <div class="overlay-stats">
              <span>🏆 Best: ${state.bestScore}</span>
              <span>🏝️ Max Islands: ${state.maxIslands}</span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="play-btn">▶ Play</button>
            </div>
          </div>
        `;
        overlay.querySelector('[data-role="play-btn"]').addEventListener('click', () => {
          audio.unlock();
          audio.playClick();
          resetRun(true);
        });
      }

      function showSummaryOverlay() {
        state.mode = 'summary';
        saveBest();
        audio.playWin();
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card" style="background:linear-gradient(160deg,#7c2d12,#581c87);">
            <div class="overlay-emoji">🌅</div>
            <h2 class="overlay-title">Golden Sunset Glide!</h2>
            <p class="overlay-sub">What a joyful flight across ${state.islands} island${state.islands === 1 ? '' : 's'}!</p>
            <div class="overlay-stats">
              <span>🏁 Score: ${state.score}</span>
              <span>🏆 Best: ${state.bestScore}</span>
              <span>🪙 Coins: ${state.coins}</span>
              <span>🔥 Fevers: ${state.feverCount}</span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="again-btn">▶ Fly Again</button>
            </div>
          </div>
        `;
        overlay.querySelector('[data-role="again-btn"]').addEventListener('click', () => {
          audio.unlock();
          audio.playClick();
          resetRun(true);
        });
      }

      function updateHud() {
        scorePill.textContent = `🏁 ${state.score}`;
        islandPill.textContent = `🏝️ Island ${state.islands}`;
        const sunPct = Math.max(0, Math.round((state.daylight / START_DAYLIGHT) * 100));
        sunPill.textContent = state.daylight > 0 ? `☀️ ${sunPct}%` : '🌙 Dusk!';
        if (state.fever > 0) {
          feverPill.classList.remove('hidden');
          feverPill.textContent = `🔥 FEVER x${Math.min(5, Math.max(2, state.feverStreak))}`;
        } else {
          feverPill.classList.add('hidden');
        }
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        const w = Math.max(240, rect.width || window.innerWidth);
        const h = Math.max(240, rect.height || window.innerHeight);
        state.dpr = Math.min(2, window.devicePixelRatio || 1);
        state.width = w;
        state.height = h;
        canvas.width = Math.round(w * state.dpr);
        canvas.height = Math.round(h * state.dpr);
      }

      function update(dt) {
        state.time += dt;

        if (state.toastTimer > 0) {
          state.toastTimer -= dt;
          if (state.toastTimer <= 0) toast.classList.add('hidden');
        }

        // Ambient menu idle glide
        if (state.mode === 'menu') {
          bird.x += 170 * dt;
          bird.y = hillHeight(bird.x) - 105 + Math.sin(state.time * 2.5) * 18;
          bird.angle = Math.cos(state.time * 2.5) * 0.14;
          bird.wingPhase += dt * 9;
          state.camX = bird.x + 160;
          state.camY = 230;
          trail.push({ x: bird.x, y: bird.y, fever: false });
          if (trail.length > 26) trail.shift();
          return;
        }

        if (state.mode !== 'playing') return;

        // Daylight countdown
        if (state.daylight > 0) {
          state.daylight = Math.max(0, state.daylight - dt);
          if (state.daylight <= 0) {
            showToast('Sunset! Coast to a cozy landing!', 2.5);
          }
        } else {
          state.lastGlideTimer += dt;
        }

        if (state.fever > 0) {
          state.fever = Math.max(0, state.fever - dt);
        }

        bird.wasOnGround = bird.onGround;
        const gY = hillHeight(bird.x);
        const slope = hillSlope(bird.x);
        const tangentLen = Math.hypot(1, slope);
        const tx = 1 / tangentLen;
        const ty = slope / tangentLen;

        const grav = state.diveHeld ? 1560 : 620;
        const feverBoost = state.fever > 0 ? 1.18 : 1.0;

        if (bird.onGround) {
          // Slide along smooth hillside tangent
          let speed = Math.hypot(bird.vx, bird.vy);
          speed = Math.max(210, speed);
          const accelTang = grav * ty;
          if (state.diveHeld) {
            if (slope > 0.08) {
              // Awesome downslope dive boost!
              speed += accelTang * dt * 1.48 + 185 * dt * feverBoost;
              state.holdingOnDownslope = true;
            } else {
              // Gently slow if holding into upslope
              speed += accelTang * dt * 0.65;
            }
          } else {
            speed += accelTang * dt * 0.85;
            if (slope < -0.18 && state.holdingOnDownslope && speed > 440) {
              // PERFECT valley-to-peak launch!
              state.holdingOnDownslope = false;
              bird.onGround = false;
              bird.vy = Math.min(bird.vy, -speed * 0.66 - 125);
              bird.vx = Math.max(bird.vx, speed * 0.96);
              bird.squashX = 0.78;
              bird.squashY = 1.28;
              bird.happyTimer = 1.4;
              state.feverStreak += 1;
              state.fever = Math.max(state.fever, 4.8);
              state.feverCount += 1;
              state.score += 40 * Math.min(4, state.feverStreak);
              audio.playSwoop();
              addPopup(bird.x, bird.y - 36, 'PERFECT SWOOP! 🔥', '#fef08a');
              spawnParticles(bird.x, bird.y + 8, 16, ['#fde047', '#f472b6', '#38bdf8', '#ffffff'], 90, 260, 120, 6);
            }
          }

          // Natural minimum cruise speed keeps game joyful
          if (state.daylight > 0) {
            speed = Math.max(260, Math.min(820 * feverBoost, speed));
          } else {
            speed = Math.max(0, speed - 220 * dt);
          }

          if (bird.onGround) {
            bird.vx = tx * speed;
            bird.vy = ty * speed;
            bird.x += bird.vx * dt;
            const nextY = hillHeight(bird.x);
            bird.y = nextY - BIRD_R;
            bird.angle = Math.atan2(hillSlope(bird.x), 1);

            // Launch off crest when curving downward rapidly faster than gravity pulls
            const nextSlope = hillSlope(bird.x + 18);
            const curvature = nextSlope - slope;
            if (!state.diveHeld && curvature > 0.032 && speed > 360) {
              bird.onGround = false;
              bird.vy -= 80;
              bird.squashX = 0.85;
              bird.squashY = 1.18;
            }
          }
        } else {
          // Airborne glide/dive
          bird.vy += grav * dt;
          bird.vx = Math.max(state.daylight > 0 ? 225 : 0, bird.vx + (state.fever > 0 ? 30 * dt : 0));
          bird.x += bird.vx * dt;
          bird.y += bird.vy * dt;
          bird.angle = Math.atan2(bird.vy, Math.max(120, bird.vx));

          // Soft landing / hill impact check
          const newGY = hillHeight(bird.x);
          if (bird.y + BIRD_R >= newGY) {
            const landSlope = hillSlope(bird.x);
            const landLen = Math.hypot(1, landSlope);
            const ltx = 1 / landLen;
            const lty = landSlope / landLen;
            const dotTang = bird.vx * ltx + bird.vy * lty;
            const vMag = Math.hypot(bird.vx, bird.vy);
            const align = dotTang / (vMag || 1);

            bird.y = newGY - BIRD_R;
            bird.onGround = true;
            bird.squashX = 1.28;
            bird.squashY = 0.76;

            if (align > 0.84 && landSlope > 0.05 && bird.vy > 180) {
              // Silky smooth slope match!
              const boost = state.diveHeld ? 1.15 : 1.04;
              bird.vx = ltx * Math.min(820 * feverBoost, vMag * boost + 60);
              bird.vy = lty * Math.min(820 * feverBoost, vMag * boost + 60);
              bird.happyTimer = 0.9;
              if (state.diveHeld) {
                state.holdingOnDownslope = true;
                spawnParticles(bird.x, bird.y + BIRD_R, 8, ['#fef08a', '#86efac', '#ffffff'], 60, 160, 120, 5);
                addPopup(bird.x, bird.y - 34, 'SMOOTH!', '#86efac');
              }
            } else if (landSlope < -0.15 && bird.vy > 360) {
              // Sloppy slam into upslope — cartoon bounce, never harsh
              audio.playBounce();
              bird.vx = ltx * Math.max(255, vMag * 0.72);
              bird.vy = lty * Math.max(255, vMag * 0.72);
              state.feverStreak = Math.max(0, state.feverStreak - 1);
              spawnParticles(bird.x, bird.y + BIRD_R, 8, ['#ffffff', '#fed7aa'], 50, 140, 180, 5);
            } else {
              bird.vx = ltx * Math.max(255, vMag * 0.92);
              bird.vy = lty * Math.max(255, vMag * 0.92);
            }
          }
        }

        // High Fly check & bonus
        if (bird.y < HIGH_FLY_Y) {
          state.highFlyTimer += dt;
          if (!state.highFlyNotified && state.highFlyTimer > 0.25) {
            state.highFlyNotified = true;
            state.score += 50;
            audio.playSparkle();
            addPopup(bird.x, bird.y - 34, 'HIGH FLY! +50 ☁️', '#7dd3fc');
          }
        } else if (bird.y > HIGH_FLY_Y + 90) {
          state.highFlyTimer = 0;
          state.highFlyNotified = false;
        }

        // Distance scoring
        const distScore = Math.floor(bird.x / 18);
        if (distScore > state.score - state.coins * 10) {
          state.score = Math.max(state.score, distScore + state.coins * 10);
        }

        // Check Island crossing!
        const newIsland = Math.floor(bird.x / ISLAND_LEN) + 1;
        if (newIsland > state.islands) {
          state.islands = newIsland;
          state.daylight = Math.min(MAX_DAYLIGHT, state.daylight + ISLAND_BONUS_SEC);
          state.score += 100;
          audio.playSparkle();
          showToast(`Island ${state.islands}! +${ISLAND_BONUS_SEC}s Sunlight! ☀️`, 2.2);
          spawnParticles(bird.x, bird.y, 18, ['#fde047', '#4ade80', '#38bdf8', '#f472b6'], 80, 260, 100, 6);
        }

        // Collect coins
        for (let i = 0; i < coins.length; i += 1) {
          const c = coins[i];
          if (c.taken) continue;
          if (Math.hypot(bird.x - c.x, bird.y - c.y) < BIRD_R + 24) {
            c.taken = true;
            state.coins += 1;
            state.score += state.fever > 0 ? 20 : 10;
            audio.playCoin();
            spawnParticles(c.x, c.y, 6, ['#fde047', '#ffffff'], 40, 130, 80, 5);
          }
        }

        // Pass through glowing speed rings
        for (let i = 0; i < rings.length; i += 1) {
          const r = rings[i];
          if (r.hit) continue;
          if (Math.hypot(bird.x - r.x, bird.y - r.y) < r.r + 18) {
            r.hit = true;
            bird.vx += 140;
            bird.vy = Math.min(bird.vy, -90);
            state.fever = Math.max(state.fever, 4.2);
            state.score += 75;
            audio.playShield();
            addPopup(r.x, r.y - 38, 'SPEED RING! +75', '#67e8f9');
            spawnParticles(r.x, r.y, 14, ['#67e8f9', '#fef08a', '#f472b6'], 90, 250, 40, 6);
          }
        }

        // Smooth squash-stretch spring recovery
        bird.squashX = lerp(bird.squashX, 1, Math.min(1, dt * 10));
        bird.squashY = lerp(bird.squashY, 1, Math.min(1, dt * 10));
        bird.wingPhase += dt * (state.diveHeld ? 22 : (state.fever > 0 ? 18 : 10));
        if (bird.happyTimer > 0) bird.happyTimer -= dt;

        // Trail & particles
        trail.push({ x: bird.x - Math.cos(bird.angle) * 14, y: bird.y - Math.sin(bird.angle) * 14, fever: state.fever > 0 });
        if (trail.length > 28) trail.shift();

        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
          p.vy += p.grav * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
        for (let i = popups.length - 1; i >= 0; i -= 1) {
          popups[i].life -= dt;
          popups[i].y -= 48 * dt;
          if (popups[i].life <= 0) popups.splice(i, 1);
        }

        // Camera zoom out dynamically when soaring high!
        const altitude = Math.max(0, 320 - bird.y);
        const targetZoom = Math.max(0.6, Math.min(1.02, 1.0 - Math.max(0, altitude - 110) * 0.0011));
        state.camZoom = lerp(state.camZoom, targetZoom, Math.min(1, dt * 4));
        const targetCamX = bird.x + 190 / state.camZoom;
        const targetCamY = Math.min(255, Math.max(120, bird.y + 45));
        state.camX = lerp(state.camX, targetCamX, Math.min(1, dt * 7));
        state.camY = lerp(state.camY, targetCamY, Math.min(1, dt * 5));

        populateWorldAhead();
        updateHud();

        // Check soft sunset ending
        if (state.daylight <= 0 && ((bird.onGround && bird.vx < 30) || state.lastGlideTimer > 5.5)) {
          showSummaryOverlay();
        }
      }

      function drawSky(sunFrac) {
        const w = state.width;
        const h = state.height;
        // Interpolate sky colors from bright noon -> warm sunset -> dusk
        let topCol, botCol;
        if (sunFrac > 0.5) {
          const t = (sunFrac - 0.5) * 2;
          topCol = lerpColor('#f97316', '#0284c7', t);
          botCol = lerpColor('#fed7aa', '#bae6fd', t);
        } else {
          const t = sunFrac * 2;
          topCol = lerpColor('#1e1b4b', '#f97316', t);
          botCol = lerpColor('#6d28d9', '#fed7aa', t);
        }
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, topCol);
        grad.addColorStop(1, botCol);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Twinkling stars appear at sunset/dusk
        if (sunFrac < 0.55) {
          const starAlpha = Math.max(0, (0.55 - sunFrac) / 0.55);
          ctx.save();
          stars.forEach((st) => {
            const twinkle = 0.5 + 0.5 * Math.sin(state.time * 3 + st.phase);
            ctx.fillStyle = `rgba(255,255,255,${starAlpha * twinkle})`;
            ctx.beginPath();
            ctx.arc(st.rx * w, st.ry * h, 2, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();
        }

        // Glowing descending sun
        const sunX = w * 0.72;
        const sunY = lerp(h * 0.84, h * 0.19, sunFrac);
        const sunGrad = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 92);
        sunGrad.addColorStop(0, '#fffbeb');
        sunGrad.addColorStop(0.38, sunFrac > 0.35 ? '#fde047' : '#fb923c');
        sunGrad.addColorStop(1, 'rgba(251,146,60,0)');
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 92, 0, Math.PI * 2);
        ctx.fill();

        // Distant mountain parallax
        ctx.fillStyle = sunFrac > 0.3 ? 'rgba(14,116,144,0.22)' : 'rgba(88,28,135,0.34)';
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let sx = 0; sx <= w + 40; sx += 40) {
          const wx = sx + state.camX * 0.15;
          const my = h * 0.64 + Math.sin(wx * 0.0045) * 42 + Math.sin(wx * 0.009) * 18;
          ctx.lineTo(sx, my);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Fluffy clouds
        clouds.forEach((cl) => {
          const cx = ((cl.x - state.camX * 0.18 + state.time * cl.speed) % (w + 260) + (w + 260)) % (w + 260) - 130;
          const cy = cl.y;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(cl.scale, cl.scale);
          ctx.fillStyle = sunFrac > 0.35 ? 'rgba(255,255,255,0.85)' : 'rgba(254,215,170,0.65)';
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.arc(22, -8, 26, 0, Math.PI * 2);
          ctx.arc(46, 0, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }

      function drawHills() {
        const halfW = (state.width / state.camZoom) * 0.5 + 140;
        const startX = Math.floor((state.camX - halfW) / 14) * 14;
        const endX = state.camX + halfW;
        const bottomY = state.camY + (state.height / state.camZoom) + 180;

        const palIdx = Math.floor(Math.max(0, state.camX) / ISLAND_LEN) % PALETTES.length;
        const pal = PALETTES[palIdx];

        // Main hill fill
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(startX, bottomY);
        for (let x = startX; x <= endX; x += 14) {
          ctx.lineTo(x, hillHeight(x));
        }
        ctx.lineTo(endX, bottomY);
        ctx.closePath();

        const hg = ctx.createLinearGradient(0, 280, 0, 620);
        hg.addColorStop(0, pal.bandA);
        hg.addColorStop(0.45, pal.bandB);
        hg.addColorStop(1, pal.deep);
        ctx.fillStyle = hg;
        ctx.fill();

        // Colorful clipped diagonal stripes inside hills
        ctx.save();
        ctx.clip();
        ctx.fillStyle = pal.stripe;
        const stripeStep = 96;
        const firstStripe = Math.floor((startX - 400) / stripeStep) * stripeStep;
        for (let sx = firstStripe; sx < endX + 400; sx += stripeStep) {
          ctx.beginPath();
          ctx.moveTo(sx, 200);
          ctx.lineTo(sx + 44, 200);
          ctx.lineTo(sx - 120, bottomY);
          ctx.lineTo(sx - 164, bottomY);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Bright glossy grass/sand rim highlight
        ctx.strokeStyle = pal.rim;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let x = startX; x <= endX; x += 14) {
          if (x === startX) ctx.moveTo(x, hillHeight(x) + 2);
          else ctx.lineTo(x, hillHeight(x) + 2);
        }
        ctx.stroke();

        // Cute island flags every ISLAND_LEN
        const firstIsland = Math.max(1, Math.floor(startX / ISLAND_LEN));
        const lastIsland = Math.ceil(endX / ISLAND_LEN);
        for (let idx = firstIsland; idx <= lastIsland; idx += 1) {
          const fx = idx * ISLAND_LEN;
          const fy = hillHeight(fx);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx, fy - 76);
          ctx.stroke();
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo(fx, fy - 76);
          ctx.lineTo(fx + 44, fy - 62);
          ctx.lineTo(fx, fy - 46);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#1e1b4b';
          ctx.font = '900 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`#${idx + 1}`, fx + 15, fy - 57);
        }

        // Little flowers along crests
        ctx.fillStyle = pal.flower;
        const fStart = Math.floor(startX / 150) * 150;
        for (let fx = fStart; fx <= endX; fx += 150) {
          const fy = hillHeight(fx);
          ctx.beginPath();
          ctx.arc(fx, fy - 4, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      function drawCollectibles() {
        coins.forEach((c) => {
          if (c.taken) return;
          const bob = Math.sin(state.time * 4 + c.phase) * 4;
          ctx.save();
          ctx.translate(c.x, c.y + bob);
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#fef9c3';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#b45309';
          ctx.font = '900 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('★', 0, 1);
          ctx.restore();
        });

        rings.forEach((r) => {
          if (r.hit) return;
          const pulse = 1 + Math.sin(state.time * 6) * 0.08;
          ctx.save();
          ctx.translate(r.x, r.y);
          ctx.scale(pulse * 0.55, pulse);
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.arc(0, 0, r.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, r.r - 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        });
      }

      function drawTrail() {
        if (trail.length < 2) return;
        const rainbow = ['#ef4444', '#f97316', '#facc15', '#4ade80', '#38bdf8', '#a855f7'];
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = 1; i < trail.length; i += 1) {
          const a = trail[i - 1];
          const b = trail[i];
          const frac = i / trail.length;
          ctx.strokeStyle = b.fever
            ? rainbow[i % rainbow.length]
            : `rgba(255,255,255,${frac * 0.55})`;
          ctx.lineWidth = b.fever ? frac * 14 : frac * 7;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      function drawBird() {
        ctx.save();
        ctx.translate(bird.x, bird.y);
        ctx.rotate(bird.angle);
        ctx.scale(bird.squashX, bird.squashY);

        // Fever golden aura
        if (state.fever > 0) {
          ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
          ctx.beginPath();
          ctx.arc(0, 0, BIRD_R + 12, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cute tail feathers
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.moveTo(-16, -2);
        ctx.lineTo(-30, -10);
        ctx.lineTo(-27, 4);
        ctx.closePath();
        ctx.fill();

        // Flowing scarf
        ctx.strokeStyle = state.fever > 0 ? '#facc15' : '#fb7185';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        const wave = Math.sin(state.time * 16) * 5;
        ctx.beginPath();
        ctx.moveTo(-8, 6);
        ctx.quadraticCurveTo(-24, 8 + wave, -36, 3 - wave);
        ctx.stroke();

        // Plump bluebird body
        const bg = ctx.createRadialGradient(-4, -8, 4, 0, 0, 24);
        bg.addColorStop(0, '#7dd3fc');
        bg.addColorStop(0.55, '#0ea5e9');
        bg.addColorStop(1, '#0369a1');
        ctx.fillStyle = bg;
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Cream belly
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.ellipse(2, 8, 13, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Top feather tuft
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.ellipse(-2, -19, 8, 4, -0.35, 0, Math.PI * 2);
        ctx.fill();

        // Flapping wing
        const flap = state.diveHeld ? 0.55 : Math.sin(bird.wingPhase) * 0.55;
        ctx.save();
        ctx.translate(-3, 1);
        ctx.rotate(flap);
        ctx.fillStyle = '#0284c7';
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(-4, 0, 12, 7.5, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Beak
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(18, -4);
        ctx.lineTo(31, 1);
        ctx.lineTo(18, 6);
        ctx.closePath();
        ctx.fill();

        // Rosy cheek
        ctx.fillStyle = 'rgba(244,114,182,0.55)';
        ctx.beginPath();
        ctx.ellipse(10, 4, 4.5, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Expressive eye
        if (bird.happyTimer > 0 || state.fever > 0) {
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(10, -4, 4.5, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(10, -5, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(11.5, -5, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(12.2, -6.4, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      function drawParticlesAndPopups() {
        particles.forEach((p) => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        popups.forEach((pop) => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, pop.life * 1.5));
          ctx.font = '900 20px sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#1e1b4b';
          ctx.lineWidth = 4;
          ctx.strokeText(pop.text, pop.x, pop.y);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, pop.x, pop.y);
          ctx.restore();
        });
      }

      function render() {
        const sunFrac = Math.max(0, Math.min(1, state.daylight / START_DAYLIGHT));
        ctx.save();
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        drawSky(sunFrac);

        // World camera transform
        ctx.translate(state.width * 0.5, state.height * 0.52);
        ctx.scale(state.camZoom, state.camZoom);
        ctx.translate(-state.camX, -state.camY);

        drawHills();
        drawCollectibles();
        drawTrail();
        drawBird();
        drawParticlesAndPopups();
        ctx.restore();
      }

      function loop(ts) {
        if (state.destroyed) return;
        if (!state.lastTs) state.lastTs = ts;
        const dt = Math.min(0.05, Math.max(0, (ts - state.lastTs) / 1000));
        state.lastTs = ts;

        update(dt);
        render();
        state.rafId = window.requestAnimationFrame(loop);
      }

      function onPointerDown(e) {
        e.preventDefault();
        audio.unlock();
        if (state.mode !== 'playing') return;
        state.diveHeld = true;
      }

      function onPointerUp() {
        state.diveHeld = false;
      }

      function onKeyDown(e) {
        if (e.code === 'Space' || e.code === 'ArrowDown' || e.key === 's' || e.key === 'S') {
          e.preventDefault();
          audio.unlock();
          if (state.mode === 'menu') {
            resetRun(true);
            return;
          }
          if (state.mode === 'playing') state.diveHeld = true;
        }
      }

      function onKeyUp(e) {
        if (e.code === 'Space' || e.code === 'ArrowDown' || e.key === 's' || e.key === 'S') {
          state.diveHeld = false;
        }
      }

      function onRestart() {
        audio.unlock();
        audio.playClick();
        resetRun(true);
      }

      canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);
      restartBtn.addEventListener('click', onRestart);

      resize();
      resetRun(false);
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          if (state.rafId) window.cancelAnimationFrame(state.rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('pointercancel', onPointerUp);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          restartBtn.removeEventListener('click', onRestart);
          container.innerHTML = '';
        }
      };
    }
  };
})();
