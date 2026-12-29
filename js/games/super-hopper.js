(function () {
  'use strict';

  window.Games = window.Games || {};

  const DEFAULT_EDITOR_COLS = 60;
  const ROWS = 12;
  const MAX_PARTICLES = 60;
  const MAX_CUSTOM_SLOTS = 5;

  // Tile IDs
  const T_EMPTY = 0;
  const T_GRASS = 1;
  const T_BRICK = 2;
  const T_QBLOCK = 3;
  const T_COIN = 4;
  const T_SPRING = 5;
  const T_CRITTER = 6;
  const T_LAVA = 7;
  const T_GOAL = 8;
  const T_USED = 9;

  // Physics in tile units per second so gameplay matches on every screen size
  const GRAVITY = 38;
  const JUMP_VEL = -15.9;
  const SPRING_VEL = -23.2;
  const MOVE_SPEED = 6.7;
  const PLAYER_W = 0.68;
  const PLAYER_H = 0.86;

  const WORLDS = [
    { id: 1, name: 'Green Meadow', icon: '🌿', tabLabel: '🌿 World 1' },
    { id: 2, name: 'Sunset Canyon', icon: '🌅', tabLabel: '🌅 World 2' },
    { id: 3, name: 'Starlight Sky', icon: '🌌', tabLabel: '🌌 World 3' }
  ];

  const PALETTE = [
    { id: T_GRASS, name: 'Grass', icon: '🟩' },
    { id: T_BRICK, name: 'Brick', icon: '🧱' },
    { id: T_QBLOCK, name: '? Block', icon: '❓' },
    { id: T_COIN, name: 'Coin', icon: '🪙' },
    { id: T_SPRING, name: 'Spring', icon: '🌀' },
    { id: T_CRITTER, name: 'Critter', icon: '👾' },
    { id: T_LAVA, name: 'Lava', icon: '🌋' },
    { id: T_GOAL, name: 'Goal', icon: '🏁' },
    { id: T_EMPTY, name: 'Erase', icon: '🧽' }
  ];

  function getCols(g) {
    return g && g[0] ? g[0].length : 36;
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function makeEmptyGrid(cols) {
    const width = typeof cols === 'number' && cols > 0 ? cols : DEFAULT_EDITOR_COLS;
    const g = [];
    for (let r = 0; r < ROWS; r += 1) {
      g.push(new Array(width).fill(T_EMPTY));
    }
    return g;
  }

  function cloneGrid(g) {
    return g.map((row) => row.slice());
  }

  function fillRect(g, c1, r1, c2, r2, tile) {
    const maxC = getCols(g);
    for (let r = r1; r <= r2; r += 1) {
      if (r < 0 || r >= ROWS) continue;
      for (let c = c1; c <= c2; c += 1) {
        if (c < 0 || c >= maxC) continue;
        g[r][c] = tile;
      }
    }
  }

  function coinLine(g, r, c1, c2) {
    fillRect(g, c1, r, c2, r, T_COIN);
  }

  function buildLevels() {
    const levels = [];

    // =========================================================================
    // WORLD 1: GREEN MEADOW (Levels 1–6, 56–60 cols)
    // =========================================================================

    // Level 1: Sunny Meadow (56 cols)
    {
      const g = makeEmptyGrid(56);
      fillRect(g, 0, 10, 15, 11, T_GRASS);
      fillRect(g, 18, 10, 29, 11, T_GRASS);
      fillRect(g, 32, 10, 41, 11, T_GRASS);
      fillRect(g, 44, 10, 55, 11, T_GRASS);

      // Opening coin trail and ? blocks
      g[7][6] = T_QBLOCK;
      fillRect(g, 8, 7, 10, 7, T_BRICK);
      g[7][9] = T_QBLOCK;
      coinLine(g, 6, 8, 10);
      g[9][13] = T_CRITTER;

      // Gap 1 coins
      g[8][16] = T_COIN;
      g[8][17] = T_COIN;

      // Mid spring bonus bridge
      g[9][21] = T_SPRING;
      fillRect(g, 23, 6, 27, 6, T_BRICK);
      coinLine(g, 5, 23, 27);
      g[9][26] = T_CRITTER;

      // Gap 2 coins
      g[8][30] = T_COIN;
      g[8][31] = T_COIN;

      // Meadow garden section
      fillRect(g, 34, 7, 38, 7, T_BRICK);
      g[7][36] = T_QBLOCK;
      coinLine(g, 6, 34, 38);
      g[9][37] = T_CRITTER;
      g[9][40] = T_SPRING;

      // Final victory meadow
      g[7][42] = T_COIN;
      g[7][43] = T_COIN;
      fillRect(g, 46, 8, 49, 8, T_BRICK);
      coinLine(g, 7, 46, 49);
      g[9][48] = T_CRITTER;
      g[9][53] = T_GOAL;
      levels.push({ id: 1, world: 1, name: 'Sunny Meadow', grid: g });
    }

    // Level 2: Brick Bridges (56 cols)
    {
      const g = makeEmptyGrid(56);
      fillRect(g, 0, 10, 8, 11, T_GRASS);
      fillRect(g, 9, 11, 16, 11, T_LAVA);
      fillRect(g, 11, 9, 14, 9, T_BRICK);
      coinLine(g, 8, 12, 13);

      fillRect(g, 17, 10, 24, 11, T_GRASS);
      g[7][19] = T_QBLOCK;
      g[7][22] = T_QBLOCK;
      g[9][21] = T_CRITTER;

      // Second lava crossing with upper reward route
      fillRect(g, 25, 11, 35, 11, T_LAVA);
      fillRect(g, 26, 8, 29, 8, T_BRICK);
      coinLine(g, 7, 27, 28);
      fillRect(g, 31, 9, 33, 9, T_BRICK);
      g[8][32] = T_COIN;

      // Mid rest island + spring launch
      fillRect(g, 36, 10, 42, 11, T_GRASS);
      g[9][39] = T_CRITTER;
      g[9][41] = T_SPRING;

      // Final lava bridge gauntlet
      fillRect(g, 43, 11, 48, 11, T_LAVA);
      fillRect(g, 44, 6, 47, 6, T_BRICK);
      coinLine(g, 5, 44, 47);

      fillRect(g, 49, 10, 55, 11, T_GRASS);
      fillRect(g, 50, 7, 51, 7, T_BRICK);
      g[7][50] = T_QBLOCK;
      g[9][53] = T_GOAL;
      levels.push({ id: 2, world: 1, name: 'Brick Bridges', grid: g });
    }

    // Level 3: Spring Canyon (58 cols)
    {
      const g = makeEmptyGrid(58);
      fillRect(g, 0, 10, 7, 11, T_GRASS);
      g[9][6] = T_SPRING;

      // Elevated plateau 1
      fillRect(g, 9, 6, 15, 11, T_GRASS);
      coinLine(g, 5, 10, 12);
      g[5][13] = T_CRITTER;

      // Drop to canyon floor
      fillRect(g, 18, 10, 22, 11, T_GRASS);
      g[9][21] = T_SPRING;

      // High brick deck over lava
      fillRect(g, 23, 11, 35, 11, T_LAVA);
      fillRect(g, 24, 5, 28, 5, T_BRICK);
      coinLine(g, 4, 25, 27);
      g[2][26] = T_QBLOCK;
      fillRect(g, 30, 8, 33, 8, T_BRICK);
      g[7][32] = T_SPRING;

      // Second canyon mesa
      fillRect(g, 35, 5, 41, 11, T_GRASS);
      coinLine(g, 4, 36, 38);
      g[4][39] = T_CRITTER;

      // Stepping stones and final launch
      fillRect(g, 44, 9, 48, 11, T_GRASS);
      g[8][47] = T_SPRING;
      fillRect(g, 49, 11, 50, 11, T_LAVA);
      fillRect(g, 51, 6, 57, 11, T_GRASS);
      coinLine(g, 5, 51, 53);
      g[5][55] = T_GOAL;
      levels.push({ id: 3, world: 1, name: 'Spring Canyon', grid: g });
    }

    // Level 4: Critter Parade (58 cols)
    {
      const g = makeEmptyGrid(58);
      fillRect(g, 0, 10, 57, 11, T_GRASS);

      // Parade of critters with elevated bypass bridges
      g[9][9] = T_CRITTER;
      g[9][13] = T_CRITTER;
      g[9][18] = T_CRITTER;
      g[9][24] = T_CRITTER;
      g[9][29] = T_CRITTER;
      g[9][36] = T_CRITTER;
      g[9][41] = T_CRITTER;
      g[9][47] = T_CRITTER;
      g[9][50] = T_CRITTER;

      // Overhead play zone 1
      fillRect(g, 7, 7, 12, 7, T_BRICK);
      g[7][9] = T_QBLOCK;
      coinLine(g, 6, 8, 11);
      g[9][15] = T_SPRING;

      // High sky boardwalk
      fillRect(g, 17, 5, 25, 5, T_BRICK);
      coinLine(g, 4, 18, 24);
      g[5][21] = T_QBLOCK;

      // Mid terrace
      fillRect(g, 28, 7, 32, 7, T_BRICK);
      g[7][30] = T_QBLOCK;
      g[9][34] = T_SPRING;

      // High coin run over final parade
      fillRect(g, 36, 5, 44, 5, T_BRICK);
      coinLine(g, 4, 37, 43);
      fillRect(g, 46, 7, 49, 8, T_BRICK);
      g[6][47] = T_COIN;
      g[6][48] = T_COIN;
      g[9][55] = T_GOAL;
      levels.push({ id: 4, world: 1, name: 'Critter Parade', grid: g });
    }

    // Level 5: Rolling Hills (60 cols)
    {
      const g = makeEmptyGrid(60);
      fillRect(g, 0, 10, 7, 11, T_GRASS);
      fillRect(g, 8, 8, 14, 11, T_GRASS);
      coinLine(g, 7, 9, 11);
      g[7][12] = T_CRITTER;

      fillRect(g, 15, 6, 21, 11, T_GRASS);
      g[3][18] = T_QBLOCK;
      coinLine(g, 5, 16, 17);
      coinLine(g, 5, 19, 20);

      // Gentle valley with brick stepping pad
      fillRect(g, 24, 9, 29, 11, T_GRASS);
      g[8][27] = T_CRITTER;
      fillRect(g, 31, 7, 34, 7, T_BRICK);
      coinLine(g, 6, 32, 33);

      // Second big hill
      fillRect(g, 36, 10, 41, 11, T_GRASS);
      g[9][40] = T_SPRING;
      fillRect(g, 43, 6, 48, 11, T_GRASS);
      coinLine(g, 5, 44, 46);
      g[5][47] = T_CRITTER;

      // Downhill sprint to victory
      fillRect(g, 50, 8, 53, 11, T_GRASS);
      coinLine(g, 7, 51, 52);
      fillRect(g, 54, 10, 59, 11, T_GRASS);
      g[9][57] = T_GOAL;
      levels.push({ id: 5, world: 1, name: 'Rolling Hills', grid: g });
    }

    // Level 6: Meadow Castle (60 cols)
    {
      const g = makeEmptyGrid(60);
      fillRect(g, 0, 10, 7, 11, T_GRASS);
      g[9][6] = T_SPRING;

      // Outer moat + castle wall 1
      fillRect(g, 8, 11, 16, 11, T_LAVA);
      fillRect(g, 9, 6, 14, 10, T_BRICK);
      coinLine(g, 5, 10, 13);
      g[3][11] = T_QBLOCK;

      // Courtyard crossing
      fillRect(g, 17, 10, 27, 11, T_GRASS);
      g[7][20] = T_QBLOCK;
      g[7][23] = T_QBLOCK;
      g[9][22] = T_CRITTER;
      g[9][26] = T_SPRING;

      // Upper battlements over inner moat
      fillRect(g, 28, 11, 41, 11, T_LAVA);
      fillRect(g, 29, 5, 34, 5, T_BRICK);
      coinLine(g, 4, 30, 33);
      fillRect(g, 36, 7, 40, 7, T_BRICK);
      g[6][38] = T_CRITTER;
      g[6][39] = T_SPRING;

      // Castle keep stairs & crown flag
      fillRect(g, 42, 10, 48, 11, T_GRASS);
      g[9][46] = T_CRITTER;
      fillRect(g, 49, 8, 52, 11, T_BRICK);
      coinLine(g, 7, 50, 51);
      fillRect(g, 53, 6, 59, 11, T_BRICK);
      fillRect(g, 53, 6, 59, 6, T_GRASS);
      g[5][57] = T_GOAL;
      levels.push({ id: 6, world: 1, name: 'Meadow Castle', grid: g });
    }

    // =========================================================================
    // WORLD 2: SUNSET CANYON (Levels 7–12, 60–64 cols)
    // =========================================================================

    // Level 7: Red Rock Trail (60 cols)
    {
      const g = makeEmptyGrid(60);
      fillRect(g, 0, 10, 8, 11, T_GRASS);
      g[7][6] = T_QBLOCK;

      fillRect(g, 11, 9, 18, 11, T_GRASS);
      g[8][14] = T_CRITTER;
      coinLine(g, 7, 12, 15);

      // Canyon notch with lava
      fillRect(g, 19, 11, 24, 11, T_LAVA);
      fillRect(g, 20, 8, 22, 8, T_BRICK);
      g[7][21] = T_COIN;

      // Broad red rock mesa
      fillRect(g, 25, 10, 34, 11, T_GRASS);
      g[9][28] = T_CRITTER;
      g[9][32] = T_SPRING;
      fillRect(g, 35, 6, 41, 6, T_BRICK);
      coinLine(g, 5, 35, 41);
      g[6][38] = T_QBLOCK;

      // Lower bypass + canyon jump
      fillRect(g, 37, 10, 44, 11, T_GRASS);
      g[9][41] = T_CRITTER;
      fillRect(g, 45, 11, 50, 11, T_LAVA);
      fillRect(g, 47, 9, 48, 9, T_BRICK);
      g[8][47] = T_COIN;
      g[8][48] = T_COIN;

      // Finish ledge
      fillRect(g, 51, 8, 59, 11, T_GRASS);
      fillRect(g, 53, 5, 55, 5, T_BRICK);
      coinLine(g, 4, 53, 55);
      g[7][57] = T_GOAL;
      levels.push({ id: 7, world: 2, name: 'Red Rock Trail', grid: g });
    }

    // Level 8: Lava Bridges (60 cols)
    {
      const g = makeEmptyGrid(60);
      fillRect(g, 0, 10, 6, 11, T_GRASS);
      fillRect(g, 7, 11, 51, 11, T_LAVA);

      // Bridge 1
      fillRect(g, 9, 9, 14, 9, T_BRICK);
      coinLine(g, 8, 10, 13);

      // Pillar island 1
      fillRect(g, 17, 10, 21, 10, T_GRASS);
      g[7][19] = T_QBLOCK;
      g[9][20] = T_SPRING;

      // Upper catwalk bridge 2
      fillRect(g, 23, 6, 29, 6, T_BRICK);
      coinLine(g, 5, 24, 28);
      g[5][26] = T_CRITTER;

      // Mid canyon safe bridge
      fillRect(g, 32, 9, 36, 9, T_BRICK);
      coinLine(g, 8, 33, 35);

      // Pillar island 2 + sprint bridges
      fillRect(g, 39, 10, 43, 10, T_GRASS);
      g[9][41] = T_CRITTER;
      fillRect(g, 45, 8, 49, 8, T_BRICK);
      coinLine(g, 7, 46, 48);

      // Final sunset cliff
      fillRect(g, 52, 9, 59, 11, T_GRASS);
      g[6][54] = T_QBLOCK;
      g[8][57] = T_GOAL;
      levels.push({ id: 8, world: 2, name: 'Lava Bridges', grid: g });
    }

    // Level 9: Double Springs (62 cols)
    {
      const g = makeEmptyGrid(62);
      fillRect(g, 0, 10, 7, 11, T_GRASS);
      g[9][6] = T_SPRING;

      // First spring hop to mid spire
      fillRect(g, 9, 7, 13, 11, T_GRASS);
      coinLine(g, 6, 10, 11);
      g[6][12] = T_SPRING;

      // High spire top!
      fillRect(g, 15, 4, 20, 4, T_BRICK);
      coinLine(g, 3, 16, 19);

      // Safety canyon bed below
      fillRect(g, 14, 10, 24, 11, T_GRASS);
      g[9][19] = T_CRITTER;
      g[9][23] = T_SPRING;

      // Twin-route spring arena
      fillRect(g, 25, 11, 37, 11, T_LAVA);
      fillRect(g, 26, 7, 30, 7, T_BRICK);
      g[6][29] = T_SPRING;
      fillRect(g, 32, 4, 36, 4, T_BRICK);
      coinLine(g, 3, 33, 35);
      g[4][34] = T_QBLOCK;

      // Mid landing + double spring climb 2
      fillRect(g, 38, 10, 45, 11, T_GRASS);
      g[9][41] = T_CRITTER;
      g[9][44] = T_SPRING;

      fillRect(g, 47, 7, 51, 11, T_GRASS);
      g[6][50] = T_SPRING;
      fillRect(g, 52, 11, 53, 11, T_LAVA);

      // Summit victory plateau
      fillRect(g, 54, 5, 61, 11, T_GRASS);
      coinLine(g, 4, 55, 57);
      g[4][59] = T_GOAL;
      levels.push({ id: 9, world: 2, name: 'Double Springs', grid: g });
    }

    // Level 10: Block Towers (62 cols)
    {
      const g = makeEmptyGrid(62);
      fillRect(g, 0, 10, 7, 11, T_GRASS);
      fillRect(g, 8, 11, 52, 11, T_LAVA);

      // Tower 1 (stepped bricks)
      fillRect(g, 9, 8, 12, 10, T_BRICK);
      g[7][10] = T_COIN;
      g[7][11] = T_COIN;

      // Tower 2 (tall with ? block alcove)
      fillRect(g, 15, 6, 20, 10, T_BRICK);
      g[3][17] = T_QBLOCK;
      g[3][18] = T_QBLOCK;
      coinLine(g, 5, 16, 19);
      g[5][19] = T_SPRING;

      // Tower 3 (floating upper cap)
      fillRect(g, 22, 4, 26, 4, T_BRICK);
      coinLine(g, 3, 23, 25);
      fillRect(g, 23, 8, 28, 10, T_BRICK);
      g[7][25] = T_CRITTER;

      // Tower 4 (wide battlement)
      fillRect(g, 31, 9, 37, 10, T_BRICK);
      g[8][34] = T_CRITTER;
      g[8][36] = T_SPRING;

      // Tower 5 (high watchtower)
      fillRect(g, 39, 5, 44, 10, T_BRICK);
      coinLine(g, 4, 40, 43);
      g[2][42] = T_QBLOCK;

      // Stepping tower 6 to finish cliff
      fillRect(g, 47, 8, 50, 10, T_BRICK);
      coinLine(g, 7, 48, 49);
      fillRect(g, 53, 9, 61, 11, T_GRASS);
      g[8][59] = T_GOAL;
      levels.push({ id: 10, world: 2, name: 'Block Towers', grid: g });
    }

    // Level 11: Critter Valley (64 cols)
    {
      const g = makeEmptyGrid(64);
      fillRect(g, 0, 10, 63, 11, T_GRASS);

      // Wide valley brimming with critters on lower floor
      g[9][9] = T_CRITTER;
      g[9][14] = T_CRITTER;
      g[9][19] = T_CRITTER;
      g[9][24] = T_CRITTER;
      g[9][30] = T_CRITTER;
      g[9][35] = T_CRITTER;
      g[9][40] = T_CRITTER;
      g[9][46] = T_CRITTER;
      g[9][52] = T_CRITTER;
      g[9][55] = T_CRITTER;

      // Safe elevated ledges and Star Power ? blocks
      fillRect(g, 7, 7, 12, 7, T_BRICK);
      g[7][9] = T_QBLOCK;
      coinLine(g, 6, 8, 11);

      g[9][16] = T_SPRING;
      fillRect(g, 18, 5, 25, 5, T_BRICK);
      coinLine(g, 4, 19, 24);
      g[5][22] = T_QBLOCK;

      fillRect(g, 28, 7, 34, 7, T_BRICK);
      g[7][31] = T_QBLOCK;
      coinLine(g, 6, 29, 33);

      g[9][37] = T_SPRING;
      fillRect(g, 39, 5, 47, 5, T_BRICK);
      coinLine(g, 4, 40, 46);
      g[5][43] = T_QBLOCK;

      fillRect(g, 50, 7, 55, 7, T_BRICK);
      coinLine(g, 6, 51, 54);

      g[9][61] = T_GOAL;
      levels.push({ id: 11, world: 2, name: 'Critter Valley', grid: g });
    }

    // Level 12: Sunset Fortress (64 cols)
    {
      const g = makeEmptyGrid(64);
      fillRect(g, 0, 10, 7, 11, T_GRASS);
      g[9][6] = T_SPRING;

      // Outer moat + fortress gatehouse
      fillRect(g, 8, 11, 20, 11, T_LAVA);
      fillRect(g, 9, 6, 15, 10, T_BRICK);
      g[5][12] = T_CRITTER;
      coinLine(g, 5, 10, 11);
      g[3][13] = T_QBLOCK;

      // Suspended drawbridge
      fillRect(g, 17, 8, 19, 8, T_BRICK);
      g[7][18] = T_COIN;

      // Main courtyard
      fillRect(g, 21, 10, 31, 11, T_GRASS);
      g[7][24] = T_QBLOCK;
      g[9][26] = T_CRITTER;
      g[9][30] = T_SPRING;

      // Twin sky-bridges over magma moat
      fillRect(g, 32, 11, 47, 11, T_LAVA);
      fillRect(g, 33, 5, 39, 5, T_BRICK);
      coinLine(g, 4, 34, 38);
      fillRect(g, 41, 7, 46, 7, T_BRICK);
      g[6][43] = T_CRITTER;
      g[6][45] = T_SPRING;

      // Fortress keep ascent
      fillRect(g, 48, 10, 53, 11, T_GRASS);
      fillRect(g, 51, 8, 54, 11, T_BRICK);
      coinLine(g, 7, 52, 53);
      fillRect(g, 55, 6, 63, 11, T_BRICK);
      fillRect(g, 55, 6, 63, 6, T_GRASS);
      coinLine(g, 5, 56, 58);
      g[5][61] = T_GOAL;
      levels.push({ id: 12, world: 2, name: 'Sunset Fortress', grid: g });
    }

    // =========================================================================
    // WORLD 3: STARLIGHT SKY (Levels 13–18, 64–68 cols)
    // =========================================================================

    // Level 13: Cloud Walk (64 cols)
    {
      const g = makeEmptyGrid(64);
      fillRect(g, 0, 10, 7, 11, T_GRASS);
      g[9][6] = T_SPRING;

      // Floating cloud decks across twilight void
      fillRect(g, 9, 7, 15, 7, T_BRICK);
      coinLine(g, 6, 10, 14);

      fillRect(g, 18, 9, 23, 9, T_GRASS);
      g[8][21] = T_CRITTER;
      g[8][22] = T_SPRING;

      fillRect(g, 25, 5, 32, 5, T_BRICK);
      coinLine(g, 4, 26, 31);
      g[5][28] = T_QBLOCK;

      fillRect(g, 35, 7, 40, 7, T_GRASS);
      g[6][38] = T_CRITTER;

      fillRect(g, 43, 9, 48, 9, T_BRICK);
      coinLine(g, 8, 44, 46);
      g[8][47] = T_SPRING;

      fillRect(g, 50, 6, 54, 6, T_BRICK);
      coinLine(g, 5, 51, 53);

      fillRect(g, 57, 8, 63, 11, T_GRASS);
      g[7][61] = T_GOAL;
      levels.push({ id: 13, world: 3, name: 'Cloud Walk', grid: g });
    }

    // Level 14: Sky Citadel (64 cols)
    {
      const g = makeEmptyGrid(64);
      fillRect(g, 0, 10, 6, 11, T_GRASS);
      g[9][5] = T_SPRING;
      fillRect(g, 7, 11, 55, 11, T_LAVA);

      // Floating citadel wing 1
      fillRect(g, 8, 6, 14, 6, T_BRICK);
      coinLine(g, 5, 9, 13);
      g[5][11] = T_CRITTER;

      // Central tower jump
      fillRect(g, 17, 8, 20, 8, T_BRICK);
      g[7][19] = T_SPRING;

      // High treasury balcony
      fillRect(g, 22, 4, 29, 4, T_BRICK);
      coinLine(g, 3, 23, 28);
      g[4][25] = T_QBLOCK;
      g[4][26] = T_QBLOCK;

      // Lower citadel courtyard
      fillRect(g, 31, 8, 38, 10, T_BRICK);
      g[7][34] = T_CRITTER;
      g[7][37] = T_SPRING;

      // Sky bridge & twin spires
      fillRect(g, 40, 5, 45, 5, T_BRICK);
      coinLine(g, 4, 41, 44);
      fillRect(g, 48, 7, 53, 7, T_BRICK);
      g[6][50] = T_CRITTER;
      g[6][52] = T_SPRING;

      // Royal pinnacle
      fillRect(g, 56, 6, 63, 11, T_GRASS);
      coinLine(g, 5, 57, 59);
      g[5][61] = T_GOAL;
      levels.push({ id: 14, world: 3, name: 'Sky Citadel', grid: g });
    }

    // Level 15: Star Bridges (66 cols)
    {
      const g = makeEmptyGrid(66);
      fillRect(g, 0, 10, 7, 11, T_GRASS);
      fillRect(g, 10, 9, 16, 9, T_BRICK);
      coinLine(g, 7, 11, 15);
      g[8][15] = T_SPRING;

      // Upper star arch 1
      fillRect(g, 18, 5, 24, 5, T_BRICK);
      coinLine(g, 4, 19, 23);
      g[5][21] = T_QBLOCK;

      // Mid safe star shrine island
      fillRect(g, 27, 8, 35, 11, T_GRASS);
      g[5][31] = T_QBLOCK;
      g[7][30] = T_CRITTER;
      g[7][34] = T_SPRING;

      // High star arch 2
      fillRect(g, 37, 5, 43, 5, T_BRICK);
      coinLine(g, 4, 38, 42);

      // Stepping bridges
      fillRect(g, 46, 8, 50, 8, T_BRICK);
      coinLine(g, 7, 47, 49);
      fillRect(g, 53, 9, 56, 9, T_BRICK);
      g[8][55] = T_SPRING;

      // Final starlight deck
      fillRect(g, 58, 7, 65, 11, T_GRASS);
      coinLine(g, 6, 59, 61);
      g[6][63] = T_GOAL;
      levels.push({ id: 15, world: 3, name: 'Star Bridges', grid: g });
    }

    // Level 16: Spring Summits (66 cols)
    {
      const g = makeEmptyGrid(66);
      fillRect(g, 0, 10, 7, 11, T_GRASS);
      g[9][6] = T_SPRING;

      // Ascending spring summits
      fillRect(g, 9, 7, 13, 11, T_GRASS);
      g[6][12] = T_SPRING;

      fillRect(g, 15, 4, 21, 4, T_BRICK);
      coinLine(g, 3, 16, 20);
      g[4][18] = T_QBLOCK;

      // Dramatic drop to low rest cloud
      fillRect(g, 24, 9, 30, 11, T_GRASS);
      g[8][27] = T_CRITTER;
      g[8][29] = T_SPRING;

      // Mid-sky spring chain
      fillRect(g, 32, 6, 36, 6, T_BRICK);
      coinLine(g, 5, 33, 35);
      g[5][35] = T_SPRING;

      fillRect(g, 38, 3, 44, 3, T_BRICK);
      coinLine(g, 2, 39, 43);

      // Recovery terrace
      fillRect(g, 47, 8, 52, 11, T_GRASS);
      g[7][49] = T_CRITTER;
      g[7][51] = T_SPRING;

      fillRect(g, 54, 5, 56, 5, T_BRICK);
      g[4][55] = T_SPRING;

      // Grand summit finish
      fillRect(g, 58, 5, 65, 11, T_GRASS);
      coinLine(g, 4, 59, 61);
      g[4][63] = T_GOAL;
      levels.push({ id: 16, world: 3, name: 'Spring Summits', grid: g });
    }

    // Level 17: Lava Skyway (68 cols)
    {
      const g = makeEmptyGrid(68);
      fillRect(g, 0, 10, 6, 11, T_GRASS);
      fillRect(g, 7, 11, 59, 11, T_LAVA);

      // Island 1
      fillRect(g, 9, 9, 13, 10, T_GRASS);
      coinLine(g, 8, 10, 12);

      // Viaduct 1 with spring overpass
      fillRect(g, 16, 8, 22, 8, T_BRICK);
      g[7][18] = T_CRITTER;
      g[7][21] = T_SPRING;

      // High overpass
      fillRect(g, 24, 5, 31, 5, T_BRICK);
      coinLine(g, 4, 25, 30);
      g[5][28] = T_QBLOCK;

      // Island 2
      fillRect(g, 34, 9, 39, 10, T_GRASS);
      g[8][36] = T_CRITTER;
      g[6][37] = T_QBLOCK;

      // Viaduct 2
      fillRect(g, 42, 8, 48, 8, T_BRICK);
      coinLine(g, 7, 43, 47);
      g[7][47] = T_SPRING;

      // High finale bridge
      fillRect(g, 50, 5, 57, 5, T_BRICK);
      coinLine(g, 4, 51, 56);
      g[4][54] = T_CRITTER;

      // Finish skyport
      fillRect(g, 60, 8, 67, 11, T_GRASS);
      coinLine(g, 7, 61, 63);
      g[7][65] = T_GOAL;
      levels.push({ id: 17, world: 3, name: 'Lava Skyway', grid: g });
    }

    // Level 18: Grand Crown Finale (68 cols)
    {
      const g = makeEmptyGrid(68);
      // Act 1: Meadow launch
      fillRect(g, 0, 10, 8, 11, T_GRASS);
      g[7][5] = T_QBLOCK;
      coinLine(g, 8, 6, 7);
      g[9][7] = T_SPRING;

      // Act 2: Brick-over-lava bridge gauntlet
      fillRect(g, 9, 11, 57, 11, T_LAVA);
      fillRect(g, 10, 6, 16, 6, T_BRICK);
      coinLine(g, 5, 11, 15);
      g[5][13] = T_CRITTER;

      fillRect(g, 19, 8, 25, 8, T_BRICK);
      g[7][22] = T_CRITTER;
      g[7][24] = T_SPRING;

      // Act 3: Double-spring starlight ascent
      fillRect(g, 27, 5, 31, 5, T_BRICK);
      g[4][30] = T_SPRING;
      fillRect(g, 33, 3, 39, 3, T_BRICK);
      g[3][36] = T_QBLOCK;
      coinLine(g, 2, 34, 38);

      // Act 4: Royal battlements
      fillRect(g, 41, 8, 48, 10, T_BRICK);
      fillRect(g, 41, 8, 48, 8, T_GRASS);
      g[7][44] = T_CRITTER;
      g[7][47] = T_SPRING;

      // Crown-shaped coin arch
      fillRect(g, 50, 6, 56, 6, T_BRICK);
      g[5][51] = T_COIN;
      g[4][52] = T_COIN;
      g[5][53] = T_COIN;
      g[4][54] = T_COIN;
      g[5][55] = T_COIN;
      g[5][56] = T_SPRING;

      // Grand Crown victory platform
      fillRect(g, 58, 5, 67, 11, T_BRICK);
      fillRect(g, 58, 5, 67, 5, T_GRASS);
      coinLine(g, 4, 59, 62);
      g[4][65] = T_GOAL;
      levels.push({ id: 18, world: 3, name: 'Grand Crown Finale', grid: g });
    }

    return levels;
  }

  function makeStarterCustomGrid() {
    const g = makeEmptyGrid(DEFAULT_EDITOR_COLS);
    fillRect(g, 0, 10, DEFAULT_EDITOR_COLS - 1, 11, T_GRASS);
    coinLine(g, 8, 6, 8);
    g[7][12] = T_QBLOCK;
    g[9][16] = T_SPRING;
    fillRect(g, 20, 7, 24, 7, T_BRICK);
    coinLine(g, 6, 21, 23);
    g[9][30] = T_CRITTER;
    g[7][36] = T_QBLOCK;
    g[9][44] = T_SPRING;
    g[9][DEFAULT_EDITOR_COLS - 4] = T_GOAL;
    return g;
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function isSolidTile(t) {
    return t === T_GRASS || t === T_BRICK || t === T_QBLOCK || t === T_USED;
  }

  // Deterministic starfield for World 3 (zero per-frame allocations)
  const STARS = (function () {
    const out = [];
    for (let i = 0; i < 48; i += 1) {
      out.push({
        fx: ((i * 73 + 19) % 100) / 100,
        fy: ((i * 41 + 7) % 68) / 100,
        r: i % 5 === 0 ? 2.4 : i % 3 === 0 ? 1.8 : 1.2,
        phase: i * 1.37
      });
    }
    return out;
  }());

  window.Games.superHopper = {
    mount(container, { storage, audio, onStatsChange }) {
      const levels = buildLevels();
      const saved = (storage && storage.getSection('superHopper')) || {
        completedLevels: [],
        coins: 0,
        customLevels: []
      };

      const initialNextIdx = clamp(
        Array.isArray(saved.completedLevels) ? saved.completedLevels.length : 0,
        0,
        levels.length - 1
      );

      const state = {
        mode: 'menu', // 'menu' | 'playing' | 'building' | 'win' | 'gameover'
        levelIdx: 0,
        currentWorld: 1,
        menuTab: levels[initialNextIdx] ? levels[initialNextIdx].world : 1, // 1 | 2 | 3 | 'custom'
        isCustomPlay: false,
        customSlotIdx: 0,
        levelName: 'Sunny Meadow',
        completedLevels: Array.isArray(saved.completedLevels) ? saved.completedLevels.slice() : [],
        totalCoins: saved.coins || 0,
        customLevels: Array.isArray(saved.customLevels) ? saved.customLevels.slice(0, MAX_CUSTOM_SLOTS) : [],
        runCoins: 0,
        score: 0,
        hearts: 3,
        width: 800,
        height: 500,
        dpr: 1,
        tileSize: 38,
        camX: 0,
        time: 0,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        starPowerTimer: 0,
        hurtTimer: 0,
        powerState: 'small', // 'small' | 'big' | 'fire'
        qBlockCount: 0,
        fireCooldown: 0,
        checkpoint: null, // { col, row, reached }
        selectedTool: T_GRASS,
        painting: false,
        paintPointerId: null,
        destroyed: false,
        rafId: 0,
        lastTs: 0,
        toastTimer: 0,
        toastText: ''
      };

      let grid = cloneGrid(levels[0].grid);
      let editorGrid = makeStarterCustomGrid();
      const critters = [];
      const powerups = [];
      const fireballs = [];
      const particles = [];
      const bumpMap = {};
      const springBounceMap = {};
      const popups = [];

      function playerH() {
        return state.powerState === 'small' ? PLAYER_H : 1.22;
      }

      function setPowerState(next) {
        const prevH = playerH();
        state.powerState = next;
        const nextH = playerH();
        if (nextH !== prevH) {
          player.y -= (nextH - prevH);
        }
        if (blastBtn) {
          blastBtn.classList.toggle('hidden', state.powerState !== 'fire' || state.mode !== 'playing');
        }
      }

      const player = {
        x: 2,
        y: 8,
        vx: 0,
        vy: 0,
        facing: 1,
        onGround: false,
        runPhase: 0,
        squash: 1
      };

      const input = { left: false, right: false, jumpHeld: false };

      container.innerHTML = '';
      const styleTag = document.createElement('style');
      styleTag.textContent = `
        .sh-editor-bar {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 7;
          display: flex;
          flex-direction: column;
        }
        .sh-pan-row {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 4px 10px;
          background: rgba(15, 23, 42, 0.78);
        }
        .sh-pan-row input[type="range"] {
          flex: 1;
          accent-color: #facc15;
          height: 22px;
        }
        .sh-pan-btn {
          min-width: 34px;
          height: 30px;
          border-radius: 10px;
          border: 2px solid rgba(255,255,255,0.3);
          background: rgba(255,255,255,0.14);
          color: #ffffff;
          font-weight: 900;
          cursor: pointer;
        }
        .sh-tool-btn {
          min-height: 40px;
          padding: 4px 9px;
          border-radius: 12px;
          border: 2.5px solid rgba(255,255,255,0.3);
          background: rgba(255,255,255,0.1);
          color: #f8fafc;
          font-family: inherit;
          font-size: 0.76rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          cursor: pointer;
        }
        .sh-tool-btn.active {
          border-color: #facc15;
          background: rgba(250, 204, 21, 0.25);
          color: #fef08a;
          transform: translateY(-2px);
        }
        .sh-editor-actions {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-left: auto;
        }
        .sh-level-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        .sh-lv-name {
          font-size: 0.72rem;
          font-weight: 700;
          color: #cbd5e1;
          line-height: 1.15;
          text-align: center;
        }
        .sh-custom-grid {
          grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
        }
      `;
      container.appendChild(styleTag);

      const stage = document.createElement('div');
      stage.className = 'game-stage';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Super Hopper platformer game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-blue" id="sh-level">Lv 1</div>
          <div class="hud-pill hud-gold" id="sh-coins">🪙 0</div>
          <div class="hud-pill hud-pink" id="sh-hearts">❤️❤️❤️</div>
          <div class="hud-pill hud-green hidden" id="sh-power">🍄 BIG</div>
        </div>
        <div class="hud-pills">
          <button type="button" class="hud-action-btn" id="sh-build-btn">🛠️ Build!</button>
          <button type="button" class="hud-action-btn" id="sh-menu-btn">Levels</button>
        </div>
      `;
      stage.appendChild(hud);

      const touchBar = document.createElement('div');
      touchBar.className = 'touch-controls-bar hidden';
      touchBar.innerHTML = `
        <div class="touch-dpad">
          <button type="button" class="touch-pad-btn" id="sh-left" aria-label="Move Left">◀<span>LEFT</span></button>
          <button type="button" class="touch-pad-btn" id="sh-right" aria-label="Move Right">▶<span>RIGHT</span></button>
        </div>
        <div class="touch-dpad">
          <button type="button" class="touch-pad-btn accent hidden" id="sh-blast" aria-label="Blast Fireball">🔥<span>BLAST</span></button>
          <button type="button" class="touch-pad-btn accent-green" id="sh-jump" aria-label="Jump">▲<span>JUMP</span></button>
        </div>
      `;
      stage.appendChild(touchBar);

      const editorBar = document.createElement('div');
      editorBar.className = 'sh-editor-bar hidden';
      editorBar.innerHTML = `
        <div class="sh-pan-row">
          <button type="button" class="sh-pan-btn" id="sh-pan-left">◀</button>
          <input type="range" id="sh-pan-slider" min="0" max="40" step="0.1" value="0" aria-label="Scroll level" />
          <button type="button" class="sh-pan-btn" id="sh-pan-right">▶</button>
        </div>
        <div class="studio-toolbar" id="sh-palette"></div>
      `;
      stage.appendChild(editorBar);

      const toastEl = document.createElement('div');
      toastEl.className = 'game-toast hidden';
      stage.appendChild(toastEl);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const ctx = canvas.getContext('2d');
      const levelEl = hud.querySelector('#sh-level');
      const coinsEl = hud.querySelector('#sh-coins');
      const heartsEl = hud.querySelector('#sh-hearts');
      const powerEl = hud.querySelector('#sh-power');
      const buildBtn = hud.querySelector('#sh-build-btn');
      const menuBtn = hud.querySelector('#sh-menu-btn');
      const leftBtn = touchBar.querySelector('#sh-left');
      const rightBtn = touchBar.querySelector('#sh-right');
      const blastBtn = touchBar.querySelector('#sh-blast');
      const jumpBtn = touchBar.querySelector('#sh-jump');
      const panSlider = editorBar.querySelector('#sh-pan-slider');
      const panLeftBtn = editorBar.querySelector('#sh-pan-left');
      const panRightBtn = editorBar.querySelector('#sh-pan-right');
      const paletteEl = editorBar.querySelector('#sh-palette');

      function showToast(msg) {
        state.toastText = msg;
        state.toastTimer = 2.0;
        toastEl.textContent = msg;
        toastEl.classList.remove('hidden');
      }

      function persistStats() {
        if (!storage) return;
        storage.updateSection('superHopper', {
          completedLevels: state.completedLevels.slice(),
          coins: state.totalCoins,
          customLevels: state.customLevels.slice(0, MAX_CUSTOM_SLOTS)
        });
        if (typeof onStatsChange === 'function') onStatsChange();
      }

      function activeWorldTheme() {
        if (state.mode === 'building') return 1;
        if (state.mode === 'menu') {
          return typeof state.menuTab === 'number' ? state.menuTab : 1;
        }
        return state.currentWorld || 1;
      }

      function updateHud() {
        if (state.mode === 'building') {
          levelEl.textContent = `🛠️ Builder (Slot ${state.customSlotIdx + 1} · ${getCols(editorGrid)}c)`;
          coinsEl.classList.add('hidden');
          heartsEl.classList.add('hidden');
          powerEl.classList.add('hidden');
          blastBtn.classList.add('hidden');
          buildBtn.textContent = '▶ Play!';
        } else {
          levelEl.textContent = state.isCustomPlay
            ? `⭐ ${state.levelName}`
            : `Lv ${state.levelIdx + 1}: ${state.levelName}`;
          coinsEl.textContent = `🪙 ${state.runCoins}`;
          coinsEl.classList.remove('hidden');
          heartsEl.textContent = state.hearts > 0 ? '❤️'.repeat(state.hearts) : '🤍';
          heartsEl.classList.remove('hidden');
          if (state.starPowerTimer > 0) {
            powerEl.textContent = '⭐ STAR';
            powerEl.className = 'hud-pill hud-gold';
          } else if (state.powerState === 'fire') {
            powerEl.textContent = '🔥 FIRE';
            powerEl.className = 'hud-pill hud-warm';
          } else if (state.powerState === 'big') {
            powerEl.textContent = '🍄 BIG';
            powerEl.className = 'hud-pill hud-green';
          } else {
            powerEl.className = 'hud-pill hud-green hidden';
          }
          blastBtn.classList.toggle('hidden', state.powerState !== 'fire' || state.mode !== 'playing');
          buildBtn.textContent = '🛠️ Build!';
        }
      }

      function addParticle(x, y, vx, vy, color, size, life) {
        if (particles.length >= MAX_PARTICLES) particles.shift();
        particles.push({ x, y, vx, vy, color, size, life, maxLife: life });
      }

      function burst(x, y, colors, count) {
        for (let i = 0; i < count; i += 1) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 2.5 + Math.random() * 5.5;
          addParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd - 2, colors[i % colors.length], 4 + Math.random() * 4, 0.4 + Math.random() * 0.35);
        }
      }

      function addPopup(x, y, text, color) {
        popups.push({ x, y, text, color: color || '#fef08a', life: 0.9, maxLife: 0.9 });
      }

      function findSafeSpawn(g) {
        const maxC = Math.min(4, getCols(g) - 1);
        for (let c = 1; c <= maxC; c += 1) {
          for (let r = ROWS - 2; r >= 1; r -= 1) {
            if (isSolidTile(g[r][c]) && g[r - 1][c] === T_EMPTY) {
              return { x: c + 0.16, y: r - PLAYER_H - 0.05 };
            }
          }
        }
        return { x: 1.5, y: 7.5 };
      }

      function loadLevelData(sourceGrid, name, isCustom, idx) {
        grid = cloneGrid(sourceGrid);
        const cols = getCols(grid);
        state.levelName = name;
        state.isCustomPlay = !!isCustom;
        if (!isCustom) {
          state.levelIdx = idx;
          state.currentWorld = levels[idx] ? levels[idx].world : 1;
          state.menuTab = state.currentWorld;
        } else {
          state.currentWorld = 1;
          state.menuTab = 'custom';
        }
        state.runCoins = 0;
        state.score = 0;
        state.hearts = 3;
        state.starPowerTimer = 0;
        state.hurtTimer = 0;
        state.coyoteTimer = 0;
        state.jumpBufferTimer = 0;
        state.powerState = 'small';
        state.qBlockCount = 0;
        state.fireCooldown = 0;
        state.checkpoint = null;
        critters.length = 0;
        powerups.length = 0;
        fireballs.length = 0;
        particles.length = 0;
        popups.length = 0;
        Object.keys(bumpMap).forEach((k) => delete bumpMap[k]);
        Object.keys(springBounceMap).forEach((k) => delete springBounceMap[k]);

        // Place automatic mid-level Checkpoint Flag on built-in wide levels
        if (!isCustom && cols >= 45) {
          const mid = Math.floor(cols * 0.48);
          for (let offset = 0; offset <= 10 && !state.checkpoint; offset += 1) {
            const cands = offset === 0 ? [mid] : [mid + offset, mid - offset];
            for (let k = 0; k < cands.length; k += 1) {
              const c = cands[k];
              if (c < 6 || c >= cols - 8) continue;
              for (let r = ROWS - 2; r >= 2; r -= 1) {
                if (isSolidTile(grid[r][c]) && grid[r - 1][c] === T_EMPTY && grid[r - 2][c] === T_EMPTY) {
                  state.checkpoint = { col: c, row: r - 1, reached: false };
                  break;
                }
              }
              if (state.checkpoint) break;
            }
          }
        }

        // Extract critters from grid into animated entities
        for (let r = 0; r < ROWS; r += 1) {
          for (let c = 0; c < cols; c += 1) {
            if (grid[r][c] === T_CRITTER) {
              grid[r][c] = T_EMPTY;
              critters.push({
                x: c + 0.1,
                y: r + 0.15,
                vx: -1.8,
                w: 0.78,
                h: 0.78,
                alive: true,
                squishTimer: 0,
                phase: Math.random() * Math.PI * 2
              });
            }
          }
        }

        const sp = findSafeSpawn(grid);
        player.x = sp.x;
        player.y = sp.y;
        player.vx = 0;
        player.vy = 0;
        player.facing = 1;
        player.onGround = false;
        player.squash = 1;
        state.camX = 0;

        state.mode = 'playing';
        overlay.classList.add('hidden');
        touchBar.classList.remove('hidden');
        editorBar.classList.add('hidden');
        resize();
        updateHud();
      }

      function respawnAtStart(useCheckpoint) {
        if (useCheckpoint && state.checkpoint && state.checkpoint.reached) {
          player.x = state.checkpoint.col + 0.16;
          player.y = state.checkpoint.row - playerH() + 0.95;
          player.vx = 0;
          player.vy = -4;
          state.hurtTimer = 2.0;
          const visibleCols = state.width / state.tileSize;
          state.camX = clamp(player.x - visibleCols * 0.35, 0, Math.max(0, getCols(grid) - visibleCols));
          showToast('Back to Checkpoint! 🚩');
          return;
        }
        const sp = findSafeSpawn(grid);
        player.x = sp.x;
        player.y = sp.y - (playerH() - PLAYER_H);
        player.vx = 0;
        player.vy = 0;
        state.hurtTimer = 1.8;
        state.camX = 0;
      }

      function shootFireball() {
        if (state.mode !== 'playing' || state.powerState !== 'fire' || state.fireCooldown > 0) return;
        if (fireballs.length >= 4) return;
        state.fireCooldown = 0.28;
        const h = playerH();
        fireballs.push({
          x: player.x + (player.facing > 0 ? PLAYER_W + 0.05 : -0.25),
          y: player.y + h * 0.42,
          vx: player.facing * 12.5,
          vy: -3.2,
          r: 0.22,
          life: 2.2
        });
        if (audio) audio.playLaser();
      }

      function renderPalette() {
        paletteEl.innerHTML = '';
        PALETTE.forEach((tool) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'sh-tool-btn' + (state.selectedTool === tool.id ? ' active' : '');
          btn.innerHTML = `${tool.icon}<span>${tool.name}</span>`;
          btn.addEventListener('click', () => {
            state.selectedTool = tool.id;
            if (audio) audio.playClick();
            renderPalette();
          });
          paletteEl.appendChild(btn);
        });

        const actions = document.createElement('div');
        actions.className = 'sh-editor-actions';

        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'sh-tool-btn';
        saveBtn.textContent = '💾 Save';
        saveBtn.addEventListener('click', saveCustomLevel);

        const loadBtn = document.createElement('button');
        loadBtn.type = 'button';
        loadBtn.className = 'sh-tool-btn';
        loadBtn.textContent = '📂 Load';
        loadBtn.addEventListener('click', openLoadModal);

        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'sh-tool-btn';
        clearBtn.textContent = '🗑️ Clear';
        clearBtn.addEventListener('click', () => {
          editorGrid = makeEmptyGrid(DEFAULT_EDITOR_COLS);
          fillRect(editorGrid, 0, 10, 4, 11, T_GRASS);
          state.camX = 0;
          syncPanSlider();
          updateHud();
          showToast('Canvas cleared!');
          if (audio) audio.playClick();
        });

        const testBtn = document.createElement('button');
        testBtn.type = 'button';
        testBtn.className = 'sh-tool-btn active';
        testBtn.textContent = '▶ Play!';
        testBtn.addEventListener('click', () => {
          if (audio) audio.playClick();
          loadLevelData(editorGrid, `My Level ${state.customSlotIdx + 1}`, true, state.customSlotIdx);
        });

        actions.appendChild(saveBtn);
        actions.appendChild(loadBtn);
        actions.appendChild(clearBtn);
        actions.appendChild(testBtn);
        paletteEl.appendChild(actions);
      }

      function saveCustomLevel() {
        const idx = state.customSlotIdx;
        const entry = {
          name: `My Level ${idx + 1}`,
          grid: cloneGrid(editorGrid)
        };
        while (state.customLevels.length <= idx) {
          state.customLevels.push(null);
        }
        state.customLevels[idx] = entry;
        persistStats();
        showToast(`Saved to Slot ${idx + 1}! 🎉`);
        if (audio) audio.playSparkle();
      }

      function openLoadModal() {
        overlay.classList.remove('hidden');
        const slotsHtml = Array.from({ length: MAX_CUSTOM_SLOTS }, (_, idx) => {
          const item = state.customLevels[idx];
          const colsLabel = item && Array.isArray(item.grid) ? `Saved (${getCols(item.grid)}c)` : 'Empty';
          return `
            <button type="button" class="level-btn ${item ? 'done' : ''}" data-slot="${idx}">
              <span>Slot ${idx + 1}</span>
              <span class="level-stars">${colsLabel}</span>
            </button>
          `;
        }).join('');
        overlay.innerHTML = `
          <div class="overlay-card wide">
            <div class="overlay-emoji">📂🛠️</div>
            <h2 class="overlay-title">Custom Slots</h2>
            <p class="overlay-sub">Choose a slot to load &amp; edit (up to ${MAX_CUSTOM_SLOTS} levels saved offline!).</p>
            <div class="level-grid sh-custom-grid">${slotsHtml}</div>
            <div class="overlay-actions">
              <button type="button" class="secondary-btn" id="sh-close-slots">Close</button>
            </div>
          </div>
        `;
        overlay.querySelectorAll('[data-slot]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-slot'));
            state.customSlotIdx = idx;
            const item = state.customLevels[idx];
            if (item && Array.isArray(item.grid)) {
              editorGrid = cloneGrid(item.grid);
              showToast(`Loaded Slot ${idx + 1} (${getCols(editorGrid)} cols)!`);
            } else {
              editorGrid = makeStarterCustomGrid();
              showToast(`New ${DEFAULT_EDITOR_COLS}-col level in Slot ${idx + 1}`);
            }
            state.camX = 0;
            syncPanSlider();
            if (audio) audio.playClick();
            overlay.classList.add('hidden');
            updateHud();
          });
        });
        overlay.querySelector('#sh-close-slots').addEventListener('click', () => {
          overlay.classList.add('hidden');
        });
      }

      function enterBuildMode() {
        state.mode = 'building';
        overlay.classList.add('hidden');
        touchBar.classList.add('hidden');
        editorBar.classList.remove('hidden');
        resize();
        state.camX = 0;
        syncPanSlider();
        renderPalette();
        updateHud();
        showToast('Tap or drag to paint blocks!');
      }

      function findFirstUncompletedIdx() {
        for (let i = 0; i < levels.length; i += 1) {
          if (!state.completedLevels.includes(levels[i].id)) return i;
        }
        return 0;
      }

      function showMenuOverlay() {
        state.mode = 'menu';
        overlay.classList.remove('hidden');
        touchBar.classList.add('hidden');
        editorBar.classList.add('hidden');
        updateHud();

        const worldTabButtons = WORLDS.map((w) => {
          const wLevels = levels.filter((lv) => lv.world === w.id);
          const cleared = wLevels.filter((lv) => state.completedLevels.includes(lv.id)).length;
          const active = state.menuTab === w.id ? 'active' : '';
          return `<button type="button" class="mode-pill ${active}" data-tab="${w.id}">${w.tabLabel} (${cleared}/6)</button>`;
        }).join('');
        const customTabActive = state.menuTab === 'custom' ? 'active' : '';
        const customCount = state.customLevels.filter((item) => item && Array.isArray(item.grid)).length;
        const tabsHtml = `
          <div class="mode-pills" role="tablist" aria-label="Worlds">
            ${worldTabButtons}
            <button type="button" class="mode-pill ${customTabActive}" data-tab="custom">🛠️ Custom (${customCount}/${MAX_CUSTOM_SLOTS})</button>
          </div>
        `;

        let gridSectionHtml = '';
        if (state.menuTab === 'custom') {
          const slotCards = Array.from({ length: MAX_CUSTOM_SLOTS }, (_, idx) => {
            const item = state.customLevels[idx];
            const hasLevel = item && Array.isArray(item.grid);
            const title = hasLevel ? (item.name || `Slot ${idx + 1}`) : `Slot ${idx + 1}`;
            const meta = hasLevel ? `⭐ Play · ${getCols(item.grid)}c` : '🛠️ Build New';
            return `
              <button type="button" class="level-btn ${hasLevel ? 'done' : ''}" data-custom-card="${idx}">
                <span>${idx + 1}</span>
                <span class="sh-lv-name">${title}</span>
                <span class="level-stars">${meta}</span>
              </button>
            `;
          }).join('');
          gridSectionHtml = `
            <p class="overlay-sub">Play or build up to ${MAX_CUSTOM_SLOTS} custom levels saved right on your device!</p>
            <div class="level-grid sh-custom-grid">${slotCards}</div>
          `;
        } else {
          const activeWorld = WORLDS.find((w) => w.id === state.menuTab) || WORLDS[0];
          const wLevels = levels
            .map((lv, idx) => ({ lv, idx }))
            .filter((entry) => entry.lv.world === activeWorld.id);
          const lvButtons = wLevels
            .map(({ lv, idx }) => {
              const done = state.completedLevels.includes(lv.id);
              return `
                <button type="button" class="level-btn ${done ? 'done' : ''}" data-lv="${idx}">
                  <span>Lv ${lv.id}</span>
                  <span class="sh-lv-name">${lv.name}</span>
                  <span class="level-stars">${done ? '⭐✓' : 'Play'}</span>
                </button>
              `;
            })
            .join('');
          gridSectionHtml = `
            <div class="level-grid sh-level-grid">${lvButtons}</div>
          `;
        }

        const nextIdx = findFirstUncompletedIdx();
        const nextLv = levels[nextIdx];

        overlay.innerHTML = `
          <div class="overlay-card wide">
            <div class="overlay-emoji">🏃‍♂️⭐🏁</div>
            <h2 class="overlay-title">Super Hopper</h2>
            <p class="overlay-sub">
              3 big worlds, 18 huge levels &amp; a <strong>${MAX_CUSTOM_SLOTS}-slot level builder!</strong>
            </p>
            <div class="overlay-stats">
              <span>🪙 Coins: ${state.totalCoins}</span>
              <span>🏁 Cleared: ${state.completedLevels.length}/${levels.length}</span>
            </div>
            ${tabsHtml}
            ${gridSectionHtml}
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" id="sh-play-first">▶ Play Lv ${nextLv.id}</button>
              <button type="button" class="secondary-btn" id="sh-open-builder">🛠️ Build Your Own!</button>
            </div>
          </div>
        `;

        overlay.querySelectorAll('[data-tab]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const raw = btn.getAttribute('data-tab');
            state.menuTab = raw === 'custom' ? 'custom' : Number(raw);
            if (audio) audio.playClick();
            showMenuOverlay();
          });
        });

        overlay.querySelectorAll('[data-lv]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-lv'));
            if (audio) {
              audio.unlock();
              audio.playClick();
            }
            loadLevelData(levels[idx].grid, levels[idx].name, false, idx);
          });
        });

        overlay.querySelectorAll('[data-custom-card]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-custom-card'));
            const item = state.customLevels[idx];
            state.customSlotIdx = idx;
            if (audio) {
              audio.unlock();
              audio.playClick();
            }
            if (item && Array.isArray(item.grid)) {
              loadLevelData(item.grid, item.name || `My Level ${idx + 1}`, true, idx);
            } else {
              editorGrid = makeStarterCustomGrid();
              enterBuildMode();
            }
          });
        });

        overlay.querySelector('#sh-play-first').addEventListener('click', () => {
          if (audio) {
            audio.unlock();
            audio.playClick();
          }
          loadLevelData(levels[nextIdx].grid, levels[nextIdx].name, false, nextIdx);
        });

        overlay.querySelector('#sh-open-builder').addEventListener('click', () => {
          if (audio) {
            audio.unlock();
            audio.playClick();
          }
          enterBuildMode();
        });
      }

      function showWinOverlay() {
        state.mode = 'win';
        touchBar.classList.add('hidden');
        overlay.classList.remove('hidden');
        if (!state.isCustomPlay) {
          const lvId = levels[state.levelIdx].id;
          if (!state.completedLevels.includes(lvId)) {
            state.completedLevels.push(lvId);
          }
        }
        state.totalCoins += state.runCoins;
        persistStats();
        if (audio) audio.playWin();

        const hasNext = !state.isCustomPlay && state.levelIdx < levels.length - 1;
        const nextLevel = hasNext ? levels[state.levelIdx + 1] : null;
        const isWorldJump = nextLevel && nextLevel.world !== levels[state.levelIdx].world;
        const isGrandFinale = !state.isCustomPlay && state.levelIdx === levels.length - 1;
        const subText = isGrandFinale
          ? 'You conquered all 3 worlds & all 18 levels!'
          : isWorldJump
            ? `${state.levelName} cleared! Next stop: World ${nextLevel.world}!`
            : `${state.levelName} completed!`;

        overlay.innerHTML = `
          <div class="overlay-card">
            <div class="overlay-emoji">${isGrandFinale ? '👑🎉🏆' : '🏁🎉⭐'}</div>
            <h2 class="overlay-title">${isGrandFinale ? 'Grand Champion!' : 'Level Clear!'}</h2>
            <p class="overlay-sub">${subText}</p>
            <div class="overlay-stats">
              <span>🪙 +${state.runCoins} coins</span>
              <span>⭐ Score: ${state.score}</span>
            </div>
            <div class="overlay-actions">
              ${hasNext ? `<button type="button" class="big-play-btn" id="sh-next-lv">▶ ${isWorldJump ? `World ${nextLevel.world}!` : 'Next Level!'}</button>` : ''}
              ${state.isCustomPlay ? '<button type="button" class="big-play-btn" id="sh-back-edit">🛠️ Keep Editing</button>' : ''}
              <button type="button" class="secondary-btn" id="sh-replay-lv">↻ Replay</button>
              <button type="button" class="secondary-btn" id="sh-all-lv">Levels</button>
            </div>
          </div>
        `;
        const nextBtn = overlay.querySelector('#sh-next-lv');
        if (nextBtn) {
          nextBtn.addEventListener('click', () => {
            const ni = state.levelIdx + 1;
            if (audio) audio.playClick();
            loadLevelData(levels[ni].grid, levels[ni].name, false, ni);
          });
        }
        const editBtn = overlay.querySelector('#sh-back-edit');
        if (editBtn) {
          editBtn.addEventListener('click', () => {
            if (audio) audio.playClick();
            enterBuildMode();
          });
        }
        overlay.querySelector('#sh-replay-lv').addEventListener('click', () => {
          if (audio) audio.playClick();
          const src = state.isCustomPlay ? editorGrid : levels[state.levelIdx].grid;
          loadLevelData(src, state.levelName, state.isCustomPlay, state.levelIdx);
        });
        overlay.querySelector('#sh-all-lv').addEventListener('click', showMenuOverlay);
      }

      function showGameOverOverlay() {
        state.mode = 'gameover';
        touchBar.classList.add('hidden');
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card">
            <div class="overlay-emoji">💫🏃‍♂️</div>
            <h2 class="overlay-title">Oops! Try Again!</h2>
            <p class="overlay-sub">You collected ${state.runCoins} coins — you've got this!</p>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" id="sh-retry-btn">↻ Retry Level</button>
              ${state.isCustomPlay ? '<button type="button" class="secondary-btn" id="sh-edit-btn">🛠️ Edit Level</button>' : ''}
              <button type="button" class="secondary-btn" id="sh-levels-btn">Levels</button>
            </div>
          </div>
        `;
        overlay.querySelector('#sh-retry-btn').addEventListener('click', () => {
          if (audio) audio.playClick();
          const src = state.isCustomPlay ? editorGrid : levels[state.levelIdx].grid;
          loadLevelData(src, state.levelName, state.isCustomPlay, state.levelIdx);
        });
        const eb = overlay.querySelector('#sh-edit-btn');
        if (eb) eb.addEventListener('click', enterBuildMode);
        overlay.querySelector('#sh-levels-btn').addEventListener('click', showMenuOverlay);
      }

      function hurtHero(fromHazard) {
        if (state.hurtTimer > 0 || state.starPowerTimer > 0) return;
        if (fromHazard) {
          state.hearts -= 1;
          setPowerState('small');
          burst(player.x + PLAYER_W * 0.5, player.y + playerH() * 0.5, ['#fb7185', '#fde047'], 12);
          if (audio) audio.playBonk();
          updateHud();
          if (state.hearts <= 0) {
            showGameOverOverlay();
          } else {
            respawnAtStart(true);
          }
          return;
        }
        // Critter hit: classic power-up downgrade instead of level restart!
        if (state.powerState === 'fire') {
          setPowerState('big');
          state.hurtTimer = 2.2;
          player.vy = -8.5;
          burst(player.x + PLAYER_W * 0.5, player.y + playerH() * 0.5, ['#fb923c', '#fef08a'], 10);
          addPopup(player.x + 0.35, player.y - 0.2, 'POWER DOWN!', '#fdba74');
          if (audio) audio.playBonk();
          updateHud();
          return;
        }
        if (state.powerState === 'big') {
          setPowerState('small');
          state.hurtTimer = 2.2;
          player.vy = -8.5;
          burst(player.x + PLAYER_W * 0.5, player.y + playerH() * 0.5, ['#f87171', '#fde047'], 10);
          addPopup(player.x + 0.35, player.y - 0.2, 'SHRUNK!', '#fca5a5');
          if (audio) audio.playBonk();
          updateHud();
          return;
        }
        state.hearts -= 1;
        state.hurtTimer = 2.2;
        player.vy = -8.5;
        burst(player.x + PLAYER_W * 0.5, player.y + playerH() * 0.5, ['#fb7185', '#fde047'], 10);
        if (audio) audio.playBonk();
        updateHud();
        if (state.hearts <= 0) {
          showGameOverOverlay();
        }
      }

      function maxCamCols() {
        const activeGrid = state.mode === 'building' ? editorGrid : grid;
        const visibleCols = state.width / state.tileSize;
        return Math.max(0, getCols(activeGrid) - visibleCols);
      }

      function syncPanSlider() {
        const mx = maxCamCols();
        const maxVal = Math.max(0, Math.ceil(mx * 10) / 10);
        panSlider.max = String(maxVal);
        panSlider.step = '0.1';
        panSlider.disabled = maxVal <= 0;
        panSlider.value = maxVal > 0 ? clamp(state.camX, 0, maxVal).toFixed(1) : '0';
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        const w = Math.max(300, Math.floor(rect.width));
        const h = Math.max(260, Math.floor(rect.height));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        state.width = w;
        state.height = h;
        state.dpr = dpr;
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const usableH = state.mode === 'building' ? h - 102 : h;
        state.tileSize = Math.max(24, Math.min(54, usableH / ROWS));
        if (state.mode === 'building') {
          state.camX = clamp(state.camX, 0, maxCamCols());
          syncPanSlider();
        }
      }

      function tileAt(c, r) {
        if (r < 0) return T_EMPTY;
        if (r >= ROWS) return T_EMPTY;
        if (c < 0 || c >= getCols(grid)) return T_BRICK;
        return grid[r][c];
      }

      function triggerQBlock(c, r) {
        grid[r][c] = T_USED;
        bumpMap[`${c},${r}`] = 1.0;
        state.qBlockCount += 1;
        const roll = Math.random();
        if (state.qBlockCount === 1 && state.powerState === 'small') {
          // Guaranteed Super Berry on the first ? block of every level!
          powerups.push({ kind: 'berry', x: c + 0.14, y: r - 0.9, vx: 2.3, vy: -3.8, w: 0.72, h: 0.72, pop: 0.35 });
          addPopup(c + 0.5, r - 0.6, 'SUPER BERRY!', '#f87171');
          burst(c + 0.5, r - 0.2, ['#f87171', '#ffffff', '#fde047'], 10);
          if (audio) audio.playSparkle();
        } else if (state.powerState === 'small' && roll < 0.55) {
          powerups.push({ kind: 'berry', x: c + 0.14, y: r - 0.9, vx: 2.3, vy: -3.8, w: 0.72, h: 0.72, pop: 0.35 });
          addPopup(c + 0.5, r - 0.6, 'SUPER BERRY!', '#f87171');
          burst(c + 0.5, r - 0.2, ['#f87171', '#ffffff', '#fde047'], 10);
          if (audio) audio.playSparkle();
        } else if (state.powerState === 'big' && roll < 0.65) {
          powerups.push({ kind: 'flower', x: c + 0.14, y: r - 0.85, vx: 0, vy: 0, w: 0.72, h: 0.72, pop: 0.3 });
          addPopup(c + 0.5, r - 0.6, 'FIRE FLOWER!', '#fb923c');
          burst(c + 0.5, r - 0.2, ['#fb923c', '#fde047', '#ffffff'], 10);
          if (audio) audio.playSparkle();
        } else if (roll < 0.28) {
          powerups.push({ kind: 'star', x: c + 0.14, y: r - 0.95, vx: 2.8, vy: -7.5, w: 0.72, h: 0.72, pop: 0.3 });
          addPopup(c + 0.5, r - 0.6, 'STAR POWER!', '#fde047');
          burst(c + 0.5, r - 0.2, ['#fde047', '#f472b6', '#38bdf8', '#ffffff'], 12);
          if (audio) audio.playSparkle();
        } else {
          state.runCoins += 1;
          state.score += 50;
          addPopup(c + 0.5, r - 0.5, '+1 🪙', '#fde047');
          burst(c + 0.5, r - 0.2, ['#fde047', '#f59e0b'], 8);
          if (audio) audio.playCoin();
        }
        updateHud();
      }

      function update(dt) {
        state.time += dt;
        if (state.toastTimer > 0) {
          state.toastTimer -= dt;
          if (state.toastTimer <= 0) toastEl.classList.add('hidden');
        }

        // Update block bumps & spring compressions
        Object.keys(bumpMap).forEach((k) => {
          bumpMap[k] -= dt * 4.5;
          if (bumpMap[k] <= 0) delete bumpMap[k];
        });
        Object.keys(springBounceMap).forEach((k) => {
          springBounceMap[k] -= dt * 3.8;
          if (springBounceMap[k] <= 0) delete springBounceMap[k];
        });

        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
          else {
            p.vy += 18 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          }
        }
        for (let i = popups.length - 1; i >= 0; i -= 1) {
          const pop = popups[i];
          pop.life -= dt;
          pop.y -= 1.6 * dt;
          if (pop.life <= 0) popups.splice(i, 1);
        }

        if (state.mode !== 'playing') return;

        const cols = getCols(grid);

        if (state.hurtTimer > 0) state.hurtTimer = Math.max(0, state.hurtTimer - dt);
        if (state.fireCooldown > 0) state.fireCooldown = Math.max(0, state.fireCooldown - dt);
        if (state.starPowerTimer > 0) {
          state.starPowerTimer = Math.max(0, state.starPowerTimer - dt);
          if (state.starPowerTimer === 0) updateHud();
        }
        if (state.coyoteTimer > 0) state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
        if (state.jumpBufferTimer > 0) state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);

        const pH = playerH();

        // Horizontal movement
        const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        const targetVx = dir * MOVE_SPEED * (state.starPowerTimer > 0 ? 1.18 : 1);
        const accel = player.onGround ? 18 : 12;
        player.vx += (targetVx - player.vx) * (1 - Math.exp(-accel * dt));
        if (dir !== 0) {
          player.facing = dir;
          player.runPhase += dt * 13;
        }

        // Jump buffer + coyote time
        if (state.jumpBufferTimer > 0 && state.coyoteTimer > 0) {
          player.vy = JUMP_VEL;
          player.onGround = false;
          state.coyoteTimer = 0;
          state.jumpBufferTimer = 0;
          player.squash = 1.28;
          if (audio) audio.playJump();
        }

        // Gravity
        const gravScale = !input.jumpHeld && player.vy < 0 ? 1.45 : 1.0;
        player.vy = Math.min(24, player.vy + GRAVITY * gravScale * dt);

        // Move X and resolve solid collisions
        player.x += player.vx * dt;
        player.x = clamp(player.x, 0.1, cols - PLAYER_W - 0.1);
        {
          const top = Math.floor(player.y + 0.08);
          const bot = Math.floor(player.y + pH - 0.08);
          if (player.vx > 0) {
            const c = Math.floor(player.x + PLAYER_W);
            for (let r = top; r <= bot; r += 1) {
              if (isSolidTile(tileAt(c, r))) {
                player.x = c - PLAYER_W - 0.001;
                player.vx = 0;
                break;
              }
            }
          } else if (player.vx < 0) {
            const c = Math.floor(player.x);
            for (let r = top; r <= bot; r += 1) {
              if (isSolidTile(tileAt(c, r))) {
                player.x = c + 1 + 0.001;
                player.vx = 0;
                break;
              }
            }
          }
        }

        // Move Y and resolve solid collisions
        const wasOnGround = player.onGround;
        player.onGround = false;
        player.y += player.vy * dt;
        {
          const left = Math.floor(player.x + 0.08);
          const right = Math.floor(player.x + PLAYER_W - 0.08);
          if (player.vy > 0) {
            const r = Math.floor(player.y + pH);
            for (let c = left; c <= right; c += 1) {
              if (isSolidTile(tileAt(c, r))) {
                player.y = r - pH - 0.001;
                if (!wasOnGround && player.vy > 6) player.squash = 0.78;
                player.vy = 0;
                player.onGround = true;
                state.coyoteTimer = 0.12;
                break;
              }
            }
          } else if (player.vy < 0) {
            const r = Math.floor(player.y);
            for (let c = left; c <= right; c += 1) {
              const t = tileAt(c, r);
              if (isSolidTile(t)) {
                player.y = r + 1 + 0.001;
                player.vy = 0;
                if (t === T_QBLOCK) {
                  triggerQBlock(c, r);
                } else if (t === T_BRICK && state.powerState !== 'small' && c >= 0 && c < cols && r >= 0 && r < ROWS) {
                  grid[r][c] = T_EMPTY;
                  state.score += 50;
                  burst(c + 0.5, r + 0.5, ['#b45309', '#f59e0b', '#fef3c7'], 12);
                  addPopup(c + 0.5, r - 0.2, 'SMASH! +50', '#fdba74');
                  if (audio) audio.playExplosion();
                } else if (t === T_BRICK) {
                  bumpMap[`${c},${r}`] = 0.7;
                }
                break;
              }
            }
          }
        }
        player.squash += (1 - player.squash) * (1 - Math.exp(-12 * dt));

        // Tile triggers (coins, springs, lava, goal)
        const cMin = Math.floor(player.x);
        const cMax = Math.floor(player.x + PLAYER_W);
        const rMin = Math.floor(player.y);
        const rMax = Math.floor(player.y + pH);
        for (let r = rMin; r <= rMax; r += 1) {
          for (let c = cMin; c <= cMax; c += 1) {
            if (r < 0 || r >= ROWS || c < 0 || c >= cols) continue;
            const t = grid[r][c];
            if (t === T_COIN) {
              grid[r][c] = T_EMPTY;
              state.runCoins += 1;
              state.score += 25;
              burst(c + 0.5, r + 0.5, ['#fde047', '#ffffff'], 6);
              if (audio) audio.playCoin();
              updateHud();
            } else if (t === T_SPRING && player.vy >= 0 && player.y + pH > r + 0.25) {
              player.vy = SPRING_VEL;
              player.onGround = false;
              player.squash = 1.38;
              springBounceMap[`${c},${r}`] = 1.0;
              burst(c + 0.5, r + 0.4, ['#facc15', '#f472b6', '#ffffff'], 8);
              if (audio) audio.playBounce();
            } else if (t === T_LAVA) {
              hurtHero(true);
              return;
            } else if (t === T_GOAL) {
              burst(c + 0.5, r + 0.2, ['#fde047', '#4ade80', '#38bdf8', '#f472b6', '#ffffff'], 24);
              showWinOverlay();
              return;
            }
          }
        }

        // Mid-level Checkpoint trigger
        if (state.checkpoint && !state.checkpoint.reached) {
          const cp = state.checkpoint;
          if (Math.abs((player.x + PLAYER_W * 0.5) - (cp.col + 0.5)) < 0.85 && Math.abs((player.y + pH * 0.5) - (cp.row + 0.5)) < 2.2) {
            cp.reached = true;
            addPopup(cp.col + 0.5, cp.row - 1.2, 'CHECKPOINT! 🚩', '#4ade80');
            burst(cp.col + 0.5, cp.row - 0.5, ['#4ade80', '#fde047', '#ffffff'], 16);
            if (audio) audio.playSparkle();
          }
        }

        // Update Power-Ups (Super Berry, Fire Flower, Rainbow Star)
        for (let i = powerups.length - 1; i >= 0; i -= 1) {
          const pu = powerups[i];
          if (pu.pop > 0) pu.pop = Math.max(0, pu.pop - dt);
          if (pu.kind !== 'flower') {
            pu.vy = Math.min(18, pu.vy + GRAVITY * 0.85 * dt);
            pu.x += pu.vx * dt;
            const leadC = pu.vx > 0 ? Math.floor(pu.x + pu.w) : Math.floor(pu.x);
            if (leadC < 0 || leadC >= cols || isSolidTile(tileAt(leadC, Math.floor(pu.y + pu.h * 0.5)))) {
              pu.vx *= -1;
            }
            pu.y += pu.vy * dt;
            const footR = Math.floor(pu.y + pu.h);
            if (pu.vy > 0 && isSolidTile(tileAt(Math.floor(pu.x + pu.w * 0.5), footR))) {
              pu.y = footR - pu.h - 0.001;
              pu.vy = pu.kind === 'star' ? -10.5 : 0;
            }
          }
          if (pu.y > ROWS + 2) {
            powerups.splice(i, 1);
            continue;
          }
          const touch =
            player.x < pu.x + pu.w &&
            player.x + PLAYER_W > pu.x &&
            player.y < pu.y + pH &&
            player.y + pH > pu.y;
          if (touch) {
            powerups.splice(i, 1);
            if (pu.kind === 'berry') {
              if (state.powerState === 'small') setPowerState('big');
              state.score += 150;
              player.squash = 1.32;
              addPopup(player.x + 0.35, player.y - 0.3, 'BIG MODE! 🍄', '#86efac');
              burst(pu.x + 0.35, pu.y + 0.35, ['#f87171', '#fef08a', '#ffffff'], 16);
              if (audio) audio.playWin();
            } else if (pu.kind === 'flower') {
              setPowerState('fire');
              state.score += 200;
              player.squash = 1.32;
              addPopup(player.x + 0.35, player.y - 0.3, 'FIRE POWER! 🔥', '#fdba74');
              burst(pu.x + 0.35, pu.y + 0.35, ['#fb923c', '#fde047', '#ffffff'], 18);
              if (audio) audio.playWin();
            } else if (pu.kind === 'star') {
              state.starPowerTimer = 7.0;
              state.score += 200;
              addPopup(player.x + 0.35, player.y - 0.3, 'STAR POWER! ⭐', '#fde047');
              burst(pu.x + 0.35, pu.y + 0.35, ['#fde047', '#f472b6', '#38bdf8', '#ffffff'], 18);
              if (audio) audio.playWin();
            }
            updateHud();
          }
        }

        // Update Fireballs
        for (let i = fireballs.length - 1; i >= 0; i -= 1) {
          const fb = fireballs[i];
          fb.life -= dt;
          if (fb.life <= 0) {
            fireballs.splice(i, 1);
            continue;
          }
          fb.vy = Math.min(18, fb.vy + 28 * dt);
          fb.x += fb.vx * dt;
          fb.y += fb.vy * dt;
          const fc = Math.floor(fb.x);
          const fr = Math.floor(fb.y);
          if (fc < 0 || fc >= cols || fr >= ROWS || isSolidTile(tileAt(fc, Math.floor(fb.y - 0.05))) && fb.vy < 0) {
            burst(fb.x, fb.y, ['#fb923c', '#fde047'], 5);
            fireballs.splice(i, 1);
            continue;
          }
          if (fb.vy > 0 && isSolidTile(tileAt(fc, Math.floor(fb.y + fb.r)))) {
            fb.y = Math.floor(fb.y + fb.r) - fb.r - 0.01;
            fb.vy = -8.2;
          }
          // Check wall hit
          const sideC = Math.floor(fb.x + Math.sign(fb.vx) * fb.r);
          if (isSolidTile(tileAt(sideC, Math.floor(fb.y)))) {
            burst(fb.x, fb.y, ['#fb923c', '#fde047'], 5);
            fireballs.splice(i, 1);
            continue;
          }
          // Hit critters!
          let hit = false;
          for (let j = 0; j < critters.length; j += 1) {
            const cr = critters[j];
            if (!cr.alive) continue;
            if (fb.x > cr.x - 0.1 && fb.x < cr.x + cr.w + 0.1 && fb.y > cr.y - 0.1 && fb.y < cr.y + cr.h + 0.1) {
              cr.alive = false;
              cr.squishTimer = 0.5;
              state.score += 150;
              addPopup(cr.x + 0.4, cr.y - 0.2, '+150 ZAP! 🔥', '#fdba74');
              burst(cr.x + 0.4, cr.y + 0.4, ['#fb923c', '#fde047', '#c084fc'], 12);
              if (audio) audio.playExplosion();
              hit = true;
              break;
            }
          }
          if (hit) fireballs.splice(i, 1);
        }

        // Fall off screen
        if (player.y > ROWS + 1.5) {
          hurtHero(true);
          return;
        }

        // Update Puff Critters
        for (let i = 0; i < critters.length; i += 1) {
          const cr = critters[i];
          if (!cr.alive) {
            if (cr.squishTimer > 0) cr.squishTimer -= dt;
            continue;
          }
          cr.phase += dt * 7;
          const nextX = cr.x + cr.vx * dt;
          const footR = Math.floor(cr.y + cr.h + 0.08);
          const leadC = cr.vx > 0 ? Math.floor(nextX + cr.w) : Math.floor(nextX);
          if (leadC < 0 || leadC >= cols || isSolidTile(tileAt(leadC, Math.floor(cr.y + 0.3))) || !isSolidTile(tileAt(leadC, footR))) {
            cr.vx *= -1;
          } else {
            cr.x = nextX;
          }

          // Hero vs Critter collision
          const overlap =
            player.x < cr.x + cr.w &&
            player.x + PLAYER_W > cr.x &&
            player.y < cr.y + cr.h &&
            player.y + pH > cr.y;
          if (overlap) {
            const stomping = player.vy > 0 && player.y + pH - player.vy * dt < cr.y + cr.h * 0.55;
            if (stomping || state.starPowerTimer > 0) {
              cr.alive = false;
              cr.squishTimer = 0.7;
              if (stomping) player.vy = -12.5;
              state.score += 100;
              addPopup(cr.x + 0.4, cr.y - 0.2, '+100 BOOP!', '#c084fc');
              burst(cr.x + 0.4, cr.y + 0.4, ['#c084fc', '#f472b6', '#fde047'], 10);
              if (audio) audio.playBounce();
            } else {
              hurtHero(false);
              return;
            }
          }
        }

        // Smooth camera follow
        const visibleCols = state.width / state.tileSize;
        const desiredCam = player.x - visibleCols * 0.38;
        const targetCam = clamp(desiredCam, 0, Math.max(0, cols - visibleCols));
        state.camX += (targetCam - state.camX) * (1 - Math.exp(-8 * dt));
      }

      function drawBackground() {
        const w = state.width;
        const h = state.height;
        const world = activeWorldTheme();
        const grad = ctx.createLinearGradient(0, 0, 0, h);

        if (world === 2) {
          // World 2: Sunset Canyon — warm orange/gold sky & terracotta hills
          grad.addColorStop(0, '#c2410c');
          grad.addColorStop(0.42, '#f97316');
          grad.addColorStop(0.78, '#fdba74');
          grad.addColorStop(1, '#fef08a');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Low glowing sunset sun
          ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
          ctx.beginPath();
          ctx.arc(w * 0.78, h * 0.36, 78, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(w * 0.78, h * 0.36, 46, 0, Math.PI * 2);
          ctx.fill();

          // Warm peach clouds
          const cloudDrift = state.camX * 14 + state.time * 6;
          ctx.fillStyle = 'rgba(255, 237, 213, 0.75)';
          for (let i = 0; i < 6; i += 1) {
            const cx = ((i * 230 - cloudDrift) % (w + 260) + (w + 260)) % (w + 260) - 100;
            const cy = 58 + (i % 3) * 32;
            ctx.beginPath();
            ctx.arc(cx, cy, 24, 0, Math.PI * 2);
            ctx.arc(cx + 22, cy - 8, 28, 0, Math.PI * 2);
            ctx.arc(cx + 48, cy, 22, 0, Math.PI * 2);
            ctx.fill();
          }

          // Layered terracotta canyon ridges
          const hillShift = state.camX * 20;
          ctx.fillStyle = '#ea580c';
          for (let i = -1; i < 7; i += 1) {
            const hx = i * 260 - (hillShift % 260);
            ctx.beginPath();
            ctx.moveTo(hx, h + 10);
            ctx.lineTo(hx + 30, h - 125);
            ctx.lineTo(hx + 150, h - 125);
            ctx.lineTo(hx + 185, h - 65);
            ctx.lineTo(hx + 240, h - 65);
            ctx.lineTo(hx + 270, h + 10);
            ctx.closePath();
            ctx.fill();
          }
          ctx.fillStyle = '#9a3412';
          for (let i = -1; i < 8; i += 1) {
            const hx = i * 190 - ((hillShift * 1.4) % 190);
            ctx.beginPath();
            ctx.arc(hx + 90, h + 30, 108, Math.PI, 0);
            ctx.fill();
          }
        } else if (world === 3) {
          // World 3: Starlight Sky — deep twilight starry sky & indigo clouds
          grad.addColorStop(0, '#0f172a');
          grad.addColorStop(0.55, '#1e1b4b');
          grad.addColorStop(1, '#312e81');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Twinkling stars
          for (let i = 0; i < STARS.length; i += 1) {
            const s = STARS[i];
            const twinkle = 0.45 + 0.55 * Math.sin(state.time * 2.4 + s.phase);
            const sx = ((s.fx * w - state.camX * 3) % w + w) % w;
            const sy = s.fy * h;
            ctx.globalAlpha = twinkle;
            ctx.fillStyle = '#fef9c3';
            ctx.beginPath();
            ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          // Crescent moon with halo
          const mx = w * 0.84;
          const my = h * 0.17;
          ctx.fillStyle = 'rgba(199, 210, 254, 0.2)';
          ctx.beginPath();
          ctx.arc(mx, my, 58, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(mx, my, 32, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#181845';
          ctx.beginPath();
          ctx.arc(mx + 12, my - 6, 26, 0, Math.PI * 2);
          ctx.fill();

          // Soft indigo clouds
          const cloudDrift = state.camX * 14 + state.time * 5;
          ctx.fillStyle = 'rgba(129, 140, 248, 0.28)';
          for (let i = 0; i < 6; i += 1) {
            const cx = ((i * 230 - cloudDrift) % (w + 260) + (w + 260)) % (w + 260) - 100;
            const cy = 62 + (i % 3) * 38;
            ctx.beginPath();
            ctx.arc(cx, cy, 26, 0, Math.PI * 2);
            ctx.arc(cx + 24, cy - 8, 30, 0, Math.PI * 2);
            ctx.arc(cx + 50, cy, 24, 0, Math.PI * 2);
            ctx.fill();
          }

          // Distant indigo cloud banks
          const hillShift = state.camX * 22;
          ctx.fillStyle = 'rgba(67, 56, 202, 0.48)';
          for (let i = -1; i < 7; i += 1) {
            const hx = i * 260 - (hillShift % 260);
            ctx.beginPath();
            ctx.arc(hx + 120, h + 14, 140, Math.PI, 0);
            ctx.fill();
          }
          ctx.fillStyle = 'rgba(49, 46, 129, 0.72)';
          for (let i = -1; i < 8; i += 1) {
            const hx = i * 190 - ((hillShift * 1.35) % 190);
            ctx.beginPath();
            ctx.arc(hx + 90, h + 30, 102, Math.PI, 0);
            ctx.fill();
          }
        } else {
          // World 1: Green Meadow — bright blue sky & green hills
          grad.addColorStop(0, '#38bdf8');
          grad.addColorStop(0.65, '#bae6fd');
          grad.addColorStop(1, '#dcfce7');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Warm sun
          ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
          ctx.beginPath();
          ctx.arc(w * 0.85, h * 0.16, 62, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(w * 0.85, h * 0.16, 36, 0, Math.PI * 2);
          ctx.fill();

          // Parallax clouds
          const cloudDrift = state.camX * 14 + state.time * 6;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
          for (let i = 0; i < 6; i += 1) {
            const cx = ((i * 230 - cloudDrift) % (w + 260) + (w + 260)) % (w + 260) - 100;
            const cy = 54 + (i % 3) * 34;
            ctx.beginPath();
            ctx.arc(cx, cy, 24, 0, Math.PI * 2);
            ctx.arc(cx + 22, cy - 8, 28, 0, Math.PI * 2);
            ctx.arc(cx + 48, cy, 22, 0, Math.PI * 2);
            ctx.fill();
          }

          // Rolling pastel hills
          const hillShift = state.camX * 22;
          ctx.fillStyle = '#86efac';
          for (let i = -1; i < 7; i += 1) {
            const hx = i * 260 - (hillShift % 260);
            ctx.beginPath();
            ctx.arc(hx + 120, h + 10, 145, Math.PI, 0);
            ctx.fill();
          }
          ctx.fillStyle = '#4ade80';
          for (let i = -1; i < 8; i += 1) {
            const hx = i * 190 - ((hillShift * 1.4) % 190);
            ctx.beginPath();
            ctx.arc(hx + 90, h + 28, 105, Math.PI, 0);
            ctx.fill();
          }
        }
      }

      function drawTile(t, c, r, ts, activeGrid) {
        const x = (c - state.camX) * ts;
        let y = r * ts;
        if (x < -ts - 10 || x > state.width + 10) return;

        const key = `${c},${r}`;
        if (bumpMap[key]) {
          y -= Math.sin(bumpMap[key] * Math.PI) * ts * 0.25;
        }

        const world = activeWorldTheme();

        if (t === T_GRASS) {
          ctx.fillStyle = world === 2 ? '#7c2d12' : world === 3 ? '#334155' : '#92400e';
          ctx.fillRect(x, y, ts + 0.5, ts + 0.5);
          ctx.fillStyle = world === 2 ? '#b45309' : world === 3 ? '#475569' : '#b45309';
          ctx.beginPath();
          ctx.arc(x + ts * 0.28, y + ts * 0.65, ts * 0.1, 0, Math.PI * 2);
          ctx.arc(x + ts * 0.72, y + ts * 0.45, ts * 0.08, 0, Math.PI * 2);
          ctx.fill();
          const hasAbove = r > 0 && activeGrid[r - 1][c] === T_GRASS;
          if (!hasAbove) {
            ctx.fillStyle = world === 2 ? '#16a34a' : world === 3 ? '#0ea5e9' : '#22c55e';
            ctx.fillRect(x, y, ts + 0.5, ts * 0.34);
            ctx.fillStyle = world === 2 ? '#4ade80' : world === 3 ? '#7dd3fc' : '#4ade80';
            ctx.fillRect(x, y, ts + 0.5, ts * 0.16);
          }
        } else if (t === T_BRICK) {
          ctx.fillStyle = world === 3 ? '#4f46e5' : '#c2410c';
          ctx.fillRect(x, y, ts + 0.5, ts + 0.5);
          ctx.strokeStyle = world === 3 ? '#e0e7ff' : '#ffedd5';
          ctx.lineWidth = Math.max(1.5, ts * 0.05);
          ctx.strokeRect(x + 1, y + 1, ts - 2, ts * 0.5 - 1);
          ctx.strokeRect(x + 1, y + ts * 0.5, ts * 0.5 - 1, ts * 0.5 - 1);
          ctx.strokeRect(x + ts * 0.5, y + ts * 0.5, ts * 0.5 - 1, ts * 0.5 - 1);
        } else if (t === T_QBLOCK) {
          roundRect(ctx, x + 2, y + 2, ts - 4, ts - 4, ts * 0.16);
          ctx.fillStyle = '#facc15';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#b45309';
          ctx.stroke();
          ctx.fillStyle = '#78350f';
          ctx.font = `900 ${Math.floor(ts * 0.62)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('?', x + ts * 0.5, y + ts * 0.54 + Math.sin(state.time * 5 + c) * 1.5);
        } else if (t === T_USED) {
          roundRect(ctx, x + 2, y + 2, ts - 4, ts - 4, ts * 0.16);
          ctx.fillStyle = '#92400e';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#451a03';
          ctx.stroke();
        } else if (t === T_COIN) {
          const spin = 0.5 + 0.5 * Math.abs(Math.cos(state.time * 4 + c * 0.7));
          ctx.save();
          ctx.translate(x + ts * 0.5, y + ts * 0.5 + Math.sin(state.time * 3.5 + c) * 2.5);
          ctx.scale(Math.max(0.35, spin), 1);
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(0, 0, ts * 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#b45309';
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(-ts * 0.08, -ts * 0.08, ts * 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (t === T_SPRING) {
          const bounce = springBounceMap[key] ? Math.sin(springBounceMap[key] * Math.PI) * 0.35 : 0;
          const capY = y + ts * (0.48 - bounce);
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = Math.max(3, ts * 0.09);
          ctx.beginPath();
          ctx.moveTo(x + ts * 0.25, y + ts * 0.96);
          ctx.lineTo(x + ts * 0.75, y + ts * 0.78);
          ctx.lineTo(x + ts * 0.25, capY + ts * 0.15);
          ctx.stroke();
          roundRect(ctx, x + ts * 0.12, capY, ts * 0.76, ts * 0.24, ts * 0.1);
          ctx.fillStyle = '#ef4444';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#fef08a';
          ctx.stroke();
        } else if (t === T_LAVA) {
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(x, y + ts * 0.2, ts + 0.5, ts * 0.85);
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          const wave = Math.sin(state.time * 5 + c) * ts * 0.08;
          ctx.ellipse(x + ts * 0.5, y + ts * 0.25 + wave, ts * 0.55, ts * 0.18, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(x + ts * (0.3 + 0.4 * ((c * 17) % 10) / 10), y + ts * 0.22 - Math.abs(Math.sin(state.time * 3 + c)) * ts * 0.16, ts * 0.1, 0, Math.PI * 2);
          ctx.fill();
        } else if (t === T_GOAL) {
          // Tall checkered flagpole
          const px = x + ts * 0.5;
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(px - 3, y - ts * 2.2, 6, ts * 3.2);
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(px, y - ts * 2.25, ts * 0.22, 0, Math.PI * 2);
          ctx.fill();
          // Waving checkered flag
          const fw = ts * 1.15;
          const fh = ts * 0.78;
          const fy = y - ts * 2.0 + Math.sin(state.time * 5) * 2;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px + 3, fy, fw, fh);
          ctx.fillStyle = '#0f172a';
          const cw = fw / 4;
          const ch = fh / 2;
          for (let fr = 0; fr < 2; fr += 1) {
            for (let fc = 0; fc < 4; fc += 1) {
              if ((fr + fc) % 2 === 0) {
                ctx.fillRect(px + 3 + fc * cw, fy + fr * ch, cw, ch);
              }
            }
          }
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 3, fy, fw, fh);
        } else if (t === T_CRITTER && state.mode === 'building') {
          drawCritterShape(x + ts * 0.5, y + ts * 0.55, ts * 0.36, 1, 0);
        }
      }

      function drawCritterShape(cx, cy, r, scaleY, phase) {
        ctx.save();
        ctx.translate(cx, cy + (1 - scaleY) * r * 0.8);
        ctx.scale(1, scaleY);
        ctx.fillStyle = '#9333ea';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#581c87';
        ctx.stroke();
        // Little waddling feet
        ctx.fillStyle = '#fb7185';
        const step = Math.sin(phase) * r * 0.16;
        ctx.beginPath();
        ctx.arc(-r * 0.42, r * 0.8 + step, r * 0.25, 0, Math.PI * 2);
        ctx.arc(r * 0.42, r * 0.8 - step, r * 0.25, 0, Math.PI * 2);
        ctx.fill();
        // Cute googly eyes
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-r * 0.3, -r * 0.15, r * 0.28, 0, Math.PI * 2);
        ctx.arc(r * 0.3, -r * 0.15, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-r * 0.28, -r * 0.12, r * 0.14, 0, Math.PI * 2);
        ctx.arc(r * 0.32, -r * 0.12, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawHero(ts) {
        if (state.hurtTimer > 0 && Math.floor(state.hurtTimer * 14) % 2 === 0) {
          ctx.globalAlpha = 0.42;
        }
        const pH = playerH();
        const isBig = state.powerState !== 'small';
        const isFire = state.powerState === 'fire';
        const cx = (player.x + PLAYER_W * 0.5 - state.camX) * ts;
        const botY = (player.y + pH) * ts;
        const w = (isBig ? PLAYER_W * 1.18 : PLAYER_W) * ts;
        const h = pH * ts;

        ctx.save();
        ctx.translate(cx, botY);
        ctx.scale(player.facing * (2 - player.squash), player.squash);

        // Star power glow
        if (state.starPowerTimer > 0) {
          ctx.strokeStyle = `hsl(${(state.time * 360) % 360}, 95%, 65%)`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, -h * 0.5, h * 0.62, 0, Math.PI * 2);
          ctx.stroke();
        } else if (isFire) {
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.7)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, -h * 0.5, h * 0.58, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Little cape
        ctx.fillStyle = isFire ? '#facc15' : '#ef4444';
        ctx.beginPath();
        ctx.moveTo(-w * 0.15, -h * 0.5);
        ctx.lineTo(-w * 0.68 - Math.abs(player.vx) * 2, -h * 0.14 + Math.sin(state.time * 12) * 3);
        ctx.lineTo(-w * 0.1, -h * 0.2);
        ctx.closePath();
        ctx.fill();

        // Boots/feet
        const swing = player.onGround && Math.abs(player.vx) > 0.3 ? Math.sin(player.runPhase) * w * 0.22 : 0;
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(-w * 0.18 + swing, -h * 0.08, w * 0.22, h * 0.1, 0, 0, Math.PI * 2);
        ctx.ellipse(w * 0.18 - swing, -h * 0.08, w * 0.22, h * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();

        // Tunic body
        roundRect(ctx, -w * 0.38, -h * 0.58, w * 0.76, h * 0.46, w * 0.2);
        ctx.fillStyle = isFire ? '#ea580c' : (isBig ? '#16a34a' : '#2563eb');
        ctx.fill();

        // Cheerful head
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.arc(0, -h * 0.74, w * 0.42, 0, Math.PI * 2);
        ctx.fill();

        // Cute eyes & smile
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(w * 0.16, -h * 0.75, w * 0.075, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(w * 0.24, -h * 0.66, w * 0.06, 0, Math.PI * 2);
        ctx.fill();

        // Adventurer helmet with visor shine
        ctx.fillStyle = isFire ? '#fef3c7' : '#ef4444';
        ctx.beginPath();
        ctx.arc(0, -h * 0.8, w * 0.45, Math.PI * 1.05, -0.05);
        ctx.fill();
        ctx.fillStyle = isFire ? '#f97316' : '#facc15';
        ctx.fillRect(-w * 0.18, -h * 0.96, w * 0.45, h * 0.09);
        ctx.fillStyle = isFire ? '#ea580c' : '#dc2626';
        ctx.fillRect(0, -h * 0.86, w * 0.54, h * 0.08);

        ctx.restore();
        ctx.globalAlpha = 1;
      }

      function drawPowerups(ts) {
        powerups.forEach((pu) => {
          const cx = (pu.x + pu.w * 0.5 - state.camX) * ts;
          const cy = (pu.y + pu.h * 0.5) * ts;
          const r = pu.w * ts * 0.48;
          ctx.save();
          ctx.translate(cx, cy + Math.sin(state.time * 6) * 2);
          if (pu.kind === 'berry') {
            // Super Berry (big red/white spotted mushroom-berry)
            ctx.fillStyle = '#fef3c7';
            roundRect(ctx, -r * 0.48, -r * 0.1, r * 0.96, r * 0.95, r * 0.3);
            ctx.fill();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.92, Math.PI, 0);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-r * 0.36, -r * 0.34, r * 0.22, 0, Math.PI * 2);
            ctx.arc(r * 0.34, -r * 0.28, r * 0.2, 0, Math.PI * 2);
            ctx.fill();
          } else if (pu.kind === 'flower') {
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(-r * 0.12, 0, r * 0.24, r * 0.9);
            ['#fb923c', '#facc15', '#f43f5e', '#fb923c', '#facc15', '#f43f5e'].forEach((col, idx) => {
              const a = (idx / 6) * Math.PI * 2 + state.time * 2;
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.arc(Math.cos(a) * r * 0.45, -r * 0.22 + Math.sin(a) * r * 0.45, r * 0.34, 0, Math.PI * 2);
              ctx.fill();
            });
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, -r * 0.22, r * 0.28, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = `hsl(${(state.time * 260) % 360}, 95%, 65%)`;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < 10; i += 1) {
              const rad = i % 2 === 0 ? r * 0.95 : r * 0.42;
              const ang = (i * Math.PI) / 5 - Math.PI / 2;
              const sx = Math.cos(ang) * rad;
              const sy = Math.sin(ang) * rad;
              if (i === 0) ctx.moveTo(sx, sy);
              else ctx.lineTo(sx, sy);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        });
      }

      function drawCheckpoint(ts) {
        if (!state.checkpoint || state.mode === 'building') return;
        const cp = state.checkpoint;
        const x = (cp.col + 0.5 - state.camX) * ts;
        const baseY = (cp.row + 1) * ts;
        const topY = baseY - ts * 2.1;
        ctx.fillStyle = '#475569';
        ctx.fillRect(x - 3, topY, 6, baseY - topY);
        ctx.fillStyle = cp.reached ? '#22c55e' : '#f59e0b';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 3, topY + 2);
        ctx.lineTo(x + ts * 0.95, topY + ts * 0.35 + (cp.reached ? Math.sin(state.time * 7) * 3 : 0));
        ctx.lineTo(x + 3, topY + ts * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(x, topY, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      function render() {
        const ts = state.tileSize;
        const activeGrid = state.mode === 'building' ? editorGrid : grid;
        const activeCols = getCols(activeGrid);
        drawBackground();

        if (state.mode === 'building') {
          // Subtle tile grid overlay
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.15)';
          ctx.lineWidth = 1;
          for (let r = 0; r <= ROWS; r += 1) {
            ctx.beginPath();
            ctx.moveTo(0, r * ts);
            ctx.lineTo(state.width, r * ts);
            ctx.stroke();
          }
          for (let c = 0; c <= activeCols; c += 1) {
            const x = (c - state.camX) * ts;
            if (x < -1 || x > state.width + 1) continue;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, ROWS * ts);
            ctx.stroke();
          }
          // Spawn indicator
          const sx = (1.5 - state.camX) * ts;
          ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
          ctx.fillRect((1 - state.camX) * ts, 0, ts, ROWS * ts);
          ctx.fillStyle = '#15803d';
          ctx.font = '900 12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('START', sx, 22);
        }

        for (let r = 0; r < ROWS; r += 1) {
          for (let c = 0; c < activeCols; c += 1) {
            const t = activeGrid[r][c];
            if (t !== T_EMPTY) drawTile(t, c, r, ts, activeGrid);
          }
        }

        if (state.mode !== 'building') {
          drawCheckpoint(ts);
          drawPowerups(ts);
          for (let i = 0; i < critters.length; i += 1) {
            const cr = critters[i];
            if (!cr.alive && cr.squishTimer <= 0) continue;
            const cx = (cr.x + cr.w * 0.5 - state.camX) * ts;
            const cy = (cr.y + cr.h * 0.5) * ts;
            drawCritterShape(cx, cy, cr.w * ts * 0.45, cr.alive ? 1 : 0.35, cr.phase);
          }
          for (let i = 0; i < fireballs.length; i += 1) {
            const fb = fireballs[i];
            ctx.fillStyle = '#fb923c';
            ctx.beginPath();
            ctx.arc((fb.x - state.camX) * ts, fb.y * ts, fb.r * ts * 1.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc((fb.x - state.camX) * ts, fb.y * ts, fb.r * ts * 0.7, 0, Math.PI * 2);
            ctx.fill();
          }
          drawHero(ts);
        }

        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc((p.x - state.camX) * ts, p.y * ts, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        for (let i = 0; i < popups.length; i += 1) {
          const pop = popups[i];
          ctx.globalAlpha = clamp(pop.life / pop.maxLife, 0, 1);
          ctx.font = '900 16px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#1e1b4b';
          ctx.strokeText(pop.text, (pop.x - state.camX) * ts, pop.y * ts);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, (pop.x - state.camX) * ts, pop.y * ts);
        }
        ctx.globalAlpha = 1;
      }

      function paintAtPointer(e) {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const c = Math.floor(x / state.tileSize + state.camX);
        const r = Math.floor(y / state.tileSize);
        const editorCols = getCols(editorGrid);
        if (c < 0 || c >= editorCols || r < 0 || r >= ROWS) return;
        if (state.selectedTool === T_GOAL) {
          // Only one Goal flagpole per level
          for (let rr = 0; rr < ROWS; rr += 1) {
            for (let cc = 0; cc < editorCols; cc += 1) {
              if (editorGrid[rr][cc] === T_GOAL) editorGrid[rr][cc] = T_EMPTY;
            }
          }
        }
        editorGrid[r][c] = state.selectedTool;
      }

      function onCanvasDown(e) {
        if (state.mode !== 'building') return;
        e.preventDefault();
        if (audio) audio.unlock();
        state.painting = true;
        state.paintPointerId = e.pointerId;
        paintAtPointer(e);
        if (audio) audio.playClick();
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        }
      }

      function onCanvasMove(e) {
        if (state.mode !== 'building' || !state.painting || e.pointerId !== state.paintPointerId) return;
        e.preventDefault();
        paintAtPointer(e);
      }

      function onCanvasUp(e) {
        if (e.pointerId !== state.paintPointerId) return;
        state.painting = false;
        state.paintPointerId = null;
      }

      function bindHoldBtn(btn, keyName, isJump) {
        const down = (e) => {
          e.preventDefault();
          if (audio) audio.unlock();
          btn.classList.add('pressed');
          if (isJump) {
            input.jumpHeld = true;
            state.jumpBufferTimer = 0.14;
          } else {
            input[keyName] = true;
          }
        };
        const up = (e) => {
          e.preventDefault();
          btn.classList.remove('pressed');
          if (isJump) input.jumpHeld = false;
          else input[keyName] = false;
        };
        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
        btn.addEventListener('pointerleave', up);
        return () => {
          btn.removeEventListener('pointerdown', down);
          btn.removeEventListener('pointerup', up);
          btn.removeEventListener('pointercancel', up);
          btn.removeEventListener('pointerleave', up);
        };
      }

      const unbindLeft = bindHoldBtn(leftBtn, 'left', false);
      const unbindRight = bindHoldBtn(rightBtn, 'right', false);
      const unbindJump = bindHoldBtn(jumpBtn, null, true);

      function onBlastDown(e) {
        e.preventDefault();
        if (audio) audio.unlock();
        shootFireball();
      }
      blastBtn.addEventListener('pointerdown', onBlastDown);

      function onKeyDown(e) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
        else if (e.code === 'KeyF' || e.code === 'KeyX' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
          shootFireball();
        } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
          if (state.mode === 'playing') {
            e.preventDefault();
            if (!input.jumpHeld) state.jumpBufferTimer = 0.14;
            input.jumpHeld = true;
          }
        }
      }

      function onKeyUp(e) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
        else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') input.jumpHeld = false;
      }

      function onBuildHudClick() {
        if (audio) audio.playClick();
        if (state.mode === 'building') {
          loadLevelData(editorGrid, `My Level ${state.customSlotIdx + 1}`, true, state.customSlotIdx);
        } else {
          enterBuildMode();
        }
      }

      function onMenuHudClick() {
        if (audio) audio.playClick();
        showMenuOverlay();
      }

      function onSliderInput() {
        const mx = maxCamCols();
        state.camX = clamp(Number(panSlider.value), 0, mx);
      }

      function onPanLeft() {
        state.camX = clamp(state.camX - 4, 0, maxCamCols());
        syncPanSlider();
      }

      function onPanRight() {
        state.camX = clamp(state.camX + 4, 0, maxCamCols());
        syncPanSlider();
      }

      canvas.addEventListener('pointerdown', onCanvasDown);
      canvas.addEventListener('pointermove', onCanvasMove);
      canvas.addEventListener('pointerup', onCanvasUp);
      canvas.addEventListener('pointercancel', onCanvasUp);
      buildBtn.addEventListener('click', onBuildHudClick);
      menuBtn.addEventListener('click', onMenuHudClick);
      panSlider.addEventListener('input', onSliderInput);
      panLeftBtn.addEventListener('click', onPanLeft);
      panRightBtn.addEventListener('click', onPanRight);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);

      function loop(ts) {
        if (state.destroyed) return;
        if (!state.lastTs) state.lastTs = ts;
        const dt = Math.min(0.05, Math.max(0.001, (ts - state.lastTs) / 1000));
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
          unbindLeft();
          unbindRight();
          unbindJump();
          blastBtn.removeEventListener('pointerdown', onBlastDown);
          canvas.removeEventListener('pointerdown', onCanvasDown);
          canvas.removeEventListener('pointermove', onCanvasMove);
          canvas.removeEventListener('pointerup', onCanvasUp);
          canvas.removeEventListener('pointercancel', onCanvasUp);
          buildBtn.removeEventListener('click', onBuildHudClick);
          menuBtn.removeEventListener('click', onMenuHudClick);
          panSlider.removeEventListener('input', onSliderInput);
          panLeftBtn.removeEventListener('click', onPanLeft);
          panRightBtn.removeEventListener('click', onPanRight);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          container.innerHTML = '';
        }
      };
    }
  };
})();
