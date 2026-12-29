(function () {
  'use strict';

  window.Games = window.Games || {};

  const MAX_PARTICLES = 60;
  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const PRAISE = ['AWESOME! 🌟', 'SUPER! 🎉', 'YAY! 🚀', 'BRILLIANT! ✨', 'WOO-HOO! 🌈'];

  const WORDS = [
    { word: 'DOG', emoji: '🐶' },
    { word: 'CAT', emoji: '🐱' },
    { word: 'FROG', emoji: '🐸' },
    { word: 'STAR', emoji: '⭐' },
    { word: 'APPLE', emoji: '🍎' },
    { word: 'CAR', emoji: '🚗' },
    { word: 'DUCK', emoji: '🦆' },
    { word: 'MOON', emoji: '🌙' },
    { word: 'SUN', emoji: '☀️' },
    { word: 'BEE', emoji: '🐝' },
    { word: 'FISH', emoji: '🐟' },
    { word: 'BEAR', emoji: '🐻' },
    { word: 'LION', emoji: '🦁' },
    { word: 'CAKE', emoji: '🎂' },
    { word: 'BOAT', emoji: '⛵' },
    { word: 'TREE', emoji: '🌳' },
    { word: 'BIRD', emoji: '🐦' },
    { word: 'BOOK', emoji: '📚' },
    { word: 'HAT', emoji: '🎩' },
    { word: 'BALL', emoji: '⚽' },
    { word: 'MILK', emoji: '🥛' },
    { word: 'RAIN', emoji: '🌧️' },
    { word: 'SHIP', emoji: '🚢' },
    { word: 'LEAF', emoji: '🍃' },
    { word: 'KITE', emoji: '🪁' },
    { word: 'BUS', emoji: '🚌' },
    { word: 'PIG', emoji: '🐷' },
    { word: 'OWL', emoji: '🦉' },
    { word: 'FOX', emoji: '🦊' },
    { word: 'ANT', emoji: '🐜' },
    { word: 'BED', emoji: '🛏️' },
    { word: 'CUP', emoji: '🥤' }
  ];

  const MEMORY_ITEMS = [
    { id: 'unicorn', emoji: '🦄', label: 'Unicorn' },
    { id: 'rocket', emoji: '🚀', label: 'Rocket' },
    { id: 'frog', emoji: '🐸', label: 'Frog' },
    { id: 'pizza', emoji: '🍕', label: 'Pizza' },
    { id: 'rainbow', emoji: '🌈', label: 'Rainbow' },
    { id: 'dolphin', emoji: '🐬', label: 'Dolphin' },
    { id: 'dino', emoji: '🦕', label: 'Dino' },
    { id: 'cupcake', emoji: '🧁', label: 'Cupcake' },
    { id: 'butterfly', emoji: '🦋', label: 'Butterfly' },
    { id: 'crown', emoji: '👑', label: 'Crown' }
  ];

  const BUBBLE_COLORS = [
    'linear-gradient(145deg, #38bdf8, #0284c7)',
    'linear-gradient(145deg, #f472b6, #db2777)',
    'linear-gradient(145deg, #4ade80, #16a34a)',
    'linear-gradient(145deg, #facc15, #ea580c)'
  ];

  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function pickPraise() {
    return PRAISE[Math.floor(Math.random() * PRAISE.length)];
  }

  window.Games.brainBoost = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = (storage && storage.getSection('brainBoost')) || { stars: 0, streak: 0 };

      const state = {
        mode: 'menu', // 'menu' | 'math' | 'word' | 'memory'
        difficulty: 'easy', // 'easy' | 'challenge'
        memDiff: 'easy', // 'easy' (3x2) | 'standard' (4x3)
        stars: saved.stars || 0,
        bestStreak: saved.streak || 0,
        curStreak: 0,
        width: 800,
        height: 500,
        dpr: 1,
        time: 0,
        destroyed: false,
        rafId: 0,
        lastTs: 0,
        rocketY: 0,
        rocketLaunching: false,
        rocketTimer: 0,
        locked: false,
        pendingTimers: []
      };

      const particles = [];
      const bgDots = [];
      for (let i = 0; i < 24; i += 1) {
        bgDots.push({
          rx: Math.random(),
          ry: Math.random(),
          r: 3 + Math.random() * 6,
          speed: 0.015 + Math.random() * 0.03,
          phase: Math.random() * Math.PI * 2,
          color: ['#fde047', '#f472b6', '#38bdf8', '#4ade80', '#c084fc'][i % 5]
        });
      }

      container.innerHTML = '';
      const styleTag = document.createElement('style');
      styleTag.textContent = `
        .bb-panel {
          position: absolute;
          inset: 58px 12px 12px 12px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-start;
          gap: 12px;
          z-index: 4;
          overflow-y: auto;
          padding-bottom: 12px;
        }
        .bb-banner {
          font-size: clamp(1.3rem, 3.2vw, 2.2rem);
          font-weight: 900;
          color: #ffffff;
          text-align: center;
          background: rgba(15, 23, 42, 0.72);
          border: 3px solid rgba(254, 240, 138, 0.85);
          border-radius: 22px;
          padding: 10px 24px;
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.3);
        }
        .bb-feedback {
          min-height: 28px;
          font-size: 1.15rem;
          font-weight: 900;
          color: #fde047;
          text-shadow: 0 2px 6px rgba(0,0,0,0.45);
          text-align: center;
        }
        .bb-bubbles {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 14px;
          max-width: 520px;
          margin-top: 4px;
        }
        .bb-bubble {
          min-width: 84px;
          min-height: 84px;
          padding: 10px 18px;
          border-radius: 50%;
          border: 4px solid rgba(255, 255, 255, 0.9);
          color: #ffffff;
          font-family: inherit;
          font-size: 1.9rem;
          font-weight: 900;
          cursor: pointer;
          box-shadow: inset -6px -8px 16px rgba(0,0,0,0.2), inset 5px 5px 14px rgba(255,255,255,0.45), 0 10px 20px rgba(0,0,0,0.28);
          transition: transform 0.14s ease, opacity 0.2s ease;
          animation: bbFloat 2.8s ease-in-out infinite alternate;
        }
        .bb-bubble:nth-child(2) { animation-delay: 0.4s; }
        .bb-bubble:nth-child(3) { animation-delay: 0.8s; }
        .bb-bubble:nth-child(4) { animation-delay: 1.2s; }
        .bb-bubble:active { transform: scale(0.92); }
        .bb-bubble.dim { opacity: 0.42; }
        .bb-bubble.correct { transform: scale(1.18); border-color: #fef08a; }
        .bb-wobble { animation: bbWobble 0.42s ease !important; }
        @keyframes bbFloat {
          from { transform: translateY(0px); }
          to { transform: translateY(-7px); }
        }
        @keyframes bbWobble {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px) rotate(-5deg); }
          45% { transform: translateX(8px) rotate(5deg); }
          70% { transform: translateX(-5px) rotate(-3deg); }
        }
        .bb-word-hero {
          font-size: clamp(3.4rem, 10vw, 5.2rem);
          line-height: 1.08;
          filter: drop-shadow(0 6px 12px rgba(0,0,0,0.35));
        }
        .bb-letter-slots {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .bb-slot {
          width: 58px;
          height: 66px;
          border-radius: 16px;
          border: 3.5px solid rgba(255, 255, 255, 0.7);
          background: rgba(15, 23, 42, 0.75);
          color: #ffffff;
          font-size: 2rem;
          font-weight: 900;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .bb-slot.missing {
          border-color: #fde047;
          background: rgba(250, 204, 21, 0.22);
          color: #fde047;
        }
        .bb-slot.filled {
          border-color: #4ade80;
          background: rgba(34, 197, 94, 0.35);
          color: #ffffff;
        }
        .bb-mem-grid {
          display: grid;
          gap: 12px;
          justify-content: center;
          margin-top: 4px;
          width: 100%;
          max-width: 560px;
        }
        .bb-mem-grid.cols-3 { grid-template-columns: repeat(3, minmax(84px, 128px)); }
        .bb-mem-grid.cols-4 { grid-template-columns: repeat(4, minmax(74px, 118px)); }
        .bb-card {
          aspect-ratio: 4 / 5;
          perspective: 700px;
          background: transparent;
          border: none;
          padding: 0;
          cursor: pointer;
        }
        .bb-card-inner {
          position: relative;
          width: 100%;
          height: 100%;
          transform-style: preserve-3d;
          transition: transform 0.36s cubic-bezier(0.3, 1.35, 0.5, 1);
        }
        .bb-card.flipped .bb-card-inner,
        .bb-card.matched .bb-card-inner {
          transform: rotateY(180deg);
        }
        .bb-card-face {
          position: absolute;
          inset: 0;
          backface-visibility: hidden;
          border-radius: 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          box-shadow: 0 8px 18px rgba(0,0,0,0.28);
        }
        .bb-card-back {
          background: linear-gradient(145deg, #6366f1, #ec4899);
          border: 3px solid #fef08a;
          font-size: 2rem;
          color: #fef08a;
        }
        .bb-card-front {
          background: linear-gradient(160deg, #ffffff, #f1f5f9);
          border: 3px solid #38bdf8;
          transform: rotateY(180deg);
          color: #1e293b;
        }
        .bb-card.matched .bb-card-front {
          border-color: #4ade80;
          background: linear-gradient(160deg, #dcfce7, #ffffff);
        }
        .bb-card-emoji { font-size: clamp(2rem, 5vw, 2.8rem); line-height: 1.05; }
        .bb-card-label { font-size: 0.78rem; font-weight: 800; color: #334155; }
        @media (max-width: 580px) {
          .bb-bubble { min-width: 72px; min-height: 72px; font-size: 1.55rem; }
          .bb-slot { width: 48px; height: 56px; font-size: 1.65rem; }
          .bb-mem-grid { gap: 8px; }
        }
      `;
      container.appendChild(styleTag);

      const stage = document.createElement('div');
      stage.className = 'game-stage';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Brain Boost celebratory backdrop');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-gold" id="bb-stars">⭐ ${state.stars}</div>
          <div class="hud-pill hud-pink" id="bb-streak">🔥 ${state.curStreak}</div>
        </div>
        <div class="hud-pills">
          <button type="button" class="hud-action-btn hidden" id="bb-modes-btn">🎯 Modes</button>
        </div>
      `;
      stage.appendChild(hud);

      const panel = document.createElement('div');
      panel.className = 'bb-panel hidden';
      stage.appendChild(panel);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const ctx = canvas.getContext('2d');
      const starsEl = hud.querySelector('#bb-stars');
      const streakEl = hud.querySelector('#bb-streak');
      const modesBtn = hud.querySelector('#bb-modes-btn');

      function later(fn, ms) {
        const id = window.setTimeout(() => {
          const i = state.pendingTimers.indexOf(id);
          if (i >= 0) state.pendingTimers.splice(i, 1);
          if (!state.destroyed) fn();
        }, ms);
        state.pendingTimers.push(id);
      }

      function clearPending() {
        while (state.pendingTimers.length > 0) {
          window.clearTimeout(state.pendingTimers.pop());
        }
      }

      function awardStars(count) {
        state.stars += count;
        state.curStreak += 1;
        if (state.curStreak > state.bestStreak) {
          state.bestStreak = state.curStreak;
        }
        if (storage) {
          storage.updateSection('brainBoost', {
            stars: state.stars,
            streak: state.bestStreak
          });
          if (typeof onStatsChange === 'function') onStatsChange();
        }
        updateHud();
      }

      function softMiss() {
        state.curStreak = 0;
        updateHud();
      }

      function updateHud() {
        starsEl.textContent = `⭐ ${state.stars}`;
        streakEl.textContent = `🔥 ${state.curStreak}`;
      }

      function burstConfetti(cx, cy, count) {
        const colors = ['#fde047', '#f472b6', '#38bdf8', '#4ade80', '#c084fc', '#fb923c', '#ffffff'];
        for (let i = 0; i < count; i += 1) {
          if (particles.length >= MAX_PARTICLES) particles.shift();
          const ang = Math.random() * Math.PI * 2;
          const spd = 90 + Math.random() * 250;
          particles.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 90,
            color: colors[i % colors.length],
            size: 5 + Math.random() * 7,
            life: 0.7 + Math.random() * 0.6,
            maxLife: 1.3
          });
        }
      }

      function showMenu() {
        clearPending();
        state.mode = 'menu';
        state.rocketLaunching = false;
        state.locked = false;
        panel.classList.add('hidden');
        modesBtn.classList.add('hidden');
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card wide">
            <div class="overlay-emoji">🚀🔤🃏</div>
            <h2 class="overlay-title">Brain Boost</h2>
            <p class="overlay-sub">Pick a joyful mini-game to earn glowing stars &amp; launch streaks!</p>
            <div class="overlay-stats">
              <span>⭐ Total Stars: ${state.stars}</span>
              <span>🔥 Best Streak: ${state.bestStreak}</span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" id="bb-go-math">🚀 Math Rockets</button>
              <button type="button" class="big-play-btn" id="bb-go-word" style="background:linear-gradient(135deg,#f472b6,#a855f7);color:#fff;box-shadow:0 5px 0 #7e22ce;">🔤 Word Pop</button>
              <button type="button" class="big-play-btn" id="bb-go-mem" style="background:linear-gradient(135deg,#4ade80,#06b6d4);color:#0f172a;box-shadow:0 5px 0 #0e7490;">🃏 Memory Match</button>
            </div>
          </div>
        `;
        overlay.querySelector('#bb-go-math').addEventListener('click', () => {
          if (audio) { audio.unlock(); audio.playClick(); }
          startMathMode();
        });
        overlay.querySelector('#bb-go-word').addEventListener('click', () => {
          if (audio) { audio.unlock(); audio.playClick(); }
          startWordMode();
        });
        overlay.querySelector('#bb-go-mem').addEventListener('click', () => {
          if (audio) { audio.unlock(); audio.playClick(); }
          startMemoryMode();
        });
      }

      // ===================== MATH ROCKETS =====================
      function makeMathQuestion() {
        let a = 1;
        let b = 1;
        let op = '+';
        let ans = 2;

        if (state.difficulty === 'easy') {
          op = Math.random() < 0.65 ? '+' : '-';
          if (op === '+') {
            a = randInt(1, 9);
            b = randInt(1, 10 - a);
            ans = a + b;
          } else {
            a = randInt(2, 10);
            b = randInt(1, a - 1);
            ans = a - b;
          }
        } else {
          const r = Math.random();
          if (r < 0.32) {
            op = '×';
            a = Math.random() < 0.5 ? 2 : 5;
            b = randInt(1, 6);
            ans = a * b;
          } else if (r < 0.68) {
            op = '+';
            a = randInt(4, 15);
            b = randInt(2, Math.min(10, 20 - a));
            ans = a + b;
          } else {
            op = '-';
            a = randInt(8, 20);
            b = randInt(2, Math.min(10, a - 1));
            ans = a - b;
          }
        }

        const choices = new Set([ans]);
        let guard = 0;
        while (choices.size < 4 && guard < 40) {
          guard += 1;
          const off = randInt(-4, 4);
          const cand = ans + off;
          if (cand >= 0 && cand !== ans) choices.add(cand);
        }
        return { text: `${a} ${op} ${b} = ?`, ans, choices: shuffle(Array.from(choices)) };
      }

      function startMathMode() {
        clearPending();
        state.mode = 'math';
        state.rocketLaunching = false;
        state.rocketY = 0;
        state.locked = false;
        overlay.classList.add('hidden');
        panel.classList.remove('hidden');
        modesBtn.classList.remove('hidden');
        renderMathQuestion();
      }

      function renderMathQuestion() {
        state.rocketLaunching = false;
        state.rocketY = 0;
        state.locked = false;
        const q = makeMathQuestion();

        panel.innerHTML = `
          <div class="mode-pills">
            <button type="button" class="mode-pill ${state.difficulty === 'easy' ? 'active' : ''}" data-md="easy">Easy (1–10)</button>
            <button type="button" class="mode-pill ${state.difficulty === 'challenge' ? 'active' : ''}" data-md="challenge">Challenge (×2 / ×5)</button>
          </div>
          <div class="bb-banner">🚀 ${q.text}</div>
          <div class="bb-feedback" id="bb-fb">Tap the right fuel bubble to launch!</div>
          <div class="bb-bubbles" id="bb-math-choices"></div>
        `;

        panel.querySelectorAll('[data-md]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.difficulty = btn.getAttribute('data-md');
            if (audio) audio.playClick();
            renderMathQuestion();
          });
        });

        const fb = panel.querySelector('#bb-fb');
        const box = panel.querySelector('#bb-math-choices');
        q.choices.forEach((val, idx) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'bb-bubble';
          b.style.background = BUBBLE_COLORS[idx % BUBBLE_COLORS.length];
          b.textContent = String(val);
          b.addEventListener('click', () => {
            if (state.locked) return;
            if (val === q.ans) {
              state.locked = true;
              b.classList.add('correct');
              fb.textContent = `BLAST OFF! ${pickPraise()}`;
              state.rocketLaunching = true;
              state.rocketTimer = 0;
              awardStars(1);
              burstConfetti(state.width * 0.5, state.height * 0.65, 22);
              if (audio) audio.playWin();
              later(renderMathQuestion, 1450);
            } else {
              b.classList.add('bb-wobble', 'dim');
              fb.textContent = 'Almost! Try another bubble! 😊';
              softMiss();
              if (audio) audio.playBubble();
              later(() => b.classList.remove('bb-wobble'), 450);
            }
          });
          box.appendChild(b);
        });
      }

      // ===================== WORD POP =====================
      let lastWordIdx = -1;
      function startWordMode() {
        clearPending();
        state.mode = 'word';
        state.rocketLaunching = false;
        state.locked = false;
        overlay.classList.add('hidden');
        panel.classList.remove('hidden');
        modesBtn.classList.remove('hidden');
        renderWordRound();
      }

      function renderWordRound() {
        state.locked = false;
        let wi = Math.floor(Math.random() * WORDS.length);
        if (wi === lastWordIdx) wi = (wi + 1) % WORDS.length;
        lastWordIdx = wi;
        const entry = WORDS[wi];
        const word = entry.word;
        const numMissing = state.difficulty === 'challenge' && word.length >= 4 ? 2 : 1;

        const indices = shuffle(Array.from({ length: word.length }, (_, i) => i))
          .slice(0, numMissing)
          .sort((a, b) => a - b);
        const filled = {};
        let step = 0;

        panel.innerHTML = `
          <div class="mode-pills">
            <button type="button" class="mode-pill ${state.difficulty === 'easy' ? 'active' : ''}" data-wd="easy">Easy (1 Letter)</button>
            <button type="button" class="mode-pill ${state.difficulty === 'challenge' ? 'active' : ''}" data-wd="challenge">Challenge (2 Letters)</button>
          </div>
          <div class="bb-word-hero">${entry.emoji}</div>
          <div class="bb-letter-slots" id="bb-slots"></div>
          <div class="bb-feedback" id="bb-wfb">Pick the missing letter!</div>
          <div class="bb-bubbles" id="bb-letter-choices"></div>
        `;

        panel.querySelectorAll('[data-wd]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.difficulty = btn.getAttribute('data-wd');
            if (audio) audio.playClick();
            renderWordRound();
          });
        });

        const slotsEl = panel.querySelector('#bb-slots');
        const fb = panel.querySelector('#bb-wfb');
        const choicesEl = panel.querySelector('#bb-letter-choices');

        function renderSlots() {
          slotsEl.innerHTML = '';
          for (let i = 0; i < word.length; i += 1) {
            const d = document.createElement('div');
            const isMiss = indices.includes(i);
            if (!isMiss) {
              d.className = 'bb-slot';
              d.textContent = word[i];
            } else if (filled[i]) {
              d.className = 'bb-slot filled';
              d.textContent = word[i];
            } else {
              d.className = 'bb-slot missing';
              d.textContent = i === indices[step] ? '?' : '_';
            }
            slotsEl.appendChild(d);
          }
        }

        function renderChoices() {
          const targetIdx = indices[step];
          const targetChar = word[targetIdx];
          const set = new Set([targetChar]);
          while (set.size < 4) {
            const ch = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
            set.add(ch);
          }
          const opts = shuffle(Array.from(set));
          choicesEl.innerHTML = '';
          opts.forEach((ch, idx) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'bb-bubble';
            b.style.background = BUBBLE_COLORS[idx % BUBBLE_COLORS.length];
            b.textContent = ch;
            b.addEventListener('click', () => {
              if (state.locked) return;
              if (ch === targetChar) {
                filled[targetIdx] = true;
                step += 1;
                b.classList.add('correct');
                if (step >= indices.length) {
                  state.locked = true;
                  renderSlots();
                  const spelled = word.split('').join('-');
                  fb.textContent = `${spelled}! ${pickPraise()}`;
                  awardStars(1);
                  burstConfetti(state.width * 0.5, state.height * 0.48, 22);
                  if (audio) audio.playWin();
                  later(renderWordRound, 1400);
                } else {
                  renderSlots();
                  fb.textContent = 'Great! One more letter! ✨';
                  if (audio) audio.playNote(72, 'marimba', 0.25);
                  later(renderChoices, 260);
                }
              } else {
                b.classList.add('bb-wobble', 'dim');
                fb.textContent = 'Try a different letter! 💛';
                softMiss();
                if (audio) audio.playBubble();
                later(() => b.classList.remove('bb-wobble'), 450);
              }
            });
            choicesEl.appendChild(b);
          });
        }

        renderSlots();
        renderChoices();
      }

      // ===================== MEMORY MATCH =====================
      function startMemoryMode() {
        clearPending();
        state.mode = 'memory';
        state.rocketLaunching = false;
        state.locked = false;
        overlay.classList.add('hidden');
        panel.classList.remove('hidden');
        modesBtn.classList.remove('hidden');
        renderMemoryBoard();
      }

      function renderMemoryBoard() {
        const pairCount = state.memDiff === 'easy' ? 3 : 6;
        const picked = shuffle(MEMORY_ITEMS).slice(0, pairCount);
        const deck = shuffle(
          picked.concat(picked).map((item, idx) => ({
            uid: idx,
            id: item.id,
            emoji: item.emoji,
            label: item.label
          }))
        );

        let flipped = [];
        let matchedCount = 0;
        let moves = 0;
        let busy = false;

        panel.innerHTML = `
          <div class="mode-pills">
            <button type="button" class="mode-pill ${state.memDiff === 'easy' ? 'active' : ''}" data-mm="easy">Easy (3×2)</button>
            <button type="button" class="mode-pill ${state.memDiff === 'standard' ? 'active' : ''}" data-mm="standard">Standard (4×3)</button>
          </div>
          <div class="bb-feedback" id="bb-mfb">Moves: 0 • Pairs: 0/${pairCount}</div>
          <div class="bb-mem-grid ${pairCount === 3 ? 'cols-3' : 'cols-4'}" id="bb-grid"></div>
        `;

        panel.querySelectorAll('[data-mm]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.memDiff = btn.getAttribute('data-mm');
            if (audio) audio.playClick();
            renderMemoryBoard();
          });
        });

        const fb = panel.querySelector('#bb-mfb');
        const gridEl = panel.querySelector('#bb-grid');

        deck.forEach((card) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'bb-card';
          btn.setAttribute('aria-label', 'Flip card');
          btn.innerHTML = `
            <div class="bb-card-inner">
              <div class="bb-card-face bb-card-back">⭐</div>
              <div class="bb-card-face bb-card-front">
                <div class="bb-card-emoji">${card.emoji}</div>
                <div class="bb-card-label">${card.label}</div>
              </div>
            </div>
          `;
          btn.addEventListener('click', () => {
            if (busy || btn.classList.contains('flipped') || btn.classList.contains('matched')) return;
            btn.classList.add('flipped');
            if (audio) audio.playBubble();
            flipped.push({ card, btn });
            if (flipped.length === 2) {
              moves += 1;
              busy = true;
              const [a, b] = flipped;
              if (a.card.id === b.card.id) {
                matchedCount += 1;
                later(() => {
                  a.btn.classList.add('matched');
                  b.btn.classList.add('matched');
                  burstConfetti(state.width * 0.5, state.height * 0.45, 14);
                  if (audio) audio.playSparkle();
                  flipped = [];
                  busy = false;
                  fb.textContent = `Moves: ${moves} • Pairs: ${matchedCount}/${pairCount}`;
                  if (matchedCount >= pairCount) {
                    const reward = pairCount === 3 ? 2 : 3;
                    awardStars(reward);
                    burstConfetti(state.width * 0.35, state.height * 0.4, 18);
                    burstConfetti(state.width * 0.65, state.height * 0.4, 18);
                    if (audio) audio.playWin();
                    fb.innerHTML = `🌈 ALL MATCHED in ${moves} moves! (+${reward} ⭐) `;
                    const again = document.createElement('button');
                    again.type = 'button';
                    again.className = 'mode-pill active';
                    again.textContent = '↻ Play Again';
                    again.addEventListener('click', () => {
                      if (audio) audio.playClick();
                      renderMemoryBoard();
                    });
                    fb.appendChild(again);
                  }
                }, 360);
              } else {
                fb.textContent = `Moves: ${moves} • Pairs: ${matchedCount}/${pairCount}`;
                later(() => {
                  a.btn.classList.remove('flipped');
                  b.btn.classList.remove('flipped');
                  flipped = [];
                  busy = false;
                }, 760);
              }
            }
          });
          gridEl.appendChild(btn);
        });
      }

      // ===================== CANVAS ANIMATION =====================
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
      }

      function drawRocket() {
        const cx = state.width * 0.5;
        const baseY = state.height - 62 - state.rocketY;
        ctx.save();
        ctx.translate(cx, baseY);
        const wob = state.rocketLaunching ? Math.sin(state.time * 40) * 3 : Math.sin(state.time * 2.5) * 1.5;
        ctx.translate(wob, 0);

        // Launchpad glow
        if (!state.rocketLaunching) {
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.beginPath();
          ctx.ellipse(0, 44, 58, 12, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Rocket flame
        const fl = state.rocketLaunching ? 48 + Math.sin(state.time * 45) * 14 : 16 + Math.sin(state.time * 18) * 5;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(-14, 30);
        ctx.lineTo(0, 32 + fl);
        ctx.lineTo(14, 30);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(-8, 30);
        ctx.lineTo(0, 30 + fl * 0.65);
        ctx.lineTo(8, 30);
        ctx.closePath();
        ctx.fill();

        // Fins
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(-18, 6);
        ctx.lineTo(-34, 32);
        ctx.lineTo(-14, 28);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(18, 6);
        ctx.lineTo(34, 32);
        ctx.lineTo(14, 28);
        ctx.closePath();
        ctx.fill();

        // Hull
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(0, -44);
        ctx.quadraticCurveTo(24, -10, 19, 30);
        ctx.lineTo(-19, 30);
        ctx.quadraticCurveTo(-24, -10, 0, -44);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#334155';
        ctx.stroke();

        // Nose cone
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.moveTo(0, -44);
        ctx.quadraticCurveTo(13, -26, 12, -16);
        ctx.lineTo(-12, -16);
        ctx.quadraticCurveTo(-13, -26, 0, -44);
        ctx.closePath();
        ctx.fill();

        // Window
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, 2, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#facc15';
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.arc(-3, -1, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function update(dt) {
        state.time += dt;
        for (let i = 0; i < bgDots.length; i += 1) {
          const d = bgDots[i];
          d.ry -= d.speed * dt;
          if (d.ry < -0.04) {
            d.ry = 1.04;
            d.rx = Math.random();
          }
        }
        if (state.rocketLaunching) {
          state.rocketTimer += dt;
          state.rocketY += (260 + state.rocketTimer * 480) * dt;
          if (Math.random() < 0.5 && particles.length < MAX_PARTICLES) {
            particles.push({
              x: state.width * 0.5 + (Math.random() - 0.5) * 20,
              y: state.height - 22 - state.rocketY,
              vx: (Math.random() - 0.5) * 60,
              vy: 90 + Math.random() * 80,
              color: Math.random() < 0.5 ? '#fde047' : '#f97316',
              size: 5 + Math.random() * 6,
              life: 0.45,
              maxLife: 0.45
            });
          }
        }
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
          else {
            p.vy += 280 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          }
        }
      }

      function render() {
        const w = state.width;
        const h = state.height;
        const grad = ctx.createLinearGradient(0, 0, w, h);
        if (state.mode === 'math') {
          grad.addColorStop(0, '#1e1b4b');
          grad.addColorStop(0.55, '#4338ca');
          grad.addColorStop(1, '#701a75');
        } else if (state.mode === 'word') {
          grad.addColorStop(0, '#831843');
          grad.addColorStop(0.55, '#7e22ce');
          grad.addColorStop(1, '#1e3a8a');
        } else {
          grad.addColorStop(0, '#0f766e');
          grad.addColorStop(0.55, '#1d4ed8');
          grad.addColorStop(1, '#4c1d95');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Joyful floating dots/stars
        for (let i = 0; i < bgDots.length; i += 1) {
          const d = bgDots[i];
          ctx.globalAlpha = 0.25 + 0.2 * Math.sin(state.time * 2 + d.phase);
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.arc(d.rx * w, d.ry * h, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        if (state.mode === 'math') {
          drawRocket();
        }

        // Confetti pool
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
          ctx.fillStyle = p.color;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(state.time * 6 + i);
          ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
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

      function onModesClick() {
        if (audio) audio.playClick();
        showMenu();
      }

      modesBtn.addEventListener('click', onModesClick);
      window.addEventListener('resize', resize);

      resize();
      updateHud();
      showMenu();
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          clearPending();
          if (state.rafId) window.cancelAnimationFrame(state.rafId);
          modesBtn.removeEventListener('click', onModesClick);
          window.removeEventListener('resize', resize);
          container.innerHTML = '';
        }
      };
    }
  };
})();
