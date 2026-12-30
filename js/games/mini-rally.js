(function () {
  'use strict';

  window.Games = window.Games || {};

  const TOTAL_LAPS = 3;
  const MAX_PARTICLES = 60;
  const MAX_SKIDS = 90;
  const SAMPLE_COUNT = 144;

  const RIVAL_DEFS = [
    { name: 'Berry', color: '#f43f5e', trim: '#fecdd3', num: '2', baseSpeed: 0.91, lane: -30 },
    { name: 'Zap', color: '#facc15', trim: '#fef9c3', num: '7', baseSpeed: 0.96, lane: 28 },
    { name: 'Mochi', color: '#a855f7', trim: '#f3e8ff', num: '9', baseSpeed: 0.87, lane: 0 }
  ];

  const TRACKS = [
    {
      id: 'meadow',
      name: 'Meadow Oval',
      emoji: '🌼',
      bg: '#4ade80',
      bgStripe: '#22c55e',
      road: '#475569',
      roadInner: '#334155',
      curbA: '#ef4444',
      curbB: '#ffffff',
      centerLine: '#fef08a',
      propType: 'tree',
      halfW: 92,
      pads: [0.14, 0.44, 0.72],
      pts: [
        [-420, -240], [0, -270], [420, -240], [640, -60],
        [620, 190], [340, 290], [0, 260], [-360, 290],
        [-620, 170], [-630, -90]
      ]
    },
    {
      id: 'beach',
      name: 'Beach Loop',
      emoji: '🏖️',
      bg: '#fde68a',
      bgStripe: '#38bdf8',
      road: '#64748b',
      roadInner: '#475569',
      curbA: '#0ea5e9',
      curbB: '#fef9c3',
      centerLine: '#fde047',
      propType: 'palm',
      halfW: 88,
      pads: [0.12, 0.36, 0.62, 0.86],
      pts: [
        [-480, -280], [-60, -300], [360, -310], [680, -140],
        [660, 120], [360, 190], [190, 340], [-140, 360],
        [-480, 290], [-700, 120], [-680, -140]
      ]
    },
    {
      id: 'snow',
      name: 'Snow Drift',
      emoji: '❄️',
      bg: '#e0f2fe',
      bgStripe: '#bae6fd',
      road: '#3b82f6',
      roadInner: '#1e3a8a',
      curbA: '#22d3ee',
      curbB: '#ffffff',
      centerLine: '#f0f9ff',
      propType: 'pine',
      halfW: 90,
      pads: [0.18, 0.45, 0.78],
      pts: [
        [-500, -300], [-80, -340], [300, -200], [640, -310],
        [780, -40], [560, 240], [200, 310], [-40, 180],
        [-320, 360], [-680, 240], [-740, -60]
      ]
    },
    {
      id: 'volcano',
      name: 'Volcano Twist',
      emoji: '🌋',
      bg: '#292524',
      bgStripe: '#ea580c',
      road: '#44403c',
      roadInner: '#1c1917',
      curbA: '#f97316',
      curbB: '#facc15',
      centerLine: '#fb923c',
      propType: 'lava',
      halfW: 84,
      pads: [0.1, 0.34, 0.58, 0.84],
      pts: [
        [-540, -320], [-100, -350], [320, -350], [720, -210],
        [680, 80], [420, 140], [460, 360], [100, 380],
        [-220, 260], [-480, 360], [-740, 180], [-720, -140]
      ]
    },
    {
      id: 'rainbow',
      name: 'Rainbow Circuit',
      emoji: '🌈',
      bg: '#1e1b4b',
      bgStripe: '#312e81',
      road: '#6366f1',
      roadInner: '#4338ca',
      curbA: '#f472b6',
      curbB: '#fde047',
      centerLine: '#ffffff',
      propType: 'star',
      halfW: 88,
      pads: [0.15, 0.38, 0.62, 0.86],
      isRainbow: true,
      pts: [
        [-500, -280], [0, -380], [480, -280], [760, -80],
        [580, 170], [640, 380], [220, 360], [0, 240],
        [-240, 380], [-620, 340], [-580, 120], [-760, -80]
      ]
    },
    {
      id: 'star',
      name: 'Star Speedway',
      emoji: '⭐',
      bg: '#0f172a',
      bgStripe: '#1e293b',
      road: '#334155',
      roadInner: '#0f172a',
      curbA: '#facc15',
      curbB: '#38bdf8',
      centerLine: '#fde047',
      propType: 'tower',
      halfW: 88,
      pads: [0.08, 0.28, 0.48, 0.68, 0.88],
      pts: [
        [-640, -320], [-140, -360], [340, -360], [780, -260],
        [860, 20], [640, 290], [220, 390], [-180, 340],
        [-540, 380], [-820, 160], [-800, -140]
      ]
    }
  ];

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function safeAudio(audio, fn) {
    if (audio && typeof audio[fn] === 'function') {
      try { audio[fn](); } catch (_) {}
    }
  }

  function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return 0.5 * (
      (2 * p1) +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3
    );
  }

  function buildTrackData(def) {
    const ctrl = def.pts;
    const n = ctrl.length;
    const samples = [];
    for (let i = 0; i < SAMPLE_COUNT; i += 1) {
      const u = (i / SAMPLE_COUNT) * n;
      const seg = Math.floor(u) % n;
      const lt = u - Math.floor(u);
      const p0 = ctrl[(seg - 1 + n) % n];
      const p1 = ctrl[seg];
      const p2 = ctrl[(seg + 1) % n];
      const p3 = ctrl[(seg + 2) % n];
      samples.push({
        x: catmullRom(p0[0], p1[0], p2[0], p3[0], lt),
        y: catmullRom(p0[1], p1[1], p2[1], p3[1], lt),
        tx: 0,
        ty: 0,
        nx: 0,
        ny: 0,
        dist: 0,
        minX: 0
      });
    }

    let totalLen = 0;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (let i = 0; i < SAMPLE_COUNT; i += 1) {
      const prev = samples[(i - 1 + SAMPLE_COUNT) % SAMPLE_COUNT];
      const curr = samples[i];
      const next = samples[(i + 1) % SAMPLE_COUNT];
      if (i > 0) totalLen += Math.hypot(curr.x - prev.x, curr.y - prev.y);
      curr.dist = totalLen;
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      curr.tx = dx / len;
      curr.ty = dy / len;
      curr.nx = -curr.ty;
      curr.ny = curr.tx;
      if (curr.x < minX) minX = curr.x;
      if (curr.x > maxX) maxX = curr.x;
      if (curr.y < minY) minY = curr.y;
      if (curr.y > maxY) maxY = curr.y;
    }

    const boostPads = def.pads.map((frac) => {
      const idx = Math.floor(frac * SAMPLE_COUNT) % SAMPLE_COUNT;
      return {
        idx,
        x: samples[idx].x,
        y: samples[idx].y,
        angle: Math.atan2(samples[idx].ty, samples[idx].tx)
      };
    });

    // Deterministic decorative props outside the road
    const props = [];
    for (let i = 0; i < SAMPLE_COUNT; i += 6) {
      const s = samples[i];
      const side = (i / 6) % 2 === 0 ? 1 : -1;
      const offset = def.halfW + 66 + ((i * 29) % 48);
      const px = s.x + s.nx * side * offset;
      const py = s.y + s.ny * side * offset;
      // Verify prop isn't near another part of the track
      let clear = true;
      for (let j = 0; j < SAMPLE_COUNT; j += 3) {
        if (Math.hypot(px - samples[j].x, py - samples[j].y) < def.halfW + 46) {
          clear = false;
          break;
        }
      }
      if (clear) {
        props.push({ x: px, y: py, r: 18 + ((i * 7) % 12), seed: i });
      }
    }

    return {
      def,
      samples,
      totalLen,
      boostPads,
      props,
      bounds: { minX, maxX, minY, maxY }
    };
  }

  const BUILT_TRACKS = TRACKS.map(buildTrackData);

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  window.Games.miniRally = {
    mount(container, { storage, audio, onStatsChange }) {
      const fallbackSave = { bestPlaces: {}, wins: 0, races: 0 };
      const saved = (storage && typeof storage.getSection === 'function'
        ? storage.getSection('miniRally')
        : null) || fallbackSave;

      const state = {
        phase: 'menu', // 'menu' | 'countdown' | 'racing' | 'finish'
        trackIdx: 0,
        bestPlaces: Object.assign({}, saved.bestPlaces || {}),
        wins: Number(saved.wins) || 0,
        races: Number(saved.races) || 0,
        countdown: 3,
        lastCountInt: 4,
        raceTime: 0,
        place: 1,
        wrongWay: false,
        time: 0,
        camX: 0,
        camY: 0,
        width: 800,
        height: 520,
        dpr: 1,
        zoom: 1,
        destroyed: false,
        rafId: 0,
        lastTs: 0,
        lastHudKey: '',
        gpPrevA: false
      };

      const keys = Object.create(null);
      const touch = { left: false, right: false, gas: false, nitro: false };
      const particles = [];
      const skids = [];
      const karts = [];

      // DOM
      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage';
      stage.style.background = '#1e293b';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Mini Rally top-down racing game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-gold"><span data-role="place">1st</span></div>
          <div class="hud-pill hud-cyan">LAP <span data-role="lap">1/${TOTAL_LAPS}</span></div>
          <div class="hud-pill hud-pink">⚡ <span data-role="nitro">60%</span></div>
        </div>
        <button type="button" class="hud-action-btn" data-role="tracks-btn">🗺 Tracks</button>
      `;
      stage.appendChild(hud);

      // Tactile touch controls
      const controls = document.createElement('div');
      controls.className = 'touch-controls-bar';
      controls.style.display = 'none';
      controls.innerHTML = `
        <div class="touch-dpad">
          <button type="button" class="touch-pad-btn" data-ctrl="left">◀<span>LEFT</span></button>
          <button type="button" class="touch-pad-btn" data-ctrl="right">▶<span>RIGHT</span></button>
        </div>
        <div class="touch-dpad">
          <button type="button" class="touch-pad-btn accent-cyan" data-ctrl="nitro">⚡<span>NITRO</span></button>
          <button type="button" class="touch-pad-btn accent-green" data-ctrl="gas" style="min-width:78px;min-height:74px;">▲<span>GAS</span></button>
        </div>
      `;
      stage.appendChild(controls);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const ctx = canvas.getContext('2d');
      const placeEl = hud.querySelector('[data-role="place"]');
      const lapEl = hud.querySelector('[data-role="lap"]');
      const nitroEl = hud.querySelector('[data-role="nitro"]');
      const tracksBtn = hud.querySelector('[data-role="tracks-btn"]');

      function placeLabel(n) {
        if (n === 1) return '1st';
        if (n === 2) return '2nd';
        if (n === 3) return '3rd';
        return `${n}th`;
      }

      function saveStats() {
        const patch = {
          bestPlaces: Object.assign({}, state.bestPlaces),
          wins: state.wins,
          races: state.races
        };
        if (storage && typeof storage.updateSection === 'function') {
          storage.updateSection('miniRally', patch);
        }
        if (typeof onStatsChange === 'function') {
          try { onStatsChange(); } catch (_) {}
        }
      }

      function updateHud(force) {
        const pk = karts[0];
        if (!pk) return;
        const nitroPct = Math.round(pk.nitro);
        const lapShown = Math.min(TOTAL_LAPS, pk.lap);
        const key = `${state.place}-${lapShown}-${nitroPct}`;
        if (!force && key === state.lastHudKey) return;
        state.lastHudKey = key;
        placeEl.textContent = placeLabel(state.place);
        lapEl.textContent = `${lapShown}/${TOTAL_LAPS}`;
        nitroEl.textContent = `${nitroPct}%`;
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        state.width = Math.max(280, Math.floor(rect.width));
        state.height = Math.max(240, Math.floor(rect.height));
        state.dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.floor(state.width * state.dpr);
        canvas.height = Math.floor(state.height * state.dpr);
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        state.zoom = clamp(Math.min(state.width, state.height) / 560, 0.62, 1.12);
      }

      function findNearestIdx(track, x, y, hintIdx) {
        const samples = track.samples;
        let bestIdx = 0;
        let bestD2 = Infinity;
        if (hintIdx >= 0) {
          for (let offset = -14; offset <= 14; offset += 1) {
            const idx = (hintIdx + offset + SAMPLE_COUNT) % SAMPLE_COUNT;
            const dx = x - samples[idx].x;
            const dy = y - samples[idx].y;
            const d2 = dx * dx + dy * dy;
            if (d2 < bestD2) {
              bestD2 = d2;
              bestIdx = idx;
            }
          }
          if (bestD2 < 260 * 260) return bestIdx;
        }
        for (let i = 0; i < SAMPLE_COUNT; i += 1) {
          const dx = x - samples[i].x;
          const dy = y - samples[i].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < bestD2) {
            bestD2 = d2;
            bestIdx = i;
          }
        }
        return bestIdx;
      }

      function createKarts(track) {
        karts.length = 0;
        const startSamples = track.samples;
        const gridSpecs = [
          { isPlayer: true, name: 'You', color: '#22d3ee', trim: '#cffafe', num: '1', back: 4, lane: -24 },
          { isPlayer: false, name: RIVAL_DEFS[0].name, color: RIVAL_DEFS[0].color, trim: RIVAL_DEFS[0].trim, num: RIVAL_DEFS[0].num, back: 4, lane: 24, ai: RIVAL_DEFS[0] },
          { isPlayer: false, name: RIVAL_DEFS[1].name, color: RIVAL_DEFS[1].color, trim: RIVAL_DEFS[1].trim, num: RIVAL_DEFS[1].num, back: 7, lane: -24, ai: RIVAL_DEFS[1] },
          { isPlayer: false, name: RIVAL_DEFS[2].name, color: RIVAL_DEFS[2].color, trim: RIVAL_DEFS[2].trim, num: RIVAL_DEFS[2].num, back: 7, lane: 24, ai: RIVAL_DEFS[2] }
        ];
        gridSpecs.forEach((spec) => {
          const idx = (SAMPLE_COUNT - spec.back) % SAMPLE_COUNT;
          const s = startSamples[idx];
          karts.push({
            isPlayer: spec.isPlayer,
            name: spec.name,
            color: spec.color,
            trim: spec.trim,
            num: spec.num,
            ai: spec.ai || null,
            x: s.x + s.nx * spec.lane,
            y: s.y + s.ny * spec.lane,
            vx: 0,
            vy: 0,
            speed: 0,
            angle: Math.atan2(s.ty, s.tx),
            nearestIdx: idx,
            lap: 1,
            nextSector: 1, // checkpoints: 1 (25%), 2 (50%), 3 (75%), then wrap to 0
            progress: -spec.back,
            nitro: 60,
            nitroActive: false,
            boostTimer: 0,
            padCd: 0,
            drifting: false,
            finished: false,
            finishTime: 0
          });
        });
      }

      function startRace(trackIdx) {
        safeAudio(audio, 'unlock');
        safeAudio(audio, 'playClick');
        state.trackIdx = clamp(trackIdx, 0, BUILT_TRACKS.length - 1);
        const track = BUILT_TRACKS[state.trackIdx];
        createKarts(track);
        particles.length = 0;
        skids.length = 0;
        state.countdown = 2.6;
        state.lastCountInt = 4;
        state.raceTime = 0;
        state.place = 1;
        state.wrongWay = false;
        state.phase = 'countdown';
        state.camX = karts[0].x;
        state.camY = karts[0].y;
        controls.style.display = 'flex';
        overlay.classList.add('hidden');
        overlay.innerHTML = '';
        updateHud(true);
      }

      function showTrackSelector() {
        state.phase = 'menu';
        controls.style.display = 'none';
        overlay.classList.remove('hidden');
        const tiles = TRACKS.map((t, idx) => {
          const best = state.bestPlaces[t.id];
          const badge = best ? `🏆 ${placeLabel(best)}` : 'New';
          return `
            <button type="button" class="shop-tile ${state.trackIdx === idx ? 'equipped' : ''}" data-track="${idx}">
              <span class="shop-emoji">${t.emoji}</span>
              <span class="shop-name">${t.name}</span>
              <span class="shop-meta">${badge}</span>
            </button>
          `;
        }).join('');
        overlay.innerHTML = `
          <div class="overlay-card wide">
            <div class="overlay-emoji">🏎️</div>
            <h2 class="overlay-title">Mini Rally</h2>
            <p class="overlay-sub">Pick a track! Hold Gas, drift corners to charge Nitro, hit boost pads & win 3 laps.</p>
            <div class="shop-grid">${tiles}</div>
            <div class="overlay-stats">
              <span>🏆 Wins: ${state.wins}</span>
              <span>🏁 Races: ${state.races}</span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="play">RACE!</button>
            </div>
          </div>
        `;
        overlay.querySelectorAll('[data-track]').forEach((btn) => {
          btn.addEventListener('click', () => {
            safeAudio(audio, 'unlock');
            safeAudio(audio, 'playClick');
            state.trackIdx = Number(btn.getAttribute('data-track')) || 0;
            showTrackSelector();
          });
        });
        overlay.querySelector('[data-role="play"]').addEventListener('click', () => startRace(state.trackIdx));
      }

      function showFinishOverlay() {
        state.phase = 'finish';
        controls.style.display = 'none';
        const trackDef = TRACKS[state.trackIdx];
        state.races += 1;
        if (state.place === 1) state.wins += 1;
        const prevBest = state.bestPlaces[trackDef.id];
        if (!prevBest || state.place < prevBest) state.bestPlaces[trackDef.id] = state.place;
        saveStats();
        safeAudio(audio, state.place <= 3 ? 'playWin' : 'playClick');

        const standings = karts.slice().sort((a, b) => {
          if (a.finished && b.finished) return a.finishTime - b.finishTime;
          if (a.finished) return -1;
          if (b.finished) return 1;
          return b.progress - a.progress;
        });

        const rows = standings.map((k, i) => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 12px;border-radius:12px;background:${k.isPlayer ? 'rgba(34,211,238,0.22)' : 'rgba(15,23,42,0.4)'};border:2px solid ${k.isPlayer ? '#22d3ee' : 'transparent'};margin:4px 0;font-weight:900;">
            <span>${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '🏁'} ${placeLabel(i + 1)} — ${k.name}</span>
            <span style="color:#fde68a;">${k.finished ? `${k.finishTime.toFixed(1)}s` : 'Racing'}</span>
          </div>
        `).join('');

        const nextIdx = (state.trackIdx + 1) % TRACKS.length;
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card">
            <div class="overlay-emoji">${state.place === 1 ? '🏆' : state.place <= 3 ? '🎉' : '🏁'}</div>
            <h2 class="overlay-title">${state.place === 1 ? 'Champion!' : `${placeLabel(state.place)} Place!`}</h2>
            <p class="overlay-sub">${trackDef.emoji} ${trackDef.name} — ${state.raceTime.toFixed(1)}s</p>
            <div style="margin:10px 0 14px;">${rows}</div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="next">Next Track</button>
              <button type="button" class="secondary-btn" data-role="retry">Replay</button>
              <button type="button" class="secondary-btn" data-role="tracks">Tracks</button>
            </div>
          </div>
        `;
        overlay.querySelector('[data-role="next"]').addEventListener('click', () => startRace(nextIdx));
        overlay.querySelector('[data-role="retry"]').addEventListener('click', () => startRace(state.trackIdx));
        overlay.querySelector('[data-role="tracks"]').addEventListener('click', showTrackSelector);
      }

      function spawnParticle(x, y, vx, vy, color, r, life) {
        if (particles.length >= MAX_PARTICLES) particles.shift();
        particles.push({ x, y, vx, vy, color, r, life, maxLife: life });
      }

      function readRawTriggers() {
        let lt = 0;
        let rt = 0;
        try {
          if (navigator.getGamepads) {
            const pads = navigator.getGamepads();
            for (let i = 0; i < pads.length; i += 1) {
              const pad = pads[i];
              if (pad && pad.connected) {
                lt = Math.max(lt, pad.buttons[6] ? pad.buttons[6].value : 0);
                rt = Math.max(rt, pad.buttons[7] ? pad.buttons[7].value : 0);
                break;
              }
            }
          }
        } catch (_) {}
        return { lt, rt };
      }

      function updateKartPhysics(k, track, dt, steerInput, throttleInput, brakeInput, wantNitro) {
        const samples = track.samples;
        k.padCd = Math.max(0, k.padCd - dt);
        k.boostTimer = Math.max(0, k.boostTimer - dt);

        const idx = findNearestIdx(track, k.x, k.y, k.nearestIdx);
        const s = samples[idx];
        const distFromCenter = Math.hypot(k.x - s.x, k.y - s.y);
        const offTrack = distFromCenter > track.def.halfW + 10;

        // Nitro logic
        if (wantNitro && k.nitro > 4) {
          k.nitroActive = true;
          k.nitro = Math.max(0, k.nitro - dt * 38);
        } else {
          k.nitroActive = false;
        }

        let maxSpeed = k.isPlayer ? 365 : (355 * k.ai.baseSpeed);
        if (k.boostTimer > 0) maxSpeed += 145;
        else if (k.nitroActive) maxSpeed += 118;
        if (offTrack && k.boostTimer <= 0 && !k.nitroActive) maxSpeed *= 0.62;

        // Rubber banding for rivals
        if (!k.isPlayer && karts[0]) {
          const gap = k.progress - karts[0].progress;
          if (gap > 18) maxSpeed *= 0.88;
          else if (gap < -22) maxSpeed *= 1.1;
        }

        const accel = (k.boostTimer > 0 || k.nitroActive) ? 540 : 320;
        const speedBefore = Math.hypot(k.vx, k.vy);
        const turnRate = (2.85 + Math.min(1, speedBefore / 280) * 0.5) * (speedBefore > 20 ? 1 : 0.35);
        const fwdX = Math.cos(k.angle);
        const fwdY = Math.sin(k.angle);
        const rightX = -fwdY;
        const rightY = fwdX;

        if (Math.abs(steerInput) > 0.02) {
          const dirSign = (k.vx * fwdX + k.vy * fwdY) >= -20 ? 1 : -1;
          k.angle += steerInput * turnRate * dirSign * dt;
        }

        const nFwdX = Math.cos(k.angle);
        const nFwdY = Math.sin(k.angle);
        const nRightX = -nFwdY;
        const nRightY = nFwdX;

        let forwardVel = k.vx * nFwdX + k.vy * nFwdY;
        let lateralVel = k.vx * nRightX + k.vy * nRightY;

        if (throttleInput > 0.05) {
          forwardVel += throttleInput * accel * dt;
        } else if (brakeInput > 0.05) {
          forwardVel -= brakeInput * 360 * dt;
        } else {
          forwardVel *= Math.pow(0.45, dt);
        }

        if (k.boostTimer > 0 || k.nitroActive) {
          forwardVel = Math.max(forwardVel, maxSpeed * 0.88);
        }

        forwardVel = clamp(forwardVel, -120, maxSpeed);

        // Drift grip factor
        const grip = offTrack ? 0.08 : (Math.abs(steerInput) > 0.5 ? 0.14 : 0.04);
        lateralVel *= Math.pow(grip, dt * 1.4);

        k.drifting = !offTrack && Math.abs(lateralVel) > 48 && Math.abs(forwardVel) > 150;
        if (k.drifting) {
          k.nitro = Math.min(100, k.nitro + dt * 14);
          if (Math.random() < 0.55) {
            spawnParticle(k.x - nFwdX * 14, k.y - nFwdY * 14, (Math.random() - 0.5) * 28, (Math.random() - 0.5) * 28, 'rgba(241,245,249,0.85)', 5 + Math.random() * 4, 0.35);
          }
          if (skids.length >= MAX_SKIDS) skids.shift();
          skids.push({
            x: k.x - nFwdX * 14 + nRightX * 9,
            y: k.y - nFwdY * 14 + nRightY * 9,
            x2: k.x - nFwdX * 14 - nRightX * 9,
            y2: k.y - nFwdY * 14 - nRightY * 9
          });
        } else if (!k.nitroActive && !offTrack) {
          k.nitro = Math.min(100, k.nitro + dt * 4.5);
        }

        if (k.nitroActive || k.boostTimer > 0) {
          spawnParticle(
            k.x - nFwdX * 18 + (Math.random() - 0.5) * 6,
            k.y - nFwdY * 18 + (Math.random() - 0.5) * 6,
            -nFwdX * 120 + (Math.random() - 0.5) * 40,
            -nFwdY * 120 + (Math.random() - 0.5) * 40,
            k.boostTimer > 0 ? '#fde047' : '#38bdf8',
            6 + Math.random() * 4,
            0.22
          );
        }

        k.vx = nFwdX * forwardVel + nRightX * lateralVel;
        k.vy = nFwdY * forwardVel + nRightY * lateralVel;
        k.speed = forwardVel;
        k.x += k.vx * dt;
        k.y += k.vy * dt;

        // Soft outer barrier prevents leaving world
        const maxOff = track.def.halfW + 130;
        if (distFromCenter > maxOff) {
          const dx = k.x - s.x;
          const dy = k.y - s.y;
          const d = Math.hypot(dx, dy) || 1;
          k.x = s.x + (dx / d) * maxOff;
          k.y = s.y + (dy / d) * maxOff;
          k.vx *= 0.65;
          k.vy *= 0.65;
        }

        // Boost pads
        for (let i = 0; i < track.boostPads.length; i += 1) {
          const pad = track.boostPads[i];
          if (k.padCd <= 0 && Math.hypot(k.x - pad.x, k.y - pad.y) < 38) {
            k.boostTimer = 0.85;
            k.padCd = 0.7;
            k.nitro = Math.min(100, k.nitro + 18);
            if (k.isPlayer) safeAudio(audio, 'playSwoop');
          }
        }

        // Checkpoint & lap validation
        const prevIdx = k.nearestIdx;
        k.nearestIdx = idx;
        const sector = Math.floor((idx / SAMPLE_COUNT) * 4);
        if (sector === k.nextSector) {
          k.nextSector = (k.nextSector + 1) % 4;
        }
        if (prevIdx > SAMPLE_COUNT * 0.78 && idx < SAMPLE_COUNT * 0.22 && k.nextSector === 0) {
          k.nextSector = 1;
          k.lap += 1;
          if (k.lap > TOTAL_LAPS && !k.finished) {
            k.finished = true;
            k.finishTime = state.raceTime;
          } else if (k.isPlayer) {
            safeAudio(audio, 'playCoin');
          }
        }

        // Progress metric for ranking
        const lapIdx = (k.lap - 1) * SAMPLE_COUNT;
        const normIdx = (idx > SAMPLE_COUNT * 0.8 && k.nextSector === 1 && k.lap === 1) ? idx - SAMPLE_COUNT : idx;
        k.progress = lapIdx + normIdx;

        // Wrong way check (player only)
        if (k.isPlayer) {
          const dot = nFwdX * s.tx + nFwdY * s.ty;
          state.wrongWay = dot < -0.45 && Math.abs(forwardVel) > 60;
        }
      }

      function update(dt) {
        state.time += dt;
        const track = BUILT_TRACKS[state.trackIdx];

        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
        }

        if (state.phase === 'countdown') {
          state.countdown -= dt;
          const ci = Math.ceil(state.countdown);
          if (ci < state.lastCountInt && ci >= 1) {
            state.lastCountInt = ci;
            safeAudio(audio, 'playClick');
          }
          if (state.countdown <= 0) {
            state.phase = 'racing';
            safeAudio(audio, 'playSparkle');
          }
          return;
        }

        if (state.phase !== 'racing') return;
        state.raceTime += dt;

        // Player input
        let steer = 0;
        let throttle = 0;
        let brake = 0;
        let nitro = touch.nitro || !!keys.Space;

        if (touch.left || keys.ArrowLeft || keys.KeyA) steer -= 1;
        if (touch.right || keys.ArrowRight || keys.KeyD) steer += 1;
        if (touch.gas || keys.ArrowUp || keys.KeyW) throttle = 1;
        if (keys.ArrowDown || keys.KeyS) brake = 1;

        const gp = (window.ArcadeGamepad && typeof window.ArcadeGamepad.isConnected === 'function' && window.ArcadeGamepad.isConnected())
          ? window.ArcadeGamepad.getState()
          : null;
        if (gp && gp.connected) {
          if (Math.abs(gp.lx) > 0.14) steer += gp.lx;
          if (gp.left) steer -= 1;
          if (gp.right) steer += 1;
          const trig = readRawTriggers();
          throttle = Math.max(throttle, trig.rt, gp.up ? 1 : 0);
          brake = Math.max(brake, trig.lt, gp.down ? 1 : 0);
          const aDown = !!(gp.held && gp.held.a);
          if (aDown || (gp.justPressed && gp.justPressed.a)) {
            nitro = true;
            if (!state.gpPrevA && typeof window.ArcadeGamepad.consumePress === 'function') {
              window.ArcadeGamepad.consumePress('a');
            }
          }
          state.gpPrevA = aDown;
        }

        steer = clamp(steer, -1, 1);

        // Update all karts
        for (let i = 0; i < karts.length; i += 1) {
          const k = karts[i];
          if (k.isPlayer) {
            updateKartPhysics(k, track, dt, steer, throttle, brake, nitro);
          } else {
            const lookIdx = (k.nearestIdx + 7) % SAMPLE_COUNT;
            const s = track.samples[lookIdx];
            const tx = s.x + s.nx * k.ai.lane;
            const ty = s.y + s.ny * k.ai.lane;
            const desired = Math.atan2(ty - k.y, tx - k.x);
            const diff = normAngle(desired - k.angle);
            const aiSteer = clamp(diff * 2.2, -1, 1);
            const aiThr = Math.abs(diff) > 1.1 ? 0.55 : 1.0;
            const aiNitro = Math.abs(diff) < 0.2 && k.nitro > 80 && k.progress < karts[0].progress;
            updateKartPhysics(k, track, dt, aiSteer, aiThr, 0, aiNitro);
          }
        }

        // Kart-to-kart gentle bounce separation
        for (let i = 0; i < karts.length; i += 1) {
          for (let j = i + 1; j < karts.length; j += 1) {
            const a = karts[i];
            const b = karts[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy);
            const minD = 30;
            if (d < minD && d > 0.01) {
              const nx = dx / d;
              const ny = dy / d;
              const push = (minD - d) * 0.5;
              a.x -= nx * push; a.y -= ny * push;
              b.x += nx * push; b.y += ny * push;
              a.vx -= nx * 45; a.vy -= ny * 45;
              b.vx += nx * 45; b.vy += ny * 45;
            }
          }
        }

        // Calculate player place
        const pk = karts[0];
        let place = 1;
        for (let i = 1; i < karts.length; i += 1) {
          if (karts[i].progress > pk.progress) place += 1;
        }
        state.place = place;

        // Smooth camera with look-ahead
        const lookX = pk.x + pk.vx * 0.26;
        const lookY = pk.y + pk.vy * 0.26;
        const lerp = 1 - Math.exp(-8 * dt);
        state.camX += (lookX - state.camX) * lerp;
        state.camY += (lookY - state.camY) * lerp;

        updateHud(false);

        if (pk.finished) {
          showFinishOverlay();
        }
      }

      function traceTrackPath(track) {
        const s = track.samples;
        ctx.beginPath();
        ctx.moveTo(s[0].x, s[0].y);
        for (let i = 1; i < SAMPLE_COUNT; i += 1) {
          ctx.lineTo(s[i].x, s[i].y);
        }
        ctx.closePath();
      }

      function drawProp(p, type) {
        ctx.save();
        ctx.translate(p.x, p.y);
        if (type === 'tree') {
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.beginPath(); ctx.arc(4, 6, p.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#15803d';
          ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#22c55e';
          ctx.beginPath(); ctx.arc(-4, -4, p.r * 0.72, 0, Math.PI * 2); ctx.fill();
        } else if (type === 'palm') {
          ctx.fillStyle = '#0ea5e9';
          ctx.beginPath(); ctx.arc(0, 0, p.r * 0.9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f43f5e';
          for (let i = 0; i < 6; i += 1) {
            const a = (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, p.r * 0.86, a, a + 0.55);
            ctx.closePath();
            ctx.fill();
          }
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
        } else if (type === 'pine') {
          ctx.fillStyle = '#0f766e';
          ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(-2, -3, p.r * 0.58, 0, Math.PI * 2); ctx.fill();
        } else if (type === 'lava') {
          ctx.fillStyle = '#7c2d12';
          ctx.beginPath(); ctx.arc(0, 0, p.r * 1.15, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f97316';
          ctx.beginPath(); ctx.arc(0, 0, p.r * 0.78, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.arc(-2, -2, p.r * 0.35, 0, Math.PI * 2); ctx.fill();
        } else if (type === 'star') {
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          for (let i = 0; i < 10; i += 1) {
            const a = -Math.PI * 0.5 + (i * Math.PI) / 5;
            const r = i % 2 === 0 ? p.r * 0.8 : p.r * 0.38;
            if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = '#1e293b';
          ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.arc(0, 0, p.r * 0.45, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      function drawTrack(track) {
        const def = track.def;
        const hw = def.halfW;

        // Subtle checkerboard grass/sand/space background
        ctx.fillStyle = def.bg;
        ctx.fillRect(state.camX - 1600, state.camY - 1200, 3200, 2400);

        ctx.fillStyle = def.bgStripe;
        ctx.globalAlpha = 0.14;
        const tile = 140;
        const startX = Math.floor((state.camX - 1400) / tile) * tile;
        const startY = Math.floor((state.camY - 1000) / tile) * tile;
        for (let y = startY; y < state.camY + 1000; y += tile) {
          for (let x = startX; x < state.camX + 1400; x += tile) {
            if (((x / tile + y / tile) & 1) === 0) {
              ctx.fillRect(x, y, tile, tile);
            }
          }
        }
        ctx.globalAlpha = 1;

        // Track shadow
        traceTrackPath(track);
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = hw * 2 + 34;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();

        // Curbs
        traceTrackPath(track);
        ctx.strokeStyle = def.curbA;
        ctx.lineWidth = hw * 2 + 22;
        ctx.stroke();

        ctx.save();
        traceTrackPath(track);
        ctx.strokeStyle = def.curbB;
        ctx.lineWidth = hw * 2 + 22;
        ctx.setLineDash([28, 28]);
        ctx.stroke();
        ctx.restore();

        // Road surface
        if (def.isRainbow) {
          const colors = ['#fb7185', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a855f7'];
          for (let i = 0; i < colors.length; i += 1) {
            traceTrackPath(track);
            ctx.strokeStyle = colors[i];
            ctx.lineWidth = hw * 2 - i * (hw * 2 / colors.length);
            ctx.stroke();
          }
        } else {
          traceTrackPath(track);
          ctx.strokeStyle = def.road;
          ctx.lineWidth = hw * 2;
          ctx.stroke();

          traceTrackPath(track);
          ctx.strokeStyle = def.roadInner;
          ctx.lineWidth = hw * 1.65;
          ctx.stroke();
        }

        // Center dashed line
        ctx.save();
        traceTrackPath(track);
        ctx.strokeStyle = def.centerLine;
        ctx.lineWidth = 5;
        ctx.globalAlpha = 0.72;
        ctx.setLineDash([24, 24]);
        ctx.stroke();
        ctx.restore();

        // Start / finish checkered line
        const s0 = track.samples[0];
        ctx.save();
        ctx.translate(s0.x, s0.y);
        ctx.rotate(Math.atan2(s0.ty, s0.tx));
        const rows = 2;
        const cols = 10;
        const cellH = (hw * 2) / cols;
        for (let r = 0; r < rows; r += 1) {
          for (let c = 0; c < cols; c += 1) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
            ctx.fillRect(-14 + r * 14, -hw + c * cellH, 14, cellH);
          }
        }
        ctx.restore();

        // Boost pads
        for (let i = 0; i < track.boostPads.length; i += 1) {
          const pad = track.boostPads[i];
          ctx.save();
          ctx.translate(pad.x, pad.y);
          ctx.rotate(pad.angle);
          ctx.fillStyle = 'rgba(15,23,42,0.75)';
          roundRectPath(ctx, -26, -24, 52, 48, 10);
          ctx.fill();
          const pulse = 0.65 + 0.35 * Math.sin(state.time * 12 + i);
          ctx.strokeStyle = `rgba(34,211,238,${pulse})`;
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          [-10, 8].forEach((cx) => {
            ctx.beginPath();
            ctx.moveTo(cx - 8, -14);
            ctx.lineTo(cx + 8, 0);
            ctx.lineTo(cx - 8, 14);
            ctx.stroke();
          });
          ctx.restore();
        }

        // Skid marks
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.38)';
        ctx.lineWidth = 4;
        for (let i = 0; i < skids.length; i += 1) {
          const sk = skids[i];
          ctx.beginPath();
          ctx.arc(sk.x, sk.y, 2, 0, Math.PI * 2);
          ctx.arc(sk.x2, sk.y2, 2, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Props
        for (let i = 0; i < track.props.length; i += 1) {
          drawProp(track.props[i], def.propType);
        }
      }

      function drawKart(k) {
        ctx.save();
        ctx.translate(k.x, k.y);
        ctx.rotate(k.angle);

        // Drop shadow
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        roundRectPath(ctx, -22, -14, 44, 32, 10);
        ctx.fill();

        // Wheels
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-16, -18, 12, 7);
        ctx.fillRect(-16, 11, 12, 7);
        ctx.fillRect(6, -18, 12, 7);
        ctx.fillRect(6, 11, 12, 7);

        // Body
        ctx.fillStyle = k.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.6;
        roundRectPath(ctx, -20, -14, 42, 28, 10);
        ctx.fill();
        ctx.stroke();

        // Racing stripe
        ctx.fillStyle = k.trim;
        ctx.fillRect(-18, -4, 38, 8);

        // Cockpit / helmet
        ctx.fillStyle = '#0f172a';
        roundRectPath(ctx, -10, -9, 18, 18, 6);
        ctx.fill();
        ctx.fillStyle = k.isPlayer ? '#fde047' : '#ffffff';
        ctx.beginPath();
        ctx.arc(-2, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();

        // Headlights
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(19, -8, 3, 0, Math.PI * 2);
        ctx.arc(19, 8, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      function drawMinimap(track) {
        const mw = 112;
        const mh = 86;
        const mx = state.width - mw - 12;
        const my = 60;
        const b = track.bounds;
        const tw = Math.max(1, b.maxX - b.minX);
        const th = Math.max(1, b.maxY - b.minY);
        const sc = Math.min((mw - 20) / tw, (mh - 20) / th);
        const cx = mx + mw * 0.5 - ((b.minX + b.maxX) * 0.5) * sc;
        const cy = my + mh * 0.5 - ((b.minY + b.maxY) * 0.5) * sc;

        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        roundRectPath(ctx, mx, my, mw, mh, 14);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        const s = track.samples;
        ctx.moveTo(cx + s[0].x * sc, cy + s[0].y * sc);
        for (let i = 2; i < SAMPLE_COUNT; i += 2) {
          ctx.lineTo(cx + s[i].x * sc, cy + s[i].y * sc);
        }
        ctx.closePath();
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 5;
        ctx.stroke();

        for (let i = karts.length - 1; i >= 0; i -= 1) {
          const k = karts[i];
          ctx.fillStyle = k.color;
          ctx.beginPath();
          ctx.arc(cx + k.x * sc, cy + k.y * sc, k.isPlayer ? 4.5 : 3.2, 0, Math.PI * 2);
          ctx.fill();
          if (k.isPlayer) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      function draw() {
        const track = BUILT_TRACKS[state.trackIdx];
        ctx.save();
        ctx.translate(state.width * 0.5, state.height * 0.5);
        ctx.scale(state.zoom, state.zoom);
        ctx.translate(-state.camX, -state.camY);

        drawTrack(track);

        // Particles
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        for (let i = karts.length - 1; i >= 0; i -= 1) {
          drawKart(karts[i]);
        }
        ctx.restore();

        if (state.phase === 'racing' || state.phase === 'countdown') {
          drawMinimap(track);
        }

        if (state.phase === 'countdown') {
          const label = state.countdown > 0.35 ? String(Math.ceil(state.countdown)) : 'GO!';
          ctx.save();
          ctx.translate(state.width * 0.5, state.height * 0.38);
          ctx.font = '900 72px "Comic Neue", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 12;
          ctx.strokeText(label, 0, 0);
          ctx.fillStyle = label === 'GO!' ? '#4ade80' : '#fde047';
          ctx.fillText(label, 0, 0);
          ctx.restore();
        }

        if (state.wrongWay && state.phase === 'racing') {
          ctx.save();
          ctx.translate(state.width * 0.5, 92);
          ctx.font = '900 28px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 7;
          ctx.strokeText('↺ WRONG WAY!', 0, 0);
          ctx.fillStyle = '#fb7185';
          ctx.fillText('↺ WRONG WAY!', 0, 0);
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

      // Event bindings
      const ctrlCleanup = [];
      controls.querySelectorAll('[data-ctrl]').forEach((btn) => {
        const key = btn.getAttribute('data-ctrl');
        const down = (e) => {
          e.preventDefault();
          safeAudio(audio, 'unlock');
          touch[key] = true;
          btn.classList.add('pressed');
        };
        const up = (e) => {
          e.preventDefault();
          touch[key] = false;
          btn.classList.remove('pressed');
        };
        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
        btn.addEventListener('pointerleave', up);
        ctrlCleanup.push(() => {
          btn.removeEventListener('pointerdown', down);
          btn.removeEventListener('pointerup', up);
          btn.removeEventListener('pointercancel', up);
          btn.removeEventListener('pointerleave', up);
        });
      });

      function onKeyDown(e) {
        if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'Space') {
          if (state.phase === 'racing' || state.phase === 'countdown') e.preventDefault();
        }
        keys[e.code] = true;
      }

      function onKeyUp(e) {
        keys[e.code] = false;
      }

      function onTracksBtn() {
        safeAudio(audio, 'unlock');
        safeAudio(audio, 'playClick');
        showTrackSelector();
      }

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);
      tracksBtn.addEventListener('click', onTracksBtn);

      resize();
      createKarts(BUILT_TRACKS[0]);
      state.camX = karts[0].x;
      state.camY = karts[0].y;
      showTrackSelector();
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          if (state.rafId) window.cancelAnimationFrame(state.rafId);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          tracksBtn.removeEventListener('click', onTracksBtn);
          ctrlCleanup.forEach((fn) => fn());
          container.innerHTML = '';
        }
      };
    }
  };
})();
