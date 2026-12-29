(function () {
  'use strict';

  window.Games = window.Games || {};

  const FIXED_DT = 1 / 120;
  const GRAVITY = 880;
  const MAX_PARTICLES = 60;
  const LOBE_COUNT = 12;

  const BASE_WHEEL_R = 17;
  const BASE_WHEEL_BASE = 30;
  const BASE_BODY_H = 30;
  const BASE_SUSP_REST = 20;
  const GROW_SCALE = 1.55;

  const WORLDS = [
    {
      id: 0,
      name: 'Sunny Hills',
      short: 'World 1',
      emoji: '🌻',
      start: 0,
      count: 8,
      cardBg: 'linear-gradient(160deg,#065f46,#1e3a8a)',
      winBg: 'linear-gradient(160deg,#065f46,#0f766e)',
      soil: '#78350f',
      strata: 'rgba(69,26,3,0.35)',
      water: 'rgba(14,165,233,0.72)',
      foam: 'rgba(224,242,254,0.72)',
      desc: 'Lush rolling hills, sunny ponds, and playful first jumps!'
    },
    {
      id: 1,
      name: 'Canyon Ramps',
      short: 'World 2',
      emoji: '🏜️',
      start: 8,
      count: 8,
      cardBg: 'linear-gradient(160deg,#9a3412,#b45309)',
      winBg: 'linear-gradient(160deg,#9a3412,#c2410c)',
      soil: '#7c2d12',
      strata: 'rgba(251,146,60,0.28)',
      water: 'rgba(14,116,144,0.76)',
      foam: 'rgba(253,230,138,0.68)',
      desc: 'Desert mesas, double tunnels, oasis bounces, and steep climbs!'
    },
    {
      id: 2,
      name: 'Cloud Circuit',
      short: 'World 3',
      emoji: '🌙',
      start: 16,
      count: 8,
      cardBg: 'linear-gradient(160deg,#312e81,#0f172a)',
      winBg: 'linear-gradient(160deg,#3730a3,#6d28d9)',
      soil: '#312e81',
      strata: 'rgba(129,140,248,0.28)',
      water: 'rgba(129,140,248,0.44)',
      foam: 'rgba(241,245,249,0.76)',
      desc: 'Twilight sky tracks with giant grow-gaps, triple bounces & mega-ramps!'
    }
  ];

  const LEVELS = [
    // =========================================================================
    // WORLD 1: SUNNY HILLS (Levels 1–8)
    // =========================================================================
    {
      world: 0,
      name: 'Rolling Bumps',
      hint: 'Hold GAS to bounce across the jelly hills!',
      length: 2350,
      parTime: 12,
      color: '#34d399',
      skyA: '#0ea5e9',
      skyB: '#bae6fd',
      pts: [[0, 420], [320, 420], [500, 385], [680, 430], [870, 375], [1070, 425], [1260, 365], [1480, 430], [1690, 380], [1900, 420], [2120, 395], [2550, 415]],
      gaps: [],
      pads: [],
      tunnels: [],
      ramps: [],
      stars: [[680, 375], [1260, 305], [1690, 320]]
    },
    {
      world: 0,
      name: 'Ramp Jumps',
      hint: 'Zoom up wooden ramps to hop the sunny ponds!',
      length: 2550,
      parTime: 14,
      color: '#fb923c',
      skyA: '#0284c7',
      skyB: '#fed7aa',
      pts: [[0, 420], [500, 420], [660, 375], [700, 420], [920, 420], [1340, 420], [1490, 368], [1540, 420], [1760, 420], [2150, 420], [2750, 420]],
      gaps: [[690, 860], [1525, 1705]],
      pads: [],
      tunnels: [],
      ramps: [
        { x1: 505, y1: 420, x2: 685, y2: 358 },
        { x1: 1345, y1: 420, x2: 1522, y2: 352 }
      ],
      stars: [[775, 290], [1615, 280], [2020, 365]]
    },
    {
      world: 0,
      name: 'Bouncy Bridge',
      hint: 'Hit the pink jelly pads for giant sky hops!',
      length: 2600,
      parTime: 15,
      color: '#f472b6',
      skyA: '#6d28d9',
      skyB: '#fbcfe8',
      pts: [[0, 420], [560, 420], [980, 420], [1420, 420], [1860, 420], [2260, 420], [2800, 420]],
      gaps: [[760, 910], [1620, 1775]],
      pads: [
        { x: 650, w: 96, power: 610 },
        { x: 1180, w: 100, power: 580 },
        { x: 1520, w: 96, power: 640 },
        { x: 2020, w: 96, power: 560 }
      ],
      tunnels: [],
      ramps: [],
      stars: [[835, 235], [1180, 210], [1700, 225]]
    },
    {
      world: 0,
      name: 'Low Tunnel',
      hint: 'Stay small to zip under low wooden tunnels!',
      length: 2850,
      parTime: 17,
      color: '#a78bfa',
      skyA: '#1d4ed8',
      skyB: '#c4b5fd',
      pts: [[0, 420], [820, 420], [1120, 372], [1420, 420], [1880, 420], [2180, 385], [2480, 420], [3050, 420]],
      gaps: [],
      pads: [],
      tunnels: [
        { x1: 500, x2: 760, ceilingY: 356 },
        { x1: 1480, x2: 1800, ceilingY: 356 }
      ],
      ramps: [],
      stars: [[630, 390], [1120, 312], [1640, 390]]
    },
    {
      world: 0,
      name: 'Wide Gap',
      hint: 'Tap GROW to puff up & bridge the wide gaps!',
      length: 3000,
      parTime: 18,
      color: '#22d3ee',
      skyA: '#0369a1',
      skyB: '#a5f3fc',
      pts: [[0, 420], [560, 420], [960, 420], [1400, 420], [1860, 420], [2320, 420], [3200, 420]],
      gaps: [[680, 776], [1140, 1240], [1620, 1718], [2100, 2200], [2560, 2720]],
      pads: [{ x: 2460, w: 98, power: 610 }],
      tunnels: [],
      ramps: [],
      stars: [[728, 345], [1669, 345], [2640, 240]]
    },
    {
      world: 0,
      name: 'Steep Climb',
      hint: 'GROW for extra traction & climb the giant hills!',
      length: 3150,
      parTime: 20,
      color: '#facc15',
      skyA: '#0f766e',
      skyB: '#fef08a',
      pts: [[0, 420], [420, 420], [670, 328], [910, 425], [1180, 425], [1430, 290], [1690, 425], [1980, 330], [2240, 420], [2520, 315], [2800, 420], [3350, 415]],
      gaps: [],
      pads: [{ x: 1080, w: 96, power: 590 }, { x: 2330, w: 96, power: 560 }],
      tunnels: [],
      ramps: [],
      stars: [[670, 265], [1430, 225], [2520, 250]]
    },
    {
      world: 0,
      name: 'Mega Bounce',
      hint: 'Chain huge trampoline bounces into the clouds!',
      length: 3350,
      parTime: 19,
      color: '#f43f5e',
      skyA: '#be185d',
      skyB: '#fde68a',
      pts: [[0, 420], [520, 420], [1100, 420], [1700, 420], [2300, 420], [2900, 420], [3550, 420]],
      gaps: [[710, 890], [1160, 1340], [1640, 1825], [2160, 2340]],
      pads: [
        { x: 600, w: 106, power: 680 },
        { x: 1050, w: 108, power: 690 },
        { x: 1530, w: 108, power: 700 },
        { x: 2050, w: 108, power: 680 },
        { x: 2560, w: 106, power: 610 }
      ],
      tunnels: [],
      ramps: [],
      stars: [[800, 195], [1250, 190], [2250, 195]]
    },
    {
      world: 0,
      name: 'Sunny Cup',
      hint: 'Shrink in tunnels, GROW over gaps — win the cup!',
      length: 3550,
      parTime: 23,
      color: '#4ade80',
      skyA: '#1e3a8a',
      skyB: '#fde68a',
      pts: [[0, 420], [420, 420], [660, 360], [900, 420], [1340, 420], [1780, 420], [2180, 420], [2540, 420], [2840, 318], [3120, 420], [3750, 420]],
      gaps: [[1090, 1188], [1990, 2145], [2440, 2536]],
      pads: [{ x: 1885, w: 104, power: 675 }],
      tunnels: [{ x1: 1360, x2: 1640, ceilingY: 356 }],
      ramps: [{ x1: 2560, y1: 420, x2: 2740, y2: 362 }],
      stars: [[660, 300], [1500, 390], [2068, 215]]
    },

    // =========================================================================
    // WORLD 2: CANYON RAMPS (Levels 9–16)
    // =========================================================================
    {
      world: 1,
      name: 'Mesa Run',
      hint: 'Canyon country! Ride the warm sandstone rollers!',
      length: 3450,
      parTime: 21,
      color: '#fb923c',
      skyA: '#c2410c',
      skyB: '#fde68a',
      pts: [[0, 420], [400, 420], [640, 365], [880, 420], [1320, 420], [1640, 420], [1920, 350], [2200, 420], [2680, 420], [2980, 360], [3260, 420], [3650, 420]],
      gaps: [[1130, 1295], [2480, 2655]],
      pads: [{ x: 2370, w: 102, power: 650 }],
      tunnels: [],
      ramps: [{ x1: 930, y1: 420, x2: 1122, y2: 350 }],
      stars: [[1210, 290], [1920, 285], [2565, 225]]
    },
    {
      world: 1,
      name: 'Twin Arches',
      hint: 'Duck low under both canyon rock arches!',
      length: 3600,
      parTime: 23,
      color: '#f59e0b',
      skyA: '#b45309',
      skyB: '#fed7aa',
      pts: [[0, 420], [880, 420], [1160, 370], [1420, 420], [1940, 420], [2660, 420], [2960, 355], [3260, 420], [3800, 420]],
      gaps: [[1640, 1805]],
      pads: [],
      tunnels: [
        { x1: 490, x2: 790, ceilingY: 356 },
        { x1: 2120, x2: 2450, ceilingY: 354 }
      ],
      ramps: [{ x1: 1450, y1: 420, x2: 1632, y2: 352 }],
      stars: [[640, 390], [1720, 280], [2285, 390]]
    },
    {
      world: 1,
      name: 'Red Rock Gaps',
      hint: 'Climb high, then GROW wide over the red gaps!',
      length: 3750,
      parTime: 24,
      color: '#ef4444',
      skyA: '#9a3412',
      skyB: '#fdba74',
      pts: [[0, 420], [500, 420], [860, 420], [1140, 345], [1420, 420], [1820, 420], [2180, 420], [2500, 330], [2820, 420], [3320, 420], [3950, 420]],
      gaps: [[640, 742], [1560, 1664], [1960, 2064], [3080, 3255]],
      pads: [],
      tunnels: [],
      ramps: [{ x1: 2880, y1: 420, x2: 3072, y2: 348 }],
      stars: [[691, 345], [1612, 345], [3168, 270]]
    },
    {
      world: 1,
      name: 'Oasis Bounce',
      hint: 'Ride the chained pads across the desert oasis!',
      length: 3900,
      parTime: 23,
      color: '#14b8a6',
      skyA: '#d97706',
      skyB: '#99f6e4',
      pts: [[0, 420], [540, 420], [1180, 420], [1760, 420], [2380, 420], [3000, 420], [3560, 420], [4100, 420]],
      gaps: [[720, 910], [1200, 1390], [1690, 1875], [2200, 2390], [2780, 2965]],
      pads: [
        { x: 610, w: 106, power: 685 },
        { x: 1090, w: 108, power: 695 },
        { x: 1580, w: 108, power: 690 },
        { x: 2090, w: 108, power: 700 },
        { x: 2670, w: 108, power: 690 }
      ],
      tunnels: [],
      ramps: [],
      stars: [[815, 195], [1782, 190], [2872, 195]]
    },
    {
      world: 1,
      name: 'Switchback',
      hint: 'Tackle steep mesa drops and a canyon shortcut!',
      length: 4050,
      parTime: 26,
      color: '#facc15',
      skyA: '#7c2d12',
      skyB: '#fef08a',
      pts: [[0, 420], [420, 420], [720, 305], [1020, 425], [1340, 425], [1640, 285], [1940, 420], [2500, 420], [2820, 420], [3120, 330], [3440, 420], [3760, 370], [4250, 420]],
      gaps: [[2620, 2722], [3560, 3660]],
      pads: [{ x: 1180, w: 100, power: 630 }],
      tunnels: [{ x1: 2080, x2: 2420, ceilingY: 356 }],
      ramps: [],
      stars: [[720, 240], [1640, 220], [2250, 390]]
    },
    {
      world: 1,
      name: 'Double Tunnel',
      hint: 'Shrink, GROW over the gap, then shrink again!',
      length: 4200,
      parTime: 27,
      color: '#fb7185',
      skyA: '#9f1239',
      skyB: '#fdba74',
      pts: [[0, 420], [920, 420], [1380, 420], [2020, 420], [2580, 420], [3140, 420], [3560, 315], [3860, 420], [4400, 420]],
      gaps: [[1080, 1182], [2210, 2390], [2720, 2905]],
      pads: [
        { x: 2100, w: 106, power: 685 },
        { x: 2610, w: 108, power: 690 }
      ],
      tunnels: [
        { x1: 500, x2: 860, ceilingY: 356 },
        { x1: 1460, x2: 1840, ceilingY: 354 }
      ],
      ramps: [],
      stars: [[1131, 345], [1650, 390], [2812, 195]]
    },
    {
      world: 1,
      name: 'Sandstone Rush',
      hint: 'Full gas up the wooden canyon kickers!',
      length: 4350,
      parTime: 25,
      color: '#f97316',
      skyA: '#ea580c',
      skyB: '#fef08a',
      pts: [[0, 420], [720, 420], [1080, 420], [1680, 420], [2040, 420], [2580, 420], [3160, 420], [3620, 420], [3980, 355], [4550, 420]],
      gaps: [[760, 945], [1740, 1930], [2740, 2925], [3360, 3540]],
      pads: [
        { x: 2630, w: 106, power: 680 },
        { x: 3250, w: 108, power: 690 }
      ],
      tunnels: [],
      ramps: [
        { x1: 540, y1: 420, x2: 750, y2: 344 },
        { x1: 1520, y1: 420, x2: 1730, y2: 342 },
        { x1: 3680, y1: 420, x2: 3890, y2: 350 }
      ],
      stars: [[852, 270], [1835, 265], [2832, 195]]
    },
    {
      world: 1,
      name: 'Canyon Finale',
      hint: 'Every desert trick in one giant sunset run!',
      length: 4500,
      parTime: 29,
      color: '#fbbf24',
      skyA: '#7f1d1d',
      skyB: '#fde047',
      pts: [[0, 420], [420, 420], [680, 325], [960, 420], [1640, 420], [2200, 420], [2760, 420], [3440, 420], [3880, 420], [4180, 320], [4700, 420]],
      gaps: [[1820, 1924], [2440, 2625], [2960, 3145], [3620, 3810]],
      pads: [
        { x: 2330, w: 106, power: 690 },
        { x: 2850, w: 108, power: 695 }
      ],
      tunnels: [
        { x1: 1040, x2: 1320, ceilingY: 356 },
        { x1: 1420, x2: 1680, ceilingY: 356 }
      ],
      ramps: [{ x1: 3400, y1: 420, x2: 3610, y2: 342 }],
      stars: [[680, 260], [1872, 345], [3715, 260]]
    },

    // =========================================================================
    // WORLD 3: CLOUD CIRCUIT (Levels 17–24)
    // =========================================================================
    {
      world: 2,
      name: 'Skyline Warmup',
      hint: 'Welcome to the twilight clouds! Keep momentum high!',
      length: 4050,
      parTime: 24,
      color: '#38bdf8',
      skyA: '#1e1b4b',
      skyB: '#38bdf8',
      pts: [[0, 420], [440, 420], [720, 360], [1000, 420], [1560, 420], [2020, 420], [2540, 420], [3060, 420], [3460, 345], [3780, 420], [4250, 420]],
      gaps: [[1260, 1445], [1760, 1864], [2320, 2500], [2840, 3025]],
      pads: [
        { x: 2210, w: 106, power: 685 },
        { x: 2730, w: 106, power: 685 }
      ],
      tunnels: [],
      ramps: [{ x1: 1040, y1: 420, x2: 1250, y2: 344 }],
      stars: [[1352, 265], [1812, 345], [2932, 195]]
    },
    {
      world: 2,
      name: 'Starlight Tunnels',
      hint: 'GROW for the gap, then SHRINK before the tunnel!',
      length: 4200,
      parTime: 26,
      color: '#c084fc',
      skyA: '#0f172a',
      skyB: '#818cf8',
      pts: [[0, 420], [1160, 420], [1820, 420], [2520, 420], [3320, 420], [3720, 350], [4400, 420]],
      gaps: [[580, 682], [1340, 1520], [2160, 2266], [3040, 3225]],
      pads: [{ x: 1230, w: 106, power: 675 }],
      tunnels: [
        { x1: 820, x2: 1120, ceilingY: 356 },
        { x1: 2420, x2: 2760, ceilingY: 354 }
      ],
      ramps: [{ x1: 2820, y1: 420, x2: 3030, y2: 344 }],
      stars: [[631, 345], [1430, 215], [2590, 390]]
    },
    {
      world: 2,
      name: 'Triple Bounce',
      hint: 'Chain 3 sky trampolines in a row — twice!',
      length: 4400,
      parTime: 25,
      color: '#f472b6',
      skyA: '#312e81',
      skyB: '#f472b6',
      pts: [[0, 420], [520, 420], [1120, 420], [1760, 420], [2420, 420], [3040, 420], [3640, 420], [4600, 420]],
      gaps: [[700, 895], [1220, 1415], [1740, 1935], [2600, 2795], [3120, 3315], [3640, 3835]],
      pads: [
        { x: 590, w: 108, power: 700 },
        { x: 1110, w: 108, power: 705 },
        { x: 1630, w: 108, power: 710 },
        { x: 2490, w: 108, power: 705 },
        { x: 3010, w: 108, power: 710 },
        { x: 3530, w: 108, power: 715 }
      ],
      tunnels: [],
      ramps: [],
      stars: [[798, 185], [1838, 180], [3738, 180]]
    },
    {
      world: 2,
      name: 'Giant Grow Gaps',
      hint: 'Stay puffed up to glide across the wide cloud gaps!',
      length: 4550,
      parTime: 27,
      color: '#22d3ee',
      skyA: '#1e3a8a',
      skyB: '#67e8f9',
      pts: [[0, 420], [640, 420], [1160, 420], [1700, 420], [2340, 420], [2880, 420], [3440, 420], [4040, 420], [4750, 420]],
      gaps: [[680, 788], [1180, 1288], [1680, 1788], [2180, 2365], [2760, 2868], [3260, 3368], [3780, 3888]],
      pads: [{ x: 2070, w: 106, power: 685 }],
      tunnels: [],
      ramps: [],
      stars: [[734, 345], [2272, 200], [3314, 345]]
    },
    {
      world: 2,
      name: 'Aurora Climb',
      hint: 'Soar over aurora peaks and duck the sky bridge!',
      length: 4700,
      parTime: 29,
      color: '#2dd4bf',
      skyA: '#0f172a',
      skyB: '#2dd4bf',
      pts: [[0, 420], [420, 420], [740, 280], [1060, 420], [1420, 420], [1760, 265], [2100, 420], [2680, 420], [3060, 420], [3420, 295], [3780, 420], [4280, 420], [4900, 420]],
      gaps: [[1200, 1306], [2840, 3025], [3960, 4155]],
      pads: [{ x: 2730, w: 106, power: 690 }],
      tunnels: [{ x1: 2240, x2: 2600, ceilingY: 356 }],
      ramps: [{ x1: 3740, y1: 420, x2: 3950, y2: 340 }],
      stars: [[740, 215], [1760, 200], [4058, 255]]
    },
    {
      world: 2,
      name: 'Comet Combos',
      hint: 'Master shrink-under-tunnel into instant grow-gaps!',
      length: 4850,
      parTime: 29,
      color: '#e879f9',
      skyA: '#4c1d95',
      skyB: '#f5d0fe',
      pts: [[0, 420], [1180, 420], [1860, 420], [2620, 420], [3400, 420], [4260, 420], [4540, 345], [5050, 420]],
      gaps: [[920, 1026], [1560, 1750], [2380, 2488], [3080, 3270], [3620, 3810]],
      pads: [
        { x: 1450, w: 106, power: 690 },
        { x: 2970, w: 108, power: 695 },
        { x: 3510, w: 108, power: 705 }
      ],
      tunnels: [
        { x1: 500, x2: 800, ceilingY: 356 },
        { x1: 1960, x2: 2260, ceilingY: 354 },
        { x1: 3940, x2: 4220, ceilingY: 356 }
      ],
      ramps: [],
      stars: [[973, 345], [2110, 390], [3715, 190]]
    },
    {
      world: 2,
      name: 'Mega Ramps',
      hint: 'Launch off sky-high mega-ramps into lower decks!',
      length: 5000,
      parTime: 28,
      color: '#fbbf24',
      skyA: '#1e1b4b',
      skyB: '#f59e0b',
      pts: [[0, 420], [800, 420], [1080, 435], [1480, 420], [1760, 420], [2120, 438], [2640, 420], [3260, 420], [3780, 420], [4300, 420], [4720, 420], [5200, 420]],
      gaps: [[820, 1040], [1860, 2090], [2840, 3035], [3360, 3555], [3880, 4075]],
      pads: [
        { x: 2730, w: 108, power: 705 },
        { x: 3250, w: 108, power: 710 },
        { x: 3770, w: 108, power: 715 }
      ],
      tunnels: [],
      ramps: [
        { x1: 540, y1: 420, x2: 810, y2: 325 },
        { x1: 1580, y1: 420, x2: 1850, y2: 320 },
        { x1: 4440, y1: 420, x2: 4700, y2: 345 }
      ],
      stars: [[930, 240], [1975, 235], [3978, 185]]
    },
    {
      world: 2,
      name: 'Cloud Crown',
      hint: 'Grand Finale! Conquer every jump to win the crown!',
      length: 5200,
      parTime: 34,
      color: '#facc15',
      skyA: '#0f172a',
      skyB: '#a855f7',
      pts: [[0, 420], [640, 420], [1340, 420], [1980, 420], [2640, 420], [3240, 420], [3720, 420], [4040, 310], [4260, 420], [4530, 420], [4760, 438], [5400, 420]],
      gaps: [[580, 686], [1380, 1488], [1860, 2050], [2360, 2555], [2860, 3055], [4520, 4745]],
      pads: [
        { x: 1750, w: 108, power: 700 },
        { x: 2250, w: 108, power: 705 },
        { x: 2750, w: 108, power: 715 }
      ],
      tunnels: [
        { x1: 860, x2: 1200, ceilingY: 356 },
        { x1: 3280, x2: 3580, ceilingY: 354 }
      ],
      ramps: [
        { x1: 4270, y1: 420, x2: 4510, y2: 318 }
      ],
      stars: [[1434, 345], [2958, 185], [4632, 230]]
    }
  ];

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(t) {
    const k = Math.max(0, Math.min(1, t));
    return k * k * (3 - 2 * k);
  }

  window.Games.wobbleWheels = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = storage.getSection('wobbleWheels') || { completedLevels: [], bestTimes: {} };

      const state = {
        view: 'playing', // 'playing' | 'levels' | 'won'
        levelIdx: 0,
        selectedWorld: 0,
        completedLevels: Array.isArray(saved.completedLevels)
          ? Array.from(new Set(saved.completedLevels.filter((n) => n >= 1 && n <= LEVELS.length)))
          : [],
        bestTimes: Object.assign({}, saved.bestTimes || {}),
        timer: 0,
        runStars: 0,
        growTarget: false,
        inputLeft: false,
        inputRight: false,
        jumpQueued: false,
        flipTimer: 0,
        resetTimer: 0,
        won: false,
        winTimer: 0,
        time: 0,
        camX: 0,
        camY: 300,
        width: 800,
        height: 500,
        dpr: 1,
        acc: 0,
        lastTs: 0,
        rafId: 0,
        destroyed: false,
        toastTimer: 0
      };

      const car = {
        x: 130,
        y: 350,
        vx: 0,
        vy: 0,
        angle: 0,
        angVel: 0,
        scale: 1,
        scaleVel: 0,
        wheelRot: 0,
        groundedL: false,
        groundedR: false,
        suspCompL: 0,
        suspCompR: 0,
        lobes: Array.from({ length: LOBE_COUNT }, () => ({ disp: 0, vel: 0 })),
        eyeBlink: 0
      };

      let levelStars = [];
      let particles = [];
      let clouds = [
        { x: 140, y: 80, s: 1.0 },
        { x: 460, y: 120, s: 0.85 },
        { x: 820, y: 70, s: 1.2 },
        { x: 1180, y: 130, s: 0.9 }
      ];

      // DOM setup
      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Wobble Wheels squishy bounce car game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-green" data-role="level-pill">Level 1 / ${LEVELS.length}</div>
          <div class="hud-pill hud-blue" data-role="timer-pill">⏱ 0.0s</div>
          <div class="hud-pill hud-gold" data-role="star-pill">⭐ 0 / 3</div>
        </div>
        <div class="hud-pills" style="pointer-events:auto;">
          <button type="button" class="hud-action-btn" data-role="levels-btn">📋 Levels</button>
          <button type="button" class="hud-action-btn" data-role="restart-btn">↺ Restart</button>
        </div>
      `;
      stage.appendChild(hud);

      const controlsBar = document.createElement('div');
      controlsBar.className = 'touch-controls-bar';
      controlsBar.innerHTML = `
        <div class="touch-dpad">
          <button type="button" class="touch-pad-btn" data-role="brake-btn" aria-label="Brake or tilt back">◀<span>BRAKE</span></button>
        </div>
        <button type="button" class="touch-pad-btn accent-pink" data-role="grow-btn" aria-label="Toggle Jelly Grow" style="min-width:98px;">🫧<span>GROW</span></button>
        <div class="touch-dpad">
          <button type="button" class="touch-pad-btn accent-green" data-role="gas-btn" aria-label="Gas">▶<span>GAS</span></button>
        </div>
      `;
      stage.appendChild(controlsBar);

      const toast = document.createElement('div');
      toast.className = 'game-toast hidden';
      stage.appendChild(toast);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay hidden';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const levelPill = hud.querySelector('[data-role="level-pill"]');
      const timerPill = hud.querySelector('[data-role="timer-pill"]');
      const starPill = hud.querySelector('[data-role="star-pill"]');
      const levelsBtn = hud.querySelector('[data-role="levels-btn"]');
      const restartBtn = hud.querySelector('[data-role="restart-btn"]');
      const brakeBtn = controlsBar.querySelector('[data-role="brake-btn"]');
      const gasBtn = controlsBar.querySelector('[data-role="gas-btn"]');
      const growBtn = controlsBar.querySelector('[data-role="grow-btn"]');
      const ctx = canvas.getContext('2d');

      function showToast(msg, dur) {
        toast.textContent = msg;
        toast.classList.remove('hidden');
        state.toastTimer = dur || 2.0;
      }

      function spawnParticles(x, y, count, colors, speedMin, speedMax, grav, size) {
        for (let i = 0; i < count; i += 1) {
          if (particles.length >= MAX_PARTICLES) particles.shift();
          const ang = Math.random() * Math.PI * 2;
          const spd = speedMin + Math.random() * (speedMax - speedMin);
          particles.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 60,
            life: 0.45 + Math.random() * 0.55,
            size: (size || 7) * (0.65 + Math.random() * 0.65),
            color: colors[i % colors.length],
            grav: grav !== undefined ? grav : 320
          });
        }
      }

      function impulseLobes(strength, biasDir) {
        for (let i = 0; i < LOBE_COUNT; i += 1) {
          const a = (i / LOBE_COUNT) * Math.PI * 2;
          const align = biasDir !== undefined ? Math.cos(a - biasDir) : (Math.sin(a * 2) * 0.6);
          car.lobes[i].vel += strength * (0.5 + 0.5 * align);
        }
      }

      function getBaseTerrainY(lv, x) {
        const pts = lv.pts;
        if (x <= pts[0][0]) return pts[0][1];
        for (let i = 0; i < pts.length - 1; i += 1) {
          const p0 = pts[i];
          const p1 = pts[i + 1];
          if (x >= p0[0] && x <= p1[0]) {
            const t = (x - p0[0]) / Math.max(1, p1[0] - p0[0]);
            return lerp(p0[1], p1[1], smoothstep(t));
          }
        }
        return pts[pts.length - 1][1];
      }

      function isGap(lv, x) {
        for (let i = 0; i < lv.gaps.length; i += 1) {
          if (x > lv.gaps[i][0] && x < lv.gaps[i][1]) return true;
        }
        return false;
      }

      function getGroundY(lv, x) {
        // Check wooden ramps first (they can span above terrain/gaps!)
        for (let i = 0; i < lv.ramps.length; i += 1) {
          const r = lv.ramps[i];
          if (x >= r.x1 && x <= r.x2) {
            const t = (x - r.x1) / Math.max(1, r.x2 - r.x1);
            return lerp(r.y1, r.y2, t);
          }
        }
        if (isGap(lv, x)) return null;
        return getBaseTerrainY(lv, x);
      }

      function getTunnelCeiling(lv, x) {
        for (let i = 0; i < lv.tunnels.length; i += 1) {
          const t = lv.tunnels[i];
          if (x >= t.x1 - 12 && x <= t.x2 + 12) return t.ceilingY;
        }
        return null;
      }

      function getPadAt(lv, x) {
        for (let i = 0; i < lv.pads.length; i += 1) {
          const p = lv.pads[i];
          if (Math.abs(x - p.x) <= p.w * 0.5) return p;
        }
        return null;
      }

      function updateGrowButton() {
        if (state.growTarget) {
          growBtn.classList.remove('accent-pink');
          growBtn.classList.add('accent-cyan');
          growBtn.innerHTML = '🤏<span>SHRINK</span>';
        } else {
          growBtn.classList.remove('accent-cyan');
          growBtn.classList.add('accent-pink');
          growBtn.innerHTML = '🫧<span>GROW</span>';
        }
      }

      function toggleGrow() {
        audio.unlock();
        const lv = LEVELS[state.levelIdx];
        // Check if trying to grow under low ceiling
        const ceil = getTunnelCeiling(lv, car.x);
        if (!state.growTarget && ceil !== null && car.y - (BASE_BODY_H * GROW_SCALE) < ceil) {
          audio.playBonk();
          impulseLobes(120, Math.PI * 0.5);
          showToast('Too low to grow inside tunnel!', 1.4);
          return;
        }
        state.growTarget = !state.growTarget;
        audio.playBubble();
        impulseLobes(state.growTarget ? 190 : -160);
        updateGrowButton();
      }

      function loadLevel(idx, showHint) {
        state.levelIdx = ((idx % LEVELS.length) + LEVELS.length) % LEVELS.length;
        const lv = LEVELS[state.levelIdx];
        state.selectedWorld = lv.world || 0;
        state.view = 'playing';
        state.timer = 0;
        state.runStars = 0;
        state.growTarget = false;
        state.won = false;
        state.winTimer = 0;
        state.resetTimer = 0;
        state.flipTimer = 0;
        state.jumpQueued = false;
        state.acc = 0;
        overlay.classList.add('hidden');
        overlay.innerHTML = '';

        car.x = 130;
        car.y = getBaseTerrainY(lv, 130) - BASE_SUSP_REST - BASE_WHEEL_R - 8;
        car.vx = 0;
        car.vy = 0;
        car.angle = 0;
        car.angVel = 0;
        car.scale = 1;
        car.scaleVel = 0;
        car.wheelRot = 0;
        car.groundedL = false;
        car.groundedR = false;
        car.suspCompL = 0;
        car.suspCompR = 0;
        car.lobes.forEach((l) => { l.disp = 0; l.vel = 0; });

        levelStars = lv.stars.map((s) => ({ x: s[0], y: s[1], taken: false }));
        particles = [];
        state.camX = car.x + 160;
        state.camY = car.y - 40;
        updateGrowButton();
        updateHud();

        if (showHint && lv.hint) {
          showToast(lv.hint, 2.8);
        }
      }

      function updateHud() {
        const w = WORLDS[LEVELS[state.levelIdx].world || 0];
        levelPill.textContent = `${w.emoji} Lv ${state.levelIdx + 1} / ${LEVELS.length}`;
        timerPill.textContent = `⏱ ${state.timer.toFixed(1)}s`;
        starPill.textContent = `⭐ ${state.runStars} / 3`;
      }

      function saveWin() {
        const key = String(state.levelIdx + 1);
        const completed = state.completedLevels.slice();
        if (!completed.includes(state.levelIdx + 1)) {
          completed.push(state.levelIdx + 1);
        }
        const bestTimes = Object.assign({}, state.bestTimes);
        const prev = bestTimes[key];
        const t = Number(state.timer.toFixed(2));
        if (prev === undefined || t < prev) {
          bestTimes[key] = t;
        }
        state.completedLevels = completed;
        state.bestTimes = bestTimes;
        storage.updateSection('wobbleWheels', { completedLevels: completed, bestTimes });
        if (onStatsChange) onStatsChange();
      }

      function showLevelsOverlay(worldIdx) {
        if (typeof worldIdx === 'number') {
          state.selectedWorld = Math.max(0, Math.min(WORLDS.length - 1, worldIdx));
        } else {
          state.selectedWorld = LEVELS[state.levelIdx].world || 0;
        }
        renderLevelsOverlay();
      }

      function renderLevelsOverlay() {
        state.view = 'levels';
        overlay.classList.remove('hidden');
        const activeWorld = WORLDS[state.selectedWorld];

        const worldTabs = WORLDS.map((w, wi) => {
          let cleared = 0;
          for (let i = w.start; i < w.start + w.count; i += 1) {
            if (state.completedLevels.includes(i + 1)) cleared += 1;
          }
          const isActive = wi === state.selectedWorld;
          return `<button type="button" class="mode-pill ${isActive ? 'active' : ''}" data-world="${wi}" style="min-height:44px;">${w.emoji} ${w.short} (${cleared}/${w.count})</button>`;
        }).join('');

        const tiles = [];
        for (let idx = activeWorld.start; idx < activeWorld.start + activeWorld.count; idx += 1) {
          const lv = LEVELS[idx];
          const num = idx + 1;
          const done = state.completedLevels.includes(num);
          const best = state.bestTimes[String(num)];
          const isCurrent = idx === state.levelIdx;
          tiles.push(`<button type="button" class="level-btn ${done ? 'done' : ''}" data-level="${idx}" style="min-height:78px;${isCurrent ? 'border-color:#fde047;box-shadow:0 0 0 2px rgba(253,224,71,0.35);' : ''}">
            <span>${num}</span>
            <span style="font-size:0.7rem;font-weight:800;opacity:0.9;line-height:1.1;text-align:center;">${lv.name}</span>
            <span class="level-stars">${best !== undefined ? `${best.toFixed(1)}s` : 'NEW'}</span>
          </button>`);
        }

        overlay.innerHTML = `
          <div class="overlay-card wide" style="background:${activeWorld.cardBg};">
            <div class="overlay-emoji">${activeWorld.emoji}</div>
            <h2 class="overlay-title">Wobble Wheels Tracks</h2>
            <p class="overlay-sub">Cleared: ${state.completedLevels.length} / ${LEVELS.length} — <strong>${activeWorld.short}: ${activeWorld.name}</strong></p>
            <div class="mode-pills" role="tablist" aria-label="Worlds">${worldTabs}</div>
            <p class="overlay-sub" style="margin:0 0 8px;font-size:0.86rem;opacity:0.92;">${activeWorld.desc}</p>
            <div class="level-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));">${tiles.join('')}</div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="close-lv">▶ Drive</button>
            </div>
          </div>
        `;
        overlay.querySelectorAll('[data-world]').forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            audio.playClick();
            state.selectedWorld = parseInt(btn.getAttribute('data-world'), 10);
            renderLevelsOverlay();
          });
        });
        overlay.querySelectorAll('[data-level]').forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            audio.playClick();
            loadLevel(parseInt(btn.getAttribute('data-level'), 10), true);
          });
        });
        overlay.querySelector('[data-role="close-lv"]').addEventListener('click', () => {
          audio.unlock();
          audio.playClick();
          state.view = state.won ? 'won' : 'playing';
          overlay.classList.add('hidden');
        });
      }

      function showWinOverlay() {
        state.view = 'won';
        saveWin();
        const lv = LEVELS[state.levelIdx];
        const world = WORLDS[lv.world || 0];
        const isLast = state.levelIdx >= LEVELS.length - 1;
        const isWorldEnd = (state.levelIdx + 1) % 8 === 0 && !isLast;
        const nextWorld = isWorldEnd ? WORLDS[lv.world + 1] : null;
        const best = state.bestTimes[String(state.levelIdx + 1)];
        const stars = Math.max(1, state.runStars);
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card" style="background:${world.winBg};">
            <div class="overlay-emoji">${isLast ? '🏆' : (isWorldEnd ? nextWorld.emoji : '🏁')}</div>
            <h2 class="overlay-title">${isWorldEnd ? `${world.name} Complete!` : `${lv.name} Clear!`}</h2>
            <p class="overlay-sub" style="margin:0 0 6px;">${world.emoji} ${world.short} · Track ${state.levelIdx + 1} / ${LEVELS.length}</p>
            <div style="font-size:2.2rem;margin:6px 0 8px;">${'⭐'.repeat(stars) + '☆'.repeat(3 - stars)}</div>
            <div class="overlay-stats">
              <span>⏱ ${state.timer.toFixed(1)}s</span>
              <span>🏆 Best: ${best !== undefined ? best.toFixed(1) : state.timer.toFixed(1)}s</span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="secondary-btn" data-role="replay-btn">↺ Replay</button>
              <button type="button" class="secondary-btn" data-role="list-btn">📋 Levels</button>
              <button type="button" class="big-play-btn" data-role="next-btn">${isLast ? '🎉 Again' : (isWorldEnd ? `${nextWorld.short} ▶` : 'Next Track ▶')}</button>
            </div>
          </div>
        `;
        overlay.querySelector('[data-role="replay-btn"]').addEventListener('click', () => {
          audio.playClick();
          loadLevel(state.levelIdx, false);
        });
        overlay.querySelector('[data-role="list-btn"]').addEventListener('click', () => {
          audio.playClick();
          showLevelsOverlay(lv.world || 0);
        });
        overlay.querySelector('[data-role="next-btn"]').addEventListener('click', () => {
          audio.playClick();
          loadLevel(isLast ? 0 : state.levelIdx + 1, true);
        });
      }

      function resize() {
        const rect = stage.getBoundingClientRect();
        const w = Math.max(240, rect.width || window.innerWidth);
        const h = Math.max(240, rect.height || window.innerHeight);
        state.dpr = Math.min(2, window.devicePixelRatio || 1);
        state.width = w;
        state.height = h;
        canvas.width = Math.round(w * state.dpr);
        canvas.height = Math.round(h * state.dpr);
      }

      function physicsStep(dt) {
        const lv = LEVELS[state.levelIdx];

        if (state.resetTimer > 0) {
          state.resetTimer -= dt;
          if (state.resetTimer <= 0) loadLevel(state.levelIdx, false);
          return;
        }

        if (state.won) {
          car.vx *= 0.96;
          car.x += car.vx * dt;
          state.winTimer += dt;
          if (state.winTimer > 1.0 && state.view === 'playing') {
            showWinOverlay();
          }
          return;
        }

        state.timer += dt;

        // Spring-damper JELLY GROW scale
        const ceilNow = getTunnelCeiling(lv, car.x);
        let desiredScale = state.growTarget ? GROW_SCALE : 1.0;
        if (ceilNow !== null && car.y - BASE_BODY_H * desiredScale < ceilNow + 4) {
          desiredScale = 1.0;
        }
        const scaleForce = (desiredScale - car.scale) * 185 - car.scaleVel * 14;
        car.scaleVel += scaleForce * dt;
        car.scale = Math.max(0.82, Math.min(1.85, car.scale + car.scaleVel * dt));

        const wheelR = BASE_WHEEL_R * car.scale;
        const wheelBase = BASE_WHEEL_BASE * car.scale;
        const suspRest = BASE_SUSP_REST * car.scale;
        const bodyH = BASE_BODY_H * car.scale;

        // Wheel anchor positions in world space
        const cosA = Math.cos(car.angle);
        const sinA = Math.sin(car.angle);
        const wheelAttachL = { x: car.x - cosA * wheelBase, y: car.y - sinA * wheelBase };
        const wheelAttachR = { x: car.x + cosA * wheelBase, y: car.y + sinA * wheelBase };

        // Gravity
        car.vy += GRAVITY * dt;

        // Suspension spring forces on each wheel
        const suspK = 92;
        const suspC = 17;
        let fyTotal = 0;
        let fxTotal = 0;
        let torqueTotal = 0;
        let slopeSum = 0;
        let slopeCount = 0;

        const solveWheel = (attach, isLeft) => {
          const gY = getGroundY(lv, attach.x);
          if (gY === null) {
            if (isLeft) { car.groundedL = false; car.suspCompL = lerp(car.suspCompL, 0, 0.2); }
            else { car.groundedR = false; car.suspCompR = lerp(car.suspCompR, 0, 0.2); }
            return;
          }
          const wheelCenterY = attach.y + suspRest;
          const pen = (wheelCenterY + wheelR) - gY;
          if (pen > 0) {
            const wasG = isLeft ? car.groundedL : car.groundedR;
            if (isLeft) { car.groundedL = true; car.suspCompL = Math.min(18 * car.scale, pen); }
            else { car.groundedR = true; car.suspCompR = Math.min(18 * car.scale, pen); }

            // Compute terrain slope normal
            const gL = getGroundY(lv, attach.x - 10);
            const gR = getGroundY(lv, attach.x + 10);
            let slope = 0;
            if (gL !== null && gR !== null) {
              slope = (gR - gL) / 20;
              slopeSum += Math.atan(slope);
              slopeCount += 1;
            }
            const nLen = Math.hypot(slope, 1);
            const nx = -slope / nLen;
            const ny = -1 / nLen;

            // Relative vertical speed at wheel point
            const leverX = attach.x - car.x;
            const pointVy = car.vy + car.angVel * leverX;
            const compVel = pointVy;
            const f = Math.min(2200, Math.max(0, pen * suspK + compVel * suspC));

            fxTotal += nx * Math.min(f, 900) * 0.22;
            fyTotal += ny * f;
            torqueTotal += leverX * (ny * f) * 0.0026;

            // Hard safety clamp so wheels never clip deeply through terrain
            if (pen > 22 * car.scale) {
              car.y -= (pen - 22 * car.scale) * 0.55;
            }

            // Landing squish impulse!
            if (!wasG && car.vy > 210) {
              impulseLobes(Math.min(220, car.vy * 0.42), Math.PI * 0.5);
              spawnParticles(attach.x, gY, 5, [lv.color, '#ffffff'], 40, 120, 260, 4);
            }

            // Bouncy jelly pad launch!
            const pad = getPadAt(lv, attach.x);
            if (pad && car.vy > -120) {
              car.vy = -pad.power;
              car.vx = Math.max(car.vx, 230);
              car.groundedL = false;
              car.groundedR = false;
              audio.playBounce();
              impulseLobes(260, -Math.PI * 0.5);
              spawnParticles(attach.x, gY - 4, 12, ['#f472b6', '#fef08a', '#ffffff'], 70, 220, 180, 6);
            }
          } else {
            if (isLeft) { car.groundedL = false; car.suspCompL = lerp(car.suspCompL, 0, 0.16); }
            else { car.groundedR = false; car.suspCompR = lerp(car.suspCompR, 0, 0.16); }
          }
        };

        solveWheel(wheelAttachL, true);
        solveWheel(wheelAttachR, false);

        const grounded = car.groundedL || car.groundedR;

        // Drive torque & air tilt controls
        const accel = state.growTarget ? 680 : 620;
        if (state.inputRight) {
          if (grounded) {
            fxTotal += accel;
            impulseLobes(480 * dt, Math.PI);
          } else {
            car.angVel += 4.5 * dt;
          }
        }
        if (state.inputLeft) {
          if (grounded) {
            fxTotal -= accel * 0.85;
            impulseLobes(420 * dt, 0);
          } else {
            car.angVel -= 4.8 * dt;
          }
        }

        // Optional playful jelly hop
        if (state.jumpQueued && grounded) {
          state.jumpQueued = false;
          car.vy = Math.min(car.vy, -370);
          audio.playJump();
          impulseLobes(210, -Math.PI * 0.5);
        } else {
          state.jumpQueued = false;
        }

        // Apply forces
        car.vx += fxTotal * dt;
        car.vy += fyTotal * dt;
        car.vx = Math.max(-340, Math.min(540, car.vx * (grounded ? 0.986 : 0.996)));
        car.vy = Math.max(-850, Math.min(820, car.vy));

        car.angVel += torqueTotal * dt;
        // Gentle upright stability spring (tracks local terrain slope when grounded)
        const normAngle = Math.atan2(Math.sin(car.angle), Math.cos(car.angle));
        const targetAngle = grounded && slopeCount > 0
          ? Math.max(-0.55, Math.min(0.55, slopeSum / slopeCount))
          : 0;
        car.angVel += (targetAngle - normAngle) * (grounded ? 9.5 : 1.6) * dt;
        car.angVel *= grounded ? 0.88 : 0.95;
        car.angVel = Math.max(-4.5, Math.min(4.5, car.angVel));

        car.x += car.vx * dt;
        car.y += car.vy * dt;
        car.angle = normAngle + car.angVel * dt;
        car.wheelRot += (car.vx / Math.max(12, wheelR)) * dt;

        // Keep left wall bounded
        if (car.x < 65) {
          car.x = 65;
          car.vx = Math.max(0, car.vx);
        }

        // Low tunnel ceiling collision!
        const ceil = getTunnelCeiling(lv, car.x);
        if (ceil !== null && car.y - bodyH * 0.85 < ceil) {
          car.y = ceil + bodyH * 0.85;
          if (car.vy < 0) car.vy = Math.abs(car.vy) * 0.2;
          // If player hits entrance while GROWN, gently bounce backward & hint!
          if (state.growTarget && Math.abs(car.x - (lv.tunnels.find((t) => car.x >= t.x1 - 12 && car.x <= t.x2 + 12) || { x1: car.x }).x1) < 38) {
            car.vx = -Math.max(120, Math.abs(car.vx) * 0.5);
            audio.playBonk();
            showToast('Shrink down to fit the tunnel!', 1.6);
          }
        }

        // Auto-righting if flipped upside down
        if (Math.abs(car.angle) > 1.85) {
          state.flipTimer += dt;
          if (state.flipTimer > 0.65) {
            car.vy = -260;
            car.angVel = -Math.sign(car.angle) * 5.2;
            state.flipTimer = 0;
            audio.playBounce();
          }
        } else {
          state.flipTimer = 0;
        }

        // Soft-body radial spring-damper jelly wobble!
        const lobeK = 220;
        const lobeD = 8.5;
        for (let i = 0; i < LOBE_COUNT; i += 1) {
          const lobe = car.lobes[i];
          const prev = car.lobes[(i - 1 + LOBE_COUNT) % LOBE_COUNT];
          const next = car.lobes[(i + 1) % LOBE_COUNT];
          const neighborPull = (prev.disp + next.disp - 2 * lobe.disp) * 75;
          const acc = -lobe.disp * lobeK - lobe.vel * lobeD + neighborPull;
          lobe.vel += acc * dt;
          lobe.disp = Math.max(-10, Math.min(12, lobe.disp + lobe.vel * dt));
        }

        // Star pickups
        levelStars.forEach((s) => {
          if (s.taken) return;
          if (Math.hypot(car.x - s.x, car.y - s.y) < 42 * car.scale + 18) {
            s.taken = true;
            state.runStars += 1;
            audio.playSparkle();
            spawnParticles(s.x, s.y, 12, ['#fde047', '#ffffff', '#f9a8d4'], 70, 220, 120, 6);
          }
        });

        // Fell into gap -> quick playful reset
        if (car.y > 680) {
          audio.playSplash();
          state.resetTimer = 0.55;
          showToast('Splash! Try again — GROW helps bridge gaps!', 0.9);
          return;
        }

        // Check checkered flag finish arch!
        if (car.x >= lv.length) {
          state.won = true;
          state.winTimer = 0;
          audio.playWin();
          spawnParticles(car.x, car.y - 30, 32, ['#fde047', '#4ade80', '#f472b6', '#38bdf8', '#ffffff'], 110, 340, 200, 7);
        }
      }

      function update(dt) {
        state.time += dt;
        if (state.toastTimer > 0) {
          state.toastTimer -= dt;
          if (state.toastTimer <= 0) toast.classList.add('hidden');
        }

        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
          p.vy += p.grav * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }

        if (state.view === 'levels') return;

        state.acc += dt;
        while (state.acc >= FIXED_DT) {
          physicsStep(FIXED_DT);
          state.acc -= FIXED_DT;
        }

        // Smooth camera tracking ahead of car
        state.camX = lerp(state.camX, car.x + 175, Math.min(1, dt * 6));
        state.camY = lerp(state.camY, Math.min(340, Math.max(190, car.y - 35)), Math.min(1, dt * 4));
        updateHud();
      }

      function drawBackground(lv) {
        const w = state.width;
        const h = state.height;
        const worldIdx = lv.world || 0;
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, lv.skyA);
        grad.addColorStop(1, lv.skyB);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // World sky accents: warm sun, canyon sunset orb, or twilight stars + moon
        if (worldIdx === 0) {
          ctx.fillStyle = 'rgba(254,240,138,0.45)';
          ctx.beginPath();
          ctx.arc(w * 0.82, h * 0.2, 54, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(254,249,195,0.88)';
          ctx.beginPath();
          ctx.arc(w * 0.82, h * 0.2, 34, 0, Math.PI * 2);
          ctx.fill();
        } else if (worldIdx === 1) {
          ctx.fillStyle = 'rgba(251,146,60,0.28)';
          ctx.beginPath();
          ctx.arc(w * 0.78, h * 0.3, 86, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(254,215,170,0.85)';
          ctx.beginPath();
          ctx.arc(w * 0.78, h * 0.3, 46, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Twinkling twilight stars
          for (let i = 0; i < 24; i += 1) {
            const sx = ((i * 173 + 41 - state.camX * 0.04) % w + w) % w;
            const sy = 24 + ((i * 97) % Math.max(80, Math.floor(h * 0.45)));
            const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(state.time * 2.5 + i * 1.9));
            ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, i % 4 === 0 ? 2.6 : 1.6, 0, Math.PI * 2);
            ctx.fill();
          }
          // Glowing crescent moon
          ctx.fillStyle = 'rgba(254,249,195,0.92)';
          ctx.beginPath();
          ctx.arc(w * 0.82, h * 0.2, 28, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = lv.skyA;
          ctx.beginPath();
          ctx.arc(w * 0.82 + 11, h * 0.2 - 7, 24, 0, Math.PI * 2);
          ctx.fill();
        }

        // Soft parallax hills / mesas / cloud banks
        ctx.fillStyle = worldIdx === 1 ? 'rgba(154,52,18,0.22)' : (worldIdx === 2 ? 'rgba(224,231,255,0.18)' : 'rgba(255,255,255,0.22)');
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let sx = 0; sx <= w + 40; sx += 40) {
          const wx = sx + state.camX * 0.2;
          if (worldIdx === 1) {
            const mesa = Math.round(Math.sin(wx * 0.0032) * 1.2) * 24;
            ctx.lineTo(sx, h * 0.68 + mesa);
          } else {
            ctx.lineTo(sx, h * 0.68 + Math.sin(wx * 0.004) * 34);
          }
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Fluffy clouds
        clouds.forEach((c) => {
          const cx = ((c.x - state.camX * 0.14) % (w + 260) + (w + 260)) % (w + 260) - 130;
          ctx.save();
          ctx.translate(cx, c.y);
          ctx.scale(c.s, c.s);
          ctx.fillStyle = worldIdx === 1 ? 'rgba(255,237,213,0.72)' : (worldIdx === 2 ? 'rgba(224,231,255,0.58)' : 'rgba(255,255,255,0.85)');
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.arc(22, -8, 25, 0, Math.PI * 2);
          ctx.arc(46, 0, 19, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }

      function drawTerrain(lv) {
        const world = WORLDS[lv.world || 0];
        const left = state.camX - state.width * 0.65;
        const right = state.camX + state.width * 0.75;
        const bottom = 760;

        // Draw segmented solid ground chunks skipping gaps
        let inChunk = false;
        let chunkPts = [];

        const flushChunk = () => {
          if (chunkPts.length < 2) { chunkPts = []; return; }
          ctx.beginPath();
          ctx.moveTo(chunkPts[0][0], bottom);
          chunkPts.forEach((p) => ctx.lineTo(p[0], p[1]));
          ctx.lineTo(chunkPts[chunkPts.length - 1][0], bottom);
          ctx.closePath();
          ctx.fillStyle = world.soil;
          ctx.fill();

          // Subtle themed terrain strata stripes
          ctx.save();
          ctx.clip();
          ctx.fillStyle = world.strata;
          for (let sy = 420; sy < bottom; sy += 46) {
            ctx.fillRect(chunkPts[0][0] - 4, sy, chunkPts[chunkPts.length - 1][0] - chunkPts[0][0] + 8, 16);
          }
          ctx.restore();

          // Glossy colorful grass/jelly crust rim
          ctx.strokeStyle = lv.color;
          ctx.lineWidth = 14;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          chunkPts.forEach((p, idx) => {
            if (idx === 0) ctx.moveTo(p[0], p[1] + 5);
            else ctx.lineTo(p[0], p[1] + 5);
          });
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          chunkPts.forEach((p, idx) => {
            if (idx === 0) ctx.moveTo(p[0], p[1] + 2);
            else ctx.lineTo(p[0], p[1] + 2);
          });
          ctx.stroke();
          chunkPts = [];
        };

        for (let x = Math.floor(left / 12) * 12; x <= right; x += 12) {
          if (isGap(lv, x)) {
            if (inChunk) { flushChunk(); inChunk = false; }
          } else {
            inChunk = true;
            chunkPts.push([x, getBaseTerrainY(lv, x)]);
          }
        }
        if (inChunk) flushChunk();

        // Sparkling water / oasis / twilight cloud-mist beneath gaps
        lv.gaps.forEach((g) => {
          ctx.fillStyle = world.water;
          ctx.fillRect(g[0] - 8, 490, g[1] - g[0] + 16, 260);
          ctx.fillStyle = world.foam;
          for (let wx = g[0]; wx < g[1]; wx += 26) {
            ctx.beginPath();
            ctx.arc(wx + 12, 492 + Math.sin(state.time * 4 + wx) * 3, 10, Math.PI, 0);
            ctx.fill();
          }
        });

        // Wooden jump ramps
        lv.ramps.forEach((r) => {
          ctx.save();
          ctx.fillStyle = world.id === 2 ? '#4338ca' : '#b45309';
          ctx.strokeStyle = world.id === 2 ? '#e0e7ff' : '#fde68a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(r.x1, r.y1 + 20);
          ctx.lineTo(r.x1, r.y1);
          ctx.lineTo(r.x2, r.y2);
          ctx.lineTo(r.x2, r.y1 + 20);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Cheerful boost chevrons along ramp surface
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.font = '900 12px sans-serif';
          ctx.textAlign = 'center';
          const mx = (r.x1 + r.x2) * 0.52;
          const my = (r.y1 + r.y2) * 0.5 + 14;
          ctx.fillText('▶▶', mx, Math.min(r.y1 + 12, my));
          ctx.restore();
        });

        // Bouncy pink jelly trampoline pads
        lv.pads.forEach((p) => {
          const py = getBaseTerrainY(lv, p.x);
          const pulse = Math.sin(state.time * 6) * 2.5;
          ctx.save();
          ctx.fillStyle = '#ec4899';
          ctx.strokeStyle = '#fce7f3';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.roundRect(p.x - p.w * 0.5, py - 12 - pulse * 0.4, p.w, 18 + pulse * 0.4, 9);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('▲ BOUNCE ▲', p.x, py + 1);
          ctx.restore();
        });

        // Low overhead wooden tunnels
        lv.tunnels.forEach((t) => {
          const h = 48;
          ctx.save();
          // Support posts behind tunnel
          ctx.fillStyle = world.id === 2 ? '#1e1b4b' : '#451a03';
          ctx.fillRect(t.x1 + 8, t.ceilingY - h, 14, 160);
          ctx.fillRect(t.x2 - 22, t.ceilingY - h, 14, 160);

          // Main ceiling beam
          ctx.fillStyle = world.id === 2 ? '#4f46e5' : '#92400e';
          ctx.strokeStyle = world.id === 2 ? '#c7d2fe' : '#fde68a';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.roundRect(t.x1, t.ceilingY - h, t.x2 - t.x1, h, 8);
          ctx.fill();
          ctx.stroke();

          // Warning hazard stripes along bottom edge
          ctx.fillStyle = '#facc15';
          for (let sx = t.x1 + 8; sx < t.x2 - 14; sx += 28) {
            ctx.fillRect(sx, t.ceilingY - 12, 14, 10);
          }
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 13px sans-serif';
          ctx.textAlign = 'center';
          const tw = t.x2 - t.x1;
          ctx.fillText(tw < 250 ? 'STAY SMALL!' : 'LOW TUNNEL — STAY SMALL!', (t.x1 + t.x2) * 0.5, t.ceilingY - 22);
          ctx.restore();
        });

        // Checkered flag finish arch
        const fy = getBaseTerrainY(lv, lv.length);
        ctx.save();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(lv.length - 6, fy - 148, 12, 152);
        // Checkered banner
        for (let row = 0; row < 3; row += 1) {
          for (let col = 0; col < 5; col += 1) {
            ctx.fillStyle = (row + col) % 2 === 0 ? '#0f172a' : '#f8fafc';
            ctx.fillRect(lv.length + 6 + col * 14, fy - 146 + row * 14, 14, 14);
          }
        }
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(lv.length, fy - 152, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawStars() {
        levelStars.forEach((s, i) => {
          if (s.taken) return;
          const bob = Math.sin(state.time * 4 + i * 1.5) * 6;
          ctx.save();
          ctx.translate(s.x, s.y + bob);
          ctx.fillStyle = 'rgba(253,224,71,0.32)';
          ctx.beginPath();
          ctx.arc(0, 0, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#fffbeb';
          ctx.lineWidth = 2.5;
          let rot = Math.PI * 1.5;
          ctx.beginPath();
          for (let k = 0; k < 5; k += 1) {
            ctx.lineTo(Math.cos(rot) * 18, Math.sin(rot) * 18);
            rot += Math.PI / 5;
            ctx.lineTo(Math.cos(rot) * 8, Math.sin(rot) * 8);
            rot += Math.PI / 5;
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });
      }

      function drawCar() {
        const wheelR = BASE_WHEEL_R * car.scale;
        const wheelBase = BASE_WHEEL_BASE * car.scale;
        const suspRest = BASE_SUSP_REST * car.scale;
        const cosA = Math.cos(car.angle);
        const sinA = Math.sin(car.angle);

        const drawWheel = (lx, ly, comp) => {
          const wx = car.x + lx * cosA - ly * sinA;
          const wy = car.y + lx * sinA + ly * cosA - comp * 0.55;
          const ax = car.x + lx * cosA;
          const ay = car.y + lx * sinA;

          // Zig-zag visible coil spring!
          ctx.save();
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          const steps = 4;
          for (let s = 1; s < steps; s += 1) {
            const t = s / steps;
            const side = s % 2 === 0 ? -6 : 6;
            ctx.lineTo(lerp(ax, wx, t) + side, lerp(ay, wy, t));
          }
          ctx.lineTo(wx, wy);
          ctx.stroke();

          // Bouncy rubber tire
          ctx.translate(wx, wy);
          ctx.rotate(car.wheelRot);
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Playful colorful hubcap spokes
          ctx.fillStyle = state.growTarget ? '#22d3ee' : '#f472b6';
          ctx.beginPath();
          ctx.arc(0, 0, wheelR * 0.52, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          for (let k = 0; k < 4; k += 1) {
            const a = (k / 4) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * wheelR * 0.3, Math.sin(a) * wheelR * 0.3, wheelR * 0.14, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        };

        drawWheel(-wheelBase, suspRest, car.suspCompL);
        drawWheel(wheelBase, suspRest, car.suspCompR);

        // Visibly wobbling soft-body rounded bouncy car body!
        ctx.save();
        ctx.translate(car.x, car.y - 6 * car.scale);
        ctx.rotate(car.angle);

        const rx = 44 * car.scale;
        const ry = 26 * car.scale;
        const pts = [];
        for (let i = 0; i < LOBE_COUNT; i += 1) {
          const a = (i / LOBE_COUNT) * Math.PI * 2;
          const wob = car.lobes[i].disp * car.scale;
          // Slightly flatter bottom, rounder roof hump
          const roofBump = Math.sin(a) < -0.25 ? 8 * car.scale * Math.abs(Math.sin(a)) : 0;
          pts.push({
            x: Math.cos(a) * (rx + wob),
            y: Math.sin(a) * (ry + wob + roofBump)
          });
        }

        const bg = ctx.createRadialGradient(-rx * 0.25, -ry * 0.35, 6, 0, 0, rx * 1.15);
        if (state.growTarget) {
          bg.addColorStop(0, '#a5f3fc');
          bg.addColorStop(0.55, '#06b6d4');
          bg.addColorStop(1, '#0e7490');
        } else {
          bg.addColorStop(0, '#fbcfe8');
          bg.addColorStop(0.55, '#ec4899');
          bg.addColorStop(1, '#be185d');
        }

        ctx.beginPath();
        for (let i = 0; i < LOBE_COUNT; i += 1) {
          const p0 = pts[i];
          const p1 = pts[(i + 1) % LOBE_COUNT];
          const mx = (p0.x + p1.x) * 0.5;
          const my = (p0.y + p1.y) * 0.5;
          if (i === 0) ctx.moveTo(mx, my);
          else ctx.quadraticCurveTo(p0.x, p0.y, mx, my);
        }
        const pLast = pts[LOBE_COUNT - 1];
        const pFirst = pts[0];
        ctx.quadraticCurveTo(pFirst.x, pFirst.y, (pLast.x + pFirst.x) * 0.5, (pLast.y + pFirst.y) * 0.5);
        ctx.closePath();

        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.88)';
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Cute smiling windshield window
        ctx.fillStyle = 'rgba(224,242,254,0.82)';
        ctx.beginPath();
        ctx.ellipse(8 * car.scale, -10 * car.scale, 16 * car.scale, 10 * car.scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Adorable headlight eyes!
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(24 * car.scale, -1 * car.scale, 7 * car.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(26 * car.scale, -1 * car.scale, 3.6 * car.scale, 0, Math.PI * 2);
        ctx.fill();

        // Happy bumper smile
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.8 * car.scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(20 * car.scale, 7 * car.scale, 7 * car.scale, 0.15, Math.PI * 0.78);
        ctx.stroke();

        ctx.restore();
      }

      function drawParticles() {
        particles.forEach((p) => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }

      function render() {
        const lv = LEVELS[state.levelIdx];
        ctx.save();
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        drawBackground(lv);

        const viewScale = Math.min(1.08, Math.max(0.72, state.height / 520));
        ctx.translate(state.width * 0.5, state.height * 0.54);
        ctx.scale(viewScale, viewScale);
        ctx.translate(-state.camX, -state.camY);

        drawTerrain(lv);
        drawStars();
        drawCar();
        drawParticles();
        ctx.restore();
      }

      function loop(ts) {
        if (state.destroyed) return;
        if (!state.lastTs) state.lastTs = ts;
        const dt = Math.min(0.05, Math.max(0, (ts - state.lastTs) / 1000));
        state.lastTs = ts;

        update(dt);
        render();
        state.rafId = window.requestAnimationFrame(loop);
      }

      // Bind tactile pointer controls (never touchstart+mousedown)
      function bindHold(el, onSet) {
        const down = (e) => {
          e.preventDefault();
          audio.unlock();
          el.classList.add('pressed');
          onSet(true);
        };
        const up = () => {
          el.classList.remove('pressed');
          onSet(false);
        };
        el.addEventListener('pointerdown', down, { passive: false });
        el.addEventListener('pointerup', up);
        el.addEventListener('pointerleave', up);
        el.addEventListener('pointercancel', up);
        return () => {
          el.removeEventListener('pointerdown', down);
          el.removeEventListener('pointerup', up);
          el.removeEventListener('pointerleave', up);
          el.removeEventListener('pointercancel', up);
        };
      }

      const unbindBrake = bindHold(brakeBtn, (v) => { state.inputLeft = v; });
      const unbindGas = bindHold(gasBtn, (v) => { state.inputRight = v; });

      function onGrowClick(e) {
        e.preventDefault();
        toggleGrow();
      }

      function onKeyDown(e) {
        if (e.repeat && (e.key === 'g' || e.key === 'G' || e.code === 'ArrowDown')) return;
        if (e.code === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          audio.unlock();
          state.inputRight = true;
          gasBtn.classList.add('pressed');
        } else if (e.code === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          audio.unlock();
          state.inputLeft = true;
          brakeBtn.classList.add('pressed');
        } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          e.preventDefault();
          audio.unlock();
          state.jumpQueued = true;
        } else if (e.key === 'g' || e.key === 'G' || e.code === 'ArrowDown') {
          e.preventDefault();
          toggleGrow();
        } else if (e.key === 'r' || e.key === 'R') {
          audio.unlock();
          audio.playClick();
          loadLevel(state.levelIdx, false);
        }
      }

      function onKeyUp(e) {
        if (e.code === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          state.inputRight = false;
          gasBtn.classList.remove('pressed');
        } else if (e.code === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          state.inputLeft = false;
          brakeBtn.classList.remove('pressed');
        }
      }

      function onLevelsClick() {
        audio.unlock();
        audio.playClick();
        showLevelsOverlay();
      }

      function onRestartClick() {
        audio.unlock();
        audio.playClick();
        loadLevel(state.levelIdx, false);
      }

      growBtn.addEventListener('pointerdown', onGrowClick, { passive: false });
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);
      levelsBtn.addEventListener('click', onLevelsClick);
      restartBtn.addEventListener('click', onRestartClick);

      resize();
      loadLevel(0, true);
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          if (state.rafId) window.cancelAnimationFrame(state.rafId);
          unbindBrake();
          unbindGas();
          growBtn.removeEventListener('pointerdown', onGrowClick);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          levelsBtn.removeEventListener('click', onLevelsClick);
          restartBtn.removeEventListener('click', onRestartClick);
          container.innerHTML = '';
        }
      };
    }
  };
})();
