(function () {
  'use strict';

  const D = window.PVData;
  const TILE = D.TILE;
  const COLS = D.ZONE_COLS;
  const ROWS = D.ZONE_ROWS;

  function tc(gx, gy) {
    return { x: gx * TILE + TILE * 0.5, y: gy * TILE + TILE * 0.5 };
  }

  function makeZones() {
    // 1. Cabin Clearing
    const cabin = {
      id: 'cabin',
      name: 'Cabin Clearing',
      emoji: '🏡',
      grassA: '#65c466',
      grassB: '#58b35a',
      pathRects: [
        { x1: 15, y1: 16, x2: 18, y2: 17 },
        { x1: 18, y1: 11, x2: 35, y2: 13 }
      ],
      waterRects: [],
      pierRect: null,
      buildings: [
        { id: 'home_cabin', kind: 'cabin', gx: 10, gy: 4, w: 5, h: 3.5, label: 'Cozy Cabin' },
        { id: 'craft_bench', kind: 'bench', gx: 22, gy: 6, w: 2, h: 1.4, label: 'Craft Bench', interact: 'craft' },
        { id: 'wardrobe', kind: 'wardrobe', gx: 16, gy: 6, w: 1.4, h: 1.3, label: 'Disguises', interact: 'disguise' }
      ],
      trees: [
        { id: 'ct1', gx: 3, gy: 4, wood: 2, alive: true },
        { id: 'ct2', gx: 6, gy: 5, wood: 2, alive: true },
        { id: 'ct3', gx: 4, gy: 11, wood: 2, alive: true },
        { id: 'ct4', gx: 7, gy: 16, wood: 2, alive: true },
        { id: 'ct5', gx: 27, gy: 5, wood: 2, alive: true },
        { id: 'ct6', gx: 30, gy: 7, wood: 2, alive: true },
        { id: 'ct7', gx: 28, gy: 17, wood: 2, alive: true },
        { id: 'ct8', gx: 32, gy: 18, wood: 2, alive: true },
        { id: 'ct9', gx: 5, gy: 19, wood: 2, alive: true }
      ],
      berryBushes: [
        { id: 'cb1', gx: 6, gy: 8, hasBerry: true },
        { id: 'cb2', gx: 26, gy: 9, hasBerry: true },
        { id: 'cb3', gx: 25, gy: 16, hasBerry: true },
        { id: 'cb4', gx: 8, gy: 12, hasBerry: true }
      ],
      rocks: [
        { id: 'cr1', gx: 5, gy: 15, stone: 2, alive: true },
        { id: 'cr2', gx: 29, gy: 15, stone: 2, alive: true },
        { id: 'cr3', gx: 26, gy: 7, stone: 2, alive: true }
      ],
      hideBushes: [
        { id: 'ch1', gx: 24, gy: 10 }
      ],
      tents: [],
      picnics: [],
      npcs: [
        { id: 'maple', gx: 15.0, gy: 9.2 }
      ],
      signs: [
        { gx: 32, gy: 10, text: '→ Campground' }
      ],
      portals: [
        { x1: 34, y1: 10, x2: 35, y2: 14, toZone: 'campground', spawnGx: 2, spawnGy: 12 }
      ],
      ranger: null
    };

    // 2. Whispering Campground
    const campground = {
      id: 'campground',
      name: 'Whispering Campground',
      emoji: '🏕️',
      grassA: '#5ebd68',
      grassB: '#4faa5a',
      pathRects: [
        { x1: 0, y1: 11, x2: 31, y2: 13 },
        { x1: 16, y1: 1, x2: 19, y2: 23 }
      ],
      waterRects: [],
      pierRect: null,
      buildings: [],
      tents: [
        { id: 't1', gx: 6, gy: 5, color: '#f97316', stripe: '#fed7aa' },
        { id: 't2', gx: 24, gy: 5, color: '#38bdf8', stripe: '#bae6fd' },
        { id: 't3', gx: 7, gy: 16, color: '#ec4899', stripe: '#fbcfe8' },
        { id: 't4', gx: 25, gy: 16, color: '#a855f7', stripe: '#e9d5ff' }
      ],
      picnics: [
        { id: 'p1', gx: 10, gy: 7, snack: 'sandwich', taken: false },
        { id: 'p2', gx: 22, gy: 8, snack: 'smore', taken: false },
        { id: 'p3', gx: 11, gy: 17, snack: 'apple', taken: false },
        { id: 'p4', gx: 22, gy: 17, snack: 'cupcake', taken: false }
      ],
      hideBushes: [
        { id: 'hb1', gx: 13, gy: 9 },
        { id: 'hb2', gx: 20, gy: 10 },
        { id: 'hb3', gx: 13, gy: 15 },
        { id: 'hb4', gx: 21, gy: 14 },
        { id: 'hb5', gx: 5, gy: 10 },
        { id: 'hb6', gx: 29, gy: 10 },
        { id: 'hb7', gx: 15, gy: 19 },
        { id: 'hb8', gx: 20, gy: 5 }
      ],
      trees: [
        { id: 'gt1', gx: 3, gy: 3, wood: 2, alive: true },
        { id: 'gt2', gx: 31, gy: 4, wood: 2, alive: true },
        { id: 'gt3', gx: 3, gy: 19, wood: 2, alive: true },
        { id: 'gt4', gx: 31, gy: 19, wood: 2, alive: true },
        { id: 'gt5', gx: 12, gy: 3, wood: 2, alive: true },
        { id: 'gt6', gx: 23, gy: 20, wood: 2, alive: true }
      ],
      berryBushes: [
        { id: 'gb1', gx: 4, gy: 15, hasBerry: true },
        { id: 'gb2', gx: 29, gy: 15, hasBerry: true }
      ],
      rocks: [
        { id: 'gr1', gx: 30, gy: 8, stone: 2, alive: true },
        { id: 'gr2', gx: 5, gy: 20, stone: 2, alive: true }
      ],
      npcs: [
        { id: 'pippa', gx: 15, gy: 9.5 },
        { id: 'bramble', gx: 21, gy: 13.5 }
      ],
      signs: [
        { gx: 2, gy: 10, text: '← Cabin' },
        { gx: 20, gy: 20, text: '↓ Sparkle Lake' },
        { gx: 20.5, gy: 4.3, text: '↑ Town (Coming Soon!)' }
      ],
      portals: [
        { x1: 0, y1: 10, x2: 1, y2: 14, toZone: 'cabin', spawnGx: 33, spawnGy: 12 },
        { x1: 15, y1: 22, x2: 20, y2: 23, toZone: 'lake', spawnGx: 17, spawnGy: 2.5 }
      ],
      ranger: {
        x: 17 * TILE,
        y: 12 * TILE,
        angle: 0,
        alert: 'patrol', // 'patrol' | 'chase'
        alertTimer: 0,
        wpIdx: 0,
        waypoints: [
          tc(10, 12),
          tc(24, 12),
          tc(24, 15),
          tc(10, 15)
        ],
        visionRange: 215,
        visionHalfAngle: 0.56
      }
    };

    // 3. Sparkle Lake
    const lake = {
      id: 'lake',
      name: 'Sparkle Lake',
      emoji: '🎣',
      grassA: '#5bc878',
      grassB: '#4db86a',
      pathRects: [
        { x1: 16, y1: 0, x2: 19, y2: 10 },
        { x1: 8, y1: 7, x2: 28, y2: 9 }
      ],
      waterRects: [
        { x1: 6, y1: 12, x2: 29, y2: 21 }
      ],
      pierRect: { x1: 16, y1: 10, x2: 19, y2: 16 },
      buildings: [
        { id: 'shop_stall', kind: 'shop', gx: 9, gy: 4.2, w: 4.2, h: 2.4, label: 'Camp Shop', interact: 'shop' }
      ],
      tents: [],
      picnics: [],
      hideBushes: [],
      trees: [
        { id: 'lt1', gx: 3, gy: 4, wood: 2, alive: true },
        { id: 'lt2', gx: 29, gy: 4, wood: 2, alive: true },
        { id: 'lt3', gx: 3, gy: 13, wood: 2, alive: true },
        { id: 'lt4', gx: 32, gy: 14, wood: 2, alive: true },
        { id: 'lt5', gx: 4, gy: 19, wood: 2, alive: true },
        { id: 'lt6', gx: 31, gy: 19, wood: 2, alive: true }
      ],
      berryBushes: [
        { id: 'lb1', gx: 25, gy: 5, hasBerry: true },
        { id: 'lb2', gx: 4, gy: 9, hasBerry: true }
      ],
      rocks: [
        { id: 'lr1', gx: 28, gy: 10, stone: 2, alive: true },
        { id: 'lr2', gx: 6, gy: 10, stone: 2, alive: true }
      ],
      npcs: [
        { id: 'barnaby', gx: 11.2, gy: 8.5 },
        { id: 'waffles', gx: 21, gy: 10.6 },
        { id: 'pebble', gx: 26, gy: 9.5 }
      ],
      signs: [
        { gx: 20.5, gy: 4.3, text: '↑ Campground' },
        { gx: 30, gy: 8, text: '→ Crystal Cave (Soon!)' }
      ],
      portals: [
        { x1: 15, y1: 0, x2: 20, y2: 1, toZone: 'campground', spawnGx: 17.5, spawnGy: 20.5 }
      ],
      ranger: null,
      fishShadows: [
        { x: 11 * TILE, y: 15 * TILE, r: 10, dir: 1, spd: 26, phase: 0 },
        { x: 23 * TILE, y: 16 * TILE, r: 12, dir: -1, spd: 22, phase: 1.5 },
        { x: 15 * TILE, y: 18.5 * TILE, r: 14, dir: 1, spd: 18, phase: 2.8 },
        { x: 25 * TILE, y: 14.5 * TILE, r: 9, dir: -1, spd: 30, phase: 4.1 }
      ]
    };

    return { cabin, campground, lake };
  }

  function inRect(gx, gy, r) {
    return gx >= r.x1 && gx <= r.x2 && gy >= r.y1 && gy <= r.y2;
  }

  function isWaterBlocked(zone, px, py) {
    const gx = px / TILE;
    const gy = py / TILE;
    if (zone.pierRect && gx >= zone.pierRect.x1 && gx <= zone.pierRect.x2 + 1 && gy >= zone.pierRect.y1 && gy <= zone.pierRect.y2 + 0.7) {
      return false;
    }
    for (let i = 0; i < zone.waterRects.length; i += 1) {
      const w = zone.waterRects[i];
      if (gx >= w.x1 && gx <= w.x2 + 1 && gy >= w.y1 && gy <= w.y2 + 1) return true;
    }
    return false;
  }

  function isSolidAt(zone, px, py, placedItems) {
    // World boundary walls (leave a little padding)
    if (px < TILE * 0.9 || px > (COLS - 0.9) * TILE || py < TILE * 1.1 || py > (ROWS - 0.9) * TILE) {
      return true;
    }
    if (isWaterBlocked(zone, px, py)) return true;

    const r = 13;
    // Buildings
    for (let i = 0; i < zone.buildings.length; i += 1) {
      const b = zone.buildings[i];
      if (px > b.gx * TILE - r && px < (b.gx + b.w) * TILE + r &&
          py > (b.gy + 0.5) * TILE - r && py < (b.gy + b.h) * TILE + r * 0.6) {
        return true;
      }
    }
    // Tents
    for (let i = 0; i < zone.tents.length; i += 1) {
      const t = zone.tents[i];
      const cx = (t.gx + 1) * TILE;
      const cy = (t.gy + 1) * TILE;
      if (Math.hypot(px - cx, py - cy) < 38) return true;
    }
    // Picnic tables
    for (let i = 0; i < zone.picnics.length; i += 1) {
      const p = zone.picnics[i];
      const cx = (p.gx + 0.5) * TILE;
      const cy = (p.gy + 0.5) * TILE;
      if (Math.abs(px - cx) < 32 && Math.abs(py - cy) < 22) return true;
    }
    // Live trees
    for (let i = 0; i < zone.trees.length; i += 1) {
      const tr = zone.trees[i];
      if (!tr.alive) continue;
      const cx = tr.gx * TILE + TILE * 0.5;
      const cy = tr.gy * TILE + TILE * 0.62;
      if (Math.hypot(px - cx, py - cy) < 20) return true;
    }
    // Live rocks
    for (let i = 0; i < zone.rocks.length; i += 1) {
      const rk = zone.rocks[i];
      if (!rk.alive) continue;
      const cx = rk.gx * TILE + TILE * 0.5;
      const cy = rk.gy * TILE + TILE * 0.5;
      if (Math.hypot(px - cx, py - cy) < 21) return true;
    }
    // Non-walkable placed yard items in cabin clearing
    if (zone.id === 'cabin' && Array.isArray(placedItems)) {
      for (let i = 0; i < placedItems.length; i += 1) {
        const pi = placedItems[i];
        const def = D.BUILD_MAP[pi.type];
        if (!def || def.walkable) continue;
        const cx = pi.gx * TILE + TILE * 0.5;
        const cy = pi.gy * TILE + TILE * 0.5;
        if (Math.abs(px - cx) < 23 && Math.abs(py - cy) < 23) return true;
      }
    }
    return false;
  }

  function isHiddenInBush(zone, px, py) {
    for (let i = 0; i < zone.hideBushes.length; i += 1) {
      const b = zone.hideBushes[i];
      if (Math.hypot(px - (b.gx * TILE + TILE * 0.5), py - (b.gy * TILE + TILE * 0.5)) < 36) {
        return b;
      }
    }
    return null;
  }

  function isNearPierEdge(zone, px, py) {
    if (!zone.pierRect) return false;
    const pr = zone.pierRect;
    const gx = px / TILE;
    const gy = py / TILE;
    return gx >= pr.x1 - 0.2 && gx <= pr.x2 + 1.2 && gy >= pr.y2 - 1.2 && gy <= pr.y2 + 1.2;
  }

  function regrowAll(zones) {
    Object.keys(zones).forEach((zk) => {
      const z = zones[zk];
      z.trees.forEach((t) => { t.alive = true; t.wood = 2; });
      z.berryBushes.forEach((b) => { b.hasBerry = true; });
      z.rocks.forEach((r) => { r.alive = true; r.stone = 2; });
      z.picnics.forEach((p) => { p.taken = false; });
    });
  }

  window.PVZones = {
    makeZones,
    inRect,
    isSolidAt,
    isHiddenInBush,
    isNearPierEdge,
    regrowAll
  };
})();
