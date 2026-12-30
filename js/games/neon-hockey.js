(function () {
  'use strict';

  window.Games = window.Games || {};

  const RINK_W = 800;
  const RINK_H = 480;
  const WALL_PAD = 28;
  const RINK_LEFT = WALL_PAD;
  const RINK_RIGHT = RINK_W - WALL_PAD;
  const RINK_TOP = WALL_PAD;
  const RINK_BOTTOM = RINK_H - WALL_PAD;
  const CENTER_X = RINK_W * 0.5;
  const CENTER_Y = RINK_H * 0.5;
  const CORNER_R = 44;
  const GOAL_HALF_H = 84;
  const GOAL_DEPTH = 26;
  const PUCK_R = 17;
  const MALLET_R = 30;
  const WIN_SCORE = 7;
  const MAX_PARTICLES = 60;
  const MAX_TRAIL = 12;
  const DASH_DURATION = 0.22;
  const DASH_COOLDOWN = 1.35;
  const GOAL_FREEZE = 1.05;

  const MODES = {
    chill: { id: 'chill', label: 'Chill AI', aiSpeed: 290, aiAttack: 0.35, aiReact: 0.85, aiErr: 28, is2p: false },
    pro: { id: 'pro', label: 'Pro AI', aiSpeed: 430, aiAttack: 0.65, aiReact: 0.94, aiErr: 12, is2p: false },
    turbo: { id: 'turbo', label: 'Turbo AI', aiSpeed: 575, aiAttack: 0.92, aiReact: 0.98, aiErr: 4, is2p: false },
    '2p': { id: '2p', label: '2P Local', aiSpeed: 0, aiAttack: 0, aiReact: 0, aiErr: 0, is2p: true }
  };

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function safeAudio(audio, fn) {
    if (audio && typeof audio[fn] === 'function') {
      try { audio[fn](); } catch (_) {}
    }
  }

  function playHitTone(audio, intensity) {
    if (!audio) return;
    if (typeof audio.playNote === 'function') {
      const midi = Math.round(52 + clamp(intensity, 0, 1) * 18);
      try { audio.playNote(midi, 'marimba', 0.08); } catch (_) {}
    } else {
      safeAudio(audio, 'playBounce');
    }
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  window.Games.neonHockey = {
    mount(container, { storage, audio, onStatsChange }) {
      const fallbackSave = { wins: 0, bestStreak: 0, mode: 'chill' };
      const saved = (storage && typeof storage.getSection === 'function'
        ? storage.getSection('neonHockey')
        : null) || fallbackSave;

      const state = {
        phase: 'menu', // 'menu' | 'playing' | 'goal' | 'gameover'
        mode: MODES[saved.mode] ? saved.mode : 'chill',
        wins: Number(saved.wins) || 0,
        bestStreak: Number(saved.bestStreak) || 0,
        streak: 0,
        score1: 0,
        score2: 0,
        winner: 0,
        lastScorer: 0,
        goalTimer: 0,
        shake: 0,
        time: 0,
        width: 800,
        height: 480,
        dpr: 1,
        isPortrait: false,
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        destroyed: false,
        rafId: 0,
        lastTs: 0,
        lastHudKey: '',
        stuckTimer: 0,
        gpPrevA: false,
        lastTap1: 0,
        lastTap2: 0
      };

      const puck = {
        x: CENTER_X,
        y: CENTER_Y,
        vx: 0,
        vy: 0,
        trail: []
      };

      const p1 = {
        x: RINK_LEFT + 95,
        y: CENTER_Y,
        vx: 0,
        vy: 0,
        targetX: RINK_LEFT + 95,
        targetY: CENTER_Y,
        pointerId: null,
        dashTimer: 0,
        dashCd: 0,
        glow: 0
      };

      const p2 = {
        x: RINK_RIGHT - 95,
        y: CENTER_Y,
        vx: 0,
        vy: 0,
        targetX: RINK_RIGHT - 95,
        targetY: CENTER_Y,
        pointerId: null,
        dashTimer: 0,
        dashCd: 0,
        glow: 0,
        aiSeed: 0
      };

      const keys = Object.create(null);
      const particles = [];

      // DOM Setup
      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage';
      stage.style.background = '#050816';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Neon Air Hockey game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-cyan">P1 <span data-role="s1">0</span></div>
          <div class="hud-pill hud-gold">FIRST TO ${WIN_SCORE}</div>
          <div class="hud-pill hud-pink"><span data-role="p2label">AI</span> <span data-role="s2">0</span></div>
        </div>
        <button type="button" class="hud-action-btn" data-role="mode-btn">⚙ Mode</button>
      `;
      stage.appendChild(hud);

      // Compact Dash Hit button(s)
      const dashBar = document.createElement('div');
      dashBar.style.cssText = 'position:absolute;bottom:max(10px,env(safe-area-inset-bottom));left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));display:flex;justify-content:space-between;pointer-events:none;z-index:6;';
      dashBar.innerHTML = `
        <button type="button" class="touch-pad-btn accent-cyan" data-role="dash-p1" style="min-width:64px;min-height:48px;border-radius:16px;font-size:0.85rem;opacity:0.9;">⚡ DASH<span>P1</span></button>
        <button type="button" class="touch-pad-btn accent-pink" data-role="dash-p2" style="min-width:64px;min-height:48px;border-radius:16px;font-size:0.85rem;opacity:0.9;display:none;">⚡ DASH<span>P2</span></button>
      `;
      stage.appendChild(dashBar);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const ctx = canvas.getContext('2d');
      const s1El = hud.querySelector('[data-role="s1"]');
      const s2El = hud.querySelector('[data-role="s2"]');
      const p2LabelEl = hud.querySelector('[data-role="p2label"]');
      const modeBtn = hud.querySelector('[data-role="mode-btn"]');
      const dashP1Btn = dashBar.querySelector('[data-role="dash-p1"]');
      const dashP2Btn = dashBar.querySelector('[data-role="dash-p2"]');

      function saveStats() {
        const patch = {
          wins: state.wins,
          bestStreak: state.bestStreak,
          mode: state.mode
        };
        if (storage && typeof storage.updateSection === 'function') {
          storage.updateSection('neonHockey', patch);
        }
        if (typeof onStatsChange === 'function') {
          try { onStatsChange(); } catch (_) {}
        }
      }

      function updateHud(force) {
        const is2p = MODES[state.mode].is2p;
        const key = `${state.score1}-${state.score2}-${is2p ? 2 : 1}`;
        if (!force && key === state.lastHudKey) return;
        state.lastHudKey = key;
        s1El.textContent = String(state.score1);
        s2El.textContent = String(state.score2);
        p2LabelEl.textContent = is2p ? 'P2' : 'AI';
        dashP2Btn.style.display = (is2p && (state.phase === 'playing' || state.phase === 'goal')) ? 'inline-flex' : 'none';
        dashP1Btn.style.display = (state.phase === 'playing' || state.phase === 'goal') ? 'inline-flex' : 'none';
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        state.width = Math.max(280, Math.floor(rect.width));
        state.height = Math.max(240, Math.floor(rect.height));
        state.dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.floor(state.width * state.dpr);
        canvas.height = Math.floor(state.height * state.dpr);
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

        state.isPortrait = state.height > state.width * 1.18;
        const topPad = 56;
        const botPad = 14;
        const sidePad = 12;
        const availW = Math.max(120, state.width - sidePad * 2);
        const availH = Math.max(120, state.height - topPad - botPad);

        if (state.isPortrait) {
          // Map logical 800 (x: P1->P2) vertically bottom->top, logical 480 (y) horizontally
          state.scale = Math.min(availW / RINK_H, availH / RINK_W);
          state.offsetX = (state.width - RINK_H * state.scale) * 0.5;
          state.offsetY = topPad + (availH - RINK_W * state.scale) * 0.5;
        } else {
          state.scale = Math.min(availW / RINK_W, availH / RINK_H);
          state.offsetX = (state.width - RINK_W * state.scale) * 0.5;
          state.offsetY = topPad + (availH - RINK_H * state.scale) * 0.5;
        }
      }

      function screenToLogical(sx, sy) {
        if (state.isPortrait) {
          // Transform: screenX = offsetX + ly * scale, screenY = offsetY + (RINK_W - lx) * scale
          const lx = RINK_W - (sy - state.offsetY) / state.scale;
          const ly = (sx - state.offsetX) / state.scale;
          return { x: lx, y: ly };
        }
        return {
          x: (sx - state.offsetX) / state.scale,
          y: (sy - state.offsetY) / state.scale
        };
      }

      function spawnParticles(x, y, color, count, speedMin, speedMax) {
        for (let i = 0; i < count; i += 1) {
          if (particles.length >= MAX_PARTICLES) particles.shift();
          const a = Math.random() * Math.PI * 2;
          const sp = speedMin + Math.random() * (speedMax - speedMin);
          particles.push({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            r: 2.5 + Math.random() * 4.5,
            life: 0.35 + Math.random() * 0.45,
            maxLife: 0.8,
            color
          });
        }
      }

      function spawnConfetti(x, y, colors, count) {
        for (let i = 0; i < count; i += 1) {
          if (particles.length >= MAX_PARTICLES) particles.shift();
          const a = Math.random() * Math.PI * 2;
          const sp = 140 + Math.random() * 340;
          particles.push({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            r: 4 + Math.random() * 5,
            life: 0.7 + Math.random() * 0.65,
            maxLife: 1.35,
            color: colors[i % colors.length]
          });
        }
      }

      function resetFaceoff(serveDir) {
        puck.x = CENTER_X + (serveDir === 1 ? -46 : serveDir === -1 ? 46 : 0);
        puck.y = CENTER_Y;
        puck.vx = 0;
        puck.vy = 0;
        puck.trail.length = 0;
        p1.x = RINK_LEFT + 95;
        p1.y = CENTER_Y;
        p1.vx = 0;
        p1.vy = 0;
        p1.targetX = p1.x;
        p1.targetY = p1.y;
        p1.dashTimer = 0;
        p2.x = RINK_RIGHT - 95;
        p2.y = CENTER_Y;
        p2.vx = 0;
        p2.vy = 0;
        p2.targetX = p2.x;
        p2.targetY = p2.y;
        p2.dashTimer = 0;
        state.stuckTimer = 0;
      }

      function startMatch() {
        safeAudio(audio, 'unlock');
        safeAudio(audio, 'playClick');
        state.score1 = 0;
        state.score2 = 0;
        state.winner = 0;
        state.lastScorer = 0;
        state.goalTimer = 0;
        state.phase = 'playing';
        particles.length = 0;
        resetFaceoff(Math.random() < 0.5 ? 1 : -1);
        overlay.classList.add('hidden');
        overlay.innerHTML = '';
        updateHud(true);
      }

      function triggerDash(player, side) {
        if (state.phase !== 'playing') return;
        if (player.dashCd > 0) return;
        player.dashTimer = DASH_DURATION;
        player.dashCd = DASH_COOLDOWN;
        player.glow = 1;
        const dir = side === 1 ? 1 : -1;
        const dx = puck.x - player.x;
        const dy = puck.y - player.y;
        const d = Math.hypot(dx, dy);
        if (d > 1 && d < 260) {
          const boost = 560;
          player.vx = (dx / d) * boost;
          player.vy = (dy / d) * boost;
        } else {
          player.vx = dir * 500;
        }
        spawnParticles(player.x, player.y, side === 1 ? '#22d3ee' : '#fb7185', 10, 90, 220);
        safeAudio(audio, 'playSwoop');
      }

      function showMenu() {
        state.phase = 'menu';
        p1.pointerId = null;
        p2.pointerId = null;
        updateHud(true);
        overlay.classList.remove('hidden');
        const modeButtons = Object.values(MODES).map((m) => `
          <button type="button" class="mode-pill ${state.mode === m.id ? 'active' : ''}" data-mode="${m.id}">${m.label}</button>
        `).join('');
        overlay.innerHTML = `
          <div class="overlay-card">
            <div class="overlay-emoji">🏒</div>
            <h2 class="overlay-title">Neon Air Hockey</h2>
            <p class="overlay-sub">First to ${WIN_SCORE} goals wins! Drag your mallet, or use Stick/Arrows + Space to Dash Hit.</p>
            <div class="mode-pills">${modeButtons}</div>
            <div class="overlay-stats">
              <span>🏆 Wins: ${state.wins}</span>
              <span>🔥 Streak: ${state.bestStreak}</span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="play">PLAY!</button>
            </div>
          </div>
        `;
        overlay.querySelectorAll('[data-mode]').forEach((btn) => {
          btn.addEventListener('click', () => {
            safeAudio(audio, 'unlock');
            safeAudio(audio, 'playClick');
            state.mode = btn.getAttribute('data-mode');
            saveStats();
            showMenu();
          });
        });
        overlay.querySelector('[data-role="play"]').addEventListener('click', startMatch);
      }

      function showGameOver() {
        state.phase = 'gameover';
        p1.pointerId = null;
        p2.pointerId = null;
        updateHud(true);
        const is2p = MODES[state.mode].is2p;
        let title = state.winner === 1 ? 'P1 Victory!' : 'AI Wins!';
        let emoji = state.winner === 1 ? '🏆' : '🤖';
        if (is2p) {
          title = state.winner === 1 ? 'Cyan P1 Wins!' : 'Coral P2 Wins!';
          emoji = '🎉';
        }
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card">
            <div class="overlay-emoji">${emoji}</div>
            <h2 class="overlay-title">${title}</h2>
            <div class="overlay-stats">
              <span>P1: ${state.score1}</span>
              <span>${is2p ? 'P2' : 'AI'}: ${state.score2}</span>
              <span>🏆 Wins: ${state.wins}</span>
              <span>🔥 Streak: ${state.bestStreak}</span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="retry">Play Again</button>
              <button type="button" class="secondary-btn" data-role="modes">Modes</button>
            </div>
          </div>
        `;
        overlay.querySelector('[data-role="retry"]').addEventListener('click', startMatch);
        overlay.querySelector('[data-role="modes"]').addEventListener('click', () => {
          safeAudio(audio, 'playClick');
          showMenu();
        });
      }

      function clampMallet(m, side) {
        if (side === 1) {
          m.x = clamp(m.x, RINK_LEFT + MALLET_R, CENTER_X - MALLET_R);
        } else {
          m.x = clamp(m.x, CENTER_X + MALLET_R, RINK_RIGHT - MALLET_R);
        }
        m.y = clamp(m.y, RINK_TOP + MALLET_R, RINK_BOTTOM - MALLET_R);
      }

      function resolveMalletPuck(m, side) {
        const dx = puck.x - m.x;
        const dy = puck.y - m.y;
        const dist = Math.hypot(dx, dy);
        const minDist = PUCK_R + MALLET_R;
        if (dist < minDist) {
          const nx = dist > 0.0001 ? dx / dist : (side === 1 ? 1 : -1);
          const ny = dist > 0.0001 ? dy / dist : 0;
          const overlap = minDist - dist;
          puck.x += nx * (overlap + 0.5);
          puck.y += ny * (overlap + 0.5);

          const rvx = puck.vx - m.vx;
          const rvy = puck.vy - m.vy;
          const relNormal = rvx * nx + rvy * ny;
          if (relNormal < 0) {
            const dashBoost = m.dashTimer > 0 ? 1.42 : 1.05;
            const impulse = -(1 + 0.88) * relNormal;
            puck.vx += nx * impulse * 0.92 + m.vx * 0.42 * dashBoost;
            puck.vy += ny * impulse * 0.92 + m.vy * 0.42 * dashBoost;
            if (m.dashTimer > 0) {
              puck.vx += nx * 240;
              puck.vy += ny * 240;
              state.shake = Math.max(state.shake, 7);
              spawnParticles(puck.x - nx * PUCK_R, puck.y - ny * PUCK_R, '#fde047', 12, 120, 320);
              safeAudio(audio, 'playExplosion');
            } else {
              const hitSp = Math.min(1, Math.hypot(m.vx, m.vy) / 550);
              m.glow = Math.max(m.glow, 0.75);
              spawnParticles(puck.x - nx * PUCK_R, puck.y - ny * PUCK_R, side === 1 ? '#67e8f9' : '#fda4af', 6, 80, 190);
              playHitTone(audio, hitSp);
            }
          } else {
            // Gentle push outward even when overlapping slowly
            puck.vx += nx * 120 + m.vx * 0.25;
            puck.vy += ny * 120 + m.vy * 0.25;
          }

          const maxSp = m.dashTimer > 0 ? 1320 : 1080;
          const sp = Math.hypot(puck.vx, puck.vy);
          if (sp > maxSp) {
            puck.vx = (puck.vx / sp) * maxSp;
            puck.vy = (puck.vy / sp) * maxSp;
          } else if (sp < 180) {
            puck.vx += nx * 180;
            puck.vy += ny * 180;
          }
        }
      }

      function collideCorner(cx, cy) {
        // Quarter-circle corner walls push puck toward corner arc center
        const dx = puck.x - cx;
        const dy = puck.y - cy;
        const d = Math.hypot(dx, dy);
        const maxD = CORNER_R - PUCK_R;
        if (d > maxD && d > 0.001) {
          const nx = dx / d;
          const ny = dy / d;
          puck.x = cx + nx * maxD;
          puck.y = cy + ny * maxD;
          const vn = puck.vx * nx + puck.vy * ny;
          if (vn > 0) {
            puck.vx -= 1.88 * vn * nx;
            puck.vy -= 1.88 * vn * ny;
            spawnParticles(puck.x + nx * PUCK_R, puck.y + ny * PUCK_R, '#e2e8f0', 4, 60, 140);
            safeAudio(audio, 'playClick');
          }
        }
      }

      function scoreGoal(scorer) {
        state.lastScorer = scorer;
        if (scorer === 1) state.score1 += 1;
        else state.score2 += 1;
        state.goalTimer = GOAL_FREEZE;
        state.shake = 12;
        state.phase = 'goal';
        const gx = scorer === 1 ? RINK_RIGHT : RINK_LEFT;
        const colors = scorer === 1
          ? ['#22d3ee', '#67e8f9', '#fde047', '#ffffff']
          : ['#fb7185', '#fda4af', '#fde047', '#ffffff'];
        spawnConfetti(gx, CENTER_Y, colors, 36);
        safeAudio(audio, 'playWin');
        updateHud(true);

        if (state.score1 >= WIN_SCORE || state.score2 >= WIN_SCORE) {
          state.winner = state.score1 >= WIN_SCORE ? 1 : 2;
          if (!MODES[state.mode].is2p) {
            if (state.winner === 1) {
              state.wins += 1;
              state.streak += 1;
              if (state.streak > state.bestStreak) state.bestStreak = state.streak;
            } else {
              state.streak = 0;
            }
            saveStats();
          }
        }
      }

      function updateAI(dt) {
        const cfg = MODES[state.mode];
        p2.aiSeed += dt * 1.9;
        let tx = RINK_RIGHT - 76;
        let ty = CENTER_Y + Math.sin(p2.aiSeed) * 34;

        const puckOnAiSide = puck.x > CENTER_X - 8;
        const approaching = puck.vx > 30;
        const errY = Math.sin(p2.aiSeed * 2.1) * cfg.aiErr;

        if (puckOnAiSide) {
          // If puck is behind AI mallet, swing around it smoothly to avoid own-goal
          if (puck.x > p2.x + 12) {
            tx = clamp(puck.x + 36, CENTER_X + MALLET_R, RINK_RIGHT - MALLET_R);
            ty = clamp(puck.y + (puck.y < CENTER_Y ? 58 : -58), RINK_TOP + MALLET_R, RINK_BOTTOM - MALLET_R);
          } else {
            tx = clamp(puck.x + (puck.vx < 0 && cfg.aiAttack > 0.5 ? -8 : 24), CENTER_X + MALLET_R + 4, RINK_RIGHT - MALLET_R);
            ty = clamp(puck.y + errY, RINK_TOP + MALLET_R, RINK_BOTTOM - MALLET_R);
            // Strike aggressively when lined up
            if (p2.x > puck.x && Math.abs(p2.y - puck.y) < 38 && Math.hypot(p2.x - puck.x, p2.y - puck.y) < 110) {
              tx = puck.x - 16;
              if (cfg.aiAttack > 0.7 && p2.dashCd <= 0 && Math.random() < 0.04) {
                triggerDash(p2, 2);
              }
            }
          }
        } else if (approaching) {
          // Predict intercept on defensive line
          const dx = Math.max(10, RINK_RIGHT - 88 - puck.x);
          const tHit = dx / Math.max(120, puck.vx);
          let predY = puck.y + puck.vy * tHit;
          if (predY < RINK_TOP) predY = RINK_TOP + (RINK_TOP - predY);
          if (predY > RINK_BOTTOM) predY = RINK_BOTTOM - (predY - RINK_BOTTOM);
          ty = clamp(CENTER_Y + (predY - CENTER_Y) * cfg.aiReact + errY, RINK_TOP + MALLET_R + 10, RINK_BOTTOM - MALLET_R - 10);
          tx = RINK_RIGHT - 82;
        }

        const dx = tx - p2.x;
        const dy = ty - p2.y;
        const dist = Math.hypot(dx, dy);
        const maxStep = cfg.aiSpeed * dt;
        const oldX = p2.x;
        const oldY = p2.y;
        if (dist > 0.5) {
          const step = Math.min(dist, maxStep);
          p2.x += (dx / dist) * step;
          p2.y += (dy / dist) * step;
        }
        clampMallet(p2, 2);
        p2.vx = (p2.x - oldX) / Math.max(0.001, dt);
        p2.vy = (p2.y - oldY) / Math.max(0.001, dt);
      }

      function update(dt) {
        state.time += dt;
        if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 28);

        // Update particles always
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const pt = particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vx *= 0.94;
          pt.vy *= 0.94;
          pt.life -= dt;
          if (pt.life <= 0) particles.splice(i, 1);
        }

        p1.glow = Math.max(0, p1.glow - dt * 3.2);
        p2.glow = Math.max(0, p2.glow - dt * 3.2);
        p1.dashCd = Math.max(0, p1.dashCd - dt);
        p2.dashCd = Math.max(0, p2.dashCd - dt);
        p1.dashTimer = Math.max(0, p1.dashTimer - dt);
        p2.dashTimer = Math.max(0, p2.dashTimer - dt);

        if (state.phase === 'goal') {
          state.goalTimer -= dt;
          if (state.goalTimer <= 0) {
            if (state.winner) {
              showGameOver();
            } else {
              state.phase = 'playing';
              resetFaceoff(state.lastScorer === 1 ? -1 : 1);
            }
          }
          return;
        }

        if (state.phase !== 'playing') return;

        // Read gamepad if connected
        const gp = (window.ArcadeGamepad && typeof window.ArcadeGamepad.isConnected === 'function' && window.ArcadeGamepad.isConnected())
          ? window.ArcadeGamepad.getState()
          : null;

        // Update P1 mallet
        const p1OldX = p1.x;
        const p1OldY = p1.y;
        let moveX = 0;
        let moveY = 0;
        if (keys.KeyA || (!MODES[state.mode].is2p && keys.ArrowLeft)) moveX -= 1;
        if (keys.KeyD || (!MODES[state.mode].is2p && keys.ArrowRight)) moveX += 1;
        if (keys.KeyW || (!MODES[state.mode].is2p && keys.ArrowUp)) moveY -= 1;
        if (keys.KeyS || (!MODES[state.mode].is2p && keys.ArrowDown)) moveY += 1;

        if (gp && gp.connected) {
          if (Math.abs(gp.lx) > 0.14) moveX += gp.lx;
          if (Math.abs(gp.ly) > 0.14) moveY += gp.ly;
          if (gp.left) moveX -= 1;
          if (gp.right) moveX += 1;
          if (gp.up) moveY -= 1;
          if (gp.down) moveY += 1;
          const aDown = !!(gp.held && gp.held.a);
          if ((gp.justPressed && gp.justPressed.a) || (aDown && !state.gpPrevA)) {
            if (typeof window.ArcadeGamepad.consumePress === 'function') {
              window.ArcadeGamepad.consumePress('a');
            }
            triggerDash(p1, 1);
          }
          state.gpPrevA = aDown;
        }

        if (p1.pointerId !== null) {
          const follow = 1 - Math.exp(-26 * dt);
          p1.x += (p1.targetX - p1.x) * follow;
          p1.y += (p1.targetY - p1.y) * follow;
        } else if (Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05) {
          const len = Math.hypot(moveX, moveY);
          const norm = Math.min(1, len);
          const speed = p1.dashTimer > 0 ? 780 : 540;
          p1.x += (moveX / len) * norm * speed * dt;
          p1.y += (moveY / len) * norm * speed * dt;
          p1.targetX = p1.x;
          p1.targetY = p1.y;
        } else if (p1.dashTimer > 0) {
          p1.x += p1.vx * dt;
          p1.y += p1.vy * dt;
        }
        clampMallet(p1, 1);
        p1.vx = (p1.x - p1OldX) / Math.max(0.001, dt);
        p1.vy = (p1.y - p1OldY) / Math.max(0.001, dt);

        // Update P2 or AI
        if (MODES[state.mode].is2p) {
          const p2OldX = p2.x;
          const p2OldY = p2.y;
          let m2x = 0;
          let m2y = 0;
          if (keys.ArrowLeft) m2x -= 1;
          if (keys.ArrowRight) m2x += 1;
          if (keys.ArrowUp) m2y -= 1;
          if (keys.ArrowDown) m2y += 1;

          if (p2.pointerId !== null) {
            const follow = 1 - Math.exp(-26 * dt);
            p2.x += (p2.targetX - p2.x) * follow;
            p2.y += (p2.targetY - p2.y) * follow;
          } else if (m2x !== 0 || m2y !== 0) {
            const len = Math.hypot(m2x, m2y);
            const speed = p2.dashTimer > 0 ? 780 : 540;
            p2.x += (m2x / len) * speed * dt;
            p2.y += (m2y / len) * speed * dt;
            p2.targetX = p2.x;
            p2.targetY = p2.y;
          } else if (p2.dashTimer > 0) {
            p2.x += p2.vx * dt;
            p2.y += p2.vy * dt;
          }
          clampMallet(p2, 2);
          p2.vx = (p2.x - p2OldX) / Math.max(0.001, dt);
          p2.vy = (p2.y - p2OldY) / Math.max(0.001, dt);
        } else {
          updateAI(dt);
        }

        // Sub-stepped puck physics
        const substeps = 3;
        const subDt = dt / substeps;
        let goalScored = 0;
        const drag = Math.pow(0.76, subDt);

        for (let s = 0; s < substeps; s += 1) {
          puck.x += puck.vx * subDt;
          puck.y += puck.vy * subDt;
          puck.vx *= drag;
          puck.vy *= drag;

          resolveMalletPuck(p1, 1);
          resolveMalletPuck(p2, 2);

          // Top / bottom walls
          if (puck.y - PUCK_R < RINK_TOP) {
            puck.y = RINK_TOP + PUCK_R;
            if (puck.vy < 0) {
              puck.vy = -puck.vy * 0.9;
              spawnParticles(puck.x, RINK_TOP, '#38bdf8', 4, 60, 150);
              safeAudio(audio, 'playClick');
            }
          } else if (puck.y + PUCK_R > RINK_BOTTOM) {
            puck.y = RINK_BOTTOM - PUCK_R;
            if (puck.vy > 0) {
              puck.vy = -puck.vy * 0.9;
              spawnParticles(puck.x, RINK_BOTTOM, '#38bdf8', 4, 60, 150);
              safeAudio(audio, 'playClick');
            }
          }

          // Corner arcs
          if (puck.x < RINK_LEFT + CORNER_R && puck.y < RINK_TOP + CORNER_R) {
            collideCorner(RINK_LEFT + CORNER_R, RINK_TOP + CORNER_R);
          } else if (puck.x > RINK_RIGHT - CORNER_R && puck.y < RINK_TOP + CORNER_R) {
            collideCorner(RINK_RIGHT - CORNER_R, RINK_TOP + CORNER_R);
          } else if (puck.x < RINK_LEFT + CORNER_R && puck.y > RINK_BOTTOM - CORNER_R) {
            collideCorner(RINK_LEFT + CORNER_R, RINK_BOTTOM - CORNER_R);
          } else if (puck.x > RINK_RIGHT - CORNER_R && puck.y > RINK_BOTTOM - CORNER_R) {
            collideCorner(RINK_RIGHT - CORNER_R, RINK_BOTTOM - CORNER_R);
          }

          const inGoalY = Math.abs(puck.y - CENTER_Y) < GOAL_HALF_H - PUCK_R * 0.35;

          // Left wall / goal
          if (puck.x - PUCK_R < RINK_LEFT) {
            if (inGoalY) {
              if (puck.x < RINK_LEFT - PUCK_R * 0.5) {
                goalScored = 2;
                break;
              }
            } else {
              puck.x = RINK_LEFT + PUCK_R;
              if (puck.vx < 0) {
                puck.vx = -puck.vx * 0.9;
                spawnParticles(RINK_LEFT, puck.y, '#22d3ee', 5, 60, 150);
                safeAudio(audio, 'playClick');
              }
            }
          } else if (puck.x + PUCK_R > RINK_RIGHT) {
            if (inGoalY) {
              if (puck.x > RINK_RIGHT + PUCK_R * 0.5) {
                goalScored = 1;
                break;
              }
            } else {
              puck.x = RINK_RIGHT - PUCK_R;
              if (puck.vx > 0) {
                puck.vx = -puck.vx * 0.9;
                spawnParticles(RINK_RIGHT, puck.y, '#fb7185', 5, 60, 150);
                safeAudio(audio, 'playClick');
              }
            }
          }
        }

        // Anti-stuck corner / edge nudge
        const sp = Math.hypot(puck.vx, puck.vy);
        const nearCorner = (puck.x < RINK_LEFT + 72 || puck.x > RINK_RIGHT - 72) &&
          (puck.y < RINK_TOP + 72 || puck.y > RINK_BOTTOM - 72);
        if (sp < 45 && nearCorner) {
          state.stuckTimer += dt;
          if (state.stuckTimer > 0.65) {
            const dx = CENTER_X - puck.x;
            const dy = CENTER_Y - puck.y;
            const d = Math.hypot(dx, dy) || 1;
            puck.vx += (dx / d) * 260;
            puck.vy += (dy / d) * 260;
            state.stuckTimer = 0;
            spawnParticles(puck.x, puck.y, '#fde047', 6, 60, 140);
          }
        } else {
          state.stuckTimer = 0;
        }

        // Motion trail
        puck.trail.push({ x: puck.x, y: puck.y });
        if (puck.trail.length > MAX_TRAIL) puck.trail.shift();

        if (goalScored) {
          scoreGoal(goalScored);
        }
      }

      function drawRink() {
        // Outer glow table
        ctx.save();
        roundedRectPath(ctx, RINK_LEFT - 10, RINK_TOP - 10, RINK_RIGHT - RINK_LEFT + 20, RINK_BOTTOM - RINK_TOP + 20, CORNER_R + 8);
        ctx.fillStyle = '#091128';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.stroke();

        // Ice surface clip
        roundedRectPath(ctx, RINK_LEFT, RINK_TOP, RINK_RIGHT - RINK_LEFT, RINK_BOTTOM - RINK_TOP, CORNER_R);
        const bgGrad = ctx.createLinearGradient(RINK_LEFT, 0, RINK_RIGHT, 0);
        bgGrad.addColorStop(0, '#092238');
        bgGrad.addColorStop(0.5, '#0b122a');
        bgGrad.addColorStop(1, '#2a1026');
        ctx.fillStyle = bgGrad;
        ctx.fill();
        ctx.clip();

        // Subtle grid
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.lineWidth = 1.5;
        for (let x = RINK_LEFT; x <= RINK_RIGHT; x += 48) {
          ctx.beginPath();
          ctx.moveTo(x, RINK_TOP);
          ctx.lineTo(x, RINK_BOTTOM);
          ctx.stroke();
        }
        for (let y = RINK_TOP; y <= RINK_BOTTOM; y += 48) {
          ctx.beginPath();
          ctx.moveTo(RINK_LEFT, y);
          ctx.lineTo(RINK_RIGHT, y);
          ctx.stroke();
        }

        // Center line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = 4;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.moveTo(CENTER_X, RINK_TOP);
        ctx.lineTo(CENTER_X, RINK_BOTTOM);
        ctx.stroke();
        ctx.setLineDash([]);

        // Center circle
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.52)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(CENTER_X, CENTER_Y, 64, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
        ctx.beginPath();
        ctx.arc(CENTER_X, CENTER_Y, 9, 0, Math.PI * 2);
        ctx.fill();

        // Goal creases
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(RINK_LEFT, CENTER_Y, GOAL_HALF_H + 10, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(251, 113, 133, 0.65)';
        ctx.beginPath();
        ctx.arc(RINK_RIGHT, CENTER_Y, GOAL_HALF_H + 10, Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();

        // Rink border halves
        ctx.restore();

        // Left & right neon rails
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.shadowBlur = 12;

        // Top & bottom split
        ctx.strokeStyle = '#22d3ee';
        ctx.shadowColor = '#22d3ee';
        ctx.beginPath();
        ctx.moveTo(CENTER_X, RINK_TOP);
        ctx.lineTo(RINK_LEFT + CORNER_R, RINK_TOP);
        ctx.quadraticCurveTo(RINK_LEFT, RINK_TOP, RINK_LEFT, RINK_TOP + CORNER_R);
        ctx.lineTo(RINK_LEFT, CENTER_Y - GOAL_HALF_H);
        ctx.moveTo(RINK_LEFT, CENTER_Y + GOAL_HALF_H);
        ctx.lineTo(RINK_LEFT, RINK_BOTTOM - CORNER_R);
        ctx.quadraticCurveTo(RINK_LEFT, RINK_BOTTOM, RINK_LEFT + CORNER_R, RINK_BOTTOM);
        ctx.lineTo(CENTER_X, RINK_BOTTOM);
        ctx.stroke();

        ctx.strokeStyle = '#fb7185';
        ctx.shadowColor = '#fb7185';
        ctx.beginPath();
        ctx.moveTo(CENTER_X, RINK_TOP);
        ctx.lineTo(RINK_RIGHT - CORNER_R, RINK_TOP);
        ctx.quadraticCurveTo(RINK_RIGHT, RINK_TOP, RINK_RIGHT, RINK_TOP + CORNER_R);
        ctx.lineTo(RINK_RIGHT, CENTER_Y - GOAL_HALF_H);
        ctx.moveTo(RINK_RIGHT, CENTER_Y + GOAL_HALF_H);
        ctx.lineTo(RINK_RIGHT, RINK_BOTTOM - CORNER_R);
        ctx.quadraticCurveTo(RINK_RIGHT, RINK_BOTTOM, RINK_RIGHT - CORNER_R, RINK_BOTTOM);
        ctx.lineTo(CENTER_X, RINK_BOTTOM);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Goal pockets
        ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
        ctx.fillRect(RINK_LEFT - GOAL_DEPTH, CENTER_Y - GOAL_HALF_H, GOAL_DEPTH, GOAL_HALF_H * 2);
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 3;
        ctx.strokeRect(RINK_LEFT - GOAL_DEPTH, CENTER_Y - GOAL_HALF_H, GOAL_DEPTH, GOAL_HALF_H * 2);

        ctx.fillStyle = 'rgba(251, 113, 133, 0.22)';
        ctx.fillRect(RINK_RIGHT, CENTER_Y - GOAL_HALF_H, GOAL_DEPTH, GOAL_HALF_H * 2);
        ctx.strokeStyle = '#fda4af';
        ctx.strokeRect(RINK_RIGHT, CENTER_Y - GOAL_HALF_H, GOAL_DEPTH, GOAL_HALF_H * 2);
      }

      function drawMallet(m, primary, bright, dark) {
        const isDashing = m.dashTimer > 0;
        const cdFrac = clamp(1 - m.dashCd / DASH_COOLDOWN, 0, 1);

        ctx.save();
        ctx.translate(m.x, m.y);

        // Cooldown ring
        if (cdFrac < 1) {
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, MALLET_R + 7, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(0, 0, MALLET_R + 7, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * cdFrac);
          ctx.stroke();
        }

        // Glow halo
        ctx.shadowColor = isDashing ? '#fde047' : primary;
        ctx.shadowBlur = isDashing ? 28 : (14 + m.glow * 14);

        const baseGrad = ctx.createRadialGradient(-8, -8, 4, 0, 0, MALLET_R);
        baseGrad.addColorStop(0, isDashing ? '#fef08a' : bright);
        baseGrad.addColorStop(0.65, primary);
        baseGrad.addColorStop(1, dark);
        ctx.fillStyle = baseGrad;
        ctx.beginPath();
        ctx.arc(0, 0, MALLET_R, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = isDashing ? '#ffffff' : bright;
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Inner grip knob
        ctx.fillStyle = dark;
        ctx.beginPath();
        ctx.arc(0, 0, MALLET_R * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(-5, -5, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawPuck() {
        // Motion trail
        for (let i = 0; i < puck.trail.length; i += 1) {
          const t = puck.trail[i];
          const frac = (i + 1) / puck.trail.length;
          ctx.fillStyle = `rgba(250, 204, 21, ${frac * 0.3})`;
          ctx.beginPath();
          ctx.arc(t.x, t.y, PUCK_R * (0.45 + frac * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        ctx.translate(puck.x, puck.y);
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 18;
        const g = ctx.createRadialGradient(-5, -5, 2, 0, 0, PUCK_R);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.55, '#fef08a');
        g.addColorStop(1, '#f59e0b');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, PUCK_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }

      function draw() {
        ctx.fillStyle = '#050816';
        ctx.fillRect(0, 0, state.width, state.height);

        const sx = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
        const sy = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;

        ctx.save();
        if (state.isPortrait) {
          ctx.translate(state.offsetX + sx, state.offsetY + RINK_W * state.scale + sy);
          ctx.scale(state.scale, state.scale);
          ctx.rotate(-Math.PI * 0.5);
        } else {
          ctx.translate(state.offsetX + sx, state.offsetY + sy);
          ctx.scale(state.scale, state.scale);
        }

        drawRink();
        drawPuck();
        drawMallet(p1, '#06b6d4', '#a5f3fc', '#0e7490');
        drawMallet(p2, '#f43f5e', '#fecdd3', '#9f1239');

        // Particles
        for (let i = 0; i < particles.length; i += 1) {
          const pt = particles[i];
          ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();

        // Upright GOAL banner
        if (state.phase === 'goal') {
          const pulse = 1 + Math.sin(state.time * 18) * 0.08;
          ctx.save();
          ctx.translate(state.width * 0.5, state.height * 0.5);
          ctx.scale(pulse, pulse);
          ctx.font = '900 54px "Comic Neue", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 10;
          const color = state.lastScorer === 1 ? '#22d3ee' : '#fb7185';
          ctx.strokeText('GOAL!', 0, 0);
          ctx.fillStyle = color;
          ctx.fillText('GOAL!', 0, 0);
          ctx.restore();
        }
      }

      function loop(ts) {
        if (state.destroyed) return;
        const dt = state.lastTs ? Math.min(0.05, Math.max(0.001, (ts - state.lastTs) / 1000)) : 0.016;
        state.lastTs = ts;
        update(dt);
        draw();
        state.rafId = window.requestAnimationFrame(loop);
      }

      // Pointer handlers (multi-touch by pointerId!)
      function onPointerDown(e) {
        if (state.phase !== 'playing') return;
        safeAudio(audio, 'unlock');
        const rect = canvas.getBoundingClientRect();
        const pt = screenToLogical(e.clientX - rect.left, e.clientY - rect.top);
        const now = performance.now();

        if (pt.x < CENTER_X) {
          if (now - state.lastTap1 < 260) triggerDash(p1, 1);
          state.lastTap1 = now;
          p1.pointerId = e.pointerId;
          p1.targetX = clamp(pt.x, RINK_LEFT + MALLET_R, CENTER_X - MALLET_R);
          p1.targetY = clamp(pt.y, RINK_TOP + MALLET_R, RINK_BOTTOM - MALLET_R);
          if (canvas.setPointerCapture) {
            try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
          }
        } else if (MODES[state.mode].is2p) {
          if (now - state.lastTap2 < 260) triggerDash(p2, 2);
          state.lastTap2 = now;
          p2.pointerId = e.pointerId;
          p2.targetX = clamp(pt.x, CENTER_X + MALLET_R, RINK_RIGHT - MALLET_R);
          p2.targetY = clamp(pt.y, RINK_TOP + MALLET_R, RINK_BOTTOM - MALLET_R);
          if (canvas.setPointerCapture) {
            try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
          }
        }
      }

      function onPointerMove(e) {
        if (state.phase !== 'playing') return;
        const rect = canvas.getBoundingClientRect();
        const pt = screenToLogical(e.clientX - rect.left, e.clientY - rect.top);
        if (e.pointerId === p1.pointerId) {
          p1.targetX = clamp(pt.x, RINK_LEFT + MALLET_R, CENTER_X - MALLET_R);
          p1.targetY = clamp(pt.y, RINK_TOP + MALLET_R, RINK_BOTTOM - MALLET_R);
        } else if (e.pointerId === p2.pointerId) {
          p2.targetX = clamp(pt.x, CENTER_X + MALLET_R, RINK_RIGHT - MALLET_R);
          p2.targetY = clamp(pt.y, RINK_TOP + MALLET_R, RINK_BOTTOM - MALLET_R);
        }
      }

      function onPointerUp(e) {
        if (e.pointerId === p1.pointerId) p1.pointerId = null;
        if (e.pointerId === p2.pointerId) p2.pointerId = null;
      }

      function onKeyDown(e) {
        if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'Space') {
          if (state.phase === 'playing' || state.phase === 'goal') e.preventDefault();
        }
        keys[e.code] = true;
        if (state.phase === 'playing' && !e.repeat) {
          if (e.code === 'Space' || e.code === 'KeyE') triggerDash(p1, 1);
          if (e.code === 'Enter' && MODES[state.mode].is2p) triggerDash(p2, 2);
        }
      }

      function onKeyUp(e) {
        keys[e.code] = false;
      }

      function onModeBtn() {
        safeAudio(audio, 'unlock');
        safeAudio(audio, 'playClick');
        showMenu();
      }

      function onDashP1(e) {
        e.preventDefault();
        safeAudio(audio, 'unlock');
        triggerDash(p1, 1);
      }

      function onDashP2(e) {
        e.preventDefault();
        safeAudio(audio, 'unlock');
        triggerDash(p2, 2);
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);
      modeBtn.addEventListener('click', onModeBtn);
      dashP1Btn.addEventListener('pointerdown', onDashP1);
      dashP2Btn.addEventListener('pointerdown', onDashP2);

      resize();
      showMenu();
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          if (state.rafId) window.cancelAnimationFrame(state.rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          canvas.removeEventListener('pointerup', onPointerUp);
          canvas.removeEventListener('pointercancel', onPointerUp);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          modeBtn.removeEventListener('click', onModeBtn);
          dashP1Btn.removeEventListener('pointerdown', onDashP1);
          dashP2Btn.removeEventListener('pointerdown', onDashP2);
          container.innerHTML = '';
        }
      };
    }
  };
})();
