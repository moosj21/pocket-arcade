(function () {
  'use strict';

  const STORAGE_KEY = 'pocket-arcade-save-v1';

  const DEFAULT_STATE = {
    muted: false,
    puddlePiggy: {
      splashes: 0,
      ducks: 0,
      unlockedHats: ['none'],
      equippedHat: 'none'
    },
    starlightUnicorn: {
      bestScore: 0,
      stars: 0,
      unlockedCoats: ['pearl'],
      equippedCoat: 'pearl',
      unlockedCrowns: ['tiara'],
      equippedCrown: 'tiara',
      unlockedTrails: ['rainbow'],
      equippedTrail: 'rainbow'
    },
    blockyDash: {
      bestScore: 0,
      emeralds: 0,
      unlockedSkins: ['builder'],
      equippedSkin: 'builder'
    },
    melodyHop: {
      bestScore: 0,
      perfects: 0,
      songsPlayed: 0
    },
    juicySlice: {
      bestScore: 0,
      totalSliced: 0
    },
    castleStudio: {
      artworks: 0
    },
    candyRope: {
      levelStars: {},
      totalStars: 0
    },
    swoopHills: {
      bestScore: 0,
      maxIslands: 0
    },
    wobbleWheels: {
      completedLevels: [],
      bestTimes: {}
    },
    snakeArena: {
      bestLength: 0,
      coins: 0,
      unlockedSkins: ['neon'],
      equippedSkin: 'neon'
    },
    rocketHop: {
      bestHeight: 0,
      stars: 0
    },
    flappyFizz: {
      bestScore: 0,
      medals: 0,
      unlockedBirds: ['sunny'],
      equippedBird: 'sunny'
    },
    starBlaster: {
      bestScore: 0,
      maxWave: 1
    },
    superHopper: {
      completedLevels: [],
      coins: 0,
      customLevels: []
    },
    brainBoost: {
      stars: 0,
      streak: 0
    },
    fruitMerge: {
      bestScore: 0,
      bestTier: 0,
      merges: 0
    },
    waterSort: {
      completedLevels: [],
      bestStars: 0
    },
    blockStack: {
      bestScore: 0,
      bestLines: 0,
      mode: 'chill'
    },
    neonHockey: {
      wins: 0,
      bestStreak: 0,
      mode: 'chill'
    },
    miniRally: {
      bestPlaces: {},
      wins: 0,
      races: 0
    },
    critterBop: {
      bestScore: 0,
      bestCombo: 0,
      totalBops: 0
    },
    entitlements: {
      starterPack: true
    }
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function mergeDefaults(target, defaults) {
    const out = deepClone(defaults);
    if (!isPlainObject(target)) return out;
    Object.keys(defaults).forEach((key) => {
      const defVal = defaults[key];
      const val = target[key];
      if (Array.isArray(defVal)) {
        out[key] = Array.isArray(val) ? deepClone(val) : defVal.slice();
      } else if (isPlainObject(defVal)) {
        if (Object.keys(defVal).length === 0) {
          // Open-ended map (e.g., levelStars, bestTimes): preserve all saved keys
          out[key] = isPlainObject(val) ? deepClone(val) : {};
        } else {
          out[key] = mergeDefaults(val, defVal);
        }
      } else if (typeof val === typeof defVal) {
        out[key] = val;
      }
    });
    return out;
  }

  let memoryState = deepClone(DEFAULT_STATE);

  function load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        memoryState = mergeDefaults(JSON.parse(raw), DEFAULT_STATE);
      }
    } catch (_) {
      // Safe fallback for restricted Safari / private mode contexts
    }
    return deepClone(memoryState);
  }

  function persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryState));
    } catch (_) {
      // Ignore quota or privacy errors
    }
  }

  load();

  window.ArcadeStorage = {
    getState() {
      return deepClone(memoryState);
    },
    isMuted() {
      return !!memoryState.muted;
    },
    setMuted(muted) {
      memoryState.muted = !!muted;
      persist();
      return memoryState.muted;
    },
    getSection(name) {
      if (!memoryState[name]) return null;
      return deepClone(memoryState[name]);
    },
    updateSection(name, patch) {
      if (!memoryState[name] || !isPlainObject(patch)) {
        return null;
      }
      memoryState[name] = Object.assign({}, memoryState[name], deepClone(patch));
      persist();
      return deepClone(memoryState[name]);
    },
    hasEntitlement(packId) {
      return !!(memoryState.entitlements && memoryState.entitlements[packId]);
    }
  };
})();
