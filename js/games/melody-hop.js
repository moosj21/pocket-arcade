(function () {
  'use strict';

  window.Games = window.Games || {};

  const MAX_PARTICLES = 60;

  const LANE_COLORS = [
    { main: '#f472b6', glow: 'rgba(244, 114, 182, 0.7)', light: '#fbcfe8', key: 'D' },
    { main: '#facc15', glow: 'rgba(250, 204, 21, 0.7)', light: '#fef08a', key: 'F' },
    { main: '#22d3ee', glow: 'rgba(34, 211, 238, 0.7)', light: '#cffafe', key: 'J' },
    { main: '#4ade80', glow: 'rgba(74, 222, 128, 0.7)', light: '#bbf7d0', key: 'K' }
  ];

  // Recognizable public-domain melodies built from MIDI note arrays
  // Format: [midiNote, beatDuration]
  const SONGS = [
    {
      id: 'twinkle',
      name: 'Twinkle Star',
      emoji: '⭐',
      bpmEasy: 84,
      bpmNormal: 112,
      color: '#facc15',
      notes: [
        [60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2],
        [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2],
        [67, 1], [67, 1], [65, 1], [65, 1], [64, 1], [64, 1], [62, 2],
        [67, 1], [67, 1], [65, 1], [65, 1], [64, 1], [64, 1], [62, 2],
        [60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2],
        [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2]
      ]
    },
    {
      id: 'oldfarm',
      name: 'Old Farm',
      emoji: '🐮',
      bpmEasy: 88,
      bpmNormal: 118,
      color: '#4ade80',
      notes: [
        [67, 1], [67, 1], [67, 1], [62, 1], [64, 1], [64, 1], [62, 2],
        [71, 1], [71, 1], [69, 1], [69, 1], [67, 2.5], [62, 1],
        [67, 1], [67, 1], [67, 1], [62, 1], [64, 1], [64, 1], [62, 2],
        [71, 1], [71, 1], [69, 1], [69, 1], [67, 2.5],
        [62, 0.75], [62, 0.75], [67, 1], [67, 1], [67, 1.5],
        [62, 0.75], [62, 0.75], [67, 1], [67, 1], [67, 1.5],
        [67, 1], [67, 1], [67, 1], [62, 1], [64, 1], [64, 1], [62, 2],
        [71, 1], [71, 1], [69, 1], [69, 1], [67, 2.5]
      ]
    },
    {
      id: 'joyful',
      name: 'Joyful Ode',
      emoji: '🎵',
      bpmEasy: 90,
      bpmNormal: 120,
      color: '#38bdf8',
      notes: [
        // A1
        [64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1],
        [60, 1], [60, 1], [62, 1], [64, 1], [64, 1.5], [62, 0.75], [62, 2],
        // A2
        [64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1],
        [60, 1], [60, 1], [62, 1], [64, 1], [62, 1.5], [60, 0.75], [60, 2],
        // B bridge
        [62, 1], [62, 1], [64, 1], [60, 1],
        [62, 1], [64, 0.5], [65, 0.5], [64, 1], [60, 1],
        [62, 1], [64, 0.5], [65, 0.5], [64, 1], [62, 1],
        [60, 1], [62, 1], [55, 2],
        // A2 reprise
        [64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1],
        [60, 1], [60, 1], [62, 1], [64, 1], [62, 1.5], [60, 0.75], [60, 2]
      ]
    },
    {
      id: 'arcadejam',
      name: 'Arcade Jam',
      emoji: '🕹️',
      bpmEasy: 96,
      bpmNormal: 128,
      color: '#f472b6',
      notes: [
        [60, 0.75], [64, 0.75], [67, 0.75], [72, 1], [71, 0.75], [67, 0.75], [69, 1], [65, 1],
        [62, 0.75], [65, 0.75], [69, 0.75], [74, 1], [72, 0.75], [69, 0.75], [67, 1], [64, 1],
        [64, 0.75], [67, 0.75], [71, 0.75], [76, 1], [74, 0.75], [71, 0.75], [72, 1], [69, 1],
        // Energetic synth bridge hook
        [69, 0.75], [72, 0.75], [77, 1], [76, 0.75], [72, 0.75], [74, 1], [71, 0.75], [67, 0.75],
        [72, 0.75], [76, 0.75], [79, 1], [76, 0.75], [74, 0.75], [72, 0.75], [71, 0.75], [67, 1],
        // Final cadence
        [65, 0.75], [69, 0.75], [72, 1], [67, 0.75], [65, 0.75], [64, 0.75], [62, 0.75], [60, 2]
      ]
    },
    {
      id: 'rowboat',
      name: 'Row Your Boat',
      emoji: '🚣',
      bpmEasy: 90,
      bpmNormal: 118,
      color: '#22d3ee',
      notes: [
        // Verse 1
        [60, 1.5], [60, 1.5], [60, 1], [62, 0.5], [64, 1.5],
        [64, 1], [62, 0.5], [64, 1], [65, 0.5], [67, 2],
        [72, 0.5], [72, 0.5], [72, 0.5], [67, 0.5], [67, 0.5], [67, 0.5],
        [64, 0.5], [64, 0.5], [64, 0.5], [60, 0.5], [60, 0.5], [60, 0.5],
        [67, 1], [65, 0.5], [64, 1], [62, 0.5], [60, 2],
        // Verse 2 (round feel)
        [60, 1.5], [60, 1.5], [60, 1], [62, 0.5], [64, 1.5],
        [64, 1], [62, 0.5], [64, 1], [65, 0.5], [67, 2],
        [72, 0.5], [72, 0.5], [72, 0.5], [67, 0.5], [67, 0.5], [67, 0.5],
        [64, 0.5], [64, 0.5], [64, 0.5], [60, 0.5], [60, 0.5], [60, 0.5],
        [67, 1], [65, 0.5], [64, 1], [62, 0.5], [60, 2.5]
      ]
    },
    {
      id: 'maryslamb',
      name: "Mary's Lamb",
      emoji: '🐑',
      bpmEasy: 88,
      bpmNormal: 118,
      color: '#a78bfa',
      notes: [
        // Verse 1
        [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [64, 1], [64, 2],
        [62, 1], [62, 1], [62, 2], [64, 1], [67, 1], [67, 2],
        [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [64, 1], [64, 1], [64, 1],
        [62, 1], [62, 1], [64, 1], [62, 1], [60, 2],
        // Cheerful variation up a 3rd resolving home
        [67, 1], [65, 1], [64, 1], [65, 1], [67, 1], [67, 1], [67, 2],
        [65, 1], [65, 1], [65, 2], [67, 1], [72, 1], [72, 2],
        [67, 1], [65, 1], [64, 1], [65, 1], [67, 1], [67, 1], [67, 1], [64, 1],
        [62, 1], [62, 1], [64, 1], [62, 1], [60, 2.5]
      ]
    },
    {
      id: 'jinglebells',
      name: 'Jingle Bells',
      emoji: '🔔',
      bpmEasy: 96,
      bpmNormal: 128,
      color: '#fb7185',
      notes: [
        // Chorus (F major)
        [69, 1], [69, 1], [69, 2], [69, 1], [69, 1], [69, 2],
        [69, 1], [72, 1], [65, 1.5], [67, 0.5], [69, 2],
        [70, 1], [70, 1], [70, 1.5], [70, 0.5], [70, 1], [69, 1], [69, 1], [69, 0.5], [69, 0.5],
        [69, 1], [67, 1], [67, 1], [69, 1], [67, 1.5], [72, 2],
        // Verse
        [60, 1], [69, 1], [67, 1], [65, 1], [60, 2],
        [60, 1], [69, 1], [67, 1], [65, 1], [62, 2],
        [62, 1], [70, 1], [69, 1], [67, 1], [64, 2],
        [72, 1], [72, 1], [70, 1], [67, 1], [69, 2],
        [72, 0.75], [72, 0.75], [72, 0.75], [72, 0.75], [74, 1], [72, 1], [70, 1], [67, 1], [65, 2.5]
      ]
    },
    {
      id: 'londonbridge',
      name: 'London Bridge',
      emoji: '🌉',
      bpmEasy: 92,
      bpmNormal: 122,
      color: '#fbbf24',
      notes: [
        // Verse 1
        [67, 1.5], [69, 0.5], [67, 1], [65, 1], [64, 1], [65, 1], [67, 2],
        [62, 1], [64, 1], [65, 2], [64, 1], [65, 1], [67, 2],
        [67, 1.5], [69, 0.5], [67, 1], [65, 1], [64, 1], [65, 1], [67, 2],
        [62, 2], [67, 2], [64, 1], [60, 2],
        // Verse 2 repeat & resolve
        [67, 1.5], [69, 0.5], [67, 1], [65, 1], [64, 1], [65, 1], [67, 2],
        [62, 1], [64, 1], [65, 2], [64, 1], [65, 1], [67, 2],
        [67, 1.5], [69, 0.5], [67, 1], [65, 1], [64, 1], [65, 1], [67, 2],
        [62, 1.5], [67, 1.5], [64, 1], [60, 2.5]
      ]
    },
    {
      id: 'birthday',
      name: 'Happy Birthday',
      emoji: '🎂',
      bpmEasy: 84,
      bpmNormal: 112,
      color: '#f472b6',
      notes: [
        // Phrase 1 (F major)
        [60, 0.75], [60, 0.5], [62, 1], [60, 1], [65, 1], [64, 2],
        [60, 0.75], [60, 0.5], [62, 1], [60, 1], [67, 1], [65, 2],
        [60, 0.75], [60, 0.5], [72, 1], [69, 1], [65, 1], [64, 1], [62, 2],
        [70, 0.75], [70, 0.5], [69, 1], [65, 1], [67, 1], [65, 2],
        // Phrase 2 (joyful key-change reprise in G major)
        [62, 0.75], [62, 0.5], [64, 1], [62, 1], [67, 1], [66, 2],
        [62, 0.75], [62, 0.5], [64, 1], [62, 1], [69, 1], [67, 2],
        [62, 0.75], [62, 0.5], [74, 1], [71, 1], [67, 1], [66, 1], [64, 2],
        [72, 0.75], [72, 0.5], [71, 1], [67, 1], [69, 1], [67, 2.5]
      ]
    },
    {
      id: 'starlightwaltz',
      name: 'Starlight Waltz',
      emoji: '✨',
      bpmEasy: 92,
      bpmNormal: 122,
      color: '#38bdf8',
      notes: [
        // Flowing original 3/4 waltz - Phrase A
        [64, 1], [67, 1], [72, 1],
        [71, 2], [67, 1],
        [69, 1], [72, 1], [69, 1],
        [67, 2], [64, 1],
        [65, 1], [69, 1], [72, 1],
        [72, 1], [67, 1], [64, 1],
        [62, 1], [65, 1], [69, 1],
        [67, 2], [62, 1],
        // Phrase B soaring music-box bridge
        [69, 1], [72, 1], [77, 1],
        [76, 1], [74, 1], [72, 1],
        [71, 1], [74, 1], [72, 1],
        [69, 1], [67, 1], [64, 1],
        [65, 1], [69, 1], [72, 1],
        [76, 1], [72, 1], [67, 1],
        [65, 1], [64, 1], [62, 1],
        [64, 1], [67, 1], [72, 2.5]
      ]
    }
  ];

  const VOICES = [
    { id: 'piano', label: '🎹 Piano' },
    { id: 'marimba', label: '🪵 Marimba' },
    { id: 'synth', label: '🎛️ Synth' }
  ];

  function mapMidiToLane(midi, uniqueMidis) {
    // Musical contour mapping across 4 lanes using distinct song pitches
    const count = uniqueMidis.length;
    if (count <= 1) return 1;
    const rank = uniqueMidis.indexOf(midi);
    if (rank < 0) return 1;
    return Math.min(3, Math.floor((rank / count) * 4));
  }

  function buildChart(song, speed) {
    const bpm = speed === 'normal' ? song.bpmNormal : song.bpmEasy;
    const secPerBeat = 60 / bpm;
    const chart = [];
    let t = 1.15; // gentle lead-in
    let bx = 0; // normalized bounce x in [-0.72, 0.72]

    const uniqueMidis = [];
    for (let i = 0; i < song.notes.length; i += 1) {
      const m = song.notes[i][0];
      if (!uniqueMidis.includes(m)) uniqueMidis.push(m);
    }
    uniqueMidis.sort((a, b) => a - b);

    for (let i = 0; i < song.notes.length; i += 1) {
      const [midi, beats] = song.notes[i];
      const dur = beats * secPerBeat;
      const lane = mapMidiToLane(midi, uniqueMidis);

      // Gentle rhythmic horizontal spacing for Bounce Ball
      if (i === 0) {
        bx = 0;
      } else {
        const laneNorm = (lane - 1.5) / 1.8; // ~[-0.83, 0.83]
        const wave = Math.sin(i * 0.9) * 0.14;
        const rawX = Math.max(-0.68, Math.min(0.68, laneNorm * 0.78 + wave));
        const maxJump = speed === 'normal' ? 0.56 : 0.42;
        const diff = rawX - bx;
        bx += Math.max(-maxJump, Math.min(maxJump, diff));
      }

      chart.push({
        index: i,
        midi,
        beats,
        dur: Math.max(0.22, Math.min(1.4, dur * 0.92)),
        time: t,
        intervalToNext: dur,
        lane,
        bx,
        state: 'pending', // 'pending' | 'hit' | 'miss'
        hitQuality: null,
        ripple: 0
      });
      t += dur;
    }
    return {
      chart,
      totalDuration: t + 0.9,
      bpm
    };
  }

  window.Games.melodyHop = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = storage.getSection('melodyHop') || {
        bestScore: 0,
        perfects: 0,
        songsPlayed: 0
      };

      const state = {
        screen: 'menu', // 'menu' | 'playing' | 'summary'
        playMode: 'bounce', // 'bounce' | 'keys'
        songId: SONGS[0].id,
        speed: 'easy', // 'easy' | 'normal'
        voice: 'piano', // 'piano' | 'marimba' | 'synth'
        bestScore: saved.bestScore || 0,
        totalPerfects: saved.perfects || 0,
        songsPlayed: saved.songsPlayed || 0,

        width: 800,
        height: 520,
        dpr: 1,
        rafId: 0,
        lastTs: 0,
        destroyed: false,

        songTime: 0,
        totalDuration: 10,
        chart: [],
        score: 0,
        combo: 0,
        maxCombo: 0,
        perfects: 0,
        greats: 0,
        hits: 0,
        misses: 0,

        // Bounce Ball state
        ballX: 0, // normalized [-0.85, 0.85]
        targetBallX: 0,
        dragging: false,
        dragStartX: 0,
        dragStartBallX: 0,
        bounceIdx: 0,
        bounceHeight: 0,
        bounceGlow: 0,
        nextNoteIdx: 0,
        bgPulse: 0,

        // Piano Keys state
        laneFlash: [0, 0, 0, 0],
        lanePressed: [false, false, false, false],
        activePointers: new Map(),

        visualTime: 0,
        particles: [],
        shockwaves: [],
        popups: [],
        stars: []
      };

      for (let i = 0; i < 48; i += 1) {
        state.stars.push({
          x: Math.random(),
          y: Math.random() * 0.56,
          r: 1 + Math.random() * 2.2,
          tw: Math.random() * Math.PI * 2,
          spd: 1.2 + Math.random() * 2.2
        });
      }

      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage melody-stage';
      stage.style.background = 'linear-gradient(180deg, #130b36 0%, #241054 55%, #0f172a 100%)';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Melody Hop rhythm game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-gold">⭐ <span data-role="score">0</span></div>
          <div class="hud-pill hud-pink hidden" data-role="combo-pill">🔥 <span data-role="combo">0</span>x</div>
          <div class="hud-pill hud-cyan" data-role="song-pill">🎵 Twinkle Star</div>
        </div>
        <button type="button" class="hud-action-btn" data-role="menu-btn">🎶 Songs</button>
      `;
      stage.appendChild(hud);

      // Subtle progress bar under top HUD
      const progWrap = document.createElement('div');
      progWrap.style.cssText = 'position:absolute;top:58px;left:16px;right:16px;height:8px;border-radius:999px;background:rgba(15,23,42,0.55);border:1.5px solid rgba(255,255,255,0.22);overflow:hidden;pointer-events:none;z-index:4;';
      const progBar = document.createElement('div');
      progBar.style.cssText = 'width:0%;height:100%;border-radius:999px;background:linear-gradient(90deg,#f472b6,#facc15,#22d3ee,#4ade80);transition:width 0.08s linear;';
      progWrap.appendChild(progBar);
      stage.appendChild(progWrap);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const scoreEl = hud.querySelector('[data-role="score"]');
      const comboPill = hud.querySelector('[data-role="combo-pill"]');
      const comboEl = hud.querySelector('[data-role="combo"]');
      const songPill = hud.querySelector('[data-role="song-pill"]');
      const menuBtn = hud.querySelector('[data-role="menu-btn"]');
      const ctx = canvas.getContext('2d');

      function getCurrentSong() {
        return SONGS.find((s) => s.id === state.songId) || SONGS[0];
      }

      function updateHud() {
        scoreEl.textContent = String(state.score);
        if (state.combo >= 2) {
          comboPill.classList.remove('hidden');
          comboEl.textContent = String(state.combo);
        } else {
          comboPill.classList.add('hidden');
        }
        const song = getCurrentSong();
        songPill.textContent = `${song.emoji} ${song.name}`;
        const pct = state.screen === 'playing' && state.totalDuration > 0
          ? Math.max(0, Math.min(100, (state.songTime / state.totalDuration) * 100))
          : 0;
        progBar.style.width = `${pct.toFixed(1)}%`;
        progWrap.style.display = state.screen === 'playing' ? 'block' : 'none';
        menuBtn.style.display = state.screen === 'playing' ? 'inline-flex' : 'none';
      }

      function spawnParticles(x, y, color, count) {
        for (let i = 0; i < count; i += 1) {
          if (state.particles.length >= MAX_PARTICLES) {
            state.particles.shift();
          }
          const angle = Math.random() * Math.PI * 2;
          const speed = 70 + Math.random() * 210;
          state.particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 60,
            r: 3 + Math.random() * 4.5,
            color,
            life: 0,
            maxLife: 0.45 + Math.random() * 0.3
          });
        }
      }

      function spawnShockwave(x, y, color, maxR) {
        if (state.shockwaves.length >= 10) state.shockwaves.shift();
        state.shockwaves.push({
          x,
          y,
          r: 8,
          maxR: maxR || 76,
          color,
          life: 0,
          maxLife: 0.42
        });
      }

      function spawnPopup(x, y, text, color) {
        if (state.popups.length >= 10) state.popups.shift();
        state.popups.push({
          x,
          y,
          text,
          color,
          life: 0,
          maxLife: 0.72
        });
      }

      function showMenuOverlay() {
        state.screen = 'menu';
        updateHud();
        overlay.classList.remove('hidden');

        const songBtns = SONGS.map((s) =>
          `<button type="button" class="mode-pill${s.id === state.songId ? ' active' : ''}" data-song="${s.id}" style="width:100%;min-height:38px;padding:6px 10px;display:flex;align-items:center;justify-content:space-between;gap:6px;text-align:left;"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s.emoji} ${s.name}</span><span style="font-size:0.72rem;opacity:0.78;flex-shrink:0;">${s.notes.length}♪</span></button>`
        ).join('');

        const voiceBtns = VOICES.map((v) =>
          `<button type="button" class="mode-pill${v.id === state.voice ? ' active' : ''}" data-voice="${v.id}" style="min-height:36px;padding:5px 12px;">${v.label}</button>`
        ).join('');

        overlay.innerHTML = `
          <div class="overlay-card wide" style="background:linear-gradient(160deg,#1e1b4b,#4c1d95);padding:14px 18px;">
            <div class="overlay-emoji" style="font-size:2rem;margin-bottom:2px;">🎶</div>
            <h3 class="overlay-title" style="font-size:1.45rem;margin-bottom:2px;">Melody Hop</h3>
            <p class="overlay-sub" style="font-size:0.88rem;margin-bottom:6px;">Bounce the glowing orb or tap falling piano keys to play real songs!</p>
            <div class="overlay-stats" style="margin:6px 0 8px;gap:8px;font-size:0.86rem;">
              <span>🏆 Best: ${state.bestScore}</span>
              <span>✨ Perfects: ${state.totalPerfects}</span>
              <span>🎵 Played: ${state.songsPlayed}</span>
            </div>

            <div class="shop-section-title" style="text-align:center;margin:4px 0 4px;">Mode</div>
            <div class="mode-pills" style="margin:0 0 8px;">
              <button type="button" class="mode-pill${state.playMode === 'bounce' ? ' active' : ''}" data-mode="bounce" style="min-height:36px;padding:5px 14px;">🔮 Bounce Ball</button>
              <button type="button" class="mode-pill${state.playMode === 'keys' ? ' active' : ''}" data-mode="keys" style="min-height:36px;padding:5px 14px;">🎹 Piano Keys</button>
            </div>

            <div class="shop-section-title" style="text-align:center;margin:4px 0 4px;">Pick a Song (${SONGS.length})</div>
            <div data-role="song-grid" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;max-height:min(220px,31vh);overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px;margin:0 0 8px;border-radius:16px;background:rgba(15,23,42,0.34);border:1.5px solid rgba(255,255,255,0.14);">${songBtns}</div>

            <div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin:2px 0 10px;">
              <div>
                <div class="shop-section-title" style="text-align:center;margin:2px 0 4px;">Speed</div>
                <div class="mode-pills" style="margin:0;">
                  <button type="button" class="mode-pill${state.speed === 'easy' ? ' active' : ''}" data-speed="easy" style="min-height:36px;padding:5px 12px;">🐢 Easy</button>
                  <button type="button" class="mode-pill${state.speed === 'normal' ? ' active' : ''}" data-speed="normal" style="min-height:36px;padding:5px 12px;">🐇 Normal</button>
                </div>
              </div>
              <div>
                <div class="shop-section-title" style="text-align:center;margin:2px 0 4px;">Sound</div>
                <div class="mode-pills" style="margin:0;">${voiceBtns}</div>
              </div>
            </div>

            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="start-btn" style="min-height:44px;padding:10px 26px;">▶ Play Song</button>
            </div>
          </div>
        `;

        const modeBtns = overlay.querySelectorAll('[data-mode]');
        const songBtnEls = overlay.querySelectorAll('[data-song]');
        const speedBtns = overlay.querySelectorAll('[data-speed]');
        const voiceBtnEls = overlay.querySelectorAll('[data-voice]');

        modeBtns.forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            audio.playClick();
            state.playMode = btn.dataset.mode;
            modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === state.playMode));
          });
        });
        songBtnEls.forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            state.songId = btn.dataset.song;
            songBtnEls.forEach((b) => b.classList.toggle('active', b.dataset.song === state.songId));
            const s = getCurrentSong();
            if (s && s.notes.length) {
              audio.playNote(s.notes[0][0], state.voice, 0.25);
            }
            updateHud();
          });
        });
        speedBtns.forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            audio.playClick();
            state.speed = btn.dataset.speed;
            speedBtns.forEach((b) => b.classList.toggle('active', b.dataset.speed === state.speed));
          });
        });
        voiceBtnEls.forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            state.voice = btn.dataset.voice;
            voiceBtnEls.forEach((b) => b.classList.toggle('active', b.dataset.voice === state.voice));
            audio.playNote(67, state.voice, 0.3);
          });
        });
        overlay.querySelector('[data-role="start-btn"]').addEventListener('click', () => {
          audio.unlock();
          audio.playClick();
          startSong();
        });
      }

      function showSummaryOverlay() {
        state.screen = 'summary';
        const total = Math.max(1, state.chart.length);
        const accuracy = Math.round((state.hits / total) * 100);
        const stars = accuracy >= 88 ? 3 : accuracy >= 62 ? 2 : 1;

        state.songsPlayed += 1;
        state.totalPerfects += state.perfects;
        if (state.score > state.bestScore) state.bestScore = state.score;

        storage.updateSection('melodyHop', {
          bestScore: state.bestScore,
          perfects: state.totalPerfects,
          songsPlayed: state.songsPlayed
        });
        if (onStatsChange) onStatsChange();

        audio.playWin();
        updateHud();
        overlay.classList.remove('hidden');

        const song = getCurrentSong();
        const starText = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);

        overlay.innerHTML = `
          <div class="overlay-card" style="background:linear-gradient(160deg,#1e1b4b,#581c87);">
            <div class="overlay-emoji" style="letter-spacing:6px;">${starText}</div>
            <h3 class="overlay-title">${song.name} Complete!</h3>
            <p class="overlay-sub">${accuracy >= 88 ? 'Rockstar musician! Amazing rhythm!' : accuracy >= 62 ? 'Awesome music! Keep grooving!' : 'Fun jam! Try again to hit even more notes!'}</p>
            <div class="overlay-stats">
              <span>🏆 Score: ${state.score}</span>
              <span>🎯 ${accuracy}%</span>
              <span>✨ Perfect: ${state.perfects}</span>
              <span>🔥 Max Combo: ${state.maxCombo}</span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="replay-btn">↻ Play Again</button>
              <button type="button" class="secondary-btn" data-role="songs-btn">🎶 Songs</button>
            </div>
          </div>
        `;

        overlay.querySelector('[data-role="replay-btn"]').addEventListener('click', () => {
          audio.unlock();
          audio.playClick();
          startSong();
        });
        overlay.querySelector('[data-role="songs-btn"]').addEventListener('click', () => {
          audio.unlock();
          audio.playClick();
          showMenuOverlay();
        });
      }

      function startSong() {
        const song = getCurrentSong();
        const built = buildChart(song, state.speed);
        state.chart = built.chart;
        state.totalDuration = built.totalDuration;
        state.songTime = 0;
        state.score = 0;
        state.combo = 0;
        state.maxCombo = 0;
        state.perfects = 0;
        state.greats = 0;
        state.hits = 0;
        state.misses = 0;
        state.ballX = 0;
        state.targetBallX = 0;
        state.bounceIdx = 0;
        state.nextNoteIdx = 0;
        state.bounceGlow = 0;
        state.bgPulse = 0;
        state.particles.length = 0;
        state.shockwaves.length = 0;
        state.popups.length = 0;
        state.laneFlash = [0, 0, 0, 0];
        state.lanePressed = [false, false, false, false];
        state.screen = 'playing';
        overlay.classList.add('hidden');
        updateHud();
      }

      function registerHit(note, quality, fxX, fxY) {
        note.state = 'hit';
        note.hitQuality = quality;
        note.ripple = 1;
        state.hits += 1;
        state.combo += 1;
        if (state.combo > state.maxCombo) state.maxCombo = state.combo;

        const mult = Math.min(4, 1 + Math.floor(state.combo / 6));
        let basePts = 50;
        let label = 'NICE!';
        let color = '#7dd3fc';
        if (quality === 'perfect') {
          basePts = 100;
          label = 'PERFECT!';
          color = '#fde047';
          state.perfects += 1;
        } else if (quality === 'great') {
          basePts = 75;
          label = 'GREAT!';
          color = '#4ade80';
          state.greats += 1;
        }
        state.score += basePts * mult;
        state.bgPulse = 1;
        state.bounceGlow = 1;

        audio.playNote(note.midi, state.voice, note.dur);
        const lc = LANE_COLORS[note.lane];
        spawnParticles(fxX, fxY, quality === 'perfect' ? '#fde047' : lc.main, quality === 'perfect' ? 14 : 9);
        spawnShockwave(fxX, fxY, lc.main, quality === 'perfect' ? 92 : 68);
        spawnPopup(fxX, fxY - 26, state.combo >= 5 ? `${label} x${mult}` : label, color);
        updateHud();
      }

      // Lane geometry helpers for Piano Keys mode
      function getKeysLayout() {
        const laneAreaW = Math.min(state.width - 28, 560);
        const left = (state.width - laneAreaW) * 0.5;
        const laneW = laneAreaW / 4;
        const top = 74;
        const hitY = state.height - Math.max(90, state.height * 0.17);
        const bottom = state.height - 14;
        return { left, laneW, laneAreaW, top, hitY, bottom };
      }

      function triggerPianoLane(lane) {
        if (state.screen !== 'playing' || state.playMode !== 'keys') return;
        state.laneFlash[lane] = 1;
        const layout = getKeysLayout();
        const cx = layout.left + (lane + 0.5) * layout.laneW;
        const hitWindow = state.speed === 'easy' ? 0.24 : 0.175;
        const perfectWindow = state.speed === 'easy' ? 0.115 : 0.085;
        const greatWindow = state.speed === 'easy' ? 0.18 : 0.135;

        let best = null;
        let bestDiff = Infinity;
        for (let i = 0; i < state.chart.length; i += 1) {
          const n = state.chart[i];
          if (n.state !== 'pending' || n.lane !== lane) continue;
          const d = Math.abs(n.time - state.songTime);
          if (d <= hitWindow && d < bestDiff) {
            bestDiff = d;
            best = n;
          }
        }

        if (best) {
          const q = bestDiff <= perfectWindow ? 'perfect' : bestDiff <= greatWindow ? 'great' : 'nice';
          registerHit(best, q, cx, layout.hitY);
        } else {
          // Gentle quiet tap feedback
          audio.playClick();
          spawnShockwave(cx, layout.hitY, LANE_COLORS[lane].main, 38);
        }
      }

      // Projection helper for Bounce Ball perspective track
      function projectBounce(normX, relTime) {
        const horizonY = state.height * 0.22;
        const playerY = state.height * 0.80;
        const viewAhead = state.speed === 'normal' ? 2.45 : 2.95;
        const u = Math.max(-0.25, Math.min(1.08, relTime / viewAhead));
        const depth = Math.pow(Math.max(0, 1 - u), 1.65); // 1 near player, 0 at horizon
        const scale = 0.26 + depth * 0.92;
        const y = horizonY + (playerY - horizonY) * depth;
        const halfTrackW = Math.min(state.width * 0.44, 340);
        const x = state.width * 0.5 + normX * halfTrackW * scale;
        return { x, y, scale, depth, visible: relTime >= -0.35 && relTime <= viewAhead };
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        state.width = Math.max(300, Math.floor(rect.width));
        state.height = Math.max(240, Math.floor(rect.height));
        state.dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(state.width * state.dpr);
        canvas.height = Math.floor(state.height * state.dpr);
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      }

      // Input handling
      const keysDown = new Set();

      function onPointerDown(e) {
        e.preventDefault();
        audio.unlock();
        if (state.screen !== 'playing') return;

        const rect = canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;

        if (state.playMode === 'bounce') {
          state.dragging = true;
          state.dragStartX = px;
          state.dragStartBallX = state.targetBallX;
          // Also allow quick tap toward side of lane
          const halfTrackW = Math.min(state.width * 0.42, 300);
          const tapNorm = Math.max(-0.82, Math.min(0.82, (px - state.width * 0.5) / halfTrackW));
          if (Math.abs(tapNorm - state.targetBallX) > 0.25) {
            state.targetBallX = state.targetBallX + (tapNorm - state.targetBallX) * 0.65;
            state.dragStartBallX = state.targetBallX;
          }
        } else {
          const layout = getKeysLayout();
          const relX = px - layout.left;
          const lane = Math.max(0, Math.min(3, Math.floor(relX / layout.laneW)));
          if (py >= layout.top - 20) {
            state.activePointers.set(e.pointerId, lane);
            state.lanePressed[lane] = true;
            triggerPianoLane(lane);
          }
        }
      }

      function onPointerMove(e) {
        if (state.screen !== 'playing') return;
        if (state.playMode === 'bounce' && state.dragging) {
          e.preventDefault();
          const rect = canvas.getBoundingClientRect();
          const px = e.clientX - rect.left;
          const halfTrackW = Math.min(state.width * 0.40, 290);
          const dx = (px - state.dragStartX) / Math.max(120, halfTrackW);
          state.targetBallX = Math.max(-0.82, Math.min(0.82, state.dragStartBallX + dx * 1.15));
        }
      }

      function onPointerUp(e) {
        if (state.playMode === 'bounce') {
          state.dragging = false;
        }
        if (state.activePointers.has(e.pointerId)) {
          const lane = state.activePointers.get(e.pointerId);
          state.activePointers.delete(e.pointerId);
          if (!Array.from(state.activePointers.values()).includes(lane)) {
            state.lanePressed[lane] = false;
          }
        }
      }

      function onKeyDown(e) {
        const k = e.key.toLowerCase();
        if (state.screen !== 'playing') return;
        if (state.playMode === 'bounce') {
          if (k === 'arrowleft' || k === 'a' || k === 'arrowright' || k === 'd') {
            e.preventDefault();
            keysDown.add(k);
          }
        } else if (!e.repeat) {
          const map = { d: 0, f: 1, j: 2, k: 3 };
          if (k in map) {
            e.preventDefault();
            audio.unlock();
            const lane = map[k];
            state.lanePressed[lane] = true;
            triggerPianoLane(lane);
          }
        }
      }

      function onKeyUp(e) {
        const k = e.key.toLowerCase();
        keysDown.delete(k);
        const map = { d: 0, f: 1, j: 2, k: 3 };
        if (k in map) {
          state.lanePressed[map[k]] = false;
        }
      }

      menuBtn.addEventListener('click', () => {
        audio.unlock();
        audio.playClick();
        showMenuOverlay();
      });

      canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
      canvas.addEventListener('pointermove', onPointerMove, { passive: false });
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);

      function update(dt) {
        state.visualTime += dt;
        state.bgPulse = Math.max(0, state.bgPulse - dt * 2.6);
        state.bounceGlow = Math.max(0, state.bounceGlow - dt * 3.0);

        for (let i = 0; i < 4; i += 1) {
          state.laneFlash[i] = Math.max(0, state.laneFlash[i] - dt * 3.8);
        }

        // Update particles & shockwaves & popups even on summary screen
        for (let i = state.particles.length - 1; i >= 0; i -= 1) {
          const p = state.particles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            state.particles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 320 * dt;
        }

        for (let i = state.shockwaves.length - 1; i >= 0; i -= 1) {
          const sw = state.shockwaves[i];
          sw.life += dt;
          if (sw.life >= sw.maxLife) {
            state.shockwaves.splice(i, 1);
            continue;
          }
          sw.r = 8 + (sw.maxR - 8) * (1 - Math.pow(1 - sw.life / sw.maxLife, 2));
        }

        for (let i = state.popups.length - 1; i >= 0; i -= 1) {
          const pop = state.popups[i];
          pop.life += dt;
          if (pop.life >= pop.maxLife) {
            state.popups.splice(i, 1);
            continue;
          }
          pop.y -= 52 * dt;
        }

        for (let i = 0; i < state.chart.length; i += 1) {
          const n = state.chart[i];
          if (n.ripple > 0) n.ripple = Math.max(0, n.ripple - dt * 2.4);
        }

        if (state.screen !== 'playing') return;

        state.songTime += dt;

        // Keyboard movement for Bounce Ball
        if (state.playMode === 'bounce') {
          let move = 0;
          if (keysDown.has('arrowleft') || keysDown.has('a')) move -= 1;
          if (keysDown.has('arrowright') || keysDown.has('d')) move += 1;
          if (move !== 0) {
            state.targetBallX = Math.max(-0.82, Math.min(0.82, state.targetBallX + move * 1.65 * dt));
          }

          // Smooth ball follow + gentle kids magnetic assist toward approaching platform in Easy mode
          let aimX = state.targetBallX;
          if (state.speed === 'easy' && state.nextNoteIdx < state.chart.length) {
            const nextNote = state.chart[state.nextNoteIdx];
            const dtToNext = nextNote.time - state.songTime;
            if (dtToNext > -0.05 && dtToNext < 0.25 && Math.abs(aimX - nextNote.bx) < 0.24) {
              aimX += (nextNote.bx - aimX) * 0.14;
            }
          }
          state.ballX += (aimX - state.ballX) * Math.min(1, dt * 16);

          // Parabolic hop arc between consecutive notes
          let prevTime = 0;
          let nextTime = state.chart[0] ? state.chart[0].time : 1.0;
          for (let i = 0; i < state.chart.length; i += 1) {
            const nt = state.chart[i].time;
            if (state.songTime < nt) {
              nextTime = nt;
              prevTime = i === 0 ? 0 : state.chart[i - 1].time;
              break;
            } else {
              prevTime = nt;
              nextTime = i + 1 < state.chart.length ? state.chart[i + 1].time : state.totalDuration;
            }
          }
          const span = Math.max(0.22, nextTime - prevTime);
          const frac = Math.max(0, Math.min(1, (state.songTime - prevTime) / span));
          const maxHop = Math.min(155, state.height * 0.28);
          state.bounceHeight = Math.sin(frac * Math.PI) * maxHop;

          // Check platform arrivals
          while (state.nextNoteIdx < state.chart.length && state.songTime >= state.chart[state.nextNoteIdx].time) {
            const note = state.chart[state.nextNoteIdx];
            state.nextNoteIdx += 1;
            const proj = projectBounce(note.bx, 0);
            const dist = Math.abs(state.ballX - note.bx);
            const hitTol = state.speed === 'easy' ? 0.34 : 0.26;
            const perfectTol = state.speed === 'easy' ? 0.16 : 0.11;

            if (dist <= hitTol) {
              const quality = dist <= perfectTol ? 'perfect' : 'great';
              registerHit(note, quality, proj.x, proj.y);
            } else {
              note.state = 'miss';
              state.misses += 1;
              state.combo = 0;
              spawnPopup(proj.x, proj.y - 24, 'OOPS!', '#fda4af');
              updateHud();
            }
          }
        } else {
          // Piano Keys: mark missed tiles past forgiving window
          const missAfter = state.speed === 'easy' ? 0.25 : 0.18;
          for (let i = 0; i < state.chart.length; i += 1) {
            const n = state.chart[i];
            if (n.state === 'pending' && state.songTime - n.time > missAfter) {
              n.state = 'miss';
              state.misses += 1;
              state.combo = 0;
              const layout = getKeysLayout();
              spawnPopup(layout.left + (n.lane + 0.5) * layout.laneW, layout.hitY - 12, 'MISS', '#fda4af');
              updateHud();
            }
          }
        }

        // Progress bar update
        const pct = Math.max(0, Math.min(100, (state.songTime / state.totalDuration) * 100));
        progBar.style.width = `${pct.toFixed(1)}%`;

        if (state.songTime >= state.totalDuration) {
          showSummaryOverlay();
        }
      }

      function drawBackground() {
        const w = state.width;
        const h = state.height;
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#0f0728');
        bgGrad.addColorStop(0.32, '#241054');
        bgGrad.addColorStop(0.68, '#3b1073');
        bgGrad.addColorStop(1, '#12082b');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // Ambient aurora pulse
        const pulseA = 0.18 + state.bgPulse * 0.22;
        const glow = ctx.createRadialGradient(w * 0.5, h * 0.26, 20, w * 0.5, h * 0.26, Math.max(w, h) * 0.55);
        glow.addColorStop(0, `rgba(244, 114, 182, ${pulseA})`);
        glow.addColorStop(0.45, `rgba(34, 211, 238, ${pulseA * 0.65})`);
        glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        // Twinkling stars
        for (let i = 0; i < state.stars.length; i += 1) {
          const s = state.stars[i];
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(state.visualTime * s.spd + s.tw));
          ctx.fillStyle = `rgba(255, 255, 255, ${tw.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      function drawBounceBall() {
        const w = state.width;
        const h = state.height;
        const horizonY = h * 0.22;
        const playerY = h * 0.80;
        const halfTop = Math.min(w * 0.12, 88);
        const halfBot = Math.min(w * 0.52, 410);

        // Perspective neon lane floor
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - halfTop, horizonY);
        ctx.lineTo(w * 0.5 + halfTop, horizonY);
        ctx.lineTo(w * 0.5 + halfBot, h);
        ctx.lineTo(w * 0.5 - halfBot, h);
        ctx.closePath();
        const laneGrad = ctx.createLinearGradient(0, horizonY, 0, h);
        laneGrad.addColorStop(0, 'rgba(56, 189, 248, 0.12)');
        laneGrad.addColorStop(0.5, 'rgba(30, 27, 75, 0.68)');
        laneGrad.addColorStop(1, 'rgba(15, 23, 42, 0.88)');
        ctx.fillStyle = laneGrad;
        ctx.fill();

        // Neon side borders
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.72)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - halfTop, horizonY);
        ctx.lineTo(w * 0.5 - halfBot, h);
        ctx.moveTo(w * 0.5 + halfTop, horizonY);
        ctx.lineTo(w * 0.5 + halfBot, h);
        ctx.stroke();

        // Scrolling horizon grid lines
        const gridCount = 8;
        const scrollPhase = (state.visualTime * (state.speed === 'normal' ? 1.8 : 1.25)) % 1;
        ctx.lineWidth = 1.5;
        for (let i = 0; i < gridCount; i += 1) {
          const u = (i + (1 - scrollPhase)) / gridCount;
          const d = Math.pow(u, 1.8);
          const gy = horizonY + (h - horizonY) * d;
          const gh = halfTop + (halfBot - halfTop) * d;
          ctx.strokeStyle = `rgba(125, 211, 252, ${(0.08 + d * 0.24).toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(w * 0.5 - gh, gy);
          ctx.lineTo(w * 0.5 + gh, gy);
          ctx.stroke();
        }

        // Equalizer bars on the horizon
        const barCount = 16;
        const barSpan = halfTop * 2.2;
        for (let i = 0; i < barCount; i += 1) {
          const wave = 0.25 + 0.75 * Math.abs(Math.sin(state.visualTime * 4.5 + i * 0.55));
          const bh = (10 + wave * 34) * (1 + state.bgPulse * 0.7);
          const bx = w * 0.5 - barSpan * 0.5 + (i / (barCount - 1)) * barSpan;
          ctx.fillStyle = LANE_COLORS[i % 4].glow;
          ctx.fillRect(bx - 3, horizonY - bh, 6, bh);
        }

        // Draw platforms back-to-front
        const visibleNotes = [];
        for (let i = 0; i < state.chart.length; i += 1) {
          const n = state.chart[i];
          const rel = n.time - state.songTime;
          const p = projectBounce(n.bx, rel);
          if (p.visible) visibleNotes.push({ n, p, rel });
        }
        visibleNotes.sort((a, b) => b.rel - a.rel);

        for (let i = 0; i < visibleNotes.length; i += 1) {
          const { n, p } = visibleNotes[i];
          const lc = LANE_COLORS[n.lane];
          const pw = Math.max(24, 92 * p.scale);
          const ph = Math.max(10, 26 * p.scale);

          // Expanding ripple ring on hit
          if (n.ripple > 0) {
            const rr = 1 + (1 - n.ripple) * 0.85;
            ctx.save();
            ctx.globalAlpha = n.ripple * 0.8;
            ctx.strokeStyle = lc.light;
            ctx.lineWidth = Math.max(2, 4 * p.scale);
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, pw * 0.6 * rr, ph * 0.7 * rr, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Platform body glow
          ctx.save();
          if (n.state === 'miss') ctx.globalAlpha = 0.45;
          const padColor = n.state === 'hit' ? '#fef08a' : lc.main;
          // Underside thickness
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y + 6 * p.scale, pw * 0.52, ph * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();

          // Neon surface
          const pGrad = ctx.createRadialGradient(p.x, p.y - ph * 0.1, pw * 0.05, p.x, p.y, pw * 0.55);
          pGrad.addColorStop(0, '#ffffff');
          pGrad.addColorStop(0.42, padColor);
          pGrad.addColorStop(1, 'rgba(15, 23, 42, 0.9)');
          ctx.fillStyle = pGrad;
          ctx.strokeStyle = n.state === 'hit' ? '#ffffff' : lc.light;
          ctx.lineWidth = Math.max(1.5, 3 * p.scale);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, pw * 0.5, ph * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Inner ring highlight
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = Math.max(1, 1.5 * p.scale);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, pw * 0.3, ph * 0.3, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Player shadow + glowing glossy orb
        const ballProj = projectBounce(state.ballX, 0);
        const ballR = Math.max(18, Math.min(28, w * 0.042));
        const shadowScale = Math.max(0.4, 1 - state.bounceHeight / 200);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.beginPath();
        ctx.ellipse(ballProj.x, playerY, ballR * 1.15 * shadowScale, ballR * 0.42 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();

        const orbY = playerY - state.bounceHeight - ballR * 0.85;
        // Orb outer halo
        const halo = ctx.createRadialGradient(ballProj.x, orbY, ballR * 0.3, ballProj.x, orbY, ballR * (1.85 + state.bounceGlow * 0.5));
        halo.addColorStop(0, `rgba(254, 240, 138, ${0.45 + state.bounceGlow * 0.35})`);
        halo.addColorStop(0.5, 'rgba(244, 114, 182, 0.25)');
        halo.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(ballProj.x, orbY, ballR * (1.85 + state.bounceGlow * 0.5), 0, Math.PI * 2);
        ctx.fill();

        // Glossy orb core
        const orbGrad = ctx.createRadialGradient(ballProj.x - ballR * 0.32, orbY - ballR * 0.32, ballR * 0.12, ballProj.x, orbY, ballR);
        orbGrad.addColorStop(0, '#ffffff');
        orbGrad.addColorStop(0.35, '#fef08a');
        orbGrad.addColorStop(0.72, '#ec4899');
        orbGrad.addColorStop(1, '#7e22ce');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(ballProj.x, orbY, ballR, 0, Math.PI * 2);
        ctx.fill();

        // Cute specular glint
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.ellipse(ballProj.x - ballR * 0.32, orbY - ballR * 0.35, ballR * 0.24, ballR * 0.14, -0.5, 0, Math.PI * 2);
        ctx.fill();

        // Helpful drag hint at bottom for first 3 seconds
        if (state.screen === 'playing' && state.songTime < 3.2) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - Math.max(0, state.songTime - 2.2));
          ctx.font = '800 15px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fef08a';
          ctx.fillText('← Drag or press ← / → →', w * 0.5, h - 18);
          ctx.restore();
        }
        ctx.restore();
      }

      function drawPianoKeys() {
        const layout = getKeysLayout();
        const { left, laneW, laneAreaW, top, hitY, bottom } = layout;
        const travelTime = state.speed === 'normal' ? 1.65 : 2.15;
        const pxPerSec = (hitY - top) / travelTime;

        // Track background
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(left - 4, top, laneAreaW + 8, bottom - top, 20);
        ctx.fill();
        ctx.stroke();

        // Lanes
        for (let i = 0; i < 4; i += 1) {
          const lx = left + i * laneW;
          const lc = LANE_COLORS[i];

          // Subtle flash beam on press/hit
          const flash = Math.max(state.laneFlash[i], state.lanePressed[i] ? 0.45 : 0);
          if (flash > 0) {
            const bg = ctx.createLinearGradient(0, top, 0, hitY);
            bg.addColorStop(0, 'rgba(255,255,255,0)');
            bg.addColorStop(1, lc.glow);
            ctx.save();
            ctx.globalAlpha = flash * 0.65;
            ctx.fillStyle = bg;
            ctx.fillRect(lx, top, laneW, hitY - top);
            ctx.restore();
          }

          if (i > 0) {
            ctx.strokeStyle = 'rgba(255,255,255,0.14)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(lx, top);
            ctx.lineTo(lx, bottom);
            ctx.stroke();
          }
        }

        // Hit line glow
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(left, hitY);
        ctx.lineTo(left + laneAreaW, hitY);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Clip falling tiles inside track
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(left, top, laneAreaW, bottom - top, 18);
        ctx.clip();

        const tileH = Math.max(46, Math.min(72, laneW * 0.62));
        for (let i = 0; i < state.chart.length; i += 1) {
          const n = state.chart[i];
          if (n.state === 'hit') continue;
          const dtToHit = n.time - state.songTime;
          const y = hitY - dtToHit * pxPerSec;
          if (y < top - tileH || y > bottom + tileH) continue;

          const lc = LANE_COLORS[n.lane];
          const lx = left + n.lane * laneW + 7;
          const tw = laneW - 14;

          ctx.save();
          if (n.state === 'miss') ctx.globalAlpha = 0.36;

          const tg = ctx.createLinearGradient(lx, y - tileH * 0.5, lx, y + tileH * 0.5);
          tg.addColorStop(0, lc.light);
          tg.addColorStop(0.35, lc.main);
          tg.addColorStop(1, '#1e1b4b');
          ctx.fillStyle = tg;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(lx, y - tileH * 0.5, tw, tileH, 14);
          ctx.fill();
          ctx.stroke();

          // Gloss top shine
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.roundRect(lx + 6, y - tileH * 0.42, tw - 12, tileH * 0.25, 8);
          ctx.fill();

          // Note symbol
          ctx.fillStyle = '#1e1b4b';
          ctx.font = `900 ${Math.round(tileH * 0.42)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('♪', lx + tw * 0.5, y + 4);
          ctx.restore();
        }
        ctx.restore();

        // Bottom tappable glowing piano key pads
        const keyH = bottom - hitY - 4;
        for (let i = 0; i < 4; i += 1) {
          const lc = LANE_COLORS[i];
          const kx = left + i * laneW + 6;
          const kw = laneW - 12;
          const pressed = state.lanePressed[i] || state.laneFlash[i] > 0.35;
          const ky = hitY + 4 + (pressed ? 4 : 0);

          ctx.fillStyle = pressed ? lc.light : lc.main;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(kx, ky, kw, Math.max(36, keyH - (pressed ? 4 : 0)), 14);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.font = '900 18px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(lc.key, kx + kw * 0.5, ky + Math.max(18, keyH * 0.48));
        }
        ctx.restore();
      }

      function drawEffects() {
        // Shockwaves
        for (let i = 0; i < state.shockwaves.length; i += 1) {
          const sw = state.shockwaves[i];
          const a = 1 - sw.life / sw.maxLife;
          ctx.save();
          ctx.globalAlpha = a * 0.85;
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = 4 * a + 1;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Particles
        for (let i = 0; i < state.particles.length; i += 1) {
          const p = state.particles[i];
          const a = 1 - p.life / p.maxLife;
          ctx.save();
          ctx.globalAlpha = a;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * a + 1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Floating judgment popups
        for (let i = 0; i < state.popups.length; i += 1) {
          const pop = state.popups[i];
          const t = pop.life / pop.maxLife;
          const a = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
          const scale = t < 0.15 ? 0.7 + (t / 0.15) * 0.45 : 1.0;
          ctx.save();
          ctx.translate(pop.x, pop.y);
          ctx.scale(scale, scale);
          ctx.globalAlpha = Math.max(0, a);
          ctx.font = '900 22px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#0f172a';
          ctx.strokeText(pop.text, 0, 0);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, 0, 0);
          ctx.restore();
        }
      }

      function render() {
        drawBackground();
        if (state.playMode === 'bounce') {
          drawBounceBall();
        } else {
          drawPianoKeys();
        }
        drawEffects();
      }

      function loop(ts) {
        if (state.destroyed) return;
        const dt = state.lastTs ? Math.min(0.05, Math.max(0.001, (ts - state.lastTs) / 1000)) : 0.016;
        state.lastTs = ts;
        update(dt);
        render();
        state.rafId = window.requestAnimationFrame(loop);
      }

      resize();
      showMenuOverlay();
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          if (state.rafId) window.cancelAnimationFrame(state.rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('pointercancel', onPointerUp);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          container.innerHTML = '';
        }
      };
    }
  };
})();
