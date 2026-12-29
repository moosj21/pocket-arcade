(function () {
  'use strict';

  window.Games = window.Games || {};

  const WORLD_W = 800;
  const WORLD_H = 520;
  const GRAVITY = 590;
  const FIXED_DT = 1 / 120;
  const SOLVER_ITERS = 14;
  const MAX_PARTICLES = 60;
  const CANDY_R = 21;
  const CRITTER_R = 42;
  const BUBBLE_R = 35;

  const WORLDS = [
    {
      id: 1,
      name: 'Candy Meadow',
      emoji: '🌸',
      start: 0,
      count: 10,
      stageBg: '#3b2450',
      frameFill: 'rgba(255, 247, 237, 0.08)',
      frameStroke: 'rgba(253, 224, 71, 0.28)',
      cardGrad: 'linear-gradient(160deg,#5b2a6e,#301948)'
    },
    {
      id: 2,
      name: 'Bubble Cove',
      emoji: '🫧',
      start: 10,
      count: 10,
      stageBg: '#0c3b52',
      frameFill: 'rgba(224, 247, 250, 0.07)',
      frameStroke: 'rgba(103, 232, 249, 0.34)',
      cardGrad: 'linear-gradient(160deg,#0f4c64,#0a2f44)'
    },
    {
      id: 3,
      name: 'Starlight Factory',
      emoji: '✨',
      start: 20,
      count: 10,
      stageBg: '#161b40',
      frameFill: 'rgba(238, 242, 255, 0.06)',
      frameStroke: 'rgba(196, 181, 253, 0.32)',
      cardGrad: 'linear-gradient(160deg,#25255a,#141638)'
    }
  ];

  function getWorldForLevel(idx) {
    return WORLDS[Math.min(WORLDS.length - 1, Math.max(0, Math.floor(idx / 10)))];
  }

  const LEVELS = [
    // ==================== WORLD 1: CANDY MEADOW (1–10) ====================
    {
      name: 'Sweet Drop',
      hint: 'Swipe across the rope to drop the candy!',
      candy: { x: 400, y: 145 },
      critter: { x: 400, y: 448 },
      ropes: [{ ax: 400, ay: 52, len: 93, segs: 6 }],
      stars: [
        { x: 400, y: 225 },
        { x: 400, y: 300 },
        { x: 400, y: 372 }
      ],
      pads: [],
      bubbles: []
    },
    {
      name: 'Twin Swing',
      hint: 'Cut the left rope to swing into the critter!',
      candy: { x: 350, y: 215 },
      critter: { x: 562, y: 295 },
      ropes: [
        { ax: 210, ay: 72, len: 200, segs: 8 },
        { ax: 495, ay: 68, len: 206, segs: 8 }
      ],
      stars: [
        { x: 405, y: 255 },
        { x: 485, y: 268 },
        { x: 545, y: 268 }
      ],
      pads: [],
      bubbles: []
    },
    {
      name: 'Jelly Hop',
      hint: 'Snip the rope and bounce off the jelly pad!',
      candy: { x: 215, y: 135 },
      critter: { x: 590, y: 360 },
      ropes: [{ ax: 215, ay: 52, len: 83, segs: 6 }],
      stars: [
        { x: 215, y: 255 },
        { x: 385, y: 265 },
        { x: 506, y: 285 }
      ],
      pads: [
        { x: 215, y: 395, w: 122, h: 26, angle: 0.44, power: 1, minSpeed: 490, color: '#f472b6' }
      ],
      bubbles: []
    },
    {
      name: 'Bubble Lift',
      hint: 'Cut to float up — then tap the bubble to pop!',
      candy: { x: 395, y: 318 },
      critter: { x: 405, y: 105 },
      ropes: [{ ax: 395, ay: 195, len: 123, segs: 7 }],
      stars: [
        { x: 395, y: 382 },
        { x: 398, y: 245 },
        { x: 402, y: 175 }
      ],
      pads: [],
      bubbles: [
        { x: 395, y: 402, lift: 145 }
      ]
    },
    {
      name: 'Triple Anchors',
      hint: 'Cut the left & middle ropes for a big swing!',
      candy: { x: 390, y: 205 },
      critter: { x: 610, y: 330 },
      ropes: [
        { ax: 215, ay: 68, len: 222, segs: 8 },
        { ax: 390, ay: 54, len: 151, segs: 7 },
        { ax: 550, ay: 74, len: 208, segs: 8 }
      ],
      stars: [
        { x: 458, y: 255 },
        { x: 535, y: 278 },
        { x: 588, y: 288 }
      ],
      pads: [],
      bubbles: []
    },
    {
      name: 'Pinball Jelly',
      hint: 'Double jelly bounce straight to yum-yum!',
      candy: { x: 165, y: 128 },
      critter: { x: 640, y: 360 },
      ropes: [{ ax: 165, ay: 50, len: 78, segs: 6 }],
      stars: [
        { x: 291, y: 288 },
        { x: 437, y: 286 },
        { x: 560, y: 326 }
      ],
      pads: [
        { x: 165, y: 412, w: 118, h: 26, angle: 0.42, power: 1, minSpeed: 495, color: '#38bdf8' },
        { x: 435, y: 335, w: 122, h: 26, angle: 0.36, power: 1, minSpeed: 300, color: '#a78bfa' }
      ],
      bubbles: []
    },
    {
      name: 'Pop & Swing',
      hint: 'Cut left rope to catch the bubble, pop near top!',
      candy: { x: 245, y: 315 },
      critter: { x: 535, y: 405 },
      ropes: [
        { ax: 185, ay: 185, len: 145, segs: 7 },
        { ax: 490, ay: 78, len: 342, segs: 11 }
      ],
      stars: [
        { x: 279, y: 263 },
        { x: 340, y: 382 },
        { x: 455, y: 394 }
      ],
      pads: [],
      bubbles: [
        { x: 305, y: 355, lift: 155 }
      ]
    },
    {
      name: 'Sky Bounce',
      hint: 'Cut both ropes & soar off the orange jelly pad!',
      candy: { x: 175, y: 112 },
      critter: { x: 635, y: 330 },
      ropes: [
        { ax: 175, ay: 48, len: 64, segs: 5 },
        { ax: 310, ay: 68, len: 142, segs: 7 }
      ],
      stars: [
        { x: 278, y: 267 },
        { x: 425, y: 228 },
        { x: 558, y: 270 }
      ],
      pads: [
        { x: 210, y: 395, w: 130, h: 26, angle: 0.48, power: 1, minSpeed: 550, color: '#fb923c' }
      ],
      bubbles: []
    },
    {
      name: 'Bubble Bounce',
      hint: 'Bounce into the bubble lift up to the treetop!',
      candy: { x: 190, y: 125 },
      critter: { x: 530, y: 112 },
      ropes: [{ ax: 190, ay: 48, len: 77, segs: 6 }],
      stars: [
        { x: 320, y: 260 },
        { x: 505, y: 315 },
        { x: 525, y: 215 }
      ],
      pads: [
        { x: 190, y: 402, w: 126, h: 26, angle: 0.45, power: 1, minSpeed: 470, color: '#34d399' }
      ],
      bubbles: [
        { x: 520, y: 365, lift: 170 }
      ]
    },
    {
      name: 'Grand Finale',
      hint: 'Cut both ropes — bounce, bounce, float to the top!',
      candy: { x: 195, y: 128 },
      critter: { x: 624, y: 115 },
      ropes: [
        { ax: 120, ay: 52, len: 108, segs: 6 },
        { ax: 275, ay: 52, len: 112, segs: 6 }
      ],
      stars: [
        { x: 351, y: 278 },
        { x: 520, y: 309 },
        { x: 624, y: 215 }
      ],
      pads: [
        { x: 195, y: 402, w: 124, h: 26, angle: 0.36, power: 1, minSpeed: 380, color: '#f472b6' },
        { x: 490, y: 340, w: 122, h: 26, angle: 0.36, power: 1, minSpeed: 360, color: '#38bdf8' }
      ],
      bubbles: [
        { x: 640, y: 345, lift: 165 }
      ]
    },

    // ==================== WORLD 2: BUBBLE COVE (11–20) ====================
    {
      name: 'Lagoon Swing',
      hint: 'Cut the left rope to swing into the cove bubble!',
      candy: { x: 230, y: 200 },
      critter: { x: 445, y: 115 },
      ropes: [
        { ax: 115, ay: 70, len: 175, segs: 7 },
        { ax: 390, ay: 65, len: 210, segs: 8 }
      ],
      stars: [
        { x: 322, y: 264 },
        { x: 390, y: 275 },
        { x: 422, y: 214 }
      ],
      pads: [],
      bubbles: [
        { x: 445, y: 250, lift: 155 }
      ]
    },
    {
      name: 'Pearl Ricochet',
      hint: 'Cut both ropes — bounce right, then back left!',
      candy: { x: 195, y: 120 },
      critter: { x: 420, y: 132 },
      ropes: [
        { ax: 125, ay: 50, len: 100, segs: 6 },
        { ax: 265, ay: 50, len: 100, segs: 6 }
      ],
      stars: [
        { x: 195, y: 369 },
        { x: 422, y: 270 },
        { x: 523, y: 256 }
      ],
      pads: [
        { x: 195, y: 415, w: 126, h: 26, angle: 0.42, power: 1.0, minSpeed: 510, color: '#22d3ee' },
        { x: 555, y: 370, w: 130, h: 26, angle: -0.45, power: 1.0, minSpeed: 520, color: '#fb7185' }
      ],
      bubbles: []
    },
    {
      name: 'Double Bubble',
      hint: 'Ride the first bubble up — bounce right into the second!',
      candy: { x: 185, y: 130 },
      critter: { x: 565, y: 108 },
      ropes: [
        { ax: 120, ay: 48, len: 108, segs: 6 },
        { ax: 250, ay: 48, len: 108, segs: 6 }
      ],
      stars: [
        { x: 234, y: 336 },
        { x: 297, y: 113 },
        { x: 475, y: 270 }
      ],
      pads: [
        { x: 185, y: 422, w: 124, h: 26, angle: 0.38, power: 1.0, minSpeed: 520, color: '#2dd4bf' },
        { x: 315, y: 415, w: 128, h: 26, angle: 0.44, power: 1.0, minSpeed: 535, color: '#38bdf8' }
      ],
      bubbles: [
        { x: 315, y: 295, lift: 160 },
        { x: 565, y: 265, lift: 165 }
      ]
    },
    {
      name: 'Coral Pendulum',
      hint: 'Cut left & top ropes, then snip the right rope mid-swing!',
      candy: { x: 280, y: 185 },
      critter: { x: 625, y: 195 },
      ropes: [
        { ax: 140, ay: 65, len: 185, segs: 8 },
        { ax: 280, ay: 48, len: 137, segs: 6 },
        { ax: 445, ay: 62, len: 206, segs: 8 }
      ],
      stars: [
        { x: 394, y: 266 },
        { x: 474, y: 325 },
        { x: 572, y: 322 }
      ],
      pads: [
        { x: 535, y: 395, w: 130, h: 26, angle: 0.25, power: 1.0, minSpeed: 520, color: '#fb7185' }
      ],
      bubbles: []
    },
    {
      name: 'Tidepool Bounce',
      hint: 'Cut both ropes on the right for a zigzag splash!',
      candy: { x: 635, y: 115 },
      critter: { x: 475, y: 148 },
      ropes: [
        { ax: 565, ay: 48, len: 98, segs: 6 },
        { ax: 705, ay: 48, len: 98, segs: 6 }
      ],
      stars: [
        { x: 606, y: 354 },
        { x: 322, y: 308 },
        { x: 352, y: 180 }
      ],
      pads: [
        { x: 635, y: 415, w: 128, h: 26, angle: -0.44, power: 1.0, minSpeed: 500, color: '#38bdf8' },
        { x: 280, y: 375, w: 130, h: 26, angle: 0.42, power: 1.0, minSpeed: 505, color: '#2dd4bf' }
      ],
      bubbles: []
    },
    {
      name: 'Reef Float',
      hint: 'Cut left rope — ride up, drop, and swing into the second bubble!',
      candy: { x: 205, y: 260 },
      critter: { x: 425, y: 112 },
      ropes: [
        { ax: 115, ay: 130, len: 160, segs: 7 },
        { ax: 370, ay: 70, len: 252, segs: 9 }
      ],
      stars: [
        { x: 290, y: 193 },
        { x: 300, y: 262 },
        { x: 391, y: 261 }
      ],
      pads: [],
      bubbles: [
        { x: 310, y: 320, lift: 155 },
        { x: 425, y: 310, lift: 165 }
      ]
    },
    {
      name: 'Surfside Zigzag',
      hint: 'Cut all three ropes to surf the twin waves!',
      candy: { x: 155, y: 105 },
      critter: { x: 660, y: 195 },
      ropes: [
        { ax: 80, ay: 48, len: 95, segs: 5 },
        { ax: 155, ay: 46, len: 59, segs: 5 },
        { ax: 230, ay: 48, len: 95, segs: 5 }
      ],
      stars: [
        { x: 155, y: 330 },
        { x: 330, y: 262 },
        { x: 506, y: 308 }
      ],
      pads: [
        { x: 155, y: 405, w: 126, h: 26, angle: 0.42, power: 1.0, minSpeed: 515, color: '#06b6d4' },
        { x: 535, y: 355, w: 130, h: 26, angle: 0.24, power: 1.0, minSpeed: 440, color: '#34d399' }
      ],
      bubbles: []
    },
    {
      name: 'Sea Glass Lift',
      hint: 'Cut both ropes and surf through the twin glass bubbles!',
      candy: { x: 165, y: 120 },
      critter: { x: 610, y: 110 },
      ropes: [
        { ax: 100, ay: 48, len: 98, segs: 6 },
        { ax: 230, ay: 48, len: 98, segs: 6 }
      ],
      stars: [
        { x: 247, y: 313 },
        { x: 300, y: 126 },
        { x: 544, y: 248 }
      ],
      pads: [
        { x: 165, y: 420, w: 126, h: 26, angle: 0.4, power: 1.0, minSpeed: 515, color: '#2dd4bf' },
        { x: 315, y: 405, w: 132, h: 26, angle: 0.42, power: 1.0, minSpeed: 530, color: '#38bdf8' }
      ],
      bubbles: [
        { x: 315, y: 285, lift: 160 },
        { x: 610, y: 275, lift: 165 }
      ]
    },
    {
      name: 'Harbor Transfer',
      hint: 'Cut the first two ropes to swing into the harbor bubble!',
      candy: { x: 235, y: 225 },
      critter: { x: 520, y: 115 },
      ropes: [
        { ax: 110, ay: 82, len: 192, segs: 8 },
        { ax: 235, ay: 52, len: 173, segs: 7 },
        { ax: 435, ay: 62, len: 258, segs: 9 }
      ],
      stars: [
        { x: 347, y: 304 },
        { x: 456, y: 319 },
        { x: 492, y: 221 }
      ],
      pads: [],
      bubbles: [
        { x: 520, y: 300, lift: 160 }
      ]
    },
    {
      name: 'Cove Champion',
      hint: 'Cut all three ropes — bounce, float, bounce, float to victory!',
      candy: { x: 150, y: 115 },
      critter: { x: 605, y: 108 },
      ropes: [
        { ax: 80, ay: 48, len: 98, segs: 5 },
        { ax: 150, ay: 46, len: 69, segs: 5 },
        { ax: 220, ay: 48, len: 98, segs: 5 }
      ],
      stars: [
        { x: 235, y: 310 },
        { x: 285, y: 126 },
        { x: 527, y: 253 }
      ],
      pads: [
        { x: 150, y: 415, w: 126, h: 26, angle: 0.42, power: 1.0, minSpeed: 515, color: '#22d3ee' },
        { x: 300, y: 405, w: 134, h: 26, angle: 0.45, power: 1.0, minSpeed: 540, color: '#fb7185' }
      ],
      bubbles: [
        { x: 300, y: 290, lift: 155 },
        { x: 605, y: 270, lift: 165 }
      ]
    },

    // ==================== WORLD 3: STARLIGHT FACTORY (21–30) ====================
    {
      name: 'Sparkle Drop',
      hint: 'Cut all three ropes for a starry zigzag bounce!',
      candy: { x: 180, y: 110 },
      critter: { x: 410, y: 128 },
      ropes: [
        { ax: 105, ay: 46, len: 98, segs: 5 },
        { ax: 180, ay: 44, len: 66, segs: 5 },
        { ax: 255, ay: 46, len: 98, segs: 5 }
      ],
      stars: [
        { x: 180, y: 359 },
        { x: 430, y: 276 },
        { x: 519, y: 239 }
      ],
      pads: [
        { x: 180, y: 418, w: 124, h: 26, angle: 0.44, power: 1.0, minSpeed: 520, color: '#c084fc' },
        { x: 570, y: 378, w: 130, h: 26, angle: -0.46, power: 1.0, minSpeed: 525, color: '#facc15' }
      ],
      bubbles: []
    },
    {
      name: 'Nebula Lift',
      hint: 'Swing into the first star-bubble, then drop onto the pad!',
      candy: { x: 210, y: 230 },
      critter: { x: 595, y: 110 },
      ropes: [
        { ax: 115, ay: 90, len: 175, segs: 7 },
        { ax: 375, ay: 68, len: 232, segs: 9 }
      ],
      stars: [
        { x: 288, y: 161 },
        { x: 288, y: 266 },
        { x: 556, y: 259 }
      ],
      pads: [
        { x: 315, y: 418, w: 130, h: 26, angle: 0.44, power: 1.0, minSpeed: 540, color: '#818cf8' }
      ],
      bubbles: [
        { x: 320, y: 295, lift: 155 },
        { x: 595, y: 280, lift: 165 }
      ]
    },
    {
      name: 'Gear Bounce',
      hint: 'Cut both ropes — triple pinball across the factory!',
      candy: { x: 125, y: 105 },
      critter: { x: 470, y: 135 },
      ropes: [
        { ax: 65, ay: 46, len: 86, segs: 5 },
        { ax: 185, ay: 46, len: 86, segs: 5 }
      ],
      stars: [
        { x: 153, y: 353 },
        { x: 452, y: 352 },
        { x: 611, y: 148 }
      ],
      pads: [
        { x: 125, y: 420, w: 112, h: 24, angle: 0.34, power: 1.0, minSpeed: 440, color: '#facc15' },
        { x: 470, y: 395, w: 118, h: 24, angle: 0.28, power: 1.0, minSpeed: 360, color: '#f472b6' },
        { x: 685, y: 350, w: 118, h: 24, angle: -0.4, power: 1.0, minSpeed: 500, color: '#38bdf8' }
      ],
      bubbles: []
    },
    {
      name: 'Comet Swing',
      hint: 'Cut left & top ropes, then snip the last rope to hit the pad!',
      candy: { x: 270, y: 195 },
      critter: { x: 635, y: 112 },
      ropes: [
        { ax: 130, ay: 70, len: 190, segs: 8 },
        { ax: 270, ay: 48, len: 147, segs: 6 },
        { ax: 435, ay: 60, len: 215, segs: 8 }
      ],
      stars: [
        { x: 408, y: 299 },
        { x: 534, y: 194 },
        { x: 670, y: 221 }
      ],
      pads: [
        { x: 500, y: 405, w: 132, h: 26, angle: 0.32, power: 1.0, minSpeed: 520, color: '#c084fc' }
      ],
      bubbles: [
        { x: 635, y: 260, lift: 165 }
      ]
    },
    {
      name: 'Aurora Chain',
      hint: 'Start on the right — chain bounces and bubbles across the sky!',
      candy: { x: 640, y: 115 },
      critter: { x: 220, y: 110 },
      ropes: [
        { ax: 570, ay: 48, len: 98, segs: 6 },
        { ax: 710, ay: 48, len: 98, segs: 6 }
      ],
      stars: [
        { x: 595, y: 342 },
        { x: 503, y: 91 },
        { x: 311, y: 257 }
      ],
      pads: [
        { x: 640, y: 418, w: 126, h: 26, angle: -0.42, power: 1.0, minSpeed: 520, color: '#a78bfa' },
        { x: 490, y: 405, w: 132, h: 26, angle: -0.44, power: 1.0, minSpeed: 535, color: '#f472b6' }
      ],
      bubbles: [
        { x: 490, y: 285, lift: 160 },
        { x: 220, y: 275, lift: 165 }
      ]
    },
    {
      name: 'Moonbeam Pinball',
      hint: 'Cut both ropes and watch the triple moonbeam bounce!',
      candy: { x: 675, y: 105 },
      critter: { x: 330, y: 135 },
      ropes: [
        { ax: 615, ay: 46, len: 86, segs: 5 },
        { ax: 735, ay: 46, len: 86, segs: 5 }
      ],
      stars: [
        { x: 647, y: 353 },
        { x: 348, y: 352 },
        { x: 189, y: 148 }
      ],
      pads: [
        { x: 675, y: 420, w: 112, h: 24, angle: -0.34, power: 1.0, minSpeed: 440, color: '#818cf8' },
        { x: 330, y: 395, w: 118, h: 24, angle: -0.28, power: 1.0, minSpeed: 360, color: '#facc15' },
        { x: 115, y: 350, w: 118, h: 24, angle: 0.4, power: 1.0, minSpeed: 500, color: '#38bdf8' }
      ],
      bubbles: []
    },
    {
      name: 'Stellar Pendulum',
      hint: 'Cut left & top ropes — ride the star-bubble up the swing!',
      candy: { x: 240, y: 230 },
      critter: { x: 535, y: 115 },
      ropes: [
        { ax: 105, ay: 85, len: 198, segs: 8 },
        { ax: 240, ay: 52, len: 178, segs: 7 },
        { ax: 440, ay: 60, len: 262, segs: 9 }
      ],
      stars: [
        { x: 351, y: 306 },
        { x: 483, y: 319 },
        { x: 500, y: 209 }
      ],
      pads: [],
      bubbles: [
        { x: 525, y: 295, lift: 160 }
      ]
    },
    {
      name: 'Clockwork Vault',
      hint: 'Cut all three ropes to ride the factory gears & bubbles!',
      candy: { x: 160, y: 115 },
      critter: { x: 635, y: 108 },
      ropes: [
        { ax: 85, ay: 48, len: 100, segs: 5 },
        { ax: 160, ay: 46, len: 69, segs: 5 },
        { ax: 235, ay: 48, len: 100, segs: 5 }
      ],
      stars: [
        { x: 249, y: 311 },
        { x: 320, y: 125 },
        { x: 538, y: 253 }
      ],
      pads: [
        { x: 160, y: 415, w: 126, h: 26, angle: 0.44, power: 1.0, minSpeed: 520, color: '#c084fc' },
        { x: 335, y: 405, w: 134, h: 26, angle: 0.44, power: 1.0, minSpeed: 535, color: '#facc15' }
      ],
      bubbles: [
        { x: 335, y: 285, lift: 160 },
        { x: 635, y: 275, lift: 165 }
      ]
    },
    {
      name: 'Nova Ricochet',
      hint: 'Triple zigzag ricochet — cut all three ropes!',
      candy: { x: 140, y: 100 },
      critter: { x: 635, y: 265 },
      ropes: [
        { ax: 75, ay: 44, len: 88, segs: 5 },
        { ax: 140, ay: 44, len: 56, segs: 5 },
        { ax: 205, ay: 44, len: 88, segs: 5 }
      ],
      stars: [
        { x: 461, y: 318 },
        { x: 472, y: 218 },
        { x: 354, y: 332 }
      ],
      pads: [
        { x: 140, y: 420, w: 116, h: 24, angle: 0.44, power: 1.0, minSpeed: 500, color: '#f472b6' },
        { x: 535, y: 375, w: 118, h: 24, angle: -0.45, power: 1.0, minSpeed: 510, color: '#818cf8' },
        { x: 275, y: 425, w: 126, h: 24, angle: 0.42, power: 1.0, minSpeed: 555, color: '#facc15' }
      ],
      bubbles: []
    },
    {
      name: 'Starlight Grand',
      hint: 'Cut all three ropes for the ultimate starlight finale!',
      candy: { x: 115, y: 105 },
      critter: { x: 685, y: 105 },
      ropes: [
        { ax: 55, ay: 46, len: 86, segs: 5 },
        { ax: 115, ay: 44, len: 61, segs: 5 },
        { ax: 175, ay: 46, len: 86, segs: 5 }
      ],
      stars: [
        { x: 190, y: 309 },
        { x: 228, y: 254 },
        { x: 589, y: 297 }
      ],
      pads: [
        { x: 115, y: 420, w: 112, h: 24, angle: 0.34, power: 1.0, minSpeed: 445, color: '#facc15' },
        { x: 250, y: 420, w: 124, h: 24, angle: 0.36, power: 1.0, minSpeed: 445, color: '#c084fc' },
        { x: 580, y: 330, w: 124, h: 24, angle: 0.25, power: 1.0, minSpeed: 430, color: '#38bdf8' }
      ],
      bubbles: [
        { x: 250, y: 285, lift: 160 },
        { x: 685, y: 255, lift: 165 }
      ]
    }
  ];

  // Clean up typo property if present on level 6
  LEVELS.forEach((lv) => {
    lv.ropes.forEach((r) => {
      if (r.ay === undefined && r.y !== undefined) r.ay = r.y;
    });
  });

  function dist(ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
  }

  function segIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
    const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(den) < 1e-6) return null;
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / den;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return { x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1) };
    }
    return null;
  }

  function pointToSegDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const l2 = dx * dx + dy * dy;
    if (l2 < 1e-6) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  // Spiky thorn hazards (Levels 3–30) & tap-to-puff air blowers (select levels)
  const LEVEL_HAZARDS = {"2": [{"x": 373, "y": 373, "r": 21}], "3": [{"x": 301, "y": 397, "r": 21}], "4": [{"x": 301, "y": 157, "r": 21}], "5": [{"x": 493, "y": 421, "r": 21}], "6": [{"x": 181, "y": 397, "r": 21}], "7": [{"x": 277, "y": 133, "r": 21}, {"x": 493, "y": 133, "r": 21}], "8": [{"x": 349, "y": 181, "r": 21}, {"x": 325, "y": 397, "r": 21}], "9": [{"x": 373, "y": 373, "r": 21}, {"x": 373, "y": 157, "r": 21}], "10": [{"x": 277, "y": 109, "r": 21}, {"x": 133, "y": 229, "r": 21}], "11": [{"x": 301, "y": 421, "r": 21}, {"x": 613, "y": 205, "r": 21}], "12": [{"x": 85, "y": 109, "r": 21}, {"x": 85, "y": 397, "r": 21}], "14": [{"x": 277, "y": 109, "r": 21}, {"x": 181, "y": 349, "r": 21}], "15": [{"x": 205, "y": 157, "r": 21}, {"x": 349, "y": 421, "r": 21}], "16": [{"x": 421, "y": 373, "r": 21}, {"x": 493, "y": 181, "r": 21}], "17": [{"x": 493, "y": 133, "r": 21}, {"x": 565, "y": 349, "r": 21}], "18": [{"x": 133, "y": 229, "r": 21}, {"x": 421, "y": 421, "r": 21}], "19": [{"x": 397, "y": 397, "r": 21}, {"x": 565, "y": 349, "r": 21}], "20": [{"x": 661, "y": 349, "r": 21}, {"x": 589, "y": 157, "r": 21}], "21": [{"x": 157, "y": 325, "r": 21}, {"x": 181, "y": 133, "r": 21}], "22": [{"x": 229, "y": 421, "r": 21}, {"x": 229, "y": 133, "r": 21}], "24": [{"x": 373, "y": 157, "r": 21}, {"x": 301, "y": 349, "r": 21}], "25": [{"x": 469, "y": 373, "r": 21}, {"x": 109, "y": 85, "r": 21}], "26": [{"x": 397, "y": 205, "r": 21}, {"x": 493, "y": 421, "r": 21}], "27": [{"x": 397, "y": 109, "r": 21}, {"x": 589, "y": 349, "r": 21}], "13": [{"x": 85, "y": 141, "r": 21}, {"x": 85, "y": 309, "r": 21}], "23": [{"x": 85, "y": 141, "r": 21}, {"x": 85, "y": 309, "r": 21}], "28": [{"x": 85, "y": 197, "r": 21}, {"x": 281, "y": 85, "r": 21}], "29": [{"x": 85, "y": 197, "r": 21}, {"x": 337, "y": 85, "r": 21}]};
  const LEVEL_BLOWERS = {"4": [{"x": 115, "y": 245, "dirX": 1, "dirY": 0, "power": 320, "range": 290}], "11": [{"x": 120, "y": 310, "dirX": 1, "dirY": -0.2, "power": 340, "range": 280}], "15": [{"x": 690, "y": 250, "dirX": -1, "dirY": -0.1, "power": 340, "range": 280}], "22": [{"x": 115, "y": 265, "dirX": 1, "dirY": -0.15, "power": 350, "range": 300}], "27": [{"x": 685, "y": 240, "dirX": -1, "dirY": 0, "power": 350, "range": 300}]};
  LEVELS.forEach((lv, i) => {
    lv.hazards = LEVEL_HAZARDS[String(i)] || [];
    lv.blowers = LEVEL_BLOWERS[String(i)] || [];
  });
  window.Games.candyRope = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = storage.getSection('candyRope') || { levelStars: {}, totalStars: 0 };

      const state = {
        view: 'playing', // 'playing' | 'levels' | 'won'
        levelIdx: 0,
        levelStars: Object.assign({}, saved.levelStars || {}),
        totalStars: saved.totalStars || 0,
        runStars: 0,
        won: false,
        winTimer: 0,
        resetTimer: 0,
        munchTimer: 0,
        time: 0,
        width: 800,
        height: 520,
        dpr: 1,
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        acc: 0,
        lastTs: 0,
        rafId: 0,
        destroyed: false,
        pointerDown: false,
        pointerId: null,
        lastWorld: null
      };

      let candy = null;
      let ropes = [];
      let severTails = [];
      let stars = [];
      let pads = [];
      let bubbles = [];
      let hazards = [];
      let blowers = [];
      let particles = [];
      let trail = [];
      let toastTimer = 0;

      // DOM setup
      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage';
      stage.style.background = '#2b193d';

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', 'Candy Rope physics puzzle game');
      stage.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-pink" data-role="level-badge">Level 1 / ${LEVELS.length}</div>
          <div class="hud-pill hud-gold" data-role="star-badge">⭐ 0 / 3</div>
          <div class="hud-pill hud-cyan" data-role="total-badge">🏆 ${state.totalStars} / ${LEVELS.length * 3}</div>
        </div>
        <div class="hud-pills" style="pointer-events:auto;">
          <button type="button" class="hud-action-btn" data-role="levels-btn">📋 Levels</button>
          <button type="button" class="hud-action-btn" data-role="restart-btn">↺ Restart</button>
        </div>
      `;
      stage.appendChild(hud);

      const toast = document.createElement('div');
      toast.className = 'game-toast hidden';
      stage.appendChild(toast);

      const overlay = document.createElement('div');
      overlay.className = 'game-overlay hidden';
      stage.appendChild(overlay);

      container.appendChild(stage);

      const levelBadge = hud.querySelector('[data-role="level-badge"]');
      const starBadge = hud.querySelector('[data-role="star-badge"]');
      const totalBadge = hud.querySelector('[data-role="total-badge"]');
      const levelsBtn = hud.querySelector('[data-role="levels-btn"]');
      const restartBtn = hud.querySelector('[data-role="restart-btn"]');
      const ctx = canvas.getContext('2d');

      function showToast(msg, dur) {
        toast.textContent = msg;
        toast.classList.remove('hidden');
        toastTimer = dur || 1.9;
      }

      function spawnParticles(x, y, count, colors, speedMin, speedMax, gravity, size) {
        for (let i = 0; i < count; i += 1) {
          if (particles.length >= MAX_PARTICLES) particles.shift();
          const ang = Math.random() * Math.PI * 2;
          const spd = speedMin + Math.random() * (speedMax - speedMin);
          particles.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 40,
            life: 0.45 + Math.random() * 0.55,
            maxLife: 1.0,
            size: (size || 6) * (0.6 + Math.random() * 0.7),
            color: colors[i % colors.length],
            gravity: gravity !== undefined ? gravity : 260,
            rot: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 10
          });
        }
      }

      function recalcTotalStars() {
        let sum = 0;
        Object.keys(state.levelStars).forEach((k) => {
          sum += state.levelStars[k] || 0;
        });
        state.totalStars = sum;
      }

      function saveProgress() {
        recalcTotalStars();
        storage.updateSection('candyRope', {
          levelStars: Object.assign({}, state.levelStars),
          totalStars: state.totalStars
        });
        totalBadge.textContent = `🏆 ${state.totalStars} / ${LEVELS.length * 3}`;
        if (onStatsChange) onStatsChange();
      }

      function updateHud() {
        levelBadge.textContent = `Level ${state.levelIdx + 1} / ${LEVELS.length}`;
        starBadge.textContent = `⭐ ${state.runStars} / 3`;
        totalBadge.textContent = `🏆 ${state.totalStars} / ${LEVELS.length * 3}`;
      }

      function buildRopeNodes(ax, ay, ex, ey, segs) {
        const nodes = [];
        for (let i = 0; i <= segs; i += 1) {
          const t = i / segs;
          const x = ax + (ex - ax) * t;
          const y = ay + (ey - ay) * t;
          nodes.push({ x, y, ox: x, oy: y });
        }
        return nodes;
      }

      function loadLevel(idx, showHint) {
        state.levelIdx = ((idx % LEVELS.length) + LEVELS.length) % LEVELS.length;
        const lv = LEVELS[state.levelIdx];
        const world = getWorldForLevel(state.levelIdx);
        stage.style.background = world.stageBg;
        state.view = 'playing';
        state.runStars = 0;
        state.won = false;
        state.winTimer = 0;
        state.resetTimer = 0;
        state.munchTimer = 0;
        state.acc = 0;
        overlay.classList.add('hidden');
        overlay.innerHTML = '';

        candy = {
          x: lv.candy.x,
          y: lv.candy.y,
          ox: lv.candy.x,
          oy: lv.candy.y,
          r: CANDY_R,
          rot: 0,
          inBubble: null,
          eatenScale: 1
        };

        ropes = lv.ropes.map((r) => {
          const actualLen = Math.max(r.len || 0, dist(r.ax, r.ay, lv.candy.x, lv.candy.y));
          return {
            ax: r.ax,
            ay: r.ay,
            segs: r.segs,
            segLen: actualLen / r.segs,
            nodes: buildRopeNodes(r.ax, r.ay, lv.candy.x, lv.candy.y, r.segs),
            cut: false
          };
        });

        severTails = [];
        stars = lv.stars.map((s, i) => ({
          x: s.x,
          y: s.y,
          r: 20,
          collected: false,
          phase: i * 1.4
        }));

        pads = lv.pads.map((p) => ({
          x: p.x,
          y: p.y,
          w: p.w,
          h: p.h,
          angle: p.angle,
          power: p.power || 1.05,
          minSpeed: p.minSpeed || 480,
          color: p.color || '#f472b6',
          wobble: 0
        }));

        bubbles = lv.bubbles.map((b, i) => ({
          x: b.x,
          y: b.y,
          r: BUBBLE_R,
          lift: b.lift || 150,
          hasCandy: false,
          popped: false,
          phase: i * 1.8
        }));

        hazards = (lv.hazards || []).map((h, i) => ({
          x: h.x,
          y: h.y,
          r: h.r || 22,
          phase: i * 1.3
        }));

        blowers = (lv.blowers || []).map((bl) => ({
          x: bl.x,
          y: bl.y,
          dirX: bl.dirX,
          dirY: bl.dirY,
          power: bl.power || 340,
          range: bl.range || 240,
          puffTimer: 0
        }));

        particles = [];
        trail = [];
        updateHud();
        if (showHint && lv.hint) {
          showToast(lv.hint, 2.8);
        }
      }

      function showLevelsOverlay(activeWorldIdx) {
        state.view = 'levels';
        const wIdx = activeWorldIdx !== undefined
          ? Math.max(0, Math.min(WORLDS.length - 1, activeWorldIdx))
          : Math.floor(state.levelIdx / 10);
        const world = WORLDS[wIdx];
        overlay.classList.remove('hidden');

        const tabsHtml = WORLDS.map((w, i) => {
          const activeCls = i === wIdx ? 'active' : '';
          return `<button type="button" class="mode-pill ${activeCls}" data-world="${i}">${w.emoji} World ${w.id}</button>`;
        }).join('');

        let worldStars = 0;
        const tiles = [];
        for (let idx = world.start; idx < world.start + world.count && idx < LEVELS.length; idx += 1) {
          const st = state.levelStars[String(idx + 1)] || 0;
          worldStars += st;
          const starStr = '⭐'.repeat(st) + '☆'.repeat(3 - st);
          const doneCls = st > 0 ? 'done' : '';
          tiles.push(`<button type="button" class="level-btn ${doneCls}" data-level="${idx}">
            <span>${idx + 1}</span>
            <span class="level-stars">${starStr}</span>
          </button>`);
        }

        overlay.innerHTML = `
          <div class="overlay-card wide" style="background:${world.cardGrad};">
            <div class="overlay-emoji">${world.emoji}</div>
            <h2 class="overlay-title">Candy Rope Levels</h2>
            <p class="overlay-sub">${world.name} (${worldStars} / ${world.count * 3} ⭐) • Total: ${state.totalStars} / ${LEVELS.length * 3} ⭐</p>
            <div class="mode-pills">${tabsHtml}</div>
            <div class="level-grid" style="grid-template-columns:repeat(5,minmax(0,1fr));">${tiles.join('')}</div>
            <div class="overlay-actions">
              <button type="button" class="big-play-btn" data-role="close-levels">▶ Keep Playing</button>
            </div>
          </div>
        `;

        overlay.querySelectorAll('[data-world]').forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            audio.playClick();
            showLevelsOverlay(parseInt(btn.getAttribute('data-world'), 10));
          });
        });
        overlay.querySelectorAll('[data-level]').forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            audio.playClick();
            const target = parseInt(btn.getAttribute('data-level'), 10);
            loadLevel(target, true);
          });
        });
        overlay.querySelector('[data-role="close-levels"]').addEventListener('click', () => {
          audio.unlock();
          audio.playClick();
          state.view = state.won ? 'won' : 'playing';
          overlay.classList.add('hidden');
        });
      }

      function showWinOverlay() {
        state.view = 'won';
        const earned = Math.max(1, state.runStars);
        const key = String(state.levelIdx + 1);
        const prev = state.levelStars[key] || 0;
        if (earned > prev) {
          state.levelStars[key] = earned;
          saveProgress();
        }
        const isLast = state.levelIdx >= LEVELS.length - 1;
        const isWorldClear = !isLast && (state.levelIdx + 1) % 10 === 0;
        const nextWorld = isWorldClear ? getWorldForLevel(state.levelIdx + 1) : null;
        const starsHtml = '⭐'.repeat(earned) + '☆'.repeat(3 - earned);
        const nextBtnLabel = isLast
          ? '🎉 Play Again'
          : (nextWorld ? `${nextWorld.emoji} ${nextWorld.name} ▶` : 'Next Level ▶');
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="overlay-card" style="background:linear-gradient(160deg,#166534,#065f46);">
            <div class="overlay-emoji">${nextWorld ? nextWorld.emoji : '😋'}</div>
            <h2 class="overlay-title">${nextWorld ? `World Clear! ${LEVELS[state.levelIdx].name}` : `Yum Yum! ${LEVELS[state.levelIdx].name}`}</h2>
            <div style="font-size:2.3rem;margin:6px 0 10px;">${starsHtml}</div>
            <div class="overlay-stats">
              <span>Level ${state.levelIdx + 1} Clear</span>
              <span>🏆 ${state.totalStars} / ${LEVELS.length * 3} Stars</span>
            </div>
            <div class="overlay-actions">
              <button type="button" class="secondary-btn" data-role="win-replay">↺ Replay</button>
              <button type="button" class="secondary-btn" data-role="win-levels">📋 Levels</button>
              <button type="button" class="big-play-btn" data-role="win-next">${nextBtnLabel}</button>
            </div>
          </div>
        `;
        overlay.querySelector('[data-role="win-replay"]').addEventListener('click', () => {
          audio.playClick();
          loadLevel(state.levelIdx, false);
        });
        overlay.querySelector('[data-role="win-levels"]').addEventListener('click', () => {
          audio.playClick();
          showLevelsOverlay();
        });
        overlay.querySelector('[data-role="win-next"]').addEventListener('click', () => {
          audio.playClick();
          loadLevel(isLast ? 0 : state.levelIdx + 1, true);
        });
      }

      function cutRope(rope, segIdx, hitX, hitY) {
        if (rope.cut) return;
        rope.cut = true;
        audio.playSlice();
        spawnParticles(hitX, hitY, 10, ['#fef08a', '#ffffff', '#f9a8d4'], 60, 190, 220, 5);

        // Create two floppy decorative severed tail pieces
        const upperNodes = rope.nodes.slice(0, segIdx + 1).map((n) => ({
          x: n.x, y: n.y, ox: n.ox, oy: n.oy
        }));
        const lowerNodes = rope.nodes.slice(segIdx + 1).map((n) => ({
          x: n.x, y: n.y, ox: n.ox, oy: n.oy
        }));
        if (upperNodes.length >= 2) {
          severTails.push({ nodes: upperNodes, segLen: rope.segLen, pinnedStart: true, life: 1.1 });
        }
        if (lowerNodes.length >= 2) {
          severTails.push({ nodes: lowerNodes, segLen: rope.segLen, pinnedStart: false, life: 0.9 });
        }
      }

      function checkSliceLine(x1, y1, x2, y2) {
        if (state.view !== 'playing' || state.won) return;
        for (let rIdx = 0; rIdx < ropes.length; rIdx += 1) {
          const rope = ropes[rIdx];
          if (rope.cut) continue;
          const nodes = rope.nodes;
          for (let i = 0; i < nodes.length - 1; i += 1) {
            const a = nodes[i];
            const b = nodes[i + 1];
            const hit = segIntersect(x1, y1, x2, y2, a.x, a.y, b.x, b.y);
            if (hit) {
              cutRope(rope, i, hit.x, hit.y);
              break;
            }
          }
        }
      }

      function triggerBlower(bl) {
        bl.puffTimer = 0.35;
        audio.playSwoop();
        // Visible puff of wind particles
        for (let i = 0; i < 10; i += 1) {
          if (particles.length >= MAX_PARTICLES) particles.shift();
          const spread = (Math.random() - 0.5) * 0.45;
          const baseAng = Math.atan2(bl.dirY, bl.dirX) + spread;
          const spd = 220 + Math.random() * 140;
          particles.push({
            x: bl.x + bl.dirX * 22,
            y: bl.y + bl.dirY * 22,
            vx: Math.cos(baseAng) * spd,
            vy: Math.sin(baseAng) * spd,
            life: 0.35 + Math.random() * 0.2,
            maxLife: 0.55,
            size: 7 + Math.random() * 5,
            color: i % 2 === 0 ? '#e0f2fe' : '#7dd3fc',
            gravity: 0,
            rot: 0,
            vr: 0
          });
        }
        // Push candy if in blower cone/range
        const dx = candy.x - bl.x;
        const dy = candy.y - bl.y;
        const d = Math.hypot(dx, dy);
        if (d < bl.range) {
          const along = dx * bl.dirX + dy * bl.dirY;
          if (along > -20) {
            const strength = (1 - Math.max(0, d / bl.range) * 0.5) * bl.power;
            let vx = (candy.x - candy.ox) / FIXED_DT;
            let vy = (candy.y - candy.oy) / FIXED_DT;
            vx += bl.dirX * strength;
            vy += bl.dirY * strength;
            candy.ox = candy.x - vx * FIXED_DT;
            candy.oy = candy.y - vy * FIXED_DT;
          }
        }
      }

      function checkTapCutOrPop(wx, wy) {
        if (state.view !== 'playing' || state.won) return false;
        // First check tap-to-puff air blowers
        for (let i = 0; i < blowers.length; i += 1) {
          const bl = blowers[i];
          if (dist(wx, wy, bl.x, bl.y) <= 34) {
            triggerBlower(bl);
            return true;
          }
        }
        // Next check bubble tap to pop
        for (let i = 0; i < bubbles.length; i += 1) {
          const b = bubbles[i];
          if (b.popped) continue;
          if (dist(wx, wy, b.x, b.y) <= b.r + 22) {
            popBubble(b);
            return true;
          }
        }
        // Forgiving single-tap cut right on a rope
        for (let rIdx = 0; rIdx < ropes.length; rIdx += 1) {
          const rope = ropes[rIdx];
          if (rope.cut) continue;
          const nodes = rope.nodes;
          for (let i = 0; i < nodes.length - 1; i += 1) {
            if (pointToSegDist(wx, wy, nodes[i].x, nodes[i].y, nodes[i + 1].x, nodes[i + 1].y) <= 18) {
              cutRope(rope, i, wx, wy);
              return true;
            }
          }
        }
        return false;
      }

      function popBubble(b) {
        if (b.popped) return;
        b.popped = true;
        if (candy.inBubble === b) {
          candy.inBubble = null;
        }
        audio.playBubble();
        spawnParticles(b.x, b.y, 12, ['#bae6fd', '#e0f2fe', '#ffffff', '#67e8f9'], 80, 220, 40, 6);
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
        state.scale = Math.min(w / WORLD_W, h / WORLD_H);
        state.offsetX = (w - WORLD_W * state.scale) * 0.5;
        state.offsetY = (h - WORLD_H * state.scale) * 0.5;
      }

      function toWorld(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        const sx = clientX - rect.left;
        const sy = clientY - rect.top;
        return {
          x: (sx - state.offsetX) / state.scale,
          y: (sy - state.offsetY) / state.scale
        };
      }

      function physicsStep(dt) {
        const lv = LEVELS[state.levelIdx];

        // Update decorative severed tails
        for (let t = severTails.length - 1; t >= 0; t -= 1) {
          const tail = severTails[t];
          tail.life -= dt;
          if (tail.life <= 0) {
            severTails.splice(t, 1);
            continue;
          }
          for (let i = tail.pinnedStart ? 1 : 0; i < tail.nodes.length; i += 1) {
            const n = tail.nodes[i];
            const vx = (n.x - n.ox) * 0.985;
            const vy = (n.y - n.oy) * 0.985;
            n.ox = n.x;
            n.oy = n.y;
            n.x += vx;
            n.y += vy + GRAVITY * dt * dt;
          }
          for (let iter = 0; iter < 5; iter += 1) {
            for (let i = 0; i < tail.nodes.length - 1; i += 1) {
              const a = tail.nodes[i];
              const b = tail.nodes[i + 1];
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const d = Math.hypot(dx, dy) || 0.001;
              const diff = (d - tail.segLen) / d;
              if (tail.pinnedStart && i === 0) {
                b.x -= dx * diff;
                b.y -= dy * diff;
              } else {
                a.x += dx * diff * 0.5;
                a.y += dy * diff * 0.5;
                b.x -= dx * diff * 0.5;
                b.y -= dy * diff * 0.5;
              }
            }
          }
        }

        if (state.won) {
          candy.x += (lv.critter.x - candy.x) * 0.16;
          candy.y += (lv.critter.y - candy.y) * 0.16;
          candy.eatenScale = Math.max(0, candy.eatenScale - dt * 3.8);
          state.munchTimer += dt;
          state.winTimer += dt;
          if (state.winTimer > 1.05 && state.view === 'playing') {
            showWinOverlay();
          }
          return;
        }

        if (state.resetTimer > 0) {
          state.resetTimer -= dt;
          if (state.resetTimer <= 0) {
            loadLevel(state.levelIdx, false);
          }
          return;
        }

        // Integrate candy Verlet
        const cDamp = candy.inBubble ? 0.94 : 0.9975;
        let cvx = (candy.x - candy.ox) * cDamp;
        let cvy = (candy.y - candy.oy) * cDamp;
        candy.ox = candy.x;
        candy.oy = candy.y;

        if (candy.inBubble) {
          const b = candy.inBubble;
          const targetVy = -b.lift * dt;
          candy.x += cvx * 0.96;
          candy.y += cvy * 0.8 + targetVy * 0.2;
          b.x = candy.x;
          b.y = candy.y;
          if (b.y < 36) {
            popBubble(b);
          }
        } else {
          candy.x += cvx;
          candy.y += cvy + GRAVITY * dt * dt;
        }
        candy.rot += cvx * 0.04;

        // Integrate uncut rope nodes
        for (let rIdx = 0; rIdx < ropes.length; rIdx += 1) {
          const rope = ropes[rIdx];
          if (rope.cut) continue;
          const nodes = rope.nodes;
          for (let i = 1; i < nodes.length - 1; i += 1) {
            const n = nodes[i];
            const vx = (n.x - n.ox) * 0.99;
            const vy = (n.y - n.oy) * 0.99;
            n.ox = n.x;
            n.oy = n.y;
            n.x += vx;
            n.y += vy + GRAVITY * 0.4 * dt * dt;
          }
          nodes[0].x = rope.ax;
          nodes[0].y = rope.ay;
          const last = nodes[nodes.length - 1];
          last.x = candy.x;
          last.y = candy.y;
        }

        // Solve rope constraints
        for (let iter = 0; iter < SOLVER_ITERS; iter += 1) {
          for (let rIdx = 0; rIdx < ropes.length; rIdx += 1) {
            const rope = ropes[rIdx];
            if (rope.cut) continue;
            const nodes = rope.nodes;
            nodes[0].x = rope.ax;
            nodes[0].y = rope.ay;
            const lastIdx = nodes.length - 1;
            nodes[lastIdx].x = candy.x;
            nodes[lastIdx].y = candy.y;

            for (let i = 0; i < lastIdx; i += 1) {
              const a = nodes[i];
              const b = nodes[i + 1];
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const d = Math.hypot(dx, dy) || 0.0001;
              if (d <= rope.segLen) continue;
              const diff = (d - rope.segLen) / d;
              if (i === 0) {
                b.x -= dx * diff;
                b.y -= dy * diff;
              } else if (i + 1 === lastIdx) {
                // Candy is heavier than rope nodes
                a.x += dx * diff * 0.8;
                a.y += dy * diff * 0.8;
                b.x -= dx * diff * 0.2;
                b.y -= dy * diff * 0.2;
              } else {
                a.x += dx * diff * 0.5;
                a.y += dy * diff * 0.5;
                b.x -= dx * diff * 0.5;
                b.y -= dy * diff * 0.5;
              }
            }
            candy.x = nodes[lastIdx].x;
            candy.y = nodes[lastIdx].y;
            if (candy.inBubble) {
              candy.inBubble.x = candy.x;
              candy.inBubble.y = candy.y;
            }
          }
        }

        // Jelly pad collisions
        for (let i = 0; i < pads.length; i += 1) {
          const p = pads[i];
          if (p.wobble > 0) p.wobble = Math.max(0, p.wobble - dt * 5.2);
          const cos = Math.cos(-p.angle);
          const sin = Math.sin(-p.angle);
          const dx = candy.x - p.x;
          const dy = candy.y - p.y;
          const lx = dx * cos - dy * sin;
          const ly = dx * sin + dy * cos;
          const hw = p.w * 0.5;
          const hh = p.h * 0.5;
          const cx = Math.max(-hw, Math.min(hw, lx));
          const cy = Math.max(-hh, Math.min(hh, ly));
          const distX = lx - cx;
          const distY = ly - cy;
          const d = Math.hypot(distX, distY);

          if (d < candy.r) {
            let nxLocal = distX;
            let nyLocal = distY;
            if (d < 0.001) {
              nxLocal = 0;
              nyLocal = -1;
            } else {
              nxLocal /= d;
              nyLocal /= d;
            }
            const push = candy.r - d + 1.5;
            const c2 = Math.cos(p.angle);
            const s2 = Math.sin(p.angle);
            const nx = nxLocal * c2 - nyLocal * s2;
            const ny = nxLocal * s2 + nyLocal * c2;

            let vx = (candy.x - candy.ox) / dt;
            let vy = (candy.y - candy.oy) / dt;
            candy.x += nx * push;
            candy.y += ny * push;
            const vn = vx * nx + vy * ny;
            if (vn < 0) {
              const targetOut = Math.max(-vn * p.power, p.minSpeed);
              vx += nx * (targetOut - vn);
              vy += ny * (targetOut - vn);
              // Gentle outward nudge along pad normal so angled pads feel snappy
              if (ny < -0.25 && Math.sin(p.angle) > 0.15) {
                vx = Math.max(vx, Math.sin(p.angle) * p.minSpeed * 0.92);
              } else if (ny < -0.25 && Math.sin(p.angle) < -0.15) {
                vx = Math.min(vx, Math.sin(p.angle) * p.minSpeed * 0.92);
              }
              candy.ox = candy.x - vx * dt;
              candy.oy = candy.y - vy * dt;
              p.wobble = 1.0;
              audio.playBounce();
              spawnParticles(candy.x - nx * candy.r, candy.y - ny * candy.r, 10, [p.color, '#ffffff', '#fef08a'], 70, 210, 120, 6);
            }
          }
        }

        // Bubble capture
        if (!candy.inBubble) {
          for (let i = 0; i < bubbles.length; i += 1) {
            const b = bubbles[i];
            if (b.popped) continue;
            if (dist(candy.x, candy.y, b.x, b.y) < b.r + candy.r * 0.55) {
              b.hasCandy = true;
              candy.inBubble = b;
              audio.playBubble();
              spawnParticles(b.x, b.y, 6, ['#e0f2fe', '#7dd3fc'], 40, 120, 0, 5);
              break;
            }
          }
        }

        // Star pickups
        for (let i = 0; i < stars.length; i += 1) {
          const s = stars[i];
          if (s.collected) continue;
          if (dist(candy.x, candy.y, s.x, s.y) < candy.r + s.r + 10) {
            s.collected = true;
            state.runStars += 1;
            audio.playSparkle();
            updateHud();
            spawnParticles(s.x, s.y, 12, ['#fde047', '#facc15', '#ffffff', '#f9a8d4'], 70, 220, 80, 6);
          }
        }

        // Update blower puff animations
        for (let i = 0; i < blowers.length; i += 1) {
          if (blowers[i].puffTimer > 0) {
            blowers[i].puffTimer = Math.max(0, blowers[i].puffTimer - dt);
          }
        }

        // Spiky thorn hazard collision
        for (let i = 0; i < hazards.length; i += 1) {
          const h = hazards[i];
          if (dist(candy.x, candy.y, h.x, h.y) < candy.r + h.r - 4) {
            if (candy.inBubble) {
              candy.inBubble.popped = true;
              candy.inBubble = null;
            }
            audio.playBonk();
            spawnParticles(candy.x, candy.y, 18, ['#f43f5e', '#c084fc', '#fde047', '#ffffff'], 90, 260, 240, 6);
            candy.eatenScale = 0;
            state.resetTimer = 0.65;
            showToast('Watch the spikes! Try again!', 0.85);
            return;
          }
        }

        // Critter win check
        const cDist = dist(candy.x, candy.y, lv.critter.x, lv.critter.y);
        if (cDist < CRITTER_R + candy.r * 0.72) {
          state.won = true;
          state.winTimer = 0;
          state.munchTimer = 0;
          if (candy.inBubble) {
            candy.inBubble.popped = true;
            candy.inBubble = null;
          }
          audio.playWin();
          spawnParticles(lv.critter.x, lv.critter.y - 16, 30, ['#fde047', '#f472b6', '#4ade80', '#38bdf8', '#fb923c'], 120, 340, 220, 7);
          return;
        }

        // Off-screen quick auto-reset
        if (candy.y > WORLD_H + 85 || candy.x < -115 || candy.x > WORLD_W + 115) {
          audio.playBonk();
          state.resetTimer = 0.7;
          showToast('Oops! Resetting...', 0.7);
        }
      }

      function update(dt) {
        state.time += dt;
        if (toastTimer > 0) {
          toastTimer -= dt;
          if (toastTimer <= 0) toast.classList.add('hidden');
        }

        // Fade swipe trail
        for (let i = trail.length - 1; i >= 0; i -= 1) {
          trail[i].life -= dt;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }

        // Update particles
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
          p.vy += p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
        }

        if (state.view === 'levels') return;

        state.acc += dt;
        while (state.acc >= FIXED_DT) {
          physicsStep(FIXED_DT);
          state.acc -= FIXED_DT;
        }
      }

      function drawBackground() {
        const w = state.width;
        const h = state.height;
        const world = getWorldForLevel(state.levelIdx);
        const grad = ctx.createLinearGradient(0, 0, 0, h);

        if (world.id === 1) {
          // World 1: Candy Meadow — warm pastel plum-peach glow
          grad.addColorStop(0, '#4c2a6b');
          grad.addColorStop(0.55, '#6d3c74');
          grad.addColorStop(1, '#3b2450');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Cozy diagonal candy stripes
          ctx.save();
          ctx.globalAlpha = 0.08;
          ctx.fillStyle = '#fde68a';
          const stripeW = 46;
          for (let x = -h; x < w + h; x += stripeW * 2) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x + stripeW, 0);
            ctx.lineTo(x + stripeW - h * 0.45, h);
            ctx.lineTo(x - h * 0.45, h);
            ctx.closePath();
            ctx.fill();
          }
          // Soft pastel meadow hills along bottom
          ctx.globalAlpha = 0.18;
          ctx.fillStyle = '#f9a8d4';
          ctx.beginPath();
          ctx.moveTo(0, h);
          ctx.quadraticCurveTo(w * 0.25, h - 88, w * 0.55, h - 38);
          ctx.quadraticCurveTo(w * 0.82, h - 96, w, h - 42);
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#86efac';
          ctx.globalAlpha = 0.14;
          ctx.beginPath();
          ctx.moveTo(0, h);
          ctx.quadraticCurveTo(w * 0.3, h - 44, w * 0.62, h - 62);
          ctx.quadraticCurveTo(w * 0.86, h - 36, w, h - 22);
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (world.id === 2) {
          // World 2: Bubble Cove — aqua coastal glow
          grad.addColorStop(0, '#0c4a6e');
          grad.addColorStop(0.5, '#0e7490');
          grad.addColorStop(1, '#083344');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Soft sunlit water rays
          ctx.save();
          ctx.fillStyle = '#a5f3fc';
          ctx.globalAlpha = 0.06;
          for (let i = 0; i < 6; i += 1) {
            const rx = w * (0.08 + i * 0.17) + Math.sin(state.time * 0.4 + i) * 14;
            ctx.beginPath();
            ctx.moveTo(rx - 22, 0);
            ctx.lineTo(rx + 28, 0);
            ctx.lineTo(rx + 120, h);
            ctx.lineTo(rx + 10, h);
            ctx.closePath();
            ctx.fill();
          }

          // Gentle ambient rising sea bubbles
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.25)';
          ctx.fillStyle = 'rgba(186, 230, 253, 0.1)';
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.7;
          for (let i = 0; i < 12; i += 1) {
            const bx = ((i * 97 + 40) % (w + 40)) - 20 + Math.sin(state.time * 0.9 + i * 1.7) * 16;
            const speed = 16 + (i % 4) * 7;
            const by = h + 24 - ((state.time * speed + i * 83) % (h + 60));
            const br = 8 + (i % 4) * 5;
            ctx.beginPath();
            ctx.arc(bx, by, br, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          // Coastal wave ribbons along bottom
          ctx.globalAlpha = 0.2;
          ctx.fillStyle = '#22d3ee';
          ctx.beginPath();
          ctx.moveTo(0, h);
          for (let x = 0; x <= w; x += 40) {
            ctx.lineTo(x, h - 42 + Math.sin(x * 0.014 + state.time * 1.2) * 10);
          }
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          // World 3: Starlight Factory — dreamy starry twilight glow
          grad.addColorStop(0, '#0f172a');
          grad.addColorStop(0.52, '#2e1065');
          grad.addColorStop(1, '#1e1b4b');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          ctx.save();
          // Subtle glowing twilight nebula washes
          ctx.globalAlpha = 0.12;
          const neb1 = ctx.createRadialGradient(w * 0.25, h * 0.28, 10, w * 0.25, h * 0.28, w * 0.36);
          neb1.addColorStop(0, '#c084fc');
          neb1.addColorStop(1, 'rgba(192,132,252,0)');
          ctx.fillStyle = neb1;
          ctx.fillRect(0, 0, w, h);
          const neb2 = ctx.createRadialGradient(w * 0.78, h * 0.35, 10, w * 0.78, h * 0.35, w * 0.34);
          neb2.addColorStop(0, '#38bdf8');
          neb2.addColorStop(1, 'rgba(56,189,248,0)');
          ctx.fillStyle = neb2;
          ctx.fillRect(0, 0, w, h);

          // Twinkling stars
          for (let i = 0; i < 28; i += 1) {
            const sx = (i * 139 + 29) % w;
            const sy = (i * 83 + 17) % (h * 0.78);
            const tw = 0.35 + 0.65 * Math.abs(Math.sin(state.time * (1.2 + (i % 5) * 0.35) + i * 2.1));
            ctx.globalAlpha = tw * 0.75;
            ctx.fillStyle = i % 3 === 0 ? '#fef08a' : '#e0e7ff';
            ctx.beginPath();
            ctx.arc(sx, sy, i % 4 === 0 ? 2.4 : 1.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Distant slowly rotating factory gear silhouettes
          ctx.globalAlpha = 0.09;
          ctx.fillStyle = '#c4b5fd';
          const gears = [
            { x: w * 0.14, y: h * 0.74, r: 58, teeth: 10, dir: 1 },
            { x: w * 0.86, y: h * 0.70, r: 72, teeth: 12, dir: -1 }
          ];
          gears.forEach((g) => {
            ctx.save();
            ctx.translate(g.x, g.y);
            ctx.rotate(state.time * 0.22 * g.dir);
            ctx.beginPath();
            ctx.arc(0, 0, g.r * 0.78, 0, Math.PI * 2);
            ctx.fill();
            for (let t = 0; t < g.teeth; t += 1) {
              ctx.save();
              ctx.rotate((t / g.teeth) * Math.PI * 2);
              ctx.fillRect(-7, -g.r, 14, g.r * 0.32);
              ctx.restore();
            }
            ctx.restore();
          });

          // Cozy factory roofline silhouette along bottom
          ctx.globalAlpha = 0.22;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, h - 30, w, 30);
          ctx.restore();
        }
      }

      function drawWorldFrame() {
        const world = getWorldForLevel(state.levelIdx);
        // Subtle themed playboard border
        ctx.save();
        ctx.fillStyle = world.frameFill;
        ctx.strokeStyle = world.frameStroke;
        ctx.lineWidth = 3;
        roundRect(ctx, 14, 14, WORLD_W - 28, WORLD_H - 28, 28);
        ctx.fill();
        ctx.stroke();

        // Cozy wood shelf under critter
        const lv = LEVELS[state.levelIdx];
        ctx.fillStyle = '#92400e';
        roundRect(ctx, lv.critter.x - 56, lv.critter.y + 32, 112, 16, 8);
        ctx.fill();
        ctx.fillStyle = '#d97706';
        roundRect(ctx, lv.critter.x - 52, lv.critter.y + 32, 104, 7, 4);
        ctx.fill();
        ctx.restore();
      }

      function drawRopes() {
        const drawChain = (nodes, alpha) => {
          if (nodes.length < 2) return;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          // Rope shadow
          ctx.strokeStyle = 'rgba(0,0,0,0.28)';
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.moveTo(nodes[0].x, nodes[0].y + 3);
          for (let i = 1; i < nodes.length; i += 1) ctx.lineTo(nodes[i].x, nodes[i].y + 3);
          ctx.stroke();

          // Rope main twine
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 6.5;
          ctx.beginPath();
          ctx.moveTo(nodes[0].x, nodes[0].y);
          for (let i = 1; i < nodes.length; i += 1) ctx.lineTo(nodes[i].x, nodes[i].y);
          ctx.stroke();

          // Twine stripe highlight
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([7, 7]);
          ctx.beginPath();
          ctx.moveTo(nodes[0].x, nodes[0].y);
          for (let i = 1; i < nodes.length; i += 1) ctx.lineTo(nodes[i].x, nodes[i].y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        };

        ropes.forEach((r) => {
          if (!r.cut) {
            drawChain(r.nodes, 1);
          }
          // Anchor pin drawn always
          ctx.save();
          ctx.translate(r.ax, r.ay);
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.arc(0, 3, 14, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#e11d48';
          ctx.strokeStyle = '#ffe4e6';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fff1f2';
          ctx.beginPath();
          ctx.arc(-3.5, -3.5, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        severTails.forEach((tail) => {
          drawChain(tail.nodes, Math.min(1, tail.life * 1.1));
        });
      }

      function drawPads() {
        pads.forEach((p) => {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          const wob = Math.sin(state.time * 28) * p.wobble * 0.22;
          ctx.scale(1 + wob, 1 - wob * 1.2);

          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.26)';
          roundRect(ctx, -p.w * 0.5, -p.h * 0.5 + 5, p.w, p.h, 13);
          ctx.fill();

          // Glossy jelly body
          ctx.fillStyle = p.color;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          roundRect(ctx, -p.w * 0.5, -p.h * 0.5, p.w, p.h, 13);
          ctx.fill();
          ctx.stroke();

          // Top shine highlight
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          roundRect(ctx, -p.w * 0.42, -p.h * 0.34, p.w * 0.84, p.h * 0.32, 6);
          ctx.fill();

          // Tiny bouncy arrows
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.font = 'bold 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('▲ ▲ ▲', 0, 1);
          ctx.restore();
        });
      }

      function drawStars() {
        stars.forEach((s) => {
          if (s.collected) return;
          const bob = Math.sin(state.time * 3.6 + s.phase) * 5;
          const pulse = 1 + Math.sin(state.time * 5 + s.phase) * 0.08;
          ctx.save();
          ctx.translate(s.x, s.y + bob);
          ctx.scale(pulse, pulse);

          // Soft halo
          ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
          ctx.beginPath();
          ctx.arc(0, 0, s.r + 7, 0, Math.PI * 2);
          ctx.fill();

          drawStarShape(ctx, 0, 0, 5, s.r, s.r * 0.48, '#facc15', '#fffbeb', 2.5);
          ctx.restore();
        });
      }

      function drawCritter() {
        const lv = LEVELS[state.levelIdx];
        const x = lv.critter.x;
        const y = lv.critter.y;
        const cDist = dist(candy.x, candy.y, x, y);
        const excited = !state.won && cDist < 185;
        const munch = state.won ? Math.abs(Math.sin(state.munchTimer * 16)) : 0;
        const breathe = 1 + Math.sin(state.time * 3.5) * 0.03;

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(breathe + munch * 0.08, breathe - munch * 0.06);

        // Fuzzy green tufts
        ctx.fillStyle = '#22c55e';
        const tufts = 14;
        for (let i = 0; i < tufts; i += 1) {
          const a = (i / tufts) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 35, Math.sin(a) * 33, 12, 0, Math.PI * 2);
          ctx.fill();
        }

        // Little top sprout
        ctx.strokeStyle = '#16a34a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, -39);
        ctx.quadraticCurveTo(8, -54, 15, -48);
        ctx.stroke();
        ctx.fillStyle = '#86efac';
        ctx.beginPath();
        ctx.ellipse(15, -50, 8, 5, -0.4, 0, Math.PI * 2);
        ctx.fill();

        // Main plump body
        const bg = ctx.createRadialGradient(-10, -14, 8, 0, 0, 44);
        bg.addColorStop(0, '#86efac');
        bg.addColorStop(0.55, '#22c55e');
        bg.addColorStop(1, '#15803d');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, 0, 38, 0, Math.PI * 2);
        ctx.fill();

        // Rosy cheeks
        ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
        ctx.beginPath();
        ctx.ellipse(-20, 4, 8, 5, 0, 0, Math.PI * 2);
        ctx.ellipse(20, 4, 8, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Mouth
        if (excited || state.won) {
          const openH = state.won ? 10 + munch * 12 : 18;
          ctx.fillStyle = '#4c0519';
          ctx.strokeStyle = '#14532d';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, 12, 20, openH, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Cute teeth
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-10, 12 - openH + 1, 8, 7);
          ctx.fillRect(2, 12 - openH + 1, 8, 7);

          // Pink tongue
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.ellipse(0, 12 + openH * 0.42, 11, openH * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = '#14532d';
          ctx.lineWidth = 3.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 8, 12, 0.15, Math.PI - 0.15);
          ctx.stroke();
        }

        // Expressive eyes tracking candy
        const exAngle = Math.atan2(candy.y - y, candy.x - x);
        [-13, 13].forEach((ox) => {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#14532d';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(ox, -10, 10.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          if (state.won) {
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(ox, -8, 5, Math.PI * 1.1, Math.PI * 1.9);
            ctx.stroke();
          } else {
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(ox + Math.cos(exAngle) * 3.5, -10 + Math.sin(exAngle) * 3.5, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(ox + Math.cos(exAngle) * 2 - 1.5, -12, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        ctx.restore();
      }

      function drawCandy() {
        if (candy.eatenScale <= 0.02) return;
        ctx.save();
        ctx.translate(candy.x, candy.y);
        ctx.scale(candy.eatenScale, candy.eatenScale);
        ctx.rotate(candy.rot);

        // Soft shadow
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.arc(0, 4, candy.r, 0, Math.PI * 2);
        ctx.fill();

        // Glossy candy base
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, candy.r, 0, Math.PI * 2);
        ctx.clip();

        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(-candy.r, -candy.r, candy.r * 2, candy.r * 2);

        // Classic bright swirl stripes
        ctx.fillStyle = '#ef4444';
        for (let i = -2; i <= 2; i += 1) {
          ctx.beginPath();
          ctx.moveTo(i * 15 - 20, -candy.r - 4);
          ctx.lineTo(i * 15 - 10, -candy.r - 4);
          ctx.lineTo(i * 15 + 16, candy.r + 4);
          ctx.lineTo(i * 15 + 6, candy.r + 4);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, 0, candy.r * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Candy rim & glossy highlight
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, 0, candy.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.ellipse(-6, -8, 8, 4.5, -0.55, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      function drawBubbles() {
        bubbles.forEach((b) => {
          if (b.popped) return;
          const pulse = 1 + Math.sin(state.time * 4 + b.phase) * 0.04;
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.scale(pulse, 2 - pulse);

          const bg = ctx.createRadialGradient(-10, -10, 4, 0, 0, b.r);
          bg.addColorStop(0, 'rgba(255,255,255,0.42)');
          bg.addColorStop(0.65, 'rgba(125,211,252,0.22)');
          bg.addColorStop(1, 'rgba(192,132,252,0.45)');
          ctx.fillStyle = bg;
          ctx.strokeStyle = 'rgba(224,242,254,0.92)';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(0, 0, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath();
          ctx.ellipse(-12, -13, 9, 5, -0.6, 0, Math.PI * 2);
          ctx.fill();

          // Tiny "TAP" cue when lifting candy
          if (b.hasCandy) {
            ctx.fillStyle = 'rgba(255,255,255,0.9)';
            ctx.font = '900 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('TAP!', 0, -b.r - 8);
          }
          ctx.restore();
        });
      }

      function drawHazards() {
        hazards.forEach((h) => {
          ctx.save();
          ctx.translate(h.x, h.y);
          const rot = state.time * 0.7 + h.phase;
          ctx.rotate(rot);

          // Soft danger halo
          ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
          ctx.beginPath();
          ctx.arc(0, 0, h.r + 9, 0, Math.PI * 2);
          ctx.fill();

          // Sharp cartoon spikes
          const spikes = 10;
          ctx.fillStyle = '#be123c';
          ctx.strokeStyle = '#4c0519';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let i = 0; i < spikes * 2; i += 1) {
            const rad = i % 2 === 0 ? h.r + 6 : h.r * 0.62;
            const ang = (i / (spikes * 2)) * Math.PI * 2;
            const sx = Math.cos(ang) * rad;
            const sy = Math.sin(ang) * rad;
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Glossy purple thorn core
          const hg = ctx.createRadialGradient(-4, -5, 2, 0, 0, h.r * 0.7);
          hg.addColorStop(0, '#c084fc');
          hg.addColorStop(0.55, '#7e22ce');
          hg.addColorStop(1, '#4c0519');
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(0, 0, h.r * 0.68, 0, Math.PI * 2);
          ctx.fill();

          // Little grumpy eyes (stays upright by counter-rotating)
          ctx.rotate(-rot);
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(-5, -2, 2.8, 0, Math.PI * 2);
          ctx.arc(5, -2, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }

      function drawBlowers() {
        blowers.forEach((bl) => {
          const ang = Math.atan2(bl.dirY, bl.dirX);
          const squish = bl.puffTimer > 0 ? 1 - Math.sin((bl.puffTimer / 0.35) * Math.PI) * 0.25 : 1;
          ctx.save();
          ctx.translate(bl.x, bl.y);
          ctx.rotate(ang);

          // Wind direction hint dashes
          ctx.strokeStyle = bl.puffTimer > 0 ? 'rgba(224, 242, 254, 0.9)' : 'rgba(186, 230, 253, 0.38)';
          ctx.lineWidth = bl.puffTimer > 0 ? 4 : 2.5;
          ctx.lineCap = 'round';
          for (let d = 1; d <= 3; d += 1) {
            const ox = 28 + d * 18 + (bl.puffTimer > 0 ? (0.35 - bl.puffTimer) * 90 : 0);
            ctx.beginPath();
            ctx.moveTo(ox, -7 + (d % 2) * 5);
            ctx.lineTo(ox + 10, -7 + (d % 2) * 5);
            ctx.stroke();
          }

          ctx.scale(squish, 2 - squish);
          // Nozzle
          ctx.fillStyle = '#38bdf8';
          ctx.strokeStyle = '#0369a1';
          ctx.lineWidth = 2.5;
          roundRect(ctx, 8, -9, 18, 18, 5);
          ctx.fill();
          ctx.stroke();

          // Cute blue puffer bulb
          const bg = ctx.createRadialGradient(-6, -6, 3, 0, 0, 22);
          bg.addColorStop(0, '#bae6fd');
          bg.addColorStop(0.6, '#0ea5e9');
          bg.addColorStop(1, '#0369a1');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(-4, 0, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = 'rgba(255,255,255,0.65)';
          ctx.beginPath();
          ctx.ellipse(-10, -8, 6, 3.5, -0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }

      function drawTrail() {
        if (trail.length < 2) return;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < trail.length; i += 1) {
          const a = trail[i - 1];
          const b = trail[i];
          const alpha = Math.max(0, b.life / 0.22);
          ctx.strokeStyle = `rgba(254, 240, 138, ${alpha * 0.9})`;
          ctx.lineWidth = alpha * 9;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
          ctx.lineWidth = alpha * 3.5;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      function drawParticles() {
        particles.forEach((p) => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
          ctx.restore();
        });
      }

      function render() {
        ctx.save();
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        drawBackground();

        ctx.translate(state.offsetX, state.offsetY);
        ctx.scale(state.scale, state.scale);

        drawWorldFrame();
        drawPads();
        drawBlowers();
        drawHazards();
        drawStars();
        drawRopes();
        drawCritter();
        drawCandy();
        drawBubbles();
        drawTrail();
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

      // Pointer handlers (no touchstart/mousedown duplication)
      function onPointerDown(e) {
        e.preventDefault();
        audio.unlock();
        if (state.view !== 'playing' || state.won) return;
        state.pointerDown = true;
        state.pointerId = e.pointerId;
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        }
        const pt = toWorld(e.clientX, e.clientY);
        state.lastWorld = pt;
        trail.push({ x: pt.x, y: pt.y, life: 0.22 });
        checkTapCutOrPop(pt.x, pt.y);
      }

      function onPointerMove(e) {
        if (!state.pointerDown || e.pointerId !== state.pointerId) return;
        e.preventDefault();
        const pt = toWorld(e.clientX, e.clientY);
        if (state.lastWorld) {
          checkSliceLine(state.lastWorld.x, state.lastWorld.y, pt.x, pt.y);
        }
        state.lastWorld = pt;
        trail.push({ x: pt.x, y: pt.y, life: 0.22 });
        if (trail.length > 26) trail.shift();
      }

      function onPointerUp(e) {
        if (e.pointerId !== state.pointerId) return;
        state.pointerDown = false;
        state.pointerId = null;
        state.lastWorld = null;
      }

      function onKeyDown(e) {
        if (e.key === 'r' || e.key === 'R') {
          audio.unlock();
          audio.playClick();
          loadLevel(state.levelIdx, false);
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

      canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
      canvas.addEventListener('pointermove', onPointerMove, { passive: false });
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('resize', resize);
      window.addEventListener('keydown', onKeyDown);
      levelsBtn.addEventListener('click', onLevelsClick);
      restartBtn.addEventListener('click', onRestartClick);

      resize();
      loadLevel(0, true);
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          if (state.rafId) window.cancelAnimationFrame(state.rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          canvas.removeEventListener('pointerup', onPointerUp);
          canvas.removeEventListener('pointercancel', onPointerUp);
          window.removeEventListener('resize', resize);
          window.removeEventListener('keydown', onKeyDown);
          levelsBtn.removeEventListener('click', onLevelsClick);
          restartBtn.removeEventListener('click', onRestartClick);
          container.innerHTML = '';
        }
      };
    }
  };

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawStarShape(ctx, cx, cy, spikes, outerR, innerR, fill, stroke, lw) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i += 1) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 2;
      ctx.stroke();
    }
  }
})();
