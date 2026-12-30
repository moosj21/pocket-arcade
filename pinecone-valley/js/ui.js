(function () {
  'use strict';

  const D = window.PVData || {};

  const FALLBACK_EARS = [
    { id: 'bear', name: 'Bear Ears', emoji: '🐻' },
    { id: 'bunny', name: 'Bunny Ears', emoji: '🐰' },
    { id: 'cat', name: 'Cat Ears', emoji: '🐱' },
    { id: 'fox', name: 'Fox Ears', emoji: '🦊' },
    { id: 'dino', name: 'Dino Horns', emoji: '🦖' },
    { id: 'unicorn', name: 'Unicorn Horn', emoji: '🦄' },
    { id: 'puppy', name: 'Puppy Ears', emoji: '🐶' },
    { id: 'frog', name: 'Frog Eyes', emoji: '🐸' },
    { id: 'antenna', name: 'Glow Boppers', emoji: '👽' },
    { id: 'none', name: 'No Ears', emoji: '🙂' }
  ];

  const FALLBACK_BACKS = [
    { id: 'none', name: 'None', emoji: '✨' },
    { id: 'pack', name: 'Trail Pack', emoji: '🎒' },
    { id: 'wings', name: 'Fairy Wings', emoji: '🦋' },
    { id: 'jetpack', name: 'Mini Jetpack', emoji: '🚀' },
    { id: 'cape', name: 'Hero Cape', emoji: '🦸' },
    { id: 'guitar', name: 'Tiny Guitar', emoji: '🎸' }
  ];

  const FALLBACK_SKIN = ['#fde2cc', '#f6d0b1', '#e0ac69', '#c68642', '#8d5524', '#c4b5fd', '#fbcfe8', '#a7f3d0'];
  const FALLBACK_SHIRT = ['#38bdf8', '#f472b6', '#4ade80', '#facc15', '#fb923c', '#a855f7', '#ef4444', '#14b8a6'];
  const FALLBACK_HAIR = ['#78350f', '#1e293b', '#facc15', '#ea580c', '#ec4899', '#06b6d4', '#8b5cf6', '#f8fafc'];

  const FALLBACK_GUIDE = [
    {
      id: 'controls',
      title: 'Controls',
      emoji: '🕹️',
      cards: [
        { icon: '👆', title: 'Move Around', text: 'Tap anywhere to walk there, drag to steer, or use Arrow / WASD keys.' },
        { icon: '⚡', title: 'Big Action Button', text: 'Tap the right-side button when near trees, berries, snacks, doors, or neighbors.' },
        { icon: '🏡', title: 'Warp Home', text: 'Tap 🏠 or open ⚙️ Options to zip back to your Cozy Cabin clearing!' },
        { icon: '🎮', title: 'Bluetooth Controller', text: 'Left Stick / D-pad walks or picks buttons • A = Action / Fish / Place • B = Back • X = Bag • Y = Build • LB / RB = Disguises / Journal • Start = Options.' }
      ]
    },
    {
      id: 'sneaking',
      title: 'Sneaking & Disguises',
      emoji: '🥷',
      cards: [
        { icon: '🌿', title: 'Hide in Bushes', text: 'Step into leafy bushes to hide from Ranger Rick in Whispering Campground.' },
        { icon: '🎭', title: 'Wear Disguises', text: 'Ranger Cap, Chef Hat, Forest Ninja, and Valley Crown fool Ranger Rick!' },
        { icon: '⚡', title: 'Sugar Sprint', text: 'Eat a snack in your 🎒 Backpack for a 10-second speed boost!' }
      ]
    },
    {
      id: 'fishing',
      title: 'Fishing',
      emoji: '🎣',
      cards: [
        { icon: '🌊', title: 'Sparkle Lake Pier', text: 'Head south from the campground and step onto the wooden pier.' },
        { icon: '❗', title: 'Catch & Reel', text: 'Cast, wait for the splash, tap HOOK IT!, then tap REEL! in the green bar.' },
        { icon: '📖', title: '10 Species', text: 'Discover Pearl Clams, Moon Jellies, Golden Koi, and Sunken Chests!' }
      ]
    },
    {
      id: 'building',
      title: 'Building & Sleeping',
      emoji: '🔨',
      cards: [
        { icon: '🪵', title: 'Gather & Craft', text: 'Chop trees, pick berries, and mine rocks to craft 24 yard items.' },
        { icon: '✨', title: 'Decorate', text: 'Tap 🔨 Build Mode in Cabin Clearing to place rugs, ponds, trees, and slides!' },
        { icon: '🛏️', title: 'Sleep to Regrow', text: 'Rest in a Cozy Bed to start a fresh morning and regrow resources & quests.' }
      ]
    },
    {
      id: 'neighbors',
      title: 'Meet the 6 Neighbors',
      emoji: '🦉',
      cards: [
        { icon: '🦉', title: 'Maple Owl (Cabin)', text: 'Welcome guide with daily decorating quests.' },
        { icon: '🦊', title: 'Pippa Fox (Campground)', text: 'Sneaking tips and daily foraging quests.' },
        { icon: '🦔', title: 'Chef Bramble (Campground)', text: 'Trades Pinecoins & rare decor for snacks.' },
        { icon: '🐻', title: 'Barnaby Bear (Lake Shop)', text: 'Buys fish & snacks; sells disguises, rods & Starter Packs!' },
        { icon: '🦆', title: 'Waffles Duck (Lake Pier)', text: 'Fishing tips and daily pier challenges.' },
        { icon: '🐢', title: 'Pebble Turtle (East Shore)', text: 'Trades wood or stone for rare yard builds.' }
      ]
    }
  ];

  const EARS = Array.isArray(D.AVATAR_EARS) && D.AVATAR_EARS.length ? D.AVATAR_EARS : FALLBACK_EARS;
  const BACKS = Array.isArray(D.AVATAR_BACKS) && D.AVATAR_BACKS.length ? D.AVATAR_BACKS : FALLBACK_BACKS;
  const SKINS = Array.isArray(D.SKIN_COLORS) && D.SKIN_COLORS.length ? D.SKIN_COLORS : FALLBACK_SKIN;
  const SHIRTS = Array.isArray(D.SHIRT_COLORS) && D.SHIRT_COLORS.length ? D.SHIRT_COLORS : FALLBACK_SHIRT;
  const HAIRS = Array.isArray(D.HAIR_COLORS) && D.HAIR_COLORS.length ? D.HAIR_COLORS : FALLBACK_HAIR;
  const DISGUISES = Array.isArray(D.DISGUISES) ? D.DISGUISES : [];
  const DISGUISE_MAP = D.DISGUISE_MAP || {};
  const ROD_LEVELS = Array.isArray(D.ROD_LEVELS) ? D.ROD_LEVELS : [];
  const FISH_SPECIES = Array.isArray(D.FISH_SPECIES) ? D.FISH_SPECIES : [];
  const FISH_MAP = D.FISH_MAP || {};
  const SNACKS = D.SNACKS || {};
  const BUILD_ITEMS = Array.isArray(D.BUILD_ITEMS) ? D.BUILD_ITEMS : [];
  const BUILD_MAP = D.BUILD_MAP || {};
  const VILLAGERS = D.VILLAGERS || {};
  const HOW_TO_PLAY = Array.isArray(D.HOW_TO_PLAY) && D.HOW_TO_PLAY.length ? D.HOW_TO_PLAY : FALLBACK_GUIDE;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderAvatarPreviewSvg(av) {
    const hair = av.hairColor || HAIRS[0];
    const skin = av.skinColor || SKINS[1];
    const shirt = av.shirtColor || SHIRTS[0];
    let backSvg = '';
    if (av.back === 'pack') {
      backSvg = '<rect x="23" y="54" width="16" height="24" rx="6" fill="#d97706" stroke="#78350f" stroke-width="2.5"/><rect x="61" y="54" width="16" height="24" rx="6" fill="#d97706" stroke="#78350f" stroke-width="2.5"/>';
    } else if (av.back === 'wings') {
      backSvg = '<ellipse cx="26" cy="56" rx="18" ry="12" transform="rotate(-18 26 56)" fill="#bae6fd" opacity="0.9" stroke="#38bdf8" stroke-width="2"/><ellipse cx="74" cy="56" rx="18" ry="12" transform="rotate(18 74 56)" fill="#bae6fd" opacity="0.9" stroke="#38bdf8" stroke-width="2"/>';
    } else if (av.back === 'jetpack') {
      backSvg = '<rect x="20" y="50" width="14" height="28" rx="6" fill="#cbd5e1" stroke="#475569" stroke-width="2.5"/><rect x="66" y="50" width="14" height="28" rx="6" fill="#cbd5e1" stroke="#475569" stroke-width="2.5"/><polygon points="22,78 27,89 32,78" fill="#fb923c"/><polygon points="68,78 73,89 78,78" fill="#fb923c"/>';
    } else if (av.back === 'cape') {
      backSvg = '<path d="M32 54 L18 90 Q50 84 82 90 L68 54 Z" fill="#ef4444" stroke="#991b1b" stroke-width="2.5"/>';
    } else if (av.back === 'guitar') {
      backSvg = '<line x1="66" y1="64" x2="86" y2="30" stroke="#78350f" stroke-width="5" stroke-linecap="round"/><ellipse cx="64" cy="68" rx="12" ry="10" transform="rotate(-24 64 68)" fill="#f59e0b" stroke="#78350f" stroke-width="2.5"/><circle cx="64" cy="68" r="3" fill="#451a03"/>';
    }

    let earSvg = '';
    if (av.ears === 'bear') {
      earSvg = `<circle cx="33" cy="24" r="9" fill="${hair}"/><circle cx="67" cy="24" r="9" fill="${hair}"/><circle cx="33" cy="24" r="4.5" fill="#fbcfe8"/><circle cx="67" cy="24" r="4.5" fill="#fbcfe8"/>`;
    } else if (av.ears === 'bunny') {
      earSvg = `<ellipse cx="37" cy="18" rx="6.5" ry="15" transform="rotate(-8 37 18)" fill="${hair}"/><ellipse cx="63" cy="18" rx="6.5" ry="15" transform="rotate(8 63 18)" fill="${hair}"/><ellipse cx="37" cy="19" rx="3.2" ry="10" transform="rotate(-8 37 19)" fill="#fbcfe8"/><ellipse cx="63" cy="19" rx="3.2" ry="10" transform="rotate(8 63 19)" fill="#fbcfe8"/>`;
    } else if (av.ears === 'cat' || av.ears === 'fox') {
      const tip = av.ears === 'fox' ? '#fff7ed' : '#fbcfe8';
      earSvg = `<polygon points="28,34 31,12 45,25" fill="${hair}"/><polygon points="72,34 69,12 55,25" fill="${hair}"/><polygon points="32,30 33,18 41,25" fill="${tip}"/><polygon points="68,30 67,18 59,25" fill="${tip}"/>`;
    } else if (av.ears === 'dino') {
      earSvg = '<polygon points="44,24 50,8 56,24" fill="#4ade80" stroke="#166534" stroke-width="2"/><polygon points="32,30 35,16 43,25" fill="#4ade80" stroke="#166534" stroke-width="2"/><polygon points="68,30 65,16 57,25" fill="#4ade80" stroke="#166534" stroke-width="2"/>';
    } else if (av.ears === 'unicorn') {
      earSvg = `<polygon points="44,25 50,5 56,25" fill="#fde047" stroke="#ca8a04" stroke-width="2"/><circle cx="39" cy="24" r="5" fill="#f472b6"/><circle cx="61" cy="24" r="5" fill="#38bdf8"/>`;
    } else if (av.ears === 'puppy') {
      earSvg = `<ellipse cx="26" cy="40" rx="8" ry="14" transform="rotate(14 26 40)" fill="${hair}"/><ellipse cx="74" cy="40" rx="8" ry="14" transform="rotate(-14 74 40)" fill="${hair}"/>`;
    } else if (av.ears === 'frog') {
      earSvg = '<circle cx="36" cy="22" r="9" fill="#4ade80" stroke="#166534" stroke-width="2"/><circle cx="64" cy="22" r="9" fill="#4ade80" stroke="#166534" stroke-width="2"/><circle cx="36" cy="21" r="4" fill="#ffffff"/><circle cx="64" cy="21" r="4" fill="#ffffff"/><circle cx="36" cy="21" r="2" fill="#0f172a"/><circle cx="64" cy="21" r="2" fill="#0f172a"/>';
    } else if (av.ears === 'antenna') {
      earSvg = '<line x1="39" y1="25" x2="31" y2="10" stroke="#475569" stroke-width="3"/><line x1="61" y1="25" x2="69" y2="10" stroke="#475569" stroke-width="3"/><circle cx="31" cy="10" r="5.5" fill="#fde047"/><circle cx="69" cy="10" r="5.5" fill="#67e8f9"/>';
    }

    return `
      <svg viewBox="0 0 100 96" class="pv-avatar-svg" aria-hidden="true">
        <ellipse cx="50" cy="88" rx="22" ry="6" fill="rgba(15,23,42,0.18)"/>
        ${backSvg}
        <rect x="31" y="54" width="38" height="29" rx="14" fill="${shirt}" stroke="#1e293b" stroke-width="2.5"/>
        <rect x="39" y="79" width="9" height="9" rx="4" fill="#334155"/>
        <rect x="52" y="79" width="9" height="9" rx="4" fill="#334155"/>
        ${earSvg}
        <circle cx="50" cy="41" r="20" fill="${skin}" stroke="#1e293b" stroke-width="2.5"/>
        <path d="M30 39 Q32 20 50 20 Q68 20 70 39 Q62 29 50 31 Q38 29 30 39 Z" fill="${hair}"/>
        <circle cx="43" cy="42" r="2.8" fill="#0f172a"/>
        <circle cx="57" cy="42" r="2.8" fill="#0f172a"/>
        <ellipse cx="37" cy="47" rx="3.4" ry="2" fill="#f472b6" opacity="0.45"/>
        <ellipse cx="63" cy="47" rx="3.4" ry="2" fill="#f472b6" opacity="0.45"/>
        <path d="M45 48 Q50 53 55 48" fill="none" stroke="#7c2d12" stroke-width="2.3" stroke-linecap="round"/>
      </svg>
    `;
  }

  function ensureOptions(slot) {
    if (!slot.options || typeof slot.options !== 'object') {
      slot.options = { rangerMode: 'chill', daySpeed: 'normal', showGuide: true };
    }
    if (slot.options.rangerMode !== 'sneaky') slot.options.rangerMode = 'chill';
    if (slot.options.daySpeed !== 'relaxed') slot.options.daySpeed = 'normal';
    if (typeof slot.options.showGuide !== 'boolean') slot.options.showGuide = true;
    return slot.options;
  }

  function ensureGuideDone(slot) {
    if (!slot.guideDone || typeof slot.guideDone !== 'object') slot.guideDone = {};
    return slot.guideDone;
  }

  function ensureQuests(slot) {
    if (!slot.quests || typeof slot.quests !== 'object') {
      slot.quests = {
        day: slot.day || 1,
        mapleDone: false,
        pippaDone: false,
        brambleDone: false,
        wafflesDone: false,
        pebbleDone: false
      };
    }
    return slot.quests;
  }

  function playClick(audio) {
    const a = audio || window.PVAudio;
    if (a && a.playClick) a.playClick();
  }

  function playFanfare(audio) {
    const a = audio || window.PVAudio;
    if (a && a.playFanfare) a.playFanfare();
  }

  function formatNeed(need) {
    if (need === 'any_fish') return '🐟 Fish';
    if (need === 'wood') return '🪵 Wood';
    if (need === 'stone') return '🪨 Stone';
    if (need === 'berry') return '🫐 Berries';
    if (SNACKS[need]) return `${SNACKS[need].emoji} ${SNACKS[need].name}`;
    return need;
  }

  window.PVUI = {
    escapeHtml,
    renderAvatarPreviewSvg,

    openAvatarCreator(overlay, slotIdx, onDone, onCancel, existingSlot) {
      const isEdit = !!(existingSlot && existingSlot.exists);
      const exAv = (existingSlot && existingSlot.avatar) || {};
      let name = isEdit ? (existingSlot.name || `Camper ${slotIdx + 1}`) : `Camper ${slotIdx + 1}`;
      let ears = exAv.ears && EARS.some((e) => e.id === exAv.ears) ? exAv.ears : 'bear';
      let back = exAv.back && BACKS.some((b) => b.id === exAv.back) ? exAv.back : 'pack';
      let skinColor = exAv.skinColor || SKINS[1];
      let shirtColor = exAv.shirtColor || SHIRTS[0];
      let hairColor = exAv.hairColor || HAIRS[0];

      function render() {
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="pv-modal wide">
            <div class="pv-creator-top">
              <div class="pv-avatar-preview-box">${renderAvatarPreviewSvg({ ears, back, skinColor, shirtColor, hairColor })}</div>
              <div class="pv-creator-intro">
                <h2>${isEdit ? 'Edit Camper Look' : 'Create Your Camper'}</h2>
                <div class="pv-field">
                  <label for="pv-name-in">Camper Name</label>
                  <div class="pv-name-row">
                    <input id="pv-name-in" type="text" maxlength="14" value="${escapeHtml(name)}" placeholder="Your name" />
                    <button type="button" class="pv-btn small" data-role="random">🎲 Surprise</button>
                  </div>
                </div>
              </div>
            </div>

            <div class="pv-scroll-body">
              <div class="pv-section-label">Ears / Style (${EARS.length})</div>
              <div class="pv-pill-row">
                ${EARS.map((e) => `<button type="button" class="pv-chip ${ears === e.id ? 'active' : ''}" data-ears="${e.id}">${e.emoji} ${escapeHtml(e.name)}</button>`).join('')}
              </div>

              <div class="pv-section-label">Back Accessory (${BACKS.length})</div>
              <div class="pv-pill-row">
                ${BACKS.map((b) => `<button type="button" class="pv-chip ${back === b.id ? 'active' : ''}" data-back="${b.id}">${b.emoji} ${escapeHtml(b.name)}</button>`).join('')}
              </div>

              <div class="pv-color-grid">
                <div>
                  <div class="pv-section-label">Skin / Fur</div>
                  <div class="pv-swatch-row">
                    ${SKINS.map((c) => `<button type="button" class="pv-dot ${skinColor === c ? 'active' : ''}" style="background:${c};" data-skin="${c}" aria-label="Skin color ${c}"></button>`).join('')}
                  </div>
                </div>
                <div>
                  <div class="pv-section-label">Shirt</div>
                  <div class="pv-swatch-row">
                    ${SHIRTS.map((c) => `<button type="button" class="pv-dot ${shirtColor === c ? 'active' : ''}" style="background:${c};" data-shirt="${c}" aria-label="Shirt color ${c}"></button>`).join('')}
                  </div>
                </div>
                <div>
                  <div class="pv-section-label">Hair / Ears</div>
                  <div class="pv-swatch-row">
                    ${HAIRS.map((c) => `<button type="button" class="pv-dot ${hairColor === c ? 'active' : ''}" style="background:${c};" data-hair="${c}" aria-label="Hair color ${c}"></button>`).join('')}
                  </div>
                </div>
              </div>
            </div>

            <div class="pv-modal-actions">
              <button type="button" class="pv-btn primary big" data-role="go">${isEdit ? 'Save Look! ✨' : 'Start Adventure! →'}</button>
              <button type="button" class="pv-btn" data-role="cancel">Back</button>
            </div>
          </div>
        `;
        const inp = overlay.querySelector('#pv-name-in');
        if (inp) inp.addEventListener('input', () => { name = inp.value; });

        overlay.querySelector('[data-role="random"]').addEventListener('click', () => {
          ears = EARS[Math.floor(Math.random() * EARS.length)].id;
          back = BACKS[Math.floor(Math.random() * BACKS.length)].id;
          skinColor = SKINS[Math.floor(Math.random() * SKINS.length)];
          shirtColor = SHIRTS[Math.floor(Math.random() * SHIRTS.length)];
          hairColor = HAIRS[Math.floor(Math.random() * HAIRS.length)];
          playClick();
          render();
        });
        overlay.querySelectorAll('[data-ears]').forEach((b) => b.addEventListener('click', () => { ears = b.dataset.ears; playClick(); render(); }));
        overlay.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => { back = b.dataset.back; playClick(); render(); }));
        overlay.querySelectorAll('[data-skin]').forEach((b) => b.addEventListener('click', () => { skinColor = b.dataset.skin; playClick(); render(); }));
        overlay.querySelectorAll('[data-shirt]').forEach((b) => b.addEventListener('click', () => { shirtColor = b.dataset.shirt; playClick(); render(); }));
        overlay.querySelectorAll('[data-hair]').forEach((b) => b.addEventListener('click', () => { hairColor = b.dataset.hair; playClick(); render(); }));
        overlay.querySelector('[data-role="cancel"]').addEventListener('click', () => { playClick(); onCancel(); });
        overlay.querySelector('[data-role="go"]').addEventListener('click', () => {
          const cleanName = String(name || `Camper ${slotIdx + 1}`).trim().slice(0, 14) || `Camper ${slotIdx + 1}`;
          playFanfare();
          onDone(cleanName, { ears, back, skinColor, shirtColor, hairColor });
        });
      }
      render();
    },

    openGuide(overlay, onClose) {
      let activeTab = HOW_TO_PLAY[0].id;

      function render() {
        const tab = HOW_TO_PLAY.find((t) => t.id === activeTab) || HOW_TO_PLAY[0];
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="pv-modal wide">
            <div class="pv-modal-head">
              <div class="pv-modal-emoji">❓🗺️</div>
              <h2>How to Play</h2>
            </div>
            <div class="pv-tab-row" role="tablist">
              ${HOW_TO_PLAY.map((t) => `
                <button type="button" role="tab" aria-selected="${t.id === tab.id}" class="pv-tab ${t.id === tab.id ? 'active' : ''}" data-tab="${t.id}">
                  <span>${t.emoji}</span> ${escapeHtml(t.title)}
                </button>
              `).join('')}
            </div>
            <div class="pv-guide-cards pv-scroll-body">
              ${(tab.cards || []).map((c) => `
                <div class="pv-guide-card">
                  <div class="pv-guide-icon">${c.icon || '✨'}</div>
                  <div>
                    <strong>${escapeHtml(c.title)}</strong>
                    <p>${escapeHtml(c.text)}</p>
                  </div>
                </div>
              `).join('')}
            </div>
            <div class="pv-modal-actions">
              <button type="button" class="pv-btn primary big" data-role="close">Got It!</button>
            </div>
          </div>
        `;
        overlay.querySelectorAll('[data-tab]').forEach((b) => {
          b.addEventListener('click', () => {
            activeTab = b.dataset.tab;
            playClick();
            render();
          });
        });
        overlay.querySelector('[data-role="close"]').addEventListener('click', () => {
          playClick();
          onClose();
        });
      }
      render();
    },

    openOptions(overlay, slot, audio, callbacks) {
      const cb = callbacks || {};
      const opts = ensureOptions(slot);

      function render() {
        const muted = audio && audio.isMuted ? audio.isMuted() : false;
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="pv-modal wide">
            <div class="pv-modal-head">
              <div class="pv-modal-emoji">⚙️🌲</div>
              <h2>Camper Options</h2>
              <p class="pv-sub">Playing as <strong>${escapeHtml(slot.name)}</strong> • Day ${slot.day || 1}</p>
            </div>
            <div class="pv-options-list pv-scroll-body">
              <div class="pv-opt-row">
                <div>
                  <strong>🔊 Sound Effects</strong>
                  <small>Chimes, splashes, and footsteps</small>
                </div>
                <button type="button" class="pv-btn ${muted ? '' : 'primary'}" data-opt="sound">${muted ? '🔇 Off' : '🔊 On'}</button>
              </div>
              <div class="pv-opt-row">
                <div>
                  <strong>🪖 Ranger Rick Mode</strong>
                  <small>${opts.rangerMode === 'chill' ? 'Chill: slower patrol & smaller cone' : 'Sneaky: faster patrol & wider lookout'}</small>
                </div>
                <div class="pv-seg">
                  <button type="button" class="pv-seg-btn ${opts.rangerMode === 'chill' ? 'active' : ''}" data-ranger="chill">Chill</button>
                  <button type="button" class="pv-seg-btn ${opts.rangerMode === 'sneaky' ? 'active' : ''}" data-ranger="sneaky">Sneaky</button>
                </div>
              </div>
              <div class="pv-opt-row">
                <div>
                  <strong>☀️ Day Speed</strong>
                  <small>${opts.daySpeed === 'relaxed' ? 'Relaxed: extra-long sunny days' : 'Normal: classic sunrise to twilight'}</small>
                </div>
                <div class="pv-seg">
                  <button type="button" class="pv-seg-btn ${opts.daySpeed === 'relaxed' ? 'active' : ''}" data-speed="relaxed">Relaxed</button>
                  <button type="button" class="pv-seg-btn ${opts.daySpeed === 'normal' ? 'active' : ''}" data-speed="normal">Normal</button>
                </div>
              </div>
              <div class="pv-opt-row">
                <div>
                  <strong>⭐ Next Goal Banner</strong>
                  <small>Shows a helpful tip at the top</small>
                </div>
                <button type="button" class="pv-btn ${opts.showGuide ? 'primary' : ''}" data-opt="guide">${opts.showGuide ? 'Shown' : 'Hidden'}</button>
              </div>
              <div class="pv-opt-shortcuts">
                <button type="button" class="pv-btn accent" data-role="edit-avatar">🎨 Edit Camper Look</button>
                <button type="button" class="pv-btn" data-role="warp-home">🏡 Warp Home to Cabin</button>
                <button type="button" class="pv-btn" data-role="title">🚪 Switch Camper</button>
              </div>
            </div>
            <div class="pv-modal-actions">
              <button type="button" class="pv-btn primary big" data-role="close">Done</button>
            </div>
          </div>
        `;
        overlay.querySelector('[data-opt="sound"]').addEventListener('click', () => {
          if (audio && audio.toggleMute) audio.toggleMute();
          render();
        });
        overlay.querySelectorAll('[data-ranger]').forEach((b) => {
          b.addEventListener('click', () => {
            opts.rangerMode = b.dataset.ranger === 'sneaky' ? 'sneaky' : 'chill';
            playClick(audio);
            if (cb.onSave) cb.onSave();
            render();
          });
        });
        overlay.querySelectorAll('[data-speed]').forEach((b) => {
          b.addEventListener('click', () => {
            opts.daySpeed = b.dataset.speed === 'relaxed' ? 'relaxed' : 'normal';
            playClick(audio);
            if (cb.onSave) cb.onSave();
            render();
          });
        });
        overlay.querySelector('[data-opt="guide"]').addEventListener('click', () => {
          opts.showGuide = !opts.showGuide;
          playClick(audio);
          if (cb.onSave) cb.onSave();
          render();
        });
        overlay.querySelector('[data-role="edit-avatar"]').addEventListener('click', () => {
          playClick(audio);
          if (cb.onEditAvatar) cb.onEditAvatar();
        });
        overlay.querySelector('[data-role="warp-home"]').addEventListener('click', () => {
          playClick(audio);
          if (cb.onWarpHome) cb.onWarpHome();
        });
        overlay.querySelector('[data-role="title"]').addEventListener('click', () => {
          playClick(audio);
          if (cb.onTitle) cb.onTitle();
        });
        overlay.querySelector('[data-role="close"]').addEventListener('click', () => {
          playClick(audio);
          if (cb.onClose) cb.onClose();
        });
      }
      render();
    },

    openShop(overlay, slot, audio, onClose, onSave, onToast) {
      function sellAllValue() {
        let total = 0;
        const chefBonus = slot.equippedDisguise === 'chef' ? 4 : 0;
        Object.keys(SNACKS).forEach((k) => {
          total += (slot.inventory[k] || 0) * (SNACKS[k].price + chefBonus);
        });
        Object.keys(slot.inventory.fish || {}).forEach((fid) => {
          const def = FISH_MAP[fid];
          if (def) total += (slot.inventory.fish[fid] || 0) * def.price;
        });
        return total;
      }

      const STARTER_COST = 25;
      const STARTER_ITEMS = [
        { id: 'wood_floor', qty: 2 },
        { id: 'flower_bed', qty: 2 },
        { id: 'lantern', qty: 1 },
        { id: 'stepping_stones', qty: 2 }
      ];

      function render() {
        const sellTotal = sellAllValue();
        const chefNote = slot.equippedDisguise === 'chef' ? ' (Chef bonus +4c/snack!)' : '';
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="pv-modal wide">
            <div class="pv-modal-head">
              <div class="pv-modal-emoji">🐻🛒</div>
              <h2>Barnaby Bear's Camp Shop</h2>
              <p class="pv-sub">Your Pinecoins: <strong>🪙 ${slot.coins}</strong>${chefNote}</p>
            </div>
            <div class="pv-scroll-body">
              <div class="pv-shop-banner-row">
                <button type="button" class="pv-btn accent big" data-role="sell-all" ${sellTotal > 0 ? '' : 'disabled'}>
                  💰 Sell All Fish &amp; Snacks (+🪙 ${sellTotal})
                </button>
                <button type="button" class="pv-btn sun big" data-role="starter-pack" ${slot.coins >= STARTER_COST ? '' : 'disabled'}>
                  🏡 Yard Starter Pack (🪙 ${STARTER_COST})
                  <small class="pv-btn-sub">Wood Deck, Flower Beds, Lantern &amp; Step Stones!</small>
                </button>
              </div>

              <div class="pv-section-label">Disguises (${DISGUISES.filter((d) => d.id !== 'none').length} to unlock)</div>
              <div class="pv-card-grid">
                ${DISGUISES.filter((d) => d.id !== 'none').map((d) => {
                  const owned = slot.unlockedDisguises.includes(d.id);
                  const equipped = slot.equippedDisguise === d.id;
                  return `<button type="button" class="pv-item-card ${equipped ? 'active' : ''}" data-disguise="${d.id}" ${!owned && slot.coins < d.cost ? 'disabled' : ''}>
                    <span class="ic-emoji">${d.emoji}</span>
                    <strong>${escapeHtml(d.name)}</strong>
                    <small>${escapeHtml(d.desc)}</small>
                    <span class="ic-tag">${equipped ? 'Wearing!' : owned ? 'Tap to wear' : `🪙 ${d.cost}`}</span>
                  </button>`;
                }).join('')}
              </div>

              <div class="pv-section-label">Fishing Rod Upgrades (${ROD_LEVELS.length})</div>
              <div class="pv-card-grid">
                ${ROD_LEVELS.map((r) => {
                  const owned = slot.rodLevel >= r.level;
                  return `<button type="button" class="pv-item-card ${owned ? 'active' : ''}" data-rod="${r.level}" ${owned || slot.coins < r.cost ? 'disabled' : ''}>
                    <span class="ic-emoji">${r.emoji}</span>
                    <strong>${escapeHtml(r.name)}</strong>
                    <small>${owned ? 'Owned!' : `🪙 ${r.cost}`}</small>
                  </button>`;
                }).join('')}
              </div>
            </div>
            <div class="pv-modal-actions">
              <button type="button" class="pv-btn primary" data-role="close">Done</button>
            </div>
          </div>
        `;
        overlay.querySelector('[data-role="sell-all"]').addEventListener('click', () => {
          const gain = sellAllValue();
          if (gain <= 0) return;
          Object.keys(SNACKS).forEach((k) => { slot.inventory[k] = 0; });
          slot.inventory.fish = {};
          slot.coins += gain;
          if (audio && audio.playCoin) audio.playCoin();
          if (onToast) onToast(`Sold everything for +🪙 ${gain}!`);
          onSave();
          render();
        });
        overlay.querySelector('[data-role="starter-pack"]').addEventListener('click', () => {
          if (slot.coins < STARTER_COST) return;
          slot.coins -= STARTER_COST;
          if (!slot.crafted) slot.crafted = {};
          STARTER_ITEMS.forEach((entry) => {
            const key = BUILD_MAP[entry.id] ? entry.id : 'stone_path';
            slot.crafted[key] = (slot.crafted[key] || 0) + entry.qty;
          });
          playFanfare(audio);
          if (onToast) onToast('Yard Starter Pack added to 🔨 Build Mode!');
          onSave();
          render();
        });
        overlay.querySelectorAll('[data-disguise]').forEach((b) => {
          b.addEventListener('click', () => {
            const id = b.dataset.disguise;
            const d = DISGUISE_MAP[id];
            if (!d) return;
            if (!slot.unlockedDisguises.includes(id)) {
              if (slot.coins < d.cost) return;
              slot.coins -= d.cost;
              slot.unlockedDisguises.push(id);
              playFanfare(audio);
              if (onToast) onToast(`Unlocked ${d.emoji} ${d.name}!`);
            } else {
              playClick(audio);
            }
            slot.equippedDisguise = id;
            const gd = ensureGuideDone(slot);
            gd.disguise = true;
            onSave();
            render();
          });
        });
        overlay.querySelectorAll('[data-rod]').forEach((b) => {
          b.addEventListener('click', () => {
            const lv = Number(b.dataset.rod);
            const r = ROD_LEVELS.find((x) => x.level === lv);
            if (!r || slot.rodLevel >= lv || slot.coins < r.cost) return;
            slot.coins -= r.cost;
            slot.rodLevel = lv;
            playFanfare(audio);
            if (onToast) onToast(`Upgraded to ${r.emoji} ${r.name}!`);
            onSave();
            render();
          });
        });
        overlay.querySelector('[data-role="close"]').addEventListener('click', () => {
          playClick(audio);
          onClose();
        });
      }
      render();
    },

    openCraft(overlay, slot, audio, onClose, onSave) {
      let filter = 'all';

      function matchesFilter(it) {
        if (filter === 'can') return window.PVBuilder.canCraft(slot, it);
        if (filter === 'walk') return !!it.walkable;
        if (filter === 'decor') return !it.walkable || !!it.glow;
        return true;
      }

      function render() {
        const list = BUILD_ITEMS.filter(matchesFilter);
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="pv-modal wide">
            <div class="pv-modal-head">
              <div class="pv-modal-emoji">🔨🪵</div>
              <h2>Crafting Bench (${BUILD_ITEMS.length} Items)</h2>
              <p class="pv-sub">🪵 ${slot.inventory.wood || 0} &nbsp;•&nbsp; 🪨 ${slot.inventory.stone || 0} &nbsp;•&nbsp; 🫐 ${slot.inventory.berry || 0} &nbsp;•&nbsp; 🪙 ${slot.coins}</p>
            </div>
            <div class="pv-tab-row">
              <button type="button" class="pv-tab ${filter === 'all' ? 'active' : ''}" data-flt="all">All (${BUILD_ITEMS.length})</button>
              <button type="button" class="pv-tab ${filter === 'can' ? 'active' : ''}" data-flt="can">✨ Ready to Craft</button>
              <button type="button" class="pv-tab ${filter === 'walk' ? 'active' : ''}" data-flt="walk">🟩 Paths &amp; Rugs</button>
              <button type="button" class="pv-tab ${filter === 'decor' ? 'active' : ''}" data-flt="decor">🏮 Decor &amp; Glow</button>
            </div>
            <div class="pv-scroll-body">
              <div class="pv-card-grid">
                ${list.length ? list.map((it) => {
                  const ok = window.PVBuilder.canCraft(slot, it);
                  const have = (slot.crafted && slot.crafted[it.id]) || 0;
                  return `<button type="button" class="pv-item-card ${ok ? 'craftable' : ''}" data-craft="${it.id}" ${ok ? '' : 'disabled'}>
                    <span class="ic-emoji">${it.emoji}</span>
                    <strong>${escapeHtml(it.name)}</strong>
                    <small>${window.PVBuilder.formatRecipe(it)}</small>
                    <span class="ic-tag">Own: ${have}</span>
                  </button>`;
                }).join('') : '<div class="pv-empty-note">Chop wood, pick berries, or mine rocks to craft more!</div>'}
              </div>
            </div>
            <div class="pv-modal-actions">
              <button type="button" class="pv-btn primary" data-role="close">Done</button>
            </div>
          </div>
        `;
        overlay.querySelectorAll('[data-flt]').forEach((b) => {
          b.addEventListener('click', () => {
            filter = b.dataset.flt;
            playClick(audio);
            render();
          });
        });
        overlay.querySelectorAll('[data-craft]').forEach((b) => {
          b.addEventListener('click', () => {
            if (window.PVBuilder.craft(slot, b.dataset.craft)) {
              if (audio && audio.playBuild) audio.playBuild();
              onSave();
              render();
            }
          });
        });
        overlay.querySelector('[data-role="close"]').addEventListener('click', () => {
          playClick(audio);
          onClose();
        });
      }
      render();
    },

    openDisguises(overlay, slot, audio, onClose, onSave, onEditAvatar) {
      function render() {
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="pv-modal wide">
            <div class="pv-modal-head">
              <div class="pv-modal-emoji">🎭✨</div>
              <h2>Disguise Closet (${DISGUISES.length} Looks)</h2>
              <p class="pv-sub">Pick a disguise for sneaky campground perks!</p>
            </div>
            <div class="pv-scroll-body">
              <div class="pv-card-grid">
                ${DISGUISES.map((d) => {
                  const owned = slot.unlockedDisguises.includes(d.id);
                  const equipped = slot.equippedDisguise === d.id;
                  return `<button type="button" class="pv-item-card ${equipped ? 'active' : ''}" data-wear="${d.id}" ${owned ? '' : 'disabled'}>
                    <span class="ic-emoji">${d.emoji}</span>
                    <strong>${escapeHtml(d.name)}</strong>
                    <small>${escapeHtml(d.desc)}</small>
                    <span class="ic-tag">${equipped ? 'Wearing!' : owned ? 'Tap to wear' : `🪙 ${d.cost} at Shop`}</span>
                  </button>`;
                }).join('')}
              </div>
            </div>
            <div class="pv-modal-actions">
              ${onEditAvatar ? '<button type="button" class="pv-btn accent" data-role="edit-avatar">🎨 Edit Camper Look</button>' : ''}
              <button type="button" class="pv-btn primary" data-role="close">Done</button>
            </div>
          </div>
        `;
        overlay.querySelectorAll('[data-wear]').forEach((b) => {
          b.addEventListener('click', () => {
            const id = b.dataset.wear;
            if (!slot.unlockedDisguises.includes(id)) return;
            slot.equippedDisguise = id;
            if (id !== 'none') ensureGuideDone(slot).disguise = true;
            playClick(audio);
            onSave();
            render();
          });
        });
        const editBtn = overlay.querySelector('[data-role="edit-avatar"]');
        if (editBtn && onEditAvatar) {
          editBtn.addEventListener('click', () => {
            playClick(audio);
            onEditAvatar();
          });
        }
        overlay.querySelector('[data-role="close"]').addEventListener('click', () => {
          playClick(audio);
          onClose();
        });
      }
      render();
    },

    openBag(overlay, slot, audioOrClose, maybeClose, maybeSave, maybeToast) {
      // Support both (overlay, slot, onClose) and (overlay, slot, audio, onClose, onSave, onToast)
      const audio = typeof audioOrClose === 'function' ? window.PVAudio : audioOrClose;
      const onClose = typeof audioOrClose === 'function' ? audioOrClose : maybeClose;
      const onSave = typeof audioOrClose === 'function' ? null : maybeSave;
      const onToast = typeof audioOrClose === 'function' ? null : maybeToast;

      function render() {
        const inv = slot.inventory || {};
        const fishObj = inv.fish || {};
        const fishCount = Object.values(fishObj).reduce((a, b) => a + b, 0);
        const boost = Math.ceil(slot.speedBoostTimer || 0);
        const snackKeys = Object.keys(SNACKS);

        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="pv-modal wide">
            <div class="pv-modal-head">
              <div class="pv-modal-emoji">🎒</div>
              <h2>${escapeHtml(slot.name)}'s Backpack</h2>
              ${boost > 0 ? `<p class="pv-boost-note">⚡ Sugar Sprint active: <strong>${boost}s left!</strong></p>` : '<p class="pv-sub">Eat a snack for a 10-second ⚡ Sugar Sprint!</p>'}
            </div>
            <div class="pv-scroll-body">
              <div class="pv-section-label">Materials &amp; Catch</div>
              <div class="pv-bag-grid">
                <div class="pv-bag-tile">🪵 Wood: <strong>${inv.wood || 0}</strong></div>
                <div class="pv-bag-tile">🪨 Stone: <strong>${inv.stone || 0}</strong></div>
                <div class="pv-bag-tile">🫐 Berries: <strong>${inv.berry || 0}</strong></div>
                <div class="pv-bag-tile">🐟 Fish: <strong>${fishCount}</strong></div>
              </div>

              <div class="pv-section-label">Picnic Snacks</div>
              <div class="pv-snack-grid">
                ${snackKeys.map((k) => {
                  const s = SNACKS[k];
                  const qty = inv[k] || 0;
                  return `<div class="pv-snack-card ${qty > 0 ? 'has-one' : ''}">
                    <span class="ic-emoji">${s.emoji}</span>
                    <div>
                      <strong>${escapeHtml(s.name)}</strong>
                      <small>In bag: ${qty} • Worth 🪙 ${s.price}</small>
                    </div>
                    <button type="button" class="pv-btn small accent" data-eat="${k}" ${qty > 0 ? '' : 'disabled'}>Eat!</button>
                  </div>`;
                }).join('')}
              </div>

              ${fishCount > 0 ? `
                <div class="pv-section-label">Fresh Catch (${fishCount})</div>
                <div class="pv-pill-row">
                  ${Object.keys(fishObj).filter((fid) => fishObj[fid] > 0).map((fid) => {
                    const f = FISH_MAP[fid];
                    return f ? `<span class="pv-fish-pill">${f.emoji} ${escapeHtml(f.name)} ×${fishObj[fid]}</span>` : '';
                  }).join('')}
                </div>
              ` : ''}
            </div>
            <div class="pv-modal-actions">
              <button type="button" class="pv-btn primary" data-role="close">Close</button>
            </div>
          </div>
        `;
        overlay.querySelectorAll('[data-eat]').forEach((b) => {
          b.addEventListener('click', () => {
            const k = b.dataset.eat;
            if (!slot.inventory || (slot.inventory[k] || 0) <= 0) return;
            slot.inventory[k] -= 1;
            slot.speedBoostTimer = 10;
            slot.energy = Math.min(100, (slot.energy || 100) + 25);
            if (audio && audio.playSnatch) audio.playSnatch();
            if (onToast) onToast(`Yum! Sugar Sprint for 10 seconds! ⚡`);
            if (onSave) onSave();
            render();
          });
        });
        overlay.querySelector('[data-role="close"]').addEventListener('click', () => {
          playClick(audio);
          if (onClose) onClose();
        });
      }
      render();
    },

    openJournal(overlay, slot, onClose) {
      const journal = slot.journal || {};
      const caughtTypes = Object.keys(journal).length;
      overlay.classList.remove('hidden');
      overlay.innerHTML = `
        <div class="pv-modal wide">
          <div class="pv-modal-head">
            <div class="pv-modal-emoji">📖🐟</div>
            <h2>Critter Journal (${caughtTypes} / ${FISH_SPECIES.length})</h2>
            <p class="pv-sub">Fish at Sparkle Lake Pier to complete your collection!</p>
          </div>
          <div class="pv-scroll-body">
            <div class="pv-card-grid">
              ${FISH_SPECIES.map((f) => {
                const j = journal[f.id];
                return `<div class="pv-item-card ${j ? 'active' : 'locked'}">
                  <span class="ic-emoji">${j ? f.emoji : '❓'}</span>
                  <strong>${j ? escapeHtml(f.name) : 'Unknown'}</strong>
                  <small>${j ? `Caught: ${j.count} • Best ${j.bestSize}cm` : 'Sparkle Lake'}</small>
                  ${j ? `<span class="ic-tag">🪙 ${f.price}</span>` : ''}
                </div>`;
              }).join('')}
            </div>
          </div>
          <div class="pv-modal-actions">
            <button type="button" class="pv-btn primary" data-role="close">Close</button>
          </div>
        </div>
      `;
      overlay.querySelector('[data-role="close"]').addEventListener('click', () => {
        playClick();
        onClose();
      });
    },

    openVillager(overlay, villagerId, slot, audio, onClose, onSave, onToast) {
      const v = VILLAGERS[villagerId];
      if (!v) { onClose(); return; }
      if (villagerId === 'barnaby') {
        this.openShop(overlay, slot, audio, onClose, onSave, onToast);
        return;
      }

      if (villagerId === 'maple') {
        ensureGuideDone(slot).talk = true;
        if (onSave) onSave();
      }

      const quests = ensureQuests(slot);
      const q = D.getDailyQuest ? D.getDailyQuest(villagerId, slot.day || 1) : null;
      const doneKey = `${villagerId}Done`;
      const alreadyDone = !!quests[doneKey];
      const fishCount = Object.values((slot.inventory && slot.inventory.fish) || {}).reduce((a, b) => a + b, 0);
      const haveCount = q ? (q.need === 'any_fish' ? fishCount : ((slot.inventory && slot.inventory[q.need]) || 0)) : 0;
      const canTurnIn = q && !alreadyDone && haveCount >= q.count;
      const rewardItem = q && q.rewardItem && BUILD_MAP[q.rewardItem] ? BUILD_MAP[q.rewardItem] : null;
      const pct = q ? Math.min(100, Math.round((haveCount / q.count) * 100)) : 0;

      overlay.classList.remove('hidden');
      overlay.innerHTML = `
        <div class="pv-modal">
          <div class="pv-modal-head">
            <div class="pv-modal-emoji" style="font-size:3.2rem;">${v.emoji}</div>
            <h2>${escapeHtml(v.name)}</h2>
            <p class="pv-role-badge">${escapeHtml(v.role || 'Valley Neighbor')}</p>
          </div>
          <p class="pv-speech">"${escapeHtml(alreadyDone ? 'Thanks again for helping me today! Come back tomorrow!' : (q ? q.text : v.greeting))}"</p>
          ${!alreadyDone && q ? `
            <div class="pv-quest-box">
              <div class="pv-quest-row">
                <span>Need: <strong>${q.count}× ${formatNeed(q.need)}</strong></span>
                <span><strong>${Math.min(haveCount, q.count)} / ${q.count}</strong></span>
              </div>
              <div class="pv-progress-bg"><div class="pv-progress-fill" style="width:${pct}%;"></div></div>
              <div class="pv-quest-reward">
                Reward: <strong>🪙 ${q.rewardCoins}</strong>${rewardItem ? ` + <strong>${rewardItem.emoji} ${escapeHtml(rewardItem.name)}</strong>` : ''}
              </div>
            </div>
          ` : ''}
          <div class="pv-modal-actions">
            ${canTurnIn ? '<button type="button" class="pv-btn accent big" data-role="turn-in">Give &amp; Claim Reward! ✨</button>' : ''}
            <button type="button" class="pv-btn primary" data-role="close">See ya!</button>
          </div>
        </div>
      `;
      const ti = overlay.querySelector('[data-role="turn-in"]');
      if (ti) {
        ti.addEventListener('click', () => {
          if (q.need === 'any_fish') {
            let rem = q.count;
            Object.keys(slot.inventory.fish).forEach((fid) => {
              while (rem > 0 && slot.inventory.fish[fid] > 0) {
                slot.inventory.fish[fid] -= 1;
                rem -= 1;
              }
            });
          } else {
            slot.inventory[q.need] = Math.max(0, (slot.inventory[q.need] || 0) - q.count);
          }
          slot.coins += q.rewardCoins;
          if (q.rewardItem) {
            if (!slot.crafted) slot.crafted = {};
            slot.crafted[q.rewardItem] = (slot.crafted[q.rewardItem] || 0) + 1;
          }
          quests[doneKey] = true;
          playFanfare(audio);
          if (onToast) {
            const giftTxt = rewardItem ? ` + ${rewardItem.emoji} ${rewardItem.name}` : '';
            onToast(`${v.name} gifted 🪙 ${q.rewardCoins}${giftTxt}!`);
          }
          if (onSave) onSave();
          onClose();
        });
      }
      overlay.querySelector('[data-role="close"]').addEventListener('click', () => {
        playClick(audio);
        onClose();
      });
    }
  };
})();
