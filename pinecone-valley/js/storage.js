(function () {
  'use strict';

  const STORAGE_KEY = 'pinecone-valley-save-v1';
  const SLOT_COUNT = 3;

  function makeEmptySlot(index) {
    return {
      exists: false,
      slotIndex: index,
      name: `Camper ${index + 1}`,
      avatar: {
        ears: 'bear',
        back: 'pack',
        skinColor: '#f6d0b1',
        shirtColor: '#38bdf8',
        hairColor: '#78350f'
      },
      options: {
        rangerMode: 'chill',
        daySpeed: 'normal',
        showGuide: true
      },
      guideDone: {},
      speedBoostTimer: 0,
      day: 1,
      timeOfDay: 0.25, // 0 = 06:00, 0.5 = 14:00, 1.0 = 22:00
      coins: 35,
      energy: 100,
      zone: 'cabin',
      px: 16 * 48 + 24,
      py: 12 * 48 + 24,
      inventory: {
        wood: 6,
        berry: 4,
        stone: 4,
        sandwich: 0,
        smore: 0,
        apple: 1,
        cupcake: 0,
        fish: {}
      },
      crafted: {
        wood_floor: 4,
        flower_bed: 2,
        lantern: 1,
        trampoline: 1
      },
      placedItems: [
        { gx: 12, gy: 10, type: 'cozy_bed' },
        { gx: 16, gy: 11, type: 'campfire' },
        { gx: 18, gy: 9, type: 'lantern' },
        { gx: 14, gy: 14, type: 'flower_bed' },
        { gx: 15, gy: 14, type: 'flower_bed' },
        { gx: 19, gy: 13, type: 'trampoline' },
        { gx: 16, gy: 15, type: 'mailbox' }
      ],
      unlockedDisguises: ['none'],
      equippedDisguise: 'none',
      rodLevel: 1,
      journal: {}, // fishId -> { count, bestSize }
      quests: {
        day: 1,
        mapleDone: false,
        pippaDone: false,
        brambleDone: false,
        wafflesDone: false,
        pebbleDone: false
      },
      entitlements: {
        fullValley: true
      }
    };
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function isPlainObj(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function normalizeSlot(idx, saved) {
    const def = makeEmptySlot(idx);
    if (!isPlainObj(saved)) return def;

    const merged = Object.assign({}, def, deepClone(saved));
    merged.slotIndex = idx;
    merged.avatar = Object.assign({}, def.avatar, isPlainObj(saved.avatar) ? deepClone(saved.avatar) : {});
    if (!merged.avatar.back) merged.avatar.back = 'pack';

    const savedOpts = isPlainObj(saved.options) ? saved.options : {};
    merged.options = {
      rangerMode: savedOpts.rangerMode === 'sneaky' ? 'sneaky' : 'chill',
      daySpeed: savedOpts.daySpeed === 'relaxed' ? 'relaxed' : 'normal',
      showGuide: typeof savedOpts.showGuide === 'boolean' ? savedOpts.showGuide : def.options.showGuide
    };

    merged.guideDone = isPlainObj(saved.guideDone) ? deepClone(saved.guideDone) : {};
    merged.speedBoostTimer = (typeof saved.speedBoostTimer === 'number' && Number.isFinite(saved.speedBoostTimer))
      ? Math.max(0, saved.speedBoostTimer)
      : 0;

    merged.inventory = Object.assign({}, def.inventory, isPlainObj(saved.inventory) ? deepClone(saved.inventory) : {});
    if (!isPlainObj(merged.inventory.fish)) merged.inventory.fish = {};
    merged.crafted = isPlainObj(saved.crafted) ? deepClone(saved.crafted) : def.crafted;
    merged.placedItems = Array.isArray(saved.placedItems) ? deepClone(saved.placedItems) : def.placedItems;
    merged.unlockedDisguises = Array.isArray(saved.unlockedDisguises) ? saved.unlockedDisguises.slice() : ['none'];
    if (!merged.unlockedDisguises.includes('none')) merged.unlockedDisguises.unshift('none');
    merged.journal = isPlainObj(saved.journal) ? deepClone(saved.journal) : {};
    merged.quests = Object.assign({}, def.quests, isPlainObj(saved.quests) ? deepClone(saved.quests) : {});
    merged.entitlements = Object.assign({}, def.entitlements, isPlainObj(saved.entitlements) ? deepClone(saved.entitlements) : {});
    return merged;
  }

  function makeDefaultRoot() {
    return {
      muted: false,
      activeSlot: 0,
      slots: [makeEmptySlot(0), makeEmptySlot(1), makeEmptySlot(2)]
    };
  }

  let root = makeDefaultRoot();

  function load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isPlainObj(parsed)) {
          root.muted = !!parsed.muted;
          root.activeSlot = Number.isInteger(parsed.activeSlot)
            ? Math.max(0, Math.min(SLOT_COUNT - 1, parsed.activeSlot))
            : 0;
          if (Array.isArray(parsed.slots)) {
            root.slots = [0, 1, 2].map((idx) => normalizeSlot(idx, parsed.slots[idx]));
          }
        }
      }
    } catch (_) {
      // Safe fallback for restricted browsers
    }
  }

  function persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(root));
    } catch (_) {
      // Ignore quota errors
    }
  }

  load();

  window.PVStorage = {
    STORAGE_KEY,
    SLOT_COUNT,
    isMuted() {
      return !!root.muted;
    },
    setMuted(muted) {
      root.muted = !!muted;
      persist();
      return root.muted;
    },
    listSlots() {
      return deepClone(root.slots);
    },
    getActiveSlotIndex() {
      return root.activeSlot;
    },
    getSlot(idx) {
      const i = Math.max(0, Math.min(SLOT_COUNT - 1, idx !== undefined ? idx : root.activeSlot));
      return deepClone(root.slots[i]);
    },
    createSlot(idx, name, avatar) {
      const i = Math.max(0, Math.min(SLOT_COUNT - 1, idx));
      const slot = makeEmptySlot(i);
      slot.exists = true;
      slot.name = String(name || `Camper ${i + 1}`).trim().slice(0, 14) || `Camper ${i + 1}`;
      slot.avatar = Object.assign({}, slot.avatar, isPlainObj(avatar) ? avatar : {});
      if (!slot.avatar.back) slot.avatar.back = 'pack';
      root.slots[i] = slot;
      root.activeSlot = i;
      persist();
      return deepClone(slot);
    },
    selectSlot(idx) {
      const i = Math.max(0, Math.min(SLOT_COUNT - 1, idx));
      root.activeSlot = i;
      persist();
      return deepClone(root.slots[i]);
    },
    deleteSlot(idx) {
      const i = Math.max(0, Math.min(SLOT_COUNT - 1, idx));
      root.slots[i] = makeEmptySlot(i);
      persist();
    },
    saveActiveSlot(slotData) {
      const i = root.activeSlot;
      root.slots[i] = normalizeSlot(i, slotData);
      root.slots[i].exists = true;
      persist();
    },
    persist() {
      persist();
    }
  };
})();
