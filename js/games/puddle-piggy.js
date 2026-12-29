(function () {
  'use strict';

  window.Games = window.Games || {};

  const HATS = [
    { id: 'none', name: 'No Hat', emoji: '🐷', unlocksAt: 0 },
    { id: 'rain', name: 'Rain Hat', emoji: '🟡', unlocksAt: 10 },
    { id: 'flower', name: 'Flower Crown', emoji: '🌸', unlocksAt: 20 },
    { id: 'party', name: 'Party Hat', emoji: '🎉', unlocksAt: 30 },
    { id: 'frog', name: 'Frog Hat', emoji: '🐸', unlocksAt: 40 },
    { id: 'crown', name: 'Royal Crown', emoji: '👑', unlocksAt: 50 }
  ];

  const MAX_PARTICLES = 60;
  const POP_WORDS = ['SPLASH!', 'OINK!', 'SQUELCH!', 'WHEEE!', 'YAY!'];

  window.Games.puddlePiggy = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = storage.getSection('puddlePiggy') || {
        splashes: 0,
        ducks: 0,
        unlockedHats: ['none'],
        equippedHat: 'none'
      };

      const state = {
        splashes: saved.splashes || 0,
        ducks: saved.ducks || 0,
        unlockedHats: Array.isArray(saved.unlockedHats) ? saved.unlockedHats.slice() : ['none'],
        equippedHat: saved.equippedHat || 'none',
        partyTimer: 0,
        width: 800,
        height: 500,
        horizonY: 220,
        dpr: 1,
        time: 0,
        destroyed: false,
        rafId: 0,
        lastTs: 0,
        hatMenuOpen: false,
        toastText: '',
        toastTimer: 0
      };

      // Build DOM inside container
      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage piggy-stage';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Oink and Splash muddy puddle game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-warm" title="Mud Splashes">
            <span class="hud-icon" aria-hidden="true">💧</span>
            <span class="hud-val" data-role="splashes">${state.splashes}</span>
          </div>
          <div class="hud-pill hud-gold" title="Golden Ducks">
            <span class="hud-icon" aria-hidden="true">🦆</span>
            <span class="hud-val" data-role="ducks">${state.ducks}</span>
          </div>
        </div>
        <button type="button" class="hud-action-btn" data-role="hats-btn">👒 Hats</button>
      `;
      stage.appendChild(hud);

      const hint = document.createElement('div');
      hint.className = 'floating-hint';
      hint.textContent = 'Tap any puddle to jump & splash!';
      stage.appendChild(hint);

      const toast = document.createElement('div');
      toast.className = 'game-toast hidden';
      stage.appendChild(toast);

      const hatOverlay = document.createElement('div');
      hatOverlay.className = 'game-overlay hidden';
      stage.appendChild(hatOverlay);

      container.appendChild(stage);

      const splashesEl = hud.querySelector('[data-role="splashes"]');
      const ducksEl = hud.querySelector('[data-role="ducks"]');
      const hatsBtn = hud.querySelector('[data-role="hats-btn"]');
      const ctx = canvas.getContext('2d');

      // Entities
      const pig = {
        x: 400,
        y: 350,
        startX: 400,
        startY: 350,
        targetX: 400,
        targetY: 350,
        jumping: false,
        jumpT: 0,
        jumpDur: 0.45,
        jumpHeight: 110,
        facing: 1,
        squash: 1,
        targetPuddle: null,
        happyTimer: 0,
        blinkTimer: 2.5
      };

      const puddles = [];
      const bubbles = [];
      const particles = [];
      const popups = [];
      const clouds = [
        { x: 0.14, y: 0.13, s: 1.0, spd: 0.012 },
        { x: 0.52, y: 0.10, s: 1.25, spd: 0.008 },
        { x: 0.84, y: 0.17, s: 0.85, spd: 0.015 }
      ];
      const flowers = [];
      const drops = [];
      for (let i = 0; i < 16; i += 1) {
        flowers.push({
          rx: Math.random(),
          ry: 0.05 + Math.random() * 0.9,
          color: ['#fde047', '#f472b6', '#ffffff', '#c084fc', '#fb923c'][i % 5],
          size: 4 + (i % 3) * 1.5
        });
      }

      function save() {
        storage.updateSection('puddlePiggy', {
          splashes: state.splashes,
          ducks: state.ducks,
          unlockedHats: state.unlockedHats,
          equippedHat: state.equippedHat
        });
        if (typeof onStatsChange === 'function') onStatsChange();
      }

      function showToast(text, duration) {
        state.toastText = text;
        state.toastTimer = duration || 2.6;
        toast.textContent = text;
        toast.classList.remove('hidden');
      }

      function spawnParticle(p) {
        if (particles.length >= MAX_PARTICLES) {
          particles.shift();
        }
        particles.push(p);
      }

      function spawnPopup(x, y, text, color) {
        if (popups.length >= 10) popups.shift();
        popups.push({
          x,
          y,
          text,
          color: color || '#ffffff',
          life: 0,
          maxLife: 1.05
        });
      }

      function createPuddle(golden) {
        const marginX = Math.max(72, state.width * 0.12);
        const minY = state.horizonY + 55;
        const maxY = Math.max(minY + 40, state.height - 62);
        let bestX = state.width * 0.5;
        let bestY = (minY + maxY) * 0.5;
        for (let attempt = 0; attempt < 10; attempt += 1) {
          const cx = marginX + Math.random() * Math.max(40, state.width - marginX * 2);
          const cy = minY + Math.random() * Math.max(20, maxY - minY);
          const tooClose = puddles.some((pd) => Math.hypot(pd.x - cx, (pd.y - cy) * 1.8) < 110);
          if (!tooClose) {
            bestX = cx;
            bestY = cy;
            break;
          }
        }
        return {
          x: bestX,
          y: bestY,
          rx: golden ? 68 : 48 + Math.random() * 24,
          ry: golden ? 28 : 20 + Math.random() * 10,
          golden: !!golden,
          ripple: 0,
          hasDuck: !golden && Math.random() < 0.28,
          wobble: Math.random() * Math.PI * 2,
          scale: 0.1
        };
      }

      function seedPuddles() {
        puddles.length = 0;
        const count = state.width < 520 ? 4 : 5;
        for (let i = 0; i < count; i += 1) {
          const p = createPuddle(i === 0 && state.partyTimer > 0);
          p.scale = 1;
          puddles.push(p);
        }
      }

      function spawnBubble() {
        if (bubbles.length >= 7) return;
        bubbles.push({
          x: 40 + Math.random() * Math.max(60, state.width - 80),
          y: state.height + 24,
          r: 18 + Math.random() * 16,
          vy: 38 + Math.random() * 26,
          wobble: Math.random() * Math.PI * 2,
          hue: Math.floor(Math.random() * 360)
        });
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        state.width = Math.max(300, Math.floor(rect.width || window.innerWidth));
        state.height = Math.max(300, Math.floor(rect.height || window.innerHeight - 56));
        state.dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(state.width * state.dpr);
        canvas.height = Math.floor(state.height * state.dpr);
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        state.horizonY = Math.round(state.height * 0.42);
        pig.x = Math.min(Math.max(55, pig.x), state.width - 55);
        pig.y = Math.min(Math.max(state.horizonY + 42, pig.y), state.height - 54);
        if (puddles.length === 0) {
          seedPuddles();
        } else {
          puddles.forEach((pd) => {
            pd.x = Math.min(Math.max(65, pd.x), state.width - 65);
            pd.y = Math.min(Math.max(state.horizonY + 45, pd.y), state.height - 50);
          });
        }
      }

      function triggerParty() {
        state.partyTimer = 6.5;
        audio.playWin();
        puddles.forEach((pd, i) => {
          if (i < 2) {
            pd.golden = true;
            pd.rx = 66;
            pd.ry = 27;
          }
        });
        for (let i = 0; i < 24; i += 1) {
          spawnParticle({
            x: state.width * Math.random(),
            y: -10 - Math.random() * 80,
            vx: (Math.random() - 0.5) * 90,
            vy: 90 + Math.random() * 140,
            r: 5 + Math.random() * 4,
            color: ['#f472b6', '#facc15', '#38bdf8', '#4ade80', '#c084fc'][i % 5],
            life: 0,
            maxLife: 2.2 + Math.random() * 0.8,
            kind: 'confetti'
          });
        }

        let unlockedName = null;
        HATS.forEach((hat) => {
          if (hat.unlocksAt > 0 && state.splashes >= hat.unlocksAt && !state.unlockedHats.includes(hat.id)) {
            state.unlockedHats.push(hat.id);
            state.equippedHat = hat.id;
            unlockedName = `${hat.emoji} ${hat.name}`;
          }
        });
        if (unlockedName) {
          showToast(`Rainbow Party! New Hat: ${unlockedName}!`, 3.6);
        } else {
          showToast('Rainbow Splash Party!', 2.8);
        }
      }

      function landPig() {
        pig.jumping = false;
        pig.squash = 1.32;
        pig.happyTimer = 0.9;

        const hitPuddle = pig.targetPuddle && puddles.includes(pig.targetPuddle)
          ? pig.targetPuddle
          : puddles.find((pd) => {
              const dx = (pig.x - pd.x) / (pd.rx + 28);
              const dy = (pig.y - pd.y) / (pd.ry + 24);
              return dx * dx + dy * dy <= 1.05;
            });

        if (hitPuddle) {
          hitPuddle.ripple = 1.0;
          state.splashes += 1;
          splashesEl.textContent = String(state.splashes);
          audio.playSplash();
          if (Math.random() < 0.65) {
            setTimeout(() => {
              if (!state.destroyed) audio.playOink();
            }, 90);
          }

          const splashColor = hitPuddle.golden ? '#facc15' : '#8b5a2b';
          const lightColor = hitPuddle.golden ? '#fef08a' : '#b57b45';
          for (let i = 0; i < 16; i += 1) {
            const ang = -Math.PI + Math.random() * Math.PI;
            const spd = 95 + Math.random() * 190;
            spawnParticle({
              x: pig.x + (Math.random() - 0.5) * 24,
              y: pig.y + 8,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 65,
              r: 5 + Math.random() * 7,
              color: i % 3 === 0 ? lightColor : splashColor,
              life: 0,
              maxLife: 0.72 + Math.random() * 0.25,
              kind: 'mud'
            });
          }

          const word = hitPuddle.golden ? 'GOLDEN SPLASH!' : POP_WORDS[state.splashes % POP_WORDS.length];
          spawnPopup(pig.x, pig.y - 68, word, hitPuddle.golden ? '#fef08a' : '#fff7ed');

          if (hitPuddle.hasDuck) {
            hitPuddle.hasDuck = false;
            state.ducks += 1;
            ducksEl.textContent = String(state.ducks);
            audio.playSparkle();
            spawnPopup(hitPuddle.x, hitPuddle.y - 36, '+1 DUCK!', '#fde047');
          }

          if (hint.style.opacity !== '0') {
            hint.style.opacity = '0';
          }

          if (state.splashes % 10 === 0) {
            triggerParty();
          }

          // Refresh puddle periodically so the meadow feels alive
          if (Math.random() < 0.45) {
            const idx = puddles.indexOf(hitPuddle);
            if (idx >= 0) {
              puddles[idx] = createPuddle(state.partyTimer > 0);
            }
          } else if (hitPuddle.golden && state.partyTimer <= 0) {
            hitPuddle.golden = false;
          }

          save();
        } else {
          // Happy grass hop
          audio.playJump();
          for (let i = 0; i < 6; i += 1) {
            spawnParticle({
              x: pig.x + (Math.random() - 0.5) * 22,
              y: pig.y + 10,
              vx: (Math.random() - 0.5) * 80,
              vy: -50 - Math.random() * 60,
              r: 4 + Math.random() * 3,
              color: '#86efac',
              life: 0,
              maxLife: 0.45,
              kind: 'mud'
            });
          }
        }
        pig.targetPuddle = null;
      }

      function sendPigTo(x, y, puddle) {
        const clampedX = Math.min(Math.max(48, x), state.width - 48);
        const clampedY = Math.min(Math.max(state.horizonY + 42, y), state.height - 48);
        pig.startX = pig.x;
        pig.startY = pig.y;
        pig.targetX = clampedX;
        pig.targetY = clampedY;
        if (Math.abs(clampedX - pig.x) > 4) {
          pig.facing = clampedX >= pig.x ? 1 : -1;
        }
        const dist = Math.hypot(clampedX - pig.x, clampedY - pig.y);
        pig.jumpDur = Math.min(0.55, Math.max(0.32, 0.28 + dist / 900));
        pig.jumpHeight = Math.min(145, Math.max(88, 72 + dist * 0.16));
        pig.jumpT = 0;
        pig.jumping = true;
        pig.targetPuddle = puddle || null;
        audio.playJump();
      }

      function onPointerDown(e) {
        if (state.hatMenuOpen) return;
        e.preventDefault();
        audio.unlock();
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Check bubble pop first
        for (let i = bubbles.length - 1; i >= 0; i -= 1) {
          const b = bubbles[i];
          if (Math.hypot(x - b.x, y - b.y) <= b.r + 16) {
            bubbles.splice(i, 1);
            audio.playBubble();
            spawnPopup(b.x, b.y - 10, 'POP!', '#f0f9ff');
            for (let k = 0; k < 8; k += 1) {
              const ang = (k / 8) * Math.PI * 2;
              spawnParticle({
                x: b.x,
                y: b.y,
                vx: Math.cos(ang) * 90,
                vy: Math.sin(ang) * 90,
                r: 4,
                color: `hsl(${b.hue}, 90%, 78%)`,
                life: 0,
                maxLife: 0.45,
                kind: 'confetti'
              });
            }
            return;
          }
        }

        // Check puddle hit
        let chosen = null;
        for (let i = 0; i < puddles.length; i += 1) {
          const pd = puddles[i];
          const dx = (x - pd.x) / (pd.rx + 26);
          const dy = (y - pd.y) / (pd.ry + 26);
          if (dx * dx + dy * dy <= 1.0) {
            chosen = pd;
            break;
          }
        }
        if (chosen) {
          sendPigTo(chosen.x, chosen.y, chosen);
        } else {
          sendPigTo(x, Math.max(state.horizonY + 42, y), null);
        }
      }

      function renderHatMenu() {
        hatOverlay.innerHTML = `
          <div class="overlay-card">
            <h2 class="overlay-title">Piggy's Hat Closet</h2>
            <p class="overlay-sub">Every 10 splashes unlocks a new hat!</p>
            <div class="shop-grid">
              ${HATS.map((hat) => {
                const unlocked = state.unlockedHats.includes(hat.id);
                const equipped = state.equippedHat === hat.id;
                return `
                  <button type="button" class="shop-tile ${equipped ? 'equipped' : ''} ${unlocked ? '' : 'locked'}" data-hat="${hat.id}" ${unlocked ? '' : 'disabled'}>
                    <span class="shop-emoji">${hat.emoji}</span>
                    <span class="shop-name">${hat.name}</span>
                    <span class="shop-meta">${equipped ? 'Wearing!' : unlocked ? 'Tap to wear' : `🔒 ${hat.unlocksAt} splashes`}</span>
                  </button>
                `;
              }).join('')}
            </div>
            <button type="button" class="big-play-btn" data-role="close-hats">Back to Puddles</button>
          </div>
        `;
        hatOverlay.querySelectorAll('[data-hat]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-hat');
            if (!state.unlockedHats.includes(id)) return;
            state.equippedHat = id;
            audio.playSparkle();
            save();
            renderHatMenu();
          });
        });
        hatOverlay.querySelector('[data-role="close-hats"]').addEventListener('click', () => {
          audio.playClick();
          state.hatMenuOpen = false;
          hatOverlay.classList.add('hidden');
        });
      }

      function onHatsClick() {
        audio.unlock();
        audio.playClick();
        state.hatMenuOpen = true;
        renderHatMenu();
        hatOverlay.classList.remove('hidden');
      }

      function drawSky() {
        const w = state.width;
        const h = state.height;
        const grad = ctx.createLinearGradient(0, 0, 0, state.horizonY + 20);
        if (state.partyTimer > 0) {
          grad.addColorStop(0, '#60a5fa');
          grad.addColorStop(0.6, '#c4b5fd');
          grad.addColorStop(1, '#fde68a');
        } else {
          grad.addColorStop(0, '#38bdf8');
          grad.addColorStop(0.65, '#93c5fd');
          grad.addColorStop(1, '#e0f2fe');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, state.horizonY + 24);

        // Rainbow during splash party
        if (state.partyTimer > 0) {
          const alpha = Math.min(0.8, state.partyTimer / 1.4);
          const colors = ['#fb7185', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a78bfa'];
          ctx.save();
          ctx.globalAlpha = alpha * 0.85;
          colors.forEach((c, idx) => {
            ctx.beginPath();
            ctx.strokeStyle = c;
            ctx.lineWidth = 10;
            ctx.arc(w * 0.5, state.horizonY + 40, Math.min(w, h) * 0.48 - idx * 10, Math.PI, 0);
            ctx.stroke();
          });
          ctx.restore();
        }

        // Smiling sun
        const sunX = w * 0.84;
        const sunY = Math.max(58, state.horizonY * 0.34);
        ctx.save();
        ctx.translate(sunX, sunY);
        ctx.rotate(state.time * 0.15);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        for (let i = 0; i < 8; i += 1) {
          ctx.rotate(Math.PI / 4);
          ctx.beginPath();
          ctx.moveTo(34, 0);
          ctx.lineTo(44, 0);
          ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(sunX, sunY, 27, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#854d0e';
        ctx.beginPath();
        ctx.arc(sunX - 8, sunY - 4, 2.8, 0, Math.PI * 2);
        ctx.arc(sunX + 8, sunY - 4, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#854d0e';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sunX, sunY + 1, 9, 0.2, Math.PI - 0.2);
        ctx.stroke();

        // Clouds
        clouds.forEach((cl) => {
          const cx = ((cl.x * w + state.time * 18 * cl.spd * 20) % (w + 180)) - 90;
          const cy = cl.y * h;
          ctx.fillStyle = 'rgba(255,255,255,0.92)';
          ctx.beginPath();
          ctx.arc(cx, cy, 20 * cl.s, 0, Math.PI * 2);
          ctx.arc(cx + 22 * cl.s, cy - 8 * cl.s, 24 * cl.s, 0, Math.PI * 2);
          ctx.arc(cx + 46 * cl.s, cy, 18 * cl.s, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      function drawMeadow() {
        const w = state.width;
        const h = state.height;
        const hy = state.horizonY;

        // Rolling distant hills
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.moveTo(0, hy + 18);
        ctx.quadraticCurveTo(w * 0.22, hy - 58, w * 0.48, hy - 6);
        ctx.quadraticCurveTo(w * 0.78, hy - 68, w, hy + 10);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        // Little wooden cozy house on hill
        const hx = w * 0.2;
        const houseY = hy - 50;
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(hx, houseY, 44, 34);
        ctx.fillStyle = '#f87171';
        ctx.beginPath();
        ctx.moveTo(hx - 6, houseY + 2);
        ctx.lineTo(hx + 22, houseY - 22);
        ctx.lineTo(hx + 50, houseY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#92400e';
        ctx.fillRect(hx + 16, houseY + 14, 12, 20);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(hx + 5, houseY + 9, 8, 8);
        ctx.fillRect(hx + 31, houseY + 9, 8, 8);

        // Foreground grass
        const grassGrad = ctx.createLinearGradient(0, hy, 0, h);
        grassGrad.addColorStop(0, '#65d65c');
        grassGrad.addColorStop(1, '#2f9e44');
        ctx.fillStyle = grassGrad;
        ctx.fillRect(0, hy, w, h - hy);

        // Grass flowers
        flowers.forEach((f) => {
          const fx = f.rx * w;
          const fy = hy + 18 + f.ry * (h - hy - 28);
          ctx.fillStyle = f.color;
          ctx.beginPath();
          ctx.arc(fx, fy, f.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(fx, fy, f.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      function drawPuddle(pd) {
        ctx.save();
        ctx.translate(pd.x, pd.y);
        const s = pd.scale;
        ctx.scale(s, s);

        // Soft outer ring
        ctx.fillStyle = pd.golden ? 'rgba(250, 204, 21, 0.36)' : 'rgba(92, 56, 24, 0.25)';
        ctx.beginPath();
        ctx.ellipse(0, 2, pd.rx + 7, pd.ry + 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Main mud/gold pool
        const grad = ctx.createRadialGradient(-pd.rx * 0.2, -pd.ry * 0.2, 6, 0, 0, pd.rx);
        if (pd.golden) {
          grad.addColorStop(0, '#fef08a');
          grad.addColorStop(0.55, '#facc15');
          grad.addColorStop(1, '#ca8a04');
        } else {
          grad.addColorStop(0, '#a16236');
          grad.addColorStop(0.6, '#7c4a21');
          grad.addColorStop(1, '#5c3415');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, pd.rx, pd.ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // Glossy shine highlight
        ctx.fillStyle = pd.golden ? 'rgba(255,255,255,0.62)' : 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.ellipse(-pd.rx * 0.3, -pd.ry * 0.28, pd.rx * 0.32, pd.ry * 0.22, -0.2, 0, Math.PI * 2);
        ctx.fill();

        // Splash ripple ring
        if (pd.ripple > 0) {
          const p = 1 - pd.ripple;
          ctx.strokeStyle = pd.golden
            ? `rgba(255,255,255,${pd.ripple * 0.9})`
            : `rgba(255,237,213,${pd.ripple * 0.85})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.ellipse(0, 0, pd.rx * (0.45 + p * 0.85), pd.ry * (0.45 + p * 0.85), 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Cute golden rubber duck floating in puddle
        if (pd.hasDuck) {
          const bob = Math.sin(state.time * 4 + pd.wobble) * 2.5;
          ctx.save();
          ctx.translate(pd.rx * 0.25, -4 + bob);
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.ellipse(0, 4, 13, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(8, -6, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(15, -7);
          ctx.lineTo(22, -4);
          ctx.lineTo(15, -2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#1f2937';
          ctx.beginPath();
          ctx.arc(10, -8, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.restore();
      }

      function drawHat(hatId) {
        if (!hatId || hatId === 'none') return;
        ctx.save();
        if (hatId === 'rain') {
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#ca8a04';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, -56, 28, 7, -0.05, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, -56, 17, Math.PI, 0);
          ctx.fill();
          ctx.stroke();
        } else if (hatId === 'flower') {
          const colors = ['#fb7185', '#fde047', '#c084fc', '#f472b6', '#38bdf8'];
          for (let i = 0; i < 5; i += 1) {
            const fx = -16 + i * 8;
            ctx.fillStyle = colors[i];
            ctx.beginPath();
            ctx.arc(fx, -55 - Math.abs(i - 2) * -2, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef9c3';
            ctx.beginPath();
            ctx.arc(fx, -55 - Math.abs(i - 2) * -2, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (hatId === 'party') {
          ctx.fillStyle = '#a855f7';
          ctx.beginPath();
          ctx.moveTo(-15, -55);
          ctx.lineTo(0, -90);
          ctx.lineTo(15, -55);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(0, -92, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f472b6';
          ctx.beginPath();
          ctx.arc(-4, -68, 3, 0, Math.PI * 2);
          ctx.arc(5, -72, 2.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (hatId === 'frog') {
          ctx.fillStyle = '#4ade80';
          ctx.strokeStyle = '#15803d';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, -56, 17, Math.PI, 0);
          ctx.fill();
          ctx.stroke();
          [-10, 10].forEach((ex) => {
            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.arc(ex, -70, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(ex, -70, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#111827';
            ctx.beginPath();
            ctx.arc(ex, -70, 2, 0, Math.PI * 2);
            ctx.fill();
          });
        } else if (hatId === 'crown') {
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-18, -54);
          ctx.lineTo(-20, -76);
          ctx.lineTo(-8, -64);
          ctx.lineTo(0, -82);
          ctx.lineTo(8, -64);
          ctx.lineTo(20, -76);
          ctx.lineTo(18, -54);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ec4899';
          ctx.beginPath();
          ctx.arc(0, -61, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      function drawPig() {
        let arcY = 0;
        if (pig.jumping) {
          arcY = -Math.sin(pig.jumpT * Math.PI) * pig.jumpHeight;
        }
        const idleBob = pig.jumping ? 0 : Math.sin(state.time * 4.2) * 2.5;

        // Ground shadow shrinks during jump
        const shScale = Math.max(0.45, 1 + arcY / 210);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.ellipse(pig.x, pig.y + 12, 30 * shScale, 10 * shScale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(pig.x, pig.y + arcY + idleBob);
        ctx.scale(pig.facing * (1 / Math.sqrt(pig.squash)), pig.squash);

        // Curly tail
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-28, -4, 7, 0.3, Math.PI * 1.9);
        ctx.stroke();

        // Yellow rain boots & legs
        const legSwing = pig.jumping ? Math.sin(pig.jumpT * Math.PI) * 7 : 0;
        ctx.fillStyle = '#f9a8d4';
        ctx.fillRect(-13, -4, 7, 14 + legSwing * 0.3);
        ctx.fillRect(6, -4, 7, 14 - legSwing * 0.3);
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 2;
        [
          [-15, 7 + legSwing * 0.3],
          [4, 7 - legSwing * 0.3]
        ].forEach(([bx, by]) => {
          ctx.beginPath();
          ctx.roundRect(bx, by, 14, 10, 4);
          ctx.fill();
          ctx.stroke();
        });

        // Cute red raincoat dress / body
        ctx.fillStyle = '#fb7185';
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-18, -28);
        ctx.lineTo(18, -28);
        ctx.lineTo(26, -2);
        ctx.lineTo(-26, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Cute little arms waving when happy/jumping
        const armAng = pig.jumping || pig.happyTimer > 0 ? -0.65 : 0.2;
        ctx.strokeStyle = '#f9a8d4';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-17, -20);
        ctx.lineTo(-32, -16 + armAng * 20);
        ctx.moveTo(17, -20);
        ctx.lineTo(32, -16 + armAng * 20);
        ctx.stroke();

        // Ears
        ctx.fillStyle = '#f9a8d4';
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 2.5;
        [-14, 12].forEach((ex, i) => {
          ctx.beginPath();
          ctx.ellipse(ex, -56, 7, 11, i === 0 ? -0.35 : 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });

        // Round pig head
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.arc(0, -39, 23, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Cute snout
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.ellipse(18, -38, 12, 9.5, 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#9d174d';
        ctx.beginPath();
        ctx.arc(15, -39, 2.2, 0, Math.PI * 2);
        ctx.arc(22, -37, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Eyes (blink occasionally)
        const blinking = pig.blinkTimer < 0.14;
        ctx.fillStyle = '#1f2937';
        [-5, 6].forEach((ex) => {
          if (blinking) {
            ctx.fillRect(ex - 3, -46, 6, 2);
          } else {
            ctx.beginPath();
            ctx.arc(ex, -46, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(ex + 1, -47, 1.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#1f2937';
          }
        });

        // Rosy cheek
        ctx.fillStyle = 'rgba(244, 63, 94, 0.36)';
        ctx.beginPath();
        ctx.arc(-10, -35, 6, 0, Math.PI * 2);
        ctx.fill();

        // Happy smile
        ctx.strokeStyle = '#be185d';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(2, -32, 7.5, 0.15, Math.PI - 0.15);
        ctx.stroke();

        // Hat
        drawHat(state.equippedHat);

        ctx.restore();
      }

      function drawBubbles() {
        bubbles.forEach((b) => {
          const bx = b.x + Math.sin(state.time * 2.2 + b.wobble) * 14;
          ctx.save();
          ctx.fillStyle = `hsla(${b.hue}, 90%, 82%, 0.38)`;
          ctx.strokeStyle = `hsla(${b.hue}, 90%, 92%, 0.85)`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(bx, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath();
          ctx.arc(bx - b.r * 0.32, b.y - b.r * 0.32, b.r * 0.24, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }

      function drawParticlesAndPopups() {
        particles.forEach((p) => {
          const alpha = Math.max(0, 1 - p.life / p.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          if (p.kind === 'confetti') {
            ctx.rect(p.x - p.r * 0.5, p.y - p.r * 0.5, p.r, p.r * 1.4);
          } else {
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          }
          ctx.fill();
          ctx.restore();
        });

        popups.forEach((pop) => {
          const t = pop.life / pop.maxLife;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - t * t);
          ctx.font = '800 22px "Comic Neue", "Chalkboard SE", ui-rounded, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 5;
          ctx.strokeStyle = 'rgba(67, 20, 7, 0.72)';
          ctx.strokeText(pop.text, pop.x, pop.y);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, pop.x, pop.y);
          ctx.restore();
        });
      }

      function update(dt) {
        state.time += dt;
        if (state.partyTimer > 0) {
          state.partyTimer = Math.max(0, state.partyTimer - dt);
        }
        if (state.toastTimer > 0) {
          state.toastTimer -= dt;
          if (state.toastTimer <= 0) {
            toast.classList.add('hidden');
          }
        }

        // Pig jump arc
        if (pig.jumping) {
          pig.jumpT += dt / pig.jumpDur;
          const ease = pig.jumpT >= 1 ? 1 : pig.jumpT;
          pig.x = pig.startX + (pig.targetX - pig.startX) * ease;
          pig.y = pig.startY + (pig.targetY - pig.startY) * ease;
          if (pig.jumpT >= 1) {
            landPig();
          }
        }
        pig.squash += (1 - pig.squash) * Math.min(1, dt * 11);
        if (pig.happyTimer > 0) pig.happyTimer -= dt;
        pig.blinkTimer -= dt;
        if (pig.blinkTimer <= 0) pig.blinkTimer = 2.6 + Math.random() * 2.5;

        // Puddles grow in smoothly + ripples fade
        puddles.forEach((pd) => {
          pd.scale += (1 - pd.scale) * Math.min(1, dt * 8);
          if (pd.ripple > 0) pd.ripple = Math.max(0, pd.ripple - dt * 1.45);
        });

        // Floating bubbles
        if (Math.random() < dt * 0.7) {
          spawnBubble();
        }
        for (let i = bubbles.length - 1; i >= 0; i -= 1) {
          bubbles[i].y -= bubbles[i].vy * dt;
          if (bubbles[i].y < -40) bubbles.splice(i, 1);
        }

        // Gentle rainbow party rain
        if (state.partyTimer > 0 && drops.length < 18) {
          drops.push({ x: Math.random() * state.width, y: -10, spd: 280 + Math.random() * 110 });
        }
        for (let i = drops.length - 1; i >= 0; i -= 1) {
          drops[i].y += drops[i].spd * dt;
          if (drops[i].y > state.height) drops.splice(i, 1);
        }

        // Particles
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.kind === 'mud') p.vy += 460 * dt;
          if (p.life >= p.maxLife) particles.splice(i, 1);
        }

        // Popups
        for (let i = popups.length - 1; i >= 0; i -= 1) {
          popups[i].life += dt;
          popups[i].y -= 42 * dt;
          if (popups[i].life >= popups[i].maxLife) popups.splice(i, 1);
        }
      }

      function render() {
        drawSky();
        drawMeadow();
        puddles.forEach(drawPuddle);
        drawPig();
        drawBubbles();
        if (drops.length > 0) {
          ctx.strokeStyle = 'rgba(255,255,255,0.5)';
          ctx.lineWidth = 2;
          drops.forEach((d) => {
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x - 3, d.y + 12);
            ctx.stroke();
          });
        }
        drawParticlesAndPopups();
      }

      function loop(ts) {
        if (state.destroyed) return;
        const dt = Math.min(0.05, state.lastTs ? (ts - state.lastTs) / 1000 : 0.016);
        state.lastTs = ts;
        update(dt);
        render();
        state.rafId = window.requestAnimationFrame(loop);
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      hatsBtn.addEventListener('click', onHatsClick);
      window.addEventListener('resize', resize);

      resize();
      pig.x = state.width * 0.5;
      pig.y = state.horizonY + (state.height - state.horizonY) * 0.55;
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          window.cancelAnimationFrame(state.rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          hatsBtn.removeEventListener('click', onHatsClick);
          window.removeEventListener('resize', resize);
          container.innerHTML = '';
        }
      };
    }
  };
})();
