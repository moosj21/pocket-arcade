(function () {
  'use strict';

  window.Games = window.Games || {};

  const ART_W = 800;
  const ART_H = 520;
  const INK = '#1e1b4b';
  const DEFAULT_LW = 3.4;
  const MAX_PARTICLES = 60;
  const MAX_UNDO = 10;

  const SWATCHES = [
    { id: 'red', color: '#ef4444', name: 'Red' },
    { id: 'coral', color: '#fb7185', name: 'Coral' },
    { id: 'orange', color: '#f97316', name: 'Orange' },
    { id: 'yellow', color: '#facc15', name: 'Yellow' },
    { id: 'mint', color: '#2dd4bf', name: 'Mint' },
    { id: 'green', color: '#22c55e', name: 'Green' },
    { id: 'sky', color: '#38bdf8', name: 'Sky Blue' },
    { id: 'blue', color: '#3b82f6', name: 'Blue' },
    { id: 'purple', color: '#a855f7', name: 'Purple' },
    { id: 'pink', color: '#ec4899', name: 'Pink' },
    { id: 'brown', color: '#a16207', name: 'Brown' },
    { id: 'navy', color: '#334155', name: 'Navy' }
  ];

  const BRUSH_SIZES = [
    { id: 'sm', size: 10, dot: 9, label: 'S' },
    { id: 'md', size: 22, dot: 15, label: 'M' },
    { id: 'lg', size: 38, dot: 21, label: 'L' }
  ];

  const STICKERS = [
    '🦄', '👸', '🏰', '🦕', '🦖', '🚀',
    '🐶', '🐱', '🧜', '🐉', '🌈', '⭐',
    '❤️', '🦋', '👑', '🧁', '🎈', '🌸',
    '☀️', '🌙', '🪐', '🏎️', '🍦', '✨'
  ];

  const SCENES = [
    { id: 'castle', name: 'Crystal Castle', emoji: '🏰' },
    { id: 'unicorn', name: 'Unicorn Meadow', emoji: '🦄' },
    { id: 'princess', name: 'Royal Princess', emoji: '👸' },
    { id: 'mermaid', name: 'Mermaid Cove', emoji: '🧜' },
    { id: 'dino', name: 'Dino Valley', emoji: '🦕' },
    { id: 'trex', name: 'Baby T-Rex', emoji: '🦖' },
    { id: 'puppy', name: 'Puppy Park', emoji: '🐶' },
    { id: 'kitten', name: 'Kitten Yarn', emoji: '🐱' },
    { id: 'space', name: 'Space Rocket', emoji: '🚀' },
    { id: 'racecar', name: 'Turbo Race Car', emoji: '🏎️' },
    { id: 'dragon', name: 'Friendly Dragon', emoji: '🐉' },
    { id: 'butterfly', name: 'Butterfly Garden', emoji: '🦋' },
    { id: 'cupcake', name: 'Birthday Cupcake', emoji: '🧁' },
    { id: 'treehouse', name: 'Cozy Treehouse', emoji: '🌳' }
  ];

  /* ---------------- Path & Painter's-Order Masking Helpers ---------------- */

  function rrPath(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5));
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

  function ellipsePath(ctx, cx, cy, rx, ry, rot) {
    if (typeof ctx.ellipse === 'function') {
      ctx.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2);
      return;
    }
    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    ctx.scale(rx, ry);
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.restore();
  }

  function polyPath(ctx, pts) {
    if (!pts.length) return;
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
  }

  function drawClosed(ctx, pathFn, lw) {
    ctx.save();
    ctx.beginPath();
    pathFn(ctx);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw || DEFAULT_LW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  function drawOpen(ctx, pathFn, lw) {
    ctx.save();
    ctx.beginPath();
    pathFn(ctx);
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw || DEFAULT_LW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  function drawInkFill(ctx, pathFn) {
    ctx.save();
    ctx.beginPath();
    pathFn(ctx);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.restore();
  }

  function drawClearFill(ctx, pathFn) {
    ctx.save();
    ctx.beginPath();
    pathFn(ctx);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.restore();
  }

  function drawCuteEye(ctx, x, y, r, lookX, lookY) {
    drawInkFill(ctx, (c) => c.arc(x, y, r, 0, Math.PI * 2));
    drawClearFill(ctx, (c) => c.arc(x - r * 0.3 + (lookX || 0), y - r * 0.3 + (lookY || 0), Math.max(1.8, r * 0.32), 0, Math.PI * 2));
    drawClearFill(ctx, (c) => c.arc(x + r * 0.25, y + r * 0.28, Math.max(1, r * 0.14), 0, Math.PI * 2));
  }

  function drawCloud(ctx, x, y, s, lw) {
    drawClosed(ctx, (c) => {
      c.moveTo(x - s * 0.72, y + s * 0.26);
      c.bezierCurveTo(x - s * 0.98, y + s * 0.26, x - s * 0.98, y - s * 0.18, x - s * 0.62, y - s * 0.18);
      c.bezierCurveTo(x - s * 0.64, y - s * 0.56, x - s * 0.18, y - s * 0.68, x - s * 0.04, y - s * 0.38);
      c.bezierCurveTo(x + s * 0.12, y - s * 0.74, x + s * 0.66, y - s * 0.58, x + s * 0.62, y - s * 0.16);
      c.bezierCurveTo(x + s * 0.98, y - s * 0.14, x + s * 0.96, y + s * 0.26, x + s * 0.7, y + s * 0.26);
      c.closePath();
    }, lw || 3.2);
  }

  function drawStar(ctx, x, y, r, innerRatio, rot, lw) {
    const ir = innerRatio || 0.45;
    const ro = rot !== undefined ? rot : -Math.PI * 0.5;
    drawClosed(ctx, (c) => {
      for (let i = 0; i < 10; i += 1) {
        const a = ro + (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? r : r * ir;
        if (i === 0) c.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
        else c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
      }
      c.closePath();
    }, lw || 2.8);
  }

  function drawFourPointStar(ctx, x, y, r, lw) {
    drawClosed(ctx, (c) => {
      const ir = r * 0.3;
      c.moveTo(x, y - r);
      c.quadraticCurveTo(x + ir * 0.4, y - ir * 0.4, x + r, y);
      c.quadraticCurveTo(x + ir * 0.4, y + ir * 0.4, x, y + r);
      c.quadraticCurveTo(x - ir * 0.4, y + ir * 0.4, x - r, y);
      c.quadraticCurveTo(x - ir * 0.4, y - ir * 0.4, x, y - r);
      c.closePath();
    }, lw || 2.6);
  }

  function drawHeart(ctx, x, y, s, rot, lw) {
    drawClosed(ctx, (c) => {
      c.save();
      c.translate(x, y);
      if (rot) c.rotate(rot);
      c.moveTo(0, s * 0.42);
      c.bezierCurveTo(-s * 0.95, -s * 0.12, -s * 0.65, -s * 0.88, 0, -s * 0.36);
      c.bezierCurveTo(s * 0.65, -s * 0.88, s * 0.95, -s * 0.12, 0, s * 0.42);
      c.closePath();
      c.restore();
    }, lw || 2.8);
  }

  function drawFlower(ctx, x, y, r, petals) {
    const n = petals || 5;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 - Math.PI * 0.5;
      const px = x + Math.cos(a) * r * 0.72;
      const py = y + Math.sin(a) * r * 0.72;
      drawClosed(ctx, (c) => {
        ellipsePath(c, px, py, r * 0.52, r * 0.36, a);
      }, 2.6);
    }
    drawClosed(ctx, (c) => c.arc(x, y, r * 0.44, 0, Math.PI * 2), 2.6);
  }

  function drawFlowerStem(ctx, x, y, h, r, petals) {
    drawClosed(ctx, (c) => {
      rrPath(c, x - 3.5, y, 7, h, 3);
    }, 2.4);
    drawClosed(ctx, (c) => {
      ellipsePath(c, x + 13, y + h * 0.52, 12, 5.5, -0.5);
    }, 2.4);
    drawFlower(ctx, x, y, r, petals);
  }

  function drawSun(ctx, x, y, r, rays, smiling) {
    const n = rays || 10;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      drawClosed(ctx, (c) => {
        const bx1 = x + Math.cos(a - 0.16) * (r + 5);
        const by1 = y + Math.sin(a - 0.16) * (r + 5);
        const bx2 = x + Math.cos(a + 0.16) * (r + 5);
        const by2 = y + Math.sin(a + 0.16) * (r + 5);
        const tx = x + Math.cos(a) * (r + 22);
        const ty = y + Math.sin(a) * (r + 22);
        c.moveTo(bx1, by1);
        c.lineTo(tx, ty);
        c.lineTo(bx2, by2);
        c.closePath();
      }, 2.8);
    }
    drawClosed(ctx, (c) => c.arc(x, y, r, 0, Math.PI * 2), 3.2);
    if (smiling) {
      drawCuteEye(ctx, x - r * 0.3, y - r * 0.14, 3.6);
      drawCuteEye(ctx, x + r * 0.3, y - r * 0.14, 3.6);
      drawOpen(ctx, (c) => c.arc(x, y + r * 0.08, r * 0.28, 0.22 * Math.PI, 0.78 * Math.PI), 2.5);
    }
  }

  function drawRainbow(ctx, cx, cy, outerR, bandW, bands) {
    for (let i = 0; i < bands; i += 1) {
      const r = outerR - i * bandW;
      drawClosed(ctx, (c) => {
        c.arc(cx, cy, r, Math.PI, 0, false);
        c.closePath();
      }, 3.0);
    }
    const innerR = outerR - bands * bandW;
    drawClosed(ctx, (c) => {
      c.arc(cx, cy, innerR, Math.PI, 0, false);
      c.closePath();
    }, 3.0);
  }

  function drawHill(ctx, yLeft, yMid1, xMid1, yMid2, xMid2, yRight) {
    drawClosed(ctx, (c) => {
      c.moveTo(-4, yLeft);
      c.quadraticCurveTo(xMid1, yMid1, xMid2, yMid2);
      c.quadraticCurveTo((xMid2 + ART_W) * 0.52, (yMid2 + yRight) * 0.5 - 24, ART_W + 4, yRight);
      c.lineTo(ART_W + 4, ART_H + 4);
      c.lineTo(-4, ART_H + 4);
      c.closePath();
    }, DEFAULT_LW);
  }

  function drawGrassTuft(ctx, x, y, s) {
    const k = s || 1;
    drawOpen(ctx, (c) => {
      c.moveTo(x - 10 * k, y);
      c.quadraticCurveTo(x - 14 * k, y - 14 * k, x - 6 * k, y - 16 * k);
      c.moveTo(x, y);
      c.quadraticCurveTo(x, y - 18 * k, x + 2 * k, y - 20 * k);
      c.moveTo(x + 9 * k, y);
      c.quadraticCurveTo(x + 14 * k, y - 13 * k, x + 10 * k, y - 15 * k);
    }, 2.4);
  }

  function drawBush(ctx, x, y, s) {
    drawClosed(ctx, (c) => {
      c.moveTo(x - 42 * s, y);
      c.bezierCurveTo(x - 48 * s, y - 24 * s, x - 24 * s, y - 36 * s, x - 12 * s, y - 22 * s);
      c.bezierCurveTo(x - 6 * s, y - 44 * s, x + 22 * s, y - 42 * s, x + 22 * s, y - 20 * s);
      c.bezierCurveTo(x + 42 * s, y - 26 * s, x + 48 * s, y - 8 * s, x + 42 * s, y);
      c.closePath();
    }, 3.0);
  }

  function drawBird(ctx, x, y, s) {
    drawOpen(ctx, (c) => {
      c.moveTo(x - s, y);
      c.quadraticCurveTo(x - s * 0.45, y - s * 0.55, x, y);
      c.quadraticCurveTo(x + s * 0.45, y - s * 0.55, x + s, y);
    }, 2.6);
  }

  /* ---------------- 14 Crisp Zero-Overlap Coloring Pages ---------------- */

  function sceneCastle(ctx) {
    // Rainbow behind castle
    drawRainbow(ctx, 400, 410, 315, 22, 4);
    drawCloud(ctx, 132, 108, 48);
    drawCloud(ctx, 672, 98, 52);
    drawStar(ctx, 260, 74, 13);
    drawStar(ctx, 540, 66, 15);
    drawFourPointStar(ctx, 610, 148, 11);
    drawFourPointStar(ctx, 200, 165, 10);

    // Hills
    drawHill(ctx, 378, 326, 200, 368, 420, 378);
    drawHill(ctx, 412, 374, 240, 410, 520, 404);

    // Tall center back spire tower
    drawClosed(ctx, (c) => { rrPath(c, 364, 138, 72, 110, 3); });
    // Center flag
    drawOpen(ctx, (c) => { c.moveTo(400, 68); c.lineTo(400, 36); }, 3.2);
    drawClosed(ctx, (c) => { polyPath(c, [[400, 36], [442, 49], [400, 62]]); }, 2.8);
    // Center roof cone
    drawClosed(ctx, (c) => {
      polyPath(c, [[350, 140], [400, 62], [450, 140]]);
    });
    // Center tower arched window
    drawClosed(ctx, (c) => {
      c.moveTo(388, 198);
      c.lineTo(388, 174);
      c.arc(400, 174, 12, Math.PI, 0, false);
      c.lineTo(412, 198);
      c.closePath();
    }, 2.8);

    // Main keep with unified battlements (single closed polygon!)
    drawClosed(ctx, (c) => {
      polyPath(c, [
        [296, 404], [296, 224],
        [314, 224], [314, 240], [336, 240], [336, 224],
        [358, 224], [358, 240], [380, 240], [380, 224],
        [420, 224], [420, 240], [442, 240], [442, 224],
        [464, 224], [464, 240], [486, 240], [486, 224],
        [504, 224], [504, 404]
      ]);
    });

    // Keep upper windows
    [354, 446].forEach((wx) => {
      drawClosed(ctx, (c) => {
        c.moveTo(wx - 11, 292);
        c.lineTo(wx - 11, 272);
        c.arc(wx, 272, 11, Math.PI, 0, false);
        c.lineTo(wx + 11, 292);
        c.closePath();
      }, 2.6);
    });

    // Keep big arched gate + stone arch frame
    drawClosed(ctx, (c) => {
      c.moveTo(356, 404);
      c.lineTo(356, 344);
      c.arc(400, 344, 44, Math.PI, 0, false);
      c.lineTo(444, 404);
      c.closePath();
    });
    drawClosed(ctx, (c) => {
      c.moveTo(368, 404);
      c.lineTo(368, 346);
      c.arc(400, 346, 32, Math.PI, 0, false);
      c.lineTo(432, 404);
      c.closePath();
    }, 2.8);
    drawOpen(ctx, (c) => {
      c.moveTo(400, 314); c.lineTo(400, 404);
      c.moveTo(384, 320); c.lineTo(384, 404);
      c.moveTo(416, 320); c.lineTo(416, 404);
    }, 2.2);
    drawClosed(ctx, (c) => c.arc(390, 368, 4.5, 0, Math.PI * 2), 2.2);
    drawClosed(ctx, (c) => c.arc(410, 368, 4.5, 0, Math.PI * 2), 2.2);

    // Side towers occluding keep cleanly!
    [220, 504].forEach((tx, idx) => {
      const cxT = tx + 38;
      // Flag
      drawOpen(ctx, (c) => { c.moveTo(cxT, 118); c.lineTo(cxT, 86); }, 3.0);
      drawClosed(ctx, (c) => {
        if (idx === 0) polyPath(c, [[cxT, 86], [cxT - 34, 98], [cxT, 110]]);
        else polyPath(c, [[cxT, 86], [cxT + 34, 98], [cxT, 110]]);
      }, 2.6);
      // Tower body
      drawClosed(ctx, (c) => { rrPath(c, tx, 198, 76, 212, 3); });
      // Band collar
      drawClosed(ctx, (c) => { rrPath(c, tx - 6, 190, 88, 16, 5); }, 3.0);
      // Roof spire
      drawClosed(ctx, (c) => {
        polyPath(c, [[tx - 14, 190], [cxT, 112], [tx + 90, 190]]);
      });
      // Two arched windows
      [246, 324].forEach((wy) => {
        drawClosed(ctx, (c) => {
          c.moveTo(cxT - 11, wy + 24);
          c.lineTo(cxT - 11, wy);
          c.arc(cxT, wy, 11, Math.PI, 0, false);
          c.lineTo(cxT + 11, wy + 24);
          c.closePath();
        }, 2.6);
      });
    });

    // Winding path from gate
    drawClosed(ctx, (c) => {
      c.moveTo(356, 404);
      c.quadraticCurveTo(330, 456, 290, 522);
      c.lineTo(510, 522);
      c.quadraticCurveTo(458, 456, 444, 404);
      c.closePath();
    }, 3.0);

    // Bushes & flowers in foreground
    drawBush(ctx, 186, 418, 0.9);
    drawBush(ctx, 616, 418, 0.9);
    drawFlowerStem(ctx, 116, 434, 44, 14, 5);
    drawFlowerStem(ctx, 164, 464, 34, 11, 5);
    drawFlowerStem(ctx, 656, 438, 42, 14, 6);
    drawFlowerStem(ctx, 706, 468, 30, 11, 5);
    drawGrassTuft(ctx, 250, 468, 0.9);
    drawGrassTuft(ctx, 562, 474, 0.9);
  }

  function sceneUnicorn(ctx) {
    drawSun(ctx, 112, 92, 34, 10, true);
    drawRainbow(ctx, 430, 404, 300, 22, 4);
    drawCloud(ctx, 668, 96, 52);
    drawCloud(ctx, 278, 88, 38);
    drawStar(ctx, 556, 72, 12);
    drawHeart(ctx, 250, 178, 16, -0.2);
    drawHeart(ctx, 594, 182, 14, 0.25);

    // Meadow hills
    drawHill(ctx, 376, 338, 220, 382, 460, 366);
    drawHill(ctx, 412, 386, 260, 416, 540, 408);

    // Far legs drawn FIRST so body masks tops cleanly
    drawClosed(ctx, (c) => { rrPath(c, 338, 342, 30, 96, 12); });
    drawClosed(ctx, (c) => { rrPath(c, 338, 418, 30, 20, 7); }, 2.8); // hoof
    drawClosed(ctx, (c) => { rrPath(c, 480, 342, 30, 96, 12); });
    drawClosed(ctx, (c) => { rrPath(c, 480, 418, 30, 20, 7); }, 2.8); // hoof

    // Fluffy flowing tail curls behind body
    drawClosed(ctx, (c) => {
      c.moveTo(498, 286);
      c.bezierCurveTo(558, 266, 616, 302, 608, 360);
      c.bezierCurveTo(602, 400, 566, 408, 556, 386);
      c.bezierCurveTo(548, 368, 564, 348, 544, 330);
      c.bezierCurveTo(528, 316, 512, 326, 496, 312);
      c.closePath();
    });
    // Tail inner curl divider lines for coloring rainbow stripes!
    drawOpen(ctx, (c) => {
      c.moveTo(504, 294);
      c.bezierCurveTo(556, 286, 594, 318, 586, 370);
      c.moveTo(502, 304);
      c.bezierCurveTo(542, 302, 574, 328, 568, 376);
    }, 2.6);

    // Unified unicorn body + neck + head silhouette (ZERO crossing lines!)
    drawClosed(ctx, (c) => {
      // Start at belly back near hind leg
      c.moveTo(498, 348);
      // Belly forward
      c.bezierCurveTo(446, 370, 376, 370, 328, 350);
      // Chest sweeping smoothly up into front neck
      c.bezierCurveTo(286, 332, 272, 272, 284, 212);
      // Chin & cute rounded snout
      c.bezierCurveTo(256, 218, 216, 224, 198, 206);
      c.bezierCurveTo(186, 194, 188, 174, 204, 166);
      c.bezierCurveTo(222, 156, 248, 150, 266, 140);
      // Forehead to crown behind horn
      c.bezierCurveTo(284, 122, 318, 122, 338, 144);
      // Graceful back of neck sweeping into back
      c.bezierCurveTo(356, 172, 360, 232, 386, 252);
      // Back & rounded rump
      c.bezierCurveTo(436, 250, 492, 252, 514, 282);
      c.bezierCurveTo(530, 306, 522, 338, 498, 348);
      c.closePath();
    });

    // Near legs cleanly overlapping bottom body contour
    drawClosed(ctx, (c) => {
      c.moveTo(304, 336);
      c.lineTo(302, 444);
      c.quadraticCurveTo(302, 454, 318, 454);
      c.quadraticCurveTo(334, 454, 334, 444);
      c.lineTo(336, 342);
      c.closePath();
    });
    drawClosed(ctx, (c) => { rrPath(c, 302, 434, 32, 20, 7); }, 2.8);

    drawClosed(ctx, (c) => {
      c.moveTo(444, 326);
      c.bezierCurveTo(432, 356, 448, 382, 450, 444);
      c.quadraticCurveTo(450, 454, 466, 454);
      c.quadraticCurveTo(482, 454, 482, 444);
      c.lineTo(484, 334);
      c.closePath();
    });
    drawClosed(ctx, (c) => { rrPath(c, 450, 434, 32, 20, 7); }, 2.8);

    // Spiraled Unicorn Horn
    drawClosed(ctx, (c) => {
      polyPath(c, [[276, 134], [244, 52], [298, 126]]);
    });
    drawOpen(ctx, (c) => {
      c.moveTo(268, 118); c.lineTo(290, 110);
      c.moveTo(260, 98); c.lineTo(278, 92);
      c.moveTo(253, 78); c.lineTo(266, 74);
    }, 2.5);

    // Cute Ear
    drawClosed(ctx, (c) => {
      c.moveTo(302, 132);
      c.quadraticCurveTo(312, 92, 332, 100);
      c.quadraticCurveTo(338, 124, 324, 140);
      c.closePath();
    });
    drawOpen(ctx, (c) => {
      c.moveTo(312, 128);
      c.quadraticCurveTo(316, 110, 324, 110);
    }, 2.2);

    // Fluffy layered mane curls (3 overlapping fillable locks)
    drawClosed(ctx, (c) => {
      c.moveTo(336, 138);
      c.bezierCurveTo(378, 132, 404, 166, 384, 194);
      c.bezierCurveTo(412, 208, 412, 246, 386, 260);
      c.bezierCurveTo(366, 270, 344, 250, 340, 224);
      c.bezierCurveTo(336, 196, 336, 166, 336, 138);
      c.closePath();
    });
    drawOpen(ctx, (c) => {
      c.moveTo(340, 174);
      c.bezierCurveTo(362, 172, 376, 184, 380, 194);
      c.moveTo(340, 212);
      c.bezierCurveTo(362, 212, 378, 224, 384, 242);
    }, 2.6);
    // Forelock curl
    drawClosed(ctx, (c) => {
      c.moveTo(286, 134);
      c.bezierCurveTo(256, 124, 232, 146, 246, 164);
      c.bezierCurveTo(260, 158, 274, 150, 286, 148);
      c.closePath();
    }, 2.8);

    // Face details
    drawCuteEye(ctx, 276, 176, 9, 1, 0);
    drawOpen(ctx, (c) => {
      c.moveTo(270, 167); c.lineTo(264, 161);
      c.moveTo(278, 165); c.lineTo(276, 158);
    }, 2.4);
    drawClosed(ctx, (c) => { ellipsePath(c, 256, 194, 10, 6, 0); }, 2.2); // cheek
    drawInkFill(ctx, (c) => c.arc(214, 184, 3.2, 0, Math.PI * 2)); // nostril
    drawOpen(ctx, (c) => {
      c.moveTo(208, 200);
      c.quadraticCurveTo(222, 212, 238, 202);
    }, 2.6);

    // Flowers & butterflies
    drawFlowerStem(ctx, 114, 434, 48, 14, 5);
    drawFlowerStem(ctx, 184, 456, 36, 12, 6);
    drawFlowerStem(ctx, 646, 434, 48, 14, 5);
    drawFlowerStem(ctx, 706, 464, 32, 11, 5);
    drawGrassTuft(ctx, 260, 480, 0.9);
    drawGrassTuft(ctx, 578, 482, 0.9);
  }

  function scenePrincess(ctx) {
    // Distant castle silhouette behind hills
    drawCloud(ctx, 126, 92, 46);
    drawCloud(ctx, 676, 96, 48);
    drawFourPointStar(ctx, 236, 78, 14);
    drawFourPointStar(ctx, 566, 74, 13);
    drawHeart(ctx, 190, 198, 14, -0.25);
    drawHeart(ctx, 616, 184, 15, 0.25);
    drawStar(ctx, 132, 256, 11);
    drawStar(ctx, 678, 250, 12);

    // Distant miniature castle on hill
    drawHill(ctx, 392, 344, 240, 394, 520, 382);
    drawClosed(ctx, (c) => { rrPath(c, 588, 272, 66, 108, 2); }, 2.6);
    drawClosed(ctx, (c) => { polyPath(c, [[576, 272], [621, 212], [666, 272]]); }, 2.6);
    drawOpen(ctx, (c) => { c.moveTo(621, 212); c.lineTo(621, 188); }, 2.4);
    drawClosed(ctx, (c) => { polyPath(c, [[621, 188], [646, 196], [621, 204]]); }, 2.2);

    drawHill(ctx, 434, 412, 260, 432, 560, 424);

    // Flowing back hair behind shoulders
    drawClosed(ctx, (c) => {
      c.moveTo(352, 132);
      c.bezierCurveTo(304, 150, 294, 224, 304, 268);
      c.bezierCurveTo(312, 296, 336, 286, 342, 262);
      c.lineTo(458, 262);
      c.bezierCurveTo(464, 286, 488, 296, 496, 268);
      c.bezierCurveTo(506, 224, 496, 150, 448, 132);
      c.closePath();
    });

    // Billowing royal gown skirt
    drawClosed(ctx, (c) => {
      c.moveTo(362, 274);
      c.bezierCurveTo(314, 326, 246, 404, 232, 476);
      // Scalloped hem
      c.quadraticCurveTo(266, 494, 298, 478);
      c.quadraticCurveTo(334, 496, 366, 480);
      c.quadraticCurveTo(400, 498, 434, 480);
      c.quadraticCurveTo(466, 496, 502, 478);
      c.quadraticCurveTo(534, 494, 568, 476);
      c.bezierCurveTo(554, 404, 486, 326, 438, 274);
      c.closePath();
    });
    // Gown center panel
    drawOpen(ctx, (c) => {
      c.moveTo(378, 282);
      c.bezierCurveTo(356, 356, 340, 424, 332, 480);
      c.moveTo(422, 282);
      c.bezierCurveTo(444, 356, 460, 424, 468, 480);
    }, 2.6);
    // Decorative scalloped skirt overskirt
    drawClosed(ctx, (c) => {
      c.moveTo(358, 274);
      c.bezierCurveTo(336, 314, 314, 356, 294, 382);
      c.quadraticCurveTo(346, 406, 400, 382);
      c.quadraticCurveTo(454, 406, 506, 382);
      c.bezierCurveTo(486, 356, 464, 314, 442, 274);
      c.closePath();
    }, 2.8);

    // Arms & hands (right arm raised holding magic wand!)
    drawClosed(ctx, (c) => {
      c.moveTo(344, 224);
      c.quadraticCurveTo(298, 250, 274, 288);
      c.lineTo(292, 298);
      c.quadraticCurveTo(316, 266, 356, 246);
      c.closePath();
    });
    drawClosed(ctx, (c) => c.arc(280, 296, 11, 0, Math.PI * 2), 2.8);

    // Magic star wand
    drawOpen(ctx, (c) => { c.moveTo(494, 212); c.lineTo(546, 128); }, 5.0);
    drawOpen(ctx, (c) => { c.moveTo(494, 212); c.lineTo(546, 128); }, 2.6);
    drawStar(ctx, 550, 118, 24, 0.48, -0.35, 3.0);
    drawFourPointStar(ctx, 588, 92, 9);
    drawFourPointStar(ctx, 514, 96, 8);

    drawClosed(ctx, (c) => {
      c.moveTo(454, 224);
      c.quadraticCurveTo(482, 232, 508, 206);
      c.lineTo(518, 222);
      c.quadraticCurveTo(492, 254, 448, 244);
      c.closePath();
    });
    drawClosed(ctx, (c) => c.arc(514, 210, 11, 0, Math.PI * 2), 2.8);

    // Puffy princess sleeves
    drawClosed(ctx, (c) => c.arc(348, 232, 24, 0, Math.PI * 2));
    drawClosed(ctx, (c) => c.arc(452, 232, 24, 0, Math.PI * 2));

    // Fitted bodice + waist sash
    drawClosed(ctx, (c) => {
      c.moveTo(358, 214);
      c.lineTo(442, 214);
      c.lineTo(438, 282);
      c.quadraticCurveTo(400, 294, 362, 282);
      c.closePath();
    });
    drawHeart(ctx, 400, 246, 14, 0, 2.5);
    drawClosed(ctx, (c) => {
      rrPath(c, 358, 272, 84, 14, 6);
    }, 2.6);

    // Neck & smiling head
    drawClosed(ctx, (c) => { rrPath(c, 386, 192, 28, 30, 8); }, 3.0);
    drawClosed(ctx, (c) => { ellipsePath(c, 400, 152, 48, 48, 0); });

    // Front wavy bangs framing face
    drawClosed(ctx, (c) => {
      c.moveTo(352, 156);
      c.bezierCurveTo(350, 112, 376, 98, 400, 102);
      c.bezierCurveTo(424, 98, 450, 112, 448, 156);
      c.quadraticCurveTo(432, 128, 408, 134);
      c.quadraticCurveTo(382, 118, 352, 156);
      c.closePath();
    });

    // Golden Crown on top of head
    drawClosed(ctx, (c) => {
      polyPath(c, [
        [366, 112], [356, 70], [382, 92], [400, 56], [418, 92], [444, 70], [434, 112]
      ]);
    });
    drawClosed(ctx, (c) => c.arc(400, 96, 6, 0, Math.PI * 2), 2.4);
    drawClosed(ctx, (c) => c.arc(378, 100, 4.2, 0, Math.PI * 2), 2.2);
    drawClosed(ctx, (c) => c.arc(422, 100, 4.2, 0, Math.PI * 2), 2.2);

    // Face
    drawCuteEye(ctx, 382, 156, 6.2);
    drawCuteEye(ctx, 418, 156, 6.2);
    drawClosed(ctx, (c) => { ellipsePath(c, 368, 170, 8, 5, 0); }, 2.0);
    drawClosed(ctx, (c) => { ellipsePath(c, 432, 170, 8, 5, 0); }, 2.0);
    drawOpen(ctx, (c) => c.arc(400, 166, 13, 0.18 * Math.PI, 0.82 * Math.PI), 2.6);

    // Tiny flowers on grass
    drawFlower(ctx, 138, 466, 12, 5);
    drawFlower(ctx, 666, 466, 12, 5);
  }

  function sceneMermaid(ctx) {
    // Ocean surface waves across top
    drawClosed(ctx, (c) => {
      c.moveTo(-4, -4);
      c.lineTo(ART_W + 4, -4);
      c.lineTo(ART_W + 4, 62);
      for (let x = ART_W; x >= 0; x -= 80) {
        c.quadraticCurveTo(x - 20, 46, x - 40, 62);
        c.quadraticCurveTo(x - 60, 78, x - 80, 62);
      }
      c.closePath();
    });
    // Rising sun peeking above wave
    drawClosed(ctx, (c) => c.arc(668, 48, 32, Math.PI, 0, false), 2.8);

    // Swaying kelp behind rock
    [96, 132, 682, 718].forEach((kx, idx) => {
      const h = idx % 2 === 0 ? 190 : 140;
      drawClosed(ctx, (c) => {
        c.moveTo(kx - 10, 456);
        c.bezierCurveTo(kx - 28, 456 - h * 0.35, kx + 18, 456 - h * 0.7, kx - 4, 456 - h);
        c.bezierCurveTo(kx + 26, 456 - h * 0.65, kx - 6, 456 - h * 0.35, kx + 12, 456);
        c.closePath();
      }, 2.8);
    });

    // Coral branch on right
    drawClosed(ctx, (c) => {
      c.moveTo(604, 462);
      c.quadraticCurveTo(598, 412, 580, 392);
      c.quadraticCurveTo(576, 376, 594, 376);
      c.quadraticCurveTo(608, 386, 614, 410);
      c.quadraticCurveTo(618, 368, 634, 362);
      c.quadraticCurveTo(648, 368, 642, 404);
      c.quadraticCurveTo(656, 392, 668, 400);
      c.quadraticCurveTo(668, 418, 646, 434);
      c.lineTo(638, 462);
      c.closePath();
    }, 2.8);

    // Sandy ocean floor
    drawHill(ctx, 432, 406, 220, 448, 480, 426);

    // Smooth big boulder rock
    drawClosed(ctx, (c) => {
      c.moveTo(212, 446);
      c.bezierCurveTo(192, 376, 250, 326, 344, 330);
      c.bezierCurveTo(436, 334, 474, 386, 454, 448);
      c.closePath();
    });

    // Mermaid flowing hair behind back
    drawClosed(ctx, (c) => {
      c.moveTo(318, 128);
      c.bezierCurveTo(254, 134, 212, 198, 226, 266);
      c.bezierCurveTo(234, 304, 270, 316, 286, 290);
      c.bezierCurveTo(304, 306, 336, 294, 344, 266);
      c.lineTo(356, 148);
      c.closePath();
    });

    // Curved mermaid tail + forked double fin
    drawClosed(ctx, (c) => {
      c.moveTo(324, 290);
      c.bezierCurveTo(314, 356, 354, 400, 426, 402);
      c.bezierCurveTo(474, 404, 514, 388, 536, 358);
      c.lineTo(516, 344);
      c.bezierCurveTo(492, 368, 456, 368, 426, 356);
      c.bezierCurveTo(384, 340, 376, 318, 376, 288);
      c.closePath();
    });
    // Waistband scallop
    drawOpen(ctx, (c) => {
      c.moveTo(324, 298);
      c.quadraticCurveTo(350, 314, 376, 298);
      c.moveTo(328, 332);
      c.quadraticCurveTo(354, 344, 382, 332);
      c.moveTo(372, 376);
      c.quadraticCurveTo(396, 366, 412, 384);
      c.moveTo(436, 388);
      c.quadraticCurveTo(454, 372, 472, 384);
    }, 2.4);
    // Double forked tail fin
    drawClosed(ctx, (c) => {
      c.moveTo(524, 352);
      c.bezierCurveTo(548, 316, 594, 304, 616, 326);
      c.bezierCurveTo(596, 342, 568, 350, 558, 358);
      c.bezierCurveTo(576, 368, 608, 382, 608, 408);
      c.bezierCurveTo(572, 420, 536, 392, 524, 352);
      c.closePath();
    });
    drawOpen(ctx, (c) => {
      c.moveTo(540, 354); c.lineTo(592, 326);
      c.moveTo(540, 362); c.lineTo(588, 392);
    }, 2.2);

    // Torso & arms
    drawClosed(ctx, (c) => {
      c.moveTo(324, 292);
      c.lineTo(328, 224);
      c.lineTo(378, 224);
      c.lineTo(376, 292);
      c.quadraticCurveTo(350, 302, 324, 292);
      c.closePath();
    });
    // Left arm waving!
    drawClosed(ctx, (c) => {
      c.moveTo(374, 232);
      c.quadraticCurveTo(414, 222, 434, 192);
      c.lineTo(446, 204);
      c.quadraticCurveTo(422, 240, 376, 250);
      c.closePath();
    });
    drawClosed(ctx, (c) => c.arc(442, 194, 10, 0, Math.PI * 2), 2.6);
    // Right arm resting on rock
    drawClosed(ctx, (c) => {
      c.moveTo(328, 234);
      c.quadraticCurveTo(298, 266, 290, 328);
      c.lineTo(308, 330);
      c.quadraticCurveTo(318, 282, 336, 252);
      c.closePath();
    });
    drawClosed(ctx, (c) => c.arc(298, 334, 10, 0, Math.PI * 2), 2.6);

    // Cute shell top
    drawClosed(ctx, (c) => { c.arc(340, 254, 14, 0, Math.PI * 2); }, 2.6);
    drawClosed(ctx, (c) => { c.arc(366, 254, 14, 0, Math.PI * 2); }, 2.6);

    // Neck & smiling head
    drawClosed(ctx, (c) => { rrPath(c, 342, 202, 22, 26, 7); }, 2.8);
    drawClosed(ctx, (c) => { c.arc(354, 166, 42, 0, Math.PI * 2); });
    // Bangs curve
    drawClosed(ctx, (c) => {
      c.moveTo(312, 170);
      c.bezierCurveTo(310, 128, 342, 118, 368, 124);
      c.bezierCurveTo(386, 128, 396, 146, 396, 166);
      c.quadraticCurveTo(374, 144, 348, 148);
      c.quadraticCurveTo(326, 152, 312, 170);
      c.closePath();
    });
    // Starfish hair clip
    drawStar(ctx, 322, 140, 15, 0.45, -0.3, 2.6);

    // Face
    drawCuteEye(ctx, 340, 170, 5.6);
    drawCuteEye(ctx, 368, 170, 5.6);
    drawClosed(ctx, (c) => { ellipsePath(c, 328, 182, 7, 4.5, 0); }, 2.0);
    drawClosed(ctx, (c) => { ellipsePath(c, 380, 182, 7, 4.5, 0); }, 2.0);
    drawOpen(ctx, (c) => c.arc(354, 180, 11, 0.18 * Math.PI, 0.82 * Math.PI), 2.5);

    // Friendly fish (upper left & mid right)
    [[148, 168, 1], [636, 212, -1]].forEach(([fx, fy, dir]) => {
      ctx.save();
      drawClosed(ctx, (c) => {
        polyPath(c, [[fx - dir * 24, fy], [fx - dir * 48, fy - 18], [fx - dir * 48, fy + 18]]);
      }, 2.8);
      drawClosed(ctx, (c) => { ellipsePath(c, fx, fy, 30, 20, 0); }, 2.8);
      drawOpen(ctx, (c) => { c.arc(fx - dir * 4, fy, 12, -0.5 * Math.PI, 0.5 * Math.PI, dir > 0); }, 2.4);
      drawCuteEye(ctx, fx + dir * 14, fy - 4, 3.8);
      ctx.restore();
    });

    // Rising bubbles
    [[486, 152, 12], [510, 118, 8], [472, 110, 6], [202, 240, 10], [220, 208, 6], [568, 250, 9]].forEach(([bx, by, br]) => {
      drawClosed(ctx, (c) => c.arc(bx, by, br, 0, Math.PI * 2), 2.6);
      drawOpen(ctx, (c) => c.arc(bx, by, br * 0.62, Math.PI * 1.1, Math.PI * 1.55), 2.0);
    });

    // Clam with pearl & starfish on sandy floor
    drawClosed(ctx, (c) => {
      c.moveTo(116, 476);
      c.arc(154, 476, 38, Math.PI, 0, false);
      c.closePath();
    }, 2.8);
    drawClosed(ctx, (c) => { c.arc(154, 464, 10, 0, Math.PI * 2); }, 2.6);
    drawStar(ctx, 686, 476, 19, 0.44, -0.2, 2.6);
  }

  function sceneDino(ctx) {
    drawSun(ctx, 110, 88, 34, 10, true);
    drawCloud(ctx, 290, 92, 42);
    drawCloud(ctx, 496, 80, 44);

    // Smoke puffs rising from volcano
    drawClosed(ctx, (c) => c.arc(632, 92, 26, 0, Math.PI * 2), 2.8);
    drawClosed(ctx, (c) => c.arc(672, 66, 32, 0, Math.PI * 2), 2.8);
    drawClosed(ctx, (c) => c.arc(718, 82, 24, 0, Math.PI * 2), 2.8);

    // Puffing volcano cone
    drawClosed(ctx, (c) => {
      c.moveTo(506, 396);
      c.quadraticCurveTo(568, 286, 596, 178);
      c.lineTo(664, 178);
      c.quadraticCurveTo(692, 286, 756, 396);
      c.closePath();
    });
    // Lava rim cap dripping down
    drawClosed(ctx, (c) => {
      c.moveTo(596, 178);
      c.lineTo(664, 178);
      c.lineTo(674, 212);
      c.quadraticCurveTo(656, 224, 646, 206);
      c.quadraticCurveTo(632, 250, 620, 210);
      c.quadraticCurveTo(604, 232, 588, 210);
      c.closePath();
    }, 2.8);

    // Palm tree on right hill
    drawClosed(ctx, (c) => {
      c.moveTo(706, 448);
      c.quadraticCurveTo(682, 346, 696, 268);
      c.lineTo(718, 268);
      c.quadraticCurveTo(706, 346, 738, 448);
      c.closePath();
    }, 3.0);
    drawOpen(ctx, (c) => {
      for (let i = 0; i < 4; i += 1) {
        const y = 304 + i * 32;
        c.moveTo(695 + i * 2, y); c.lineTo(719 + i * 3, y - 6);
      }
    }, 2.2);
    [-2.4, -1.6, -0.7, 0.2, 1.0].forEach((ang) => {
      drawClosed(ctx, (c) => {
        c.save();
        c.translate(706, 266);
        c.rotate(ang);
        c.moveTo(0, 0);
        c.quadraticCurveTo(42, -32, 84, -4);
        c.quadraticCurveTo(42, 12, 0, 0);
        c.closePath();
        c.restore();
      }, 2.6);
    });
    drawClosed(ctx, (c) => c.arc(698, 276, 8, 0, Math.PI * 2), 2.4);
    drawClosed(ctx, (c) => c.arc(714, 278, 8, 0, Math.PI * 2), 2.4);

    // Rolling prehistoric hills
    drawHill(ctx, 376, 336, 240, 386, 520, 368);
    drawHill(ctx, 412, 384, 260, 416, 560, 404);

    // Far bronto legs
    drawClosed(ctx, (c) => { rrPath(c, 224, 348, 38, 92, 14); });
    drawClosed(ctx, (c) => { rrPath(c, 342, 348, 38, 92, 14); });

    // Unified Bronto silhouette (tail + body + graceful long neck + rounded snout head!)
    drawClosed(ctx, (c) => {
      // Bottom of belly near tail
      c.moveTo(192, 358);
      // Curved sweeping tail
      c.bezierCurveTo(132, 380, 62, 376, 54, 356);
      c.bezierCurveTo(48, 340, 96, 332, 142, 304);
      // Back rising up
      c.bezierCurveTo(186, 232, 308, 220, 358, 270);
      // Long graceful curved neck up
      c.bezierCurveTo(378, 236, 388, 174, 412, 152);
      // Cute rounded dino head & snout
      c.bezierCurveTo(444, 130, 488, 140, 496, 168);
      c.bezierCurveTo(504, 194, 474, 206, 444, 198);
      // Throat sweeping gracefully down to chest
      c.bezierCurveTo(426, 226, 424, 286, 402, 338);
      // Belly
      c.bezierCurveTo(366, 372, 244, 376, 192, 358);
      c.closePath();
    });

    // Near legs with cute rounded toenails
    drawClosed(ctx, (c) => { rrPath(c, 190, 334, 42, 114, 16); });
    drawClosed(ctx, (c) => { rrPath(c, 312, 334, 42, 114, 16); });
    [190, 312].forEach((lx) => {
      drawOpen(ctx, (c) => {
        c.arc(lx + 14, 448, 7, Math.PI, 0, false);
        c.arc(lx + 30, 448, 7, Math.PI, 0, false);
      }, 2.4);
    });

    // Belly band & dino spots
    drawOpen(ctx, (c) => {
      c.moveTo(234, 354);
      c.quadraticCurveTo(274, 344, 310, 354);
    }, 2.6);
    [[210, 290, 16], [260, 266, 19], [312, 274, 14], [244, 310, 11], [344, 304, 12]].forEach(([sx, sy, sr]) => {
      drawClosed(ctx, (c) => c.arc(sx, sy, sr, 0, Math.PI * 2), 2.6);
    });

    // Happy bronto face
    drawCuteEye(ctx, 444, 164, 7.5, 1, 0);
    drawClosed(ctx, (c) => { ellipsePath(c, 434, 180, 9, 5.5, 0); }, 2.0);
    drawInkFill(ctx, (c) => c.arc(482, 170, 2.8, 0, Math.PI * 2));
    drawOpen(ctx, (c) => {
      c.moveTo(454, 186);
      c.quadraticCurveTo(472, 194, 486, 184);
    }, 2.6);

    // Big hatching cracked dino egg in foreground
    drawClosed(ctx, (c) => {
      c.moveTo(526, 486);
      c.bezierCurveTo(486, 486, 486, 412, 526, 384);
      c.bezierCurveTo(566, 412, 566, 486, 526, 486);
      c.closePath();
    });
    drawOpen(ctx, (c) => {
      polyPath(c, [[496, 434], [512, 422], [526, 438], [540, 422], [556, 434]]);
    }, 2.8);
    drawClosed(ctx, (c) => c.arc(512, 458, 7, 0, Math.PI * 2), 2.2);
    drawClosed(ctx, (c) => c.arc(540, 466, 5, 0, Math.PI * 2), 2.2);

    // Foreground ferns & grass
    drawGrassTuft(ctx, 114, 462, 1.2);
    drawGrassTuft(ctx, 444, 476, 1.0);
    drawGrassTuft(ctx, 646, 478, 1.1);
  }

  function sceneTrex(ctx) {
    drawSun(ctx, 694, 86, 34, 10, true);
    drawCloud(ctx, 150, 96, 48);
    drawCloud(ctx, 420, 78, 40);

    // Distant volcano
    drawClosed(ctx, (c) => c.arc(146, 206, 22, 0, Math.PI * 2), 2.6);
    drawClosed(ctx, (c) => c.arc(182, 184, 28, 0, Math.PI * 2), 2.6);
    drawClosed(ctx, (c) => {
      c.moveTo(44, 396);
      c.quadraticCurveTo(96, 306, 116, 240);
      c.lineTo(166, 240);
      c.quadraticCurveTo(186, 306, 240, 396);
      c.closePath();
    });
    drawClosed(ctx, (c) => {
      c.moveTo(116, 240);
      c.lineTo(166, 240);
      c.lineTo(172, 266);
      c.quadraticCurveTo(156, 278, 146, 262);
      c.quadraticCurveTo(132, 286, 112, 266);
      c.closePath();
    }, 2.6);

    // Prehistoric hills
    drawHill(ctx, 372, 342, 240, 384, 520, 366);
    drawHill(ctx, 418, 394, 260, 420, 560, 408);

    // Lush fern leaves flanking corners
    drawClosed(ctx, (c) => {
      c.moveTo(42, 486);
      c.quadraticCurveTo(64, 376, 134, 356);
      c.quadraticCurveTo(116, 426, 42, 486);
      c.closePath();
    }, 2.8);
    drawClosed(ctx, (c) => {
      c.moveTo(758, 486);
      c.quadraticCurveTo(732, 376, 656, 352);
      c.quadraticCurveTo(676, 426, 758, 486);
      c.closePath();
    }, 2.8);

    // Dorsal crest spikes behind head/back
    [[378, 128, 396, 102, 414, 134], [336, 162, 348, 134, 370, 158], [308, 224, 304, 198, 330, 208], [268, 282, 254, 258, 282, 262], [218, 326, 200, 304, 228, 308]].forEach((t) => {
      drawClosed(ctx, (c) => { polyPath(c, [[t[0], t[1]], [t[2], t[3]], [t[4], t[5]]]); }, 2.8);
    });

    // Far leg behind
    drawClosed(ctx, (c) => { rrPath(c, 408, 354, 48, 92, 18); });

    // Chunky Baby T-Rex unified silhouette (tail + round body + big adorable head!)
    drawClosed(ctx, (c) => {
      // Lower chest
      c.moveTo(420, 372);
      // Belly curving back into chunky tail
      c.bezierCurveTo(356, 402, 262, 398, 190, 366);
      c.bezierCurveTo(154, 350, 140, 332, 156, 316);
      c.bezierCurveTo(176, 302, 226, 316, 272, 286);
      // Back rising up to big round head
      c.bezierCurveTo(298, 266, 308, 222, 334, 184);
      c.bezierCurveTo(336, 130, 386, 114, 434, 124);
      // Big rounded snout
      c.bezierCurveTo(494, 128, 538, 146, 536, 190);
      c.bezierCurveTo(536, 212, 514, 226, 486, 226);
      // Lower jaw / chin tucking smoothly to chest
      c.bezierCurveTo(506, 234, 512, 256, 482, 264);
      c.bezierCurveTo(464, 268, 444, 266, 438, 280);
      // Chubby tummy down to front
      c.bezierCurveTo(476, 306, 476, 354, 420, 372);
      c.closePath();
    });

    // Tail stripes
    drawOpen(ctx, (c) => {
      c.moveTo(212, 314); c.lineTo(206, 344);
      c.moveTo(246, 300); c.lineTo(242, 332);
    }, 2.6);

    // Belly patch
    drawClosed(ctx, (c) => {
      c.moveTo(416, 288);
      c.bezierCurveTo(458, 308, 458, 346, 412, 368);
      c.bezierCurveTo(386, 368, 380, 326, 416, 288);
      c.closePath();
    }, 2.8);
    drawOpen(ctx, (c) => {
      c.moveTo(400, 316); c.lineTo(440, 316);
      c.moveTo(396, 340); c.lineTo(438, 340);
    }, 2.2);

    // Tiny adorable T-Rex arm!
    drawClosed(ctx, (c) => {
      c.moveTo(428, 290);
      c.quadraticCurveTo(468, 292, 486, 308);
      c.quadraticCurveTo(494, 320, 476, 322);
      c.quadraticCurveTo(458, 310, 428, 308);
      c.closePath();
    }, 2.8);

    // Chunky near leg + rounded foot with 3 claws
    drawClosed(ctx, (c) => {
      c.moveTo(324, 336);
      c.bezierCurveTo(312, 368, 330, 398, 332, 444);
      c.lineTo(398, 444);
      c.bezierCurveTo(404, 426, 384, 420, 378, 418);
      c.lineTo(380, 344);
      c.closePath();
    });
    drawOpen(ctx, (c) => {
      c.arc(348, 444, 8, Math.PI, 0, false);
      c.arc(366, 444, 8, Math.PI, 0, false);
      c.arc(384, 444, 8, Math.PI, 0, false);
    }, 2.4);

    // Friendly toothy grin!
    drawClosed(ctx, (c) => {
      c.moveTo(440, 224);
      c.lineTo(516, 214);
      c.quadraticCurveTo(506, 246, 456, 246);
      c.closePath();
    }, 2.8);
    // Cute rounded teeth
    [458, 476, 494].forEach((tx) => {
      drawClosed(ctx, (c) => { polyPath(c, [[tx, 221], [tx + 7, 234], [tx + 14, 219]]); }, 2.2);
    });

    // Big sparkly eye, cheek, nostril
    drawCuteEye(ctx, 426, 174, 11, 1, 0);
    drawClosed(ctx, (c) => { ellipsePath(c, 408, 198, 11, 7, 0); }, 2.2);
    drawInkFill(ctx, (c) => c.arc(512, 176, 3.6, 0, Math.PI * 2));

    // Cracked egg + dino footprints in foreground
    drawClosed(ctx, (c) => {
      c.moveTo(604, 480);
      c.bezierCurveTo(570, 480, 570, 416, 604, 396);
      c.bezierCurveTo(638, 416, 638, 480, 604, 480);
      c.closePath();
    });
    drawOpen(ctx, (c) => {
      polyPath(c, [[578, 434], [592, 424], [604, 438], [616, 424], [630, 434]]);
    }, 2.6);

    // Dino footprint ovals
    [226, 286].forEach((fx, idx) => {
      const fy = idx === 0 ? 470 : 482;
      drawClosed(ctx, (c) => { ellipsePath(c, fx, fy, 16, 9, -0.2); }, 2.2);
      drawClosed(ctx, (c) => c.arc(fx - 10, fy - 12, 4.5, 0, Math.PI * 2), 2.0);
      drawClosed(ctx, (c) => c.arc(fx + 1, fy - 15, 4.8, 0, Math.PI * 2), 2.0);
      drawClosed(ctx, (c) => c.arc(fx + 12, fy - 11, 4.5, 0, Math.PI * 2), 2.0);
    });
  }

  function scenePuppy(ctx) {
    drawSun(ctx, 690, 88, 34, 10, true);
    drawCloud(ctx, 134, 92, 46);
    drawCloud(ctx, 410, 82, 42);

    // Distant hill
    drawHill(ctx, 356, 326, 220, 362, 500, 350);

    // Picket fence behind yard
    drawClosed(ctx, (c) => { rrPath(c, -4, 294, ART_W + 8, 16, 0); }, 2.8);
    drawClosed(ctx, (c) => { rrPath(c, -4, 338, ART_W + 8, 16, 0); }, 2.8);
    for (let x = 22; x < ART_W; x += 62) {
      drawClosed(ctx, (c) => {
        polyPath(c, [[x, 386], [x, 268], [x + 17, 248], [x + 34, 268], [x + 34, 386]]);
      }, 2.8);
    }

    // Grassy park foreground
    drawHill(ctx, 378, 364, 250, 384, 520, 372);

    // Cozy Doghouse on left
    drawClosed(ctx, (c) => { rrPath(c, 84, 242, 168, 152, 4); });
    drawClosed(ctx, (c) => {
      c.moveTo(132, 394);
      c.lineTo(132, 326);
      c.arc(168, 326, 36, Math.PI, 0, false);
      c.lineTo(204, 394);
      c.closePath();
    });
    drawClosed(ctx, (c) => {
      polyPath(c, [[62, 248], [168, 164], [274, 248]]);
    });
    drawClosed(ctx, (c) => { rrPath(c, 146, 220, 44, 20, 6); }, 2.4);

    // Happy wagging puppy tail behind body
    drawClosed(ctx, (c) => {
      c.moveTo(506, 368);
      c.bezierCurveTo(558, 362, 594, 322, 578, 290);
      c.bezierCurveTo(564, 286, 546, 314, 536, 336);
      c.quadraticCurveTo(518, 344, 502, 346);
      c.closePath();
    });

    // Sitting puppy body + haunches
    drawClosed(ctx, (c) => {
      c.moveTo(354, 434);
      c.bezierCurveTo(334, 434, 330, 368, 366, 312);
      c.lineTo(492, 312);
      c.bezierCurveTo(532, 368, 528, 434, 506, 434);
      c.closePath();
    });
    // Rounded chest patch
    drawClosed(ctx, (c) => {
      c.moveTo(396, 316);
      c.quadraticCurveTo(430, 398, 464, 316);
      c.closePath();
    }, 2.6);

    // Front legs + paws
    [388, 442].forEach((lx) => {
      drawClosed(ctx, (c) => { rrPath(c, lx, 338, 30, 96, 12); });
      drawClosed(ctx, (c) => { ellipsePath(c, lx + 15, 436, 22, 13, 0); });
      drawOpen(ctx, (c) => {
        c.moveTo(lx + 9, 434); c.lineTo(lx + 9, 446);
        c.moveTo(lx + 21, 434); c.lineTo(lx + 21, 446);
      }, 2.2);
    });

    // Back paw tips peeking on sides
    drawClosed(ctx, (c) => { ellipsePath(c, 362, 436, 20, 12, -0.1); });
    drawClosed(ctx, (c) => { ellipsePath(c, 498, 436, 20, 12, 0.1); });

    // Collar + round name tag
    drawClosed(ctx, (c) => { rrPath(c, 378, 294, 104, 22, 10); });
    drawClosed(ctx, (c) => c.arc(430, 326, 14, 0, Math.PI * 2), 2.8);

    // Big adorable puppy head
    drawClosed(ctx, (c) => {
      ellipsePath(c, 430, 228, 76, 68, 0);
    });

    // Floppy ears overlapping sides of head!
    drawClosed(ctx, (c) => {
      c.moveTo(368, 180);
      c.bezierCurveTo(324, 178, 306, 248, 324, 296);
      c.bezierCurveTo(334, 316, 360, 310, 368, 286);
      c.bezierCurveTo(372, 260, 370, 214, 368, 180);
      c.closePath();
    });
    drawClosed(ctx, (c) => {
      c.moveTo(492, 180);
      c.bezierCurveTo(536, 178, 554, 248, 536, 296);
      c.bezierCurveTo(526, 316, 500, 310, 492, 286);
      c.bezierCurveTo(488, 260, 490, 214, 492, 180);
      c.closePath();
    });

    // Puppy face
    drawCuteEye(ctx, 400, 220, 10.5);
    drawCuteEye(ctx, 460, 220, 10.5);
    drawClosed(ctx, (c) => { ellipsePath(c, 384, 244, 11, 6.5, 0); }, 2.0);
    drawClosed(ctx, (c) => { ellipsePath(c, 476, 244, 11, 6.5, 0); }, 2.0);
    // Heart-shaped nose
    drawHeart(ctx, 430, 246, 18, 0, 2.6);
    drawInkFill(ctx, (c) => {
      c.moveTo(430, 253);
      c.bezierCurveTo(412, 244, 418, 232, 430, 240);
      c.bezierCurveTo(442, 232, 448, 244, 430, 253);
      c.closePath();
    });
    // Happy tongue + smile
    drawClosed(ctx, (c) => {
      c.moveTo(418, 266);
      c.lineTo(418, 284);
      c.arc(430, 284, 12, Math.PI, 0, true);
      c.lineTo(442, 266);
      c.closePath();
    }, 2.4);
    drawOpen(ctx, (c) => {
      c.moveTo(404, 260);
      c.quadraticCurveTo(416, 274, 430, 260);
      c.quadraticCurveTo(444, 274, 456, 260);
    }, 2.8);

    // Big bone & striped bouncy ball on grass
    drawClosed(ctx, (c) => {
      c.moveTo(214, 460);
      c.lineTo(290, 460);
      c.arc(296, 452, 12, Math.PI * 0.75, Math.PI * 2.1, false);
      c.arc(296, 476, 12, -Math.PI * 0.1, Math.PI * 1.25, false);
      c.lineTo(214, 472);
      c.arc(208, 476, 12, -Math.PI * 0.25, Math.PI * 1.1, false);
      c.arc(208, 452, 12, Math.PI * 0.9, Math.PI * 2.25, false);
      c.closePath();
    }, 2.8);

    drawClosed(ctx, (c) => c.arc(624, 456, 32, 0, Math.PI * 2), 3.0);
    drawOpen(ctx, (c) => {
      c.moveTo(596, 444);
      c.quadraticCurveTo(624, 432, 652, 444);
      c.moveTo(594, 466);
      c.quadraticCurveTo(624, 478, 654, 466);
    }, 2.6);

    drawFlower(ctx, 114, 456, 13, 5);
    drawFlower(ctx, 718, 456, 13, 5);
    drawGrassTuft(ctx, 152, 474, 0.9);
    drawGrassTuft(ctx, 686, 480, 0.9);
  }

  function sceneKitten(ctx) {
    // Cozy room baseboard
    drawClosed(ctx, (c) => { rrPath(c, -4, 344, ART_W + 8, 22, 0); }, 3.0);
    drawClosed(ctx, (c) => { rrPath(c, -4, 366, ART_W + 8, 160, 0); }, 3.0);

    // Window showing night sky with crescent moon & stars
    drawClosed(ctx, (c) => { rrPath(c, 502, 54, 212, 196, 10); });
    drawClosed(ctx, (c) => { rrPath(c, 518, 70, 180, 164, 6); }, 2.8);
    // Crescent moon
    drawClosed(ctx, (c) => {
      c.arc(636, 126, 26, 0.25 * Math.PI, 1.55 * Math.PI, false);
      c.quadraticCurveTo(618, 122, 654, 145);
      c.closePath();
    }, 2.6);
    drawFourPointStar(ctx, 566, 104, 10);
    drawFourPointStar(ctx, 594, 148, 8);
    drawFourPointStar(ctx, 666, 184, 9);
    // Window crossbars
    drawClosed(ctx, (c) => { rrPath(c, 603, 70, 10, 164, 0); }, 2.4);
    drawClosed(ctx, (c) => { rrPath(c, 518, 148, 180, 10, 0); }, 2.4);
    // Windowsill
    drawClosed(ctx, (c) => { rrPath(c, 490, 246, 236, 16, 6); }, 3.0);

    // Potted houseplant on left
    drawClosed(ctx, (c) => {
      ellipsePath(c, 128, 212, 18, 42, -0.35);
    }, 2.8);
    drawClosed(ctx, (c) => {
      ellipsePath(c, 166, 214, 18, 40, 0.35);
    }, 2.8);
    drawClosed(ctx, (c) => {
      ellipsePath(c, 148, 198, 16, 44, 0);
    }, 2.8);
    drawClosed(ctx, (c) => {
      polyPath(c, [[108, 274], [188, 274], [174, 366], [122, 366]]);
    });
    drawClosed(ctx, (c) => { rrPath(c, 100, 256, 96, 22, 6); });

    // Cozy oval patterned rug on floor
    drawClosed(ctx, (c) => { ellipsePath(c, 416, 444, 286, 56, 0); });
    drawClosed(ctx, (c) => { ellipsePath(c, 416, 444, 232, 38, 0); }, 2.4);

    // Curled fluffy kitten tail
    drawClosed(ctx, (c) => {
      c.moveTo(416, 414);
      c.bezierCurveTo(492, 412, 514, 344, 474, 304);
      c.bezierCurveTo(454, 288, 434, 302, 448, 320);
      c.bezierCurveTo(472, 340, 464, 386, 416, 388);
      c.closePath();
    });

    // Cute sitting kitten body
    drawClosed(ctx, (c) => {
      c.moveTo(304, 432);
      c.bezierCurveTo(286, 428, 284, 356, 316, 302);
      c.lineTo(426, 302);
      c.bezierCurveTo(458, 356, 456, 428, 436, 432);
      c.closePath();
    });
    // Fluffy chest patch
    drawClosed(ctx, (c) => {
      c.moveTo(342, 306);
      c.quadraticCurveTo(371, 376, 400, 306);
      c.closePath();
    }, 2.4);

    // Front paws
    [332, 384].forEach((px) => {
      drawClosed(ctx, (c) => { rrPath(c, px, 352, 28, 82, 12); });
      drawClosed(ctx, (c) => { ellipsePath(c, px + 14, 436, 19, 12, 0); });
    });

    // Triangular ears (with inner ears)
    drawClosed(ctx, (c) => { polyPath(c, [[302, 210], [296, 128], [352, 168]]); });
    drawClosed(ctx, (c) => { polyPath(c, [[310, 192], [308, 148], [338, 172]]); }, 2.4);
    drawClosed(ctx, (c) => { polyPath(c, [[440, 210], [446, 128], [390, 168]]); });
    drawClosed(ctx, (c) => { polyPath(c, [[432, 192], [434, 148], [404, 172]]); }, 2.4);

    // Big round kitten head
    drawClosed(ctx, (c) => { ellipsePath(c, 371, 232, 74, 66, 0); });

    // Forehead tabby stripes
    drawOpen(ctx, (c) => {
      c.moveTo(371, 170); c.lineTo(371, 192);
      c.moveTo(354, 174); c.lineTo(358, 190);
      c.moveTo(388, 174); c.lineTo(384, 190);
    }, 3.0);

    // Kitten face
    drawCuteEye(ctx, 342, 228, 11);
    drawCuteEye(ctx, 400, 228, 11);
    drawClosed(ctx, (c) => { ellipsePath(c, 326, 250, 10, 6, 0); }, 2.0);
    drawClosed(ctx, (c) => { ellipsePath(c, 416, 250, 10, 6, 0); }, 2.0);
    drawClosed(ctx, (c) => { polyPath(c, [[363, 246], [379, 246], [371, 256]]); }, 2.4);
    drawOpen(ctx, (c) => {
      c.moveTo(352, 260);
      c.quadraticCurveTo(362, 272, 371, 256);
      c.quadraticCurveTo(380, 272, 390, 260);
    }, 2.6);
    // Whiskers
    drawOpen(ctx, (c) => {
      c.moveTo(316, 244); c.lineTo(272, 236);
      c.moveTo(314, 254); c.lineTo(272, 254);
      c.moveTo(316, 264); c.lineTo(276, 272);
      c.moveTo(426, 244); c.lineTo(470, 236);
      c.moveTo(428, 254); c.lineTo(470, 254);
      c.moveTo(426, 264); c.lineTo(466, 272);
    }, 2.4);

    // Striped yarn ball + winding string
    drawOpen(ctx, (c) => {
      c.moveTo(576, 444);
      c.bezierCurveTo(616, 468, 656, 420, 688, 446);
      c.bezierCurveTo(706, 462, 688, 486, 668, 478);
    }, 3.0);
    drawClosed(ctx, (c) => c.arc(544, 428, 40, 0, Math.PI * 2));
    drawOpen(ctx, (c) => {
      c.arc(544, 428, 32, -0.8, 0.9);
      c.moveTo(510, 412); c.quadraticCurveTo(548, 434, 582, 412);
      c.moveTo(512, 444); c.quadraticCurveTo(544, 416, 578, 448);
    }, 2.4);

    // Floating hearts above kitten
    drawHeart(ctx, 256, 134, 15, -0.2);
    drawHeart(ctx, 462, 108, 12, 0.2);
  }

  function sceneSpace(ctx) {
    // Twinkling stars
    drawStar(ctx, 98, 92, 16);
    drawStar(ctx, 296, 74, 14);
    drawStar(ctx, 520, 82, 13);
    drawStar(ctx, 718, 342, 17);
    drawStar(ctx, 276, 446, 13);
    drawFourPointStar(ctx, 212, 198, 13);
    drawFourPointStar(ctx, 540, 384, 12);
    drawFourPointStar(ctx, 720, 78, 11);
    drawFourPointStar(ctx, 88, 286, 10);

    // Cute smiling crescent moon (upper left)
    drawClosed(ctx, (c) => {
      c.arc(146, 136, 48, 0.2 * Math.PI, 1.52 * Math.PI, false);
      c.bezierCurveTo(106, 122, 118, 178, 184, 164);
      c.closePath();
    });
    drawCuteEye(ctx, 132, 126, 4.2);
    drawOpen(ctx, (c) => c.arc(136, 144, 9, 0.1 * Math.PI, 0.85 * Math.PI), 2.4);

    // Crater planet (lower left)
    drawClosed(ctx, (c) => c.arc(148, 404, 64, 0, Math.PI * 2));
    drawClosed(ctx, (c) => c.arc(124, 388, 12, 0, Math.PI * 2), 2.6);
    drawClosed(ctx, (c) => c.arc(172, 418, 16, 0, Math.PI * 2), 2.6);
    drawClosed(ctx, (c) => c.arc(154, 374, 7, 0, Math.PI * 2), 2.4);

    // Ringed Saturn (STRICT painter's order: BACK ring -> planet -> FRONT ring!)
    ctx.save();
    ctx.translate(646, 174);
    ctx.rotate(-0.3);
    // BACK half of ring
    drawClosed(ctx, (c) => {
      c.moveTo(-112, 0);
      c.bezierCurveTo(-112, -34, 112, -34, 112, 0);
      c.lineTo(82, 0);
      c.bezierCurveTo(82, -18, -82, -18, -82, 0);
      c.closePath();
    }, 3.0);
    // Planet sphere
    drawClosed(ctx, (c) => c.arc(0, 0, 56, 0, Math.PI * 2));
    drawOpen(ctx, (c) => {
      c.moveTo(-52, -16); c.quadraticCurveTo(0, -4, 52, -16);
      c.moveTo(-50, 22); c.quadraticCurveTo(0, 34, 50, 22);
    }, 2.4);
    // FRONT half of ring (cleanly occludes front of planet!)
    drawClosed(ctx, (c) => {
      c.moveTo(-112, 0);
      c.bezierCurveTo(-112, 34, 112, 34, 112, 0);
      c.lineTo(82, 0);
      c.bezierCurveTo(82, 18, -82, 18, -82, 0);
      c.closePath();
    }, 3.0);
    ctx.restore();

    // Sleek Symmetrical Space Rocket (centered upright, bold & heroic)
    // Layered outer & inner flame
    drawClosed(ctx, (c) => {
      c.moveTo(356, 372);
      c.bezierCurveTo(346, 434, 376, 468, 400, 496);
      c.bezierCurveTo(424, 468, 454, 434, 444, 372);
      c.closePath();
    });
    drawClosed(ctx, (c) => {
      c.moveTo(374, 372);
      c.bezierCurveTo(372, 412, 386, 438, 400, 458);
      c.bezierCurveTo(414, 438, 428, 412, 426, 372);
      c.closePath();
    }, 2.8);

    // Exhaust nozzle
    drawClosed(ctx, (c) => {
      polyPath(c, [[358, 344], [442, 344], [452, 374], [348, 374]]);
    });

    // Sweeping side fins
    drawClosed(ctx, (c) => {
      c.moveTo(342, 246);
      c.bezierCurveTo(286, 274, 270, 326, 278, 384);
      c.lineTo(344, 346);
      c.closePath();
    });
    drawClosed(ctx, (c) => {
      c.moveTo(458, 246);
      c.bezierCurveTo(514, 274, 530, 326, 522, 384);
      c.lineTo(456, 346);
      c.closePath();
    });

    // Main rocket fuselage
    drawClosed(ctx, (c) => {
      c.moveTo(400, 48);
      c.bezierCurveTo(466, 118, 476, 250, 454, 348);
      c.lineTo(346, 348);
      c.bezierCurveTo(324, 250, 334, 118, 400, 48);
      c.closePath();
    });

    // Nose cone & lower trim band stripes
    drawOpen(ctx, (c) => {
      c.moveTo(354, 128); c.quadraticCurveTo(400, 140, 446, 128);
      c.moveTo(342, 316); c.quadraticCurveTo(400, 328, 458, 316);
    }, 3.0);

    // Center lower fin
    drawClosed(ctx, (c) => {
      c.moveTo(400, 290);
      c.lineTo(386, 388);
      c.lineTo(414, 388);
      c.closePath();
    });

    // Double-ring porthole windows
    drawClosed(ctx, (c) => c.arc(400, 194, 32, 0, Math.PI * 2));
    drawClosed(ctx, (c) => c.arc(400, 194, 21, 0, Math.PI * 2), 2.8);
    drawOpen(ctx, (c) => c.arc(400, 194, 14, Math.PI * 1.15, Math.PI * 1.6), 2.2);
    drawClosed(ctx, (c) => c.arc(400, 260, 20, 0, Math.PI * 2));
    drawClosed(ctx, (c) => c.arc(400, 260, 12, 0, Math.PI * 2), 2.4);
  }

  function sceneRacecar(ctx) {
    drawSun(ctx, 108, 86, 34, 10, true);
    drawCloud(ctx, 298, 86, 44);
    drawCloud(ctx, 520, 74, 48);

    // Distant rolling hills
    drawHill(ctx, 322, 264, 240, 312, 500, 290);

    // Curving asphalt race track band
    drawClosed(ctx, (c) => {
      c.moveTo(-4, 336);
      c.quadraticCurveTo(400, 312, ART_W + 4, 336);
      c.lineTo(ART_W + 4, ART_H + 4);
      c.lineTo(-4, ART_H + 4);
      c.closePath();
    });
    // Track dashed centerlines
    for (let x = 28; x < ART_W; x += 96) {
      drawClosed(ctx, (c) => { rrPath(c, x, 434, 48, 12, 5); }, 2.6);
    }

    // Checkered finish flag waving on right
    drawOpen(ctx, (c) => { c.moveTo(680, 334); c.lineTo(680, 114); }, 6.0);
    drawOpen(ctx, (c) => { c.moveTo(680, 334); c.lineTo(680, 114); }, 2.8);
    drawClosed(ctx, (c) => {
      c.moveTo(680, 120);
      c.quadraticCurveTo(720, 106, 756, 122);
      c.lineTo(756, 198);
      c.quadraticCurveTo(720, 182, 680, 198);
      c.closePath();
    });
    drawOpen(ctx, (c) => {
      c.moveTo(680, 146); c.quadraticCurveTo(720, 132, 756, 146);
      c.moveTo(680, 172); c.quadraticCurveTo(720, 158, 756, 172);
      c.moveTo(705, 114); c.lineTo(705, 190);
      c.moveTo(731, 114); c.lineTo(731, 192);
    }, 2.4);

    // Exhaust zoom clouds behind car
    drawClosed(ctx, (c) => c.arc(98, 372, 22, 0, Math.PI * 2), 2.8);
    drawClosed(ctx, (c) => c.arc(62, 356, 16, 0, Math.PI * 2), 2.6);
    drawOpen(ctx, (c) => {
      c.moveTo(106, 304); c.lineTo(158, 304);
      c.moveTo(84, 326); c.lineTo(148, 326);
    }, 2.8);

    // Rear spoiler wing
    drawClosed(ctx, (c) => { polyPath(c, [[178, 286], [198, 226], [224, 226], [214, 286]]); });
    drawClosed(ctx, (c) => { rrPath(c, 156, 212, 82, 20, 8); });

    // Helmeted smiling driver
    drawClosed(ctx, (c) => c.arc(366, 232, 42, 0, Math.PI * 2));
    drawClosed(ctx, (c) => {
      c.moveTo(362, 214);
      c.lineTo(404, 214);
      c.quadraticCurveTo(412, 232, 404, 248);
      c.lineTo(362, 248);
      c.quadraticCurveTo(352, 232, 362, 214);
      c.closePath();
    }, 2.8);
    drawCuteEye(ctx, 386, 228, 4.6, 1, 0);
    drawOpen(ctx, (c) => c.arc(384, 236, 9, 0.1 * Math.PI, 0.72 * Math.PI), 2.2);

    // Angled windshield
    drawClosed(ctx, (c) => {
      polyPath(c, [[428, 274], [396, 214], [420, 214], [472, 274]]);
    });

    // Sleek convertible race car body
    drawClosed(ctx, (c) => {
      c.moveTo(164, 356);
      c.lineTo(164, 294);
      c.quadraticCurveTo(164, 274, 202, 274);
      c.lineTo(324, 274);
      // Cockpit dip
      c.quadraticCurveTo(348, 286, 428, 274);
      // Sweeping nose hood
      c.bezierCurveTo(516, 270, 616, 290, 636, 326);
      c.quadraticCurveTo(646, 344, 628, 364);
      c.lineTo(180, 364);
      c.closePath();
    });

    // Lightning bolt side stripe!
    drawClosed(ctx, (c) => {
      polyPath(c, [[242, 316], [364, 304], [344, 324], [448, 310], [326, 342], [346, 322]]);
    }, 2.6);
    // Racing badge circle
    drawClosed(ctx, (c) => c.arc(496, 316, 22, 0, Math.PI * 2), 2.8);
    drawOpen(ctx, (c) => {
      c.moveTo(492, 306); c.lineTo(498, 302); c.lineTo(498, 328);
      c.moveTo(490, 328); c.lineTo(506, 328);
    }, 2.8);
    // Headlight
    drawClosed(ctx, (c) => { ellipsePath(c, 616, 314, 14, 9, 0.3); }, 2.6);

    // Big chunky front & rear wheels occluding fenders cleanly!
    [256, 540].forEach((wx) => {
      drawClosed(ctx, (c) => c.arc(wx, 366, 56, 0, Math.PI * 2));
      drawClosed(ctx, (c) => c.arc(wx, 366, 32, 0, Math.PI * 2), 2.8);
      drawClosed(ctx, (c) => c.arc(wx, 366, 12, 0, Math.PI * 2), 2.4);
      drawOpen(ctx, (c) => {
        for (let i = 0; i < 5; i += 1) {
          const a = (i / 5) * Math.PI * 2;
          c.moveTo(wx + Math.cos(a) * 12, 366 + Math.sin(a) * 12);
          c.lineTo(wx + Math.cos(a) * 32, 366 + Math.sin(a) * 32);
        }
      }, 2.4);
    });
  }

  function sceneDragon(ctx) {
    drawSun(ctx, 110, 84, 32, 9, true);
    drawStar(ctx, 290, 74, 12);
    drawFourPointStar(ctx, 470, 92, 11);

    // Floating cloud castle high in background right!
    drawClosed(ctx, (c) => { rrPath(c, 618, 92, 36, 48, 2); }, 2.4);
    drawClosed(ctx, (c) => { polyPath(c, [[610, 92], [636, 56], [662, 92]]); }, 2.4);
    drawClosed(ctx, (c) => { rrPath(c, 668, 102, 28, 38, 2); }, 2.4);
    drawClosed(ctx, (c) => { polyPath(c, [[662, 102], [682, 74], [702, 102]]); }, 2.4);
    drawCloud(ctx, 656, 146, 62, 3.0);

    // Treasure hills
    drawHill(ctx, 378, 336, 220, 382, 480, 364);
    drawHill(ctx, 412, 388, 280, 416, 540, 404);

    // Scalloped bat-like wings drawn FIRST behind body!
    drawClosed(ctx, (c) => {
      c.moveTo(354, 266);
      c.bezierCurveTo(286, 174, 198, 152, 156, 196);
      c.quadraticCurveTo(188, 212, 192, 242);
      c.quadraticCurveTo(222, 240, 238, 270);
      c.quadraticCurveTo(272, 262, 296, 294);
      c.closePath();
    });
    drawOpen(ctx, (c) => {
      c.moveTo(318, 248); c.quadraticCurveTo(256, 200, 192, 242);
      c.moveTo(324, 258); c.quadraticCurveTo(280, 238, 238, 270);
    }, 2.4);

    drawClosed(ctx, (c) => {
      c.moveTo(418, 250);
      c.bezierCurveTo(458, 190, 520, 180, 550, 218);
      c.quadraticCurveTo(526, 234, 524, 262);
      c.quadraticCurveTo(494, 258, 478, 286);
      c.closePath();
    });

    // Curved scaly tail sweeping left with cute heart tip!
    drawClosed(ctx, (c) => {
      c.moveTo(318, 374);
      c.bezierCurveTo(224, 396, 154, 366, 146, 316);
      c.bezierCurveTo(176, 314, 194, 346, 234, 348);
      c.quadraticCurveTo(276, 350, 326, 336);
      c.closePath();
    });
    drawHeart(ctx, 148, 298, 24, -0.5, 2.8);

    // Cute tiny puff of flame floating from mouth!
    drawClosed(ctx, (c) => {
      c.moveTo(548, 216);
      c.bezierCurveTo(582, 184, 628, 194, 636, 224);
      c.bezierCurveTo(604, 244, 576, 250, 548, 216);
      c.closePath();
    }, 2.8);
    drawClosed(ctx, (c) => {
      c.moveTo(558, 216);
      c.bezierCurveTo(576, 200, 602, 206, 606, 220);
      c.bezierCurveTo(588, 230, 572, 232, 558, 216);
      c.closePath();
    }, 2.4);

    // Chubby smiling baby dragon body
    drawClosed(ctx, (c) => {
      c.moveTo(334, 424);
      c.bezierCurveTo(298, 408, 304, 326, 348, 266);
      c.lineTo(446, 266);
      c.bezierCurveTo(492, 326, 496, 408, 456, 424);
      c.closePath();
    });

    // Segmented soft tummy scales
    drawClosed(ctx, (c) => {
      ellipsePath(c, 400, 348, 52, 66, 0);
    }, 2.8);
    drawOpen(ctx, (c) => {
      c.moveTo(354, 316); c.quadraticCurveTo(400, 326, 446, 316);
      c.moveTo(348, 346); c.quadraticCurveTo(400, 356, 452, 346);
      c.moveTo(356, 376); c.quadraticCurveTo(400, 386, 444, 376);
    }, 2.4);

    // Little rounded dragon feet with claws
    drawClosed(ctx, (c) => { ellipsePath(c, 336, 426, 34, 20, -0.1); });
    drawClosed(ctx, (c) => { ellipsePath(c, 464, 426, 34, 20, 0.1); });
    [336, 464].forEach((fx) => {
      drawOpen(ctx, (c) => {
        c.arc(fx - 12, 442, 6, Math.PI, 0, false);
        c.arc(fx, 444, 6, Math.PI, 0, false);
        c.arc(fx + 12, 442, 6, Math.PI, 0, false);
      }, 2.2);
    });

    // Cute horns behind top of head
    drawClosed(ctx, (c) => { polyPath(c, [[384, 152], [362, 102], [408, 146]]); }, 2.8);
    drawClosed(ctx, (c) => { polyPath(c, [[430, 150], [434, 98], [456, 150]]); }, 2.8);

    // Happy rounded dragon head & snout
    drawClosed(ctx, (c) => {
      c.moveTo(358, 224);
      c.bezierCurveTo(350, 152, 426, 126, 476, 168);
      c.bezierCurveTo(524, 174, 540, 206, 526, 232);
      c.bezierCurveTo(506, 260, 448, 264, 408, 260);
      c.bezierCurveTo(372, 256, 360, 244, 358, 224);
      c.closePath();
    });

    drawCuteEye(ctx, 428, 192, 10.5, 1, 0);
    drawClosed(ctx, (c) => { ellipsePath(c, 412, 214, 10, 6, 0); }, 2.0);
    drawInkFill(ctx, (c) => c.arc(504, 196, 3.6, 0, Math.PI * 2));
    drawOpen(ctx, (c) => {
      c.moveTo(454, 226);
      c.quadraticCurveTo(494, 240, 522, 220);
    }, 2.8);

    // Sparkly faceted gems on foreground hill!
    [[212, 466, 20], [584, 462, 22], [656, 476, 16]].forEach(([gx, gy, gs]) => {
      drawClosed(ctx, (c) => {
        polyPath(c, [[gx - gs * 0.6, gy - gs * 0.5], [gx + gs * 0.6, gy - gs * 0.5], [gx + gs, gy], [gx, gy + gs * 0.9], [gx - gs, gy]]);
      }, 2.6);
      drawOpen(ctx, (c) => {
        c.moveTo(gx - gs, gy); c.lineTo(gx + gs, gy);
        c.moveTo(gx - gs * 0.4, gy - gs * 0.5); c.lineTo(gx, gy); c.lineTo(gx + gs * 0.4, gy - gs * 0.5);
      }, 2.0);
    });
  }

  function sceneButterfly(ctx) {
    drawSun(ctx, 106, 86, 32, 10, true);
    drawCloud(ctx, 682, 92, 48);
    drawCloud(ctx, 294, 80, 38);
    drawHeart(ctx, 196, 174, 15, -0.2);
    drawHeart(ctx, 616, 196, 14, 0.25);
    drawFourPointStar(ctx, 528, 84, 11);

    // Meadow hills below
    drawHill(ctx, 412, 378, 250, 418, 520, 404);
    drawFlowerStem(ctx, 134, 404, 116, 32, 6);
    drawCuteEye(ctx, 126, 400, 3.0);
    drawCuteEye(ctx, 142, 400, 3.0);
    drawOpen(ctx, (c) => c.arc(134, 406, 6, 0.15 * Math.PI, 0.85 * Math.PI), 2.0);

    drawFlowerStem(ctx, 666, 396, 124, 34, 6);
    drawCuteEye(ctx, 658, 392, 3.0);
    drawCuteEye(ctx, 674, 392, 3.0);
    drawOpen(ctx, (c) => c.arc(666, 398, 6, 0.15 * Math.PI, 0.85 * Math.PI), 2.0);

    drawFlower(ctx, 258, 466, 15, 5);
    drawFlower(ctx, 548, 468, 15, 5);

    // Symmetrical Ornate Butterfly centered boldly!
    const bx = 400;
    const by = 248;

    // Curled antennae with ball tips
    drawOpen(ctx, (c) => {
      c.moveTo(bx - 12, by - 90);
      c.bezierCurveTo(bx - 36, by - 144, bx - 72, by - 152, bx - 78, by - 130);
      c.moveTo(bx + 12, by - 90);
      c.bezierCurveTo(bx + 36, by - 144, bx + 72, by - 152, bx + 78, by - 130);
    }, 3.2);
    drawClosed(ctx, (c) => c.arc(bx - 78, by - 126, 9, 0, Math.PI * 2), 2.8);
    drawClosed(ctx, (c) => c.arc(bx + 78, by - 126, 9, 0, Math.PI * 2), 2.8);

    // Lower scalloped wings (left & right)
    [-1, 1].forEach((side) => {
      drawClosed(ctx, (c) => {
        c.moveTo(bx + side * 16, by + 10);
        c.bezierCurveTo(bx + side * 136, by + 10, bx + side * 170, by + 98, bx + side * 116, by + 150);
        c.quadraticCurveTo(bx + side * 90, by + 178, bx + side * 58, by + 156);
        c.quadraticCurveTo(bx + side * 26, by + 172, bx + side * 16, by + 114);
        c.closePath();
      });
      drawClosed(ctx, (c) => c.arc(bx + side * 84, by + 94, 24, 0, Math.PI * 2), 2.6);
      drawClosed(ctx, (c) => c.arc(bx + side * 66, by + 134, 11, 0, Math.PI * 2), 2.4);
    });

    // Upper teardrop wings (left & right)
    [-1, 1].forEach((side) => {
      drawClosed(ctx, (c) => {
        c.moveTo(bx + side * 16, by - 46);
        c.bezierCurveTo(bx + side * 110, by - 156, bx + side * 238, by - 126, bx + side * 212, by - 26);
        c.bezierCurveTo(bx + side * 194, by + 32, bx + side * 92, by + 34, bx + side * 16, by + 14);
        c.closePath();
      });
      // Decorative wing teardrop & circle spots
      drawClosed(ctx, (c) => {
        ellipsePath(c, bx + side * 138, by - 58, 42, 26, -side * 0.45);
      }, 2.6);
      drawClosed(ctx, (c) => c.arc(bx + side * 82, by - 20, 18, 0, Math.PI * 2), 2.6);
      drawClosed(ctx, (c) => c.arc(bx + side * 168, by - 6, 12, 0, Math.PI * 2), 2.4);
    });

    // Segmented cute butterfly body
    drawClosed(ctx, (c) => { ellipsePath(c, bx, by + 40, 22, 92, 0); });
    drawOpen(ctx, (c) => {
      c.moveTo(bx - 18, by - 10); c.lineTo(bx + 18, by - 10);
      c.moveTo(bx - 21, by + 24); c.lineTo(bx + 21, by + 24);
      c.moveTo(bx - 20, by + 58); c.lineTo(bx + 20, by + 58);
      c.moveTo(bx - 14, by + 92); c.lineTo(bx + 14, by + 92);
    }, 2.6);

    // Cute smiling head
    drawClosed(ctx, (c) => c.arc(bx, by - 66, 30, 0, Math.PI * 2));
    drawCuteEye(ctx, bx - 10, by - 70, 5.2);
    drawCuteEye(ctx, bx + 10, by - 70, 5.2);
    drawOpen(ctx, (c) => c.arc(bx, by - 60, 10, 0.18 * Math.PI, 0.82 * Math.PI), 2.5);
  }

  function sceneCupcake(ctx) {
    // Festive hanging pennant bunting arcs at top corners
    [[0, 0, 220, 62], [580, 62, 800, 0]].forEach(([x0, y0, x1, y1]) => {
      drawOpen(ctx, (c) => {
        c.moveTo(x0, y0);
        c.quadraticCurveTo((x0 + x1) * 0.5, 92, x1, y1);
      }, 2.6);
    });
    [[38, 22, 74, 34, 48, 72], [86, 38, 126, 48, 102, 86], [140, 50, 180, 58, 158, 96], [620, 58, 660, 50, 642, 96], [674, 48, 714, 38, 698, 86], [726, 34, 762, 22, 752, 72]].forEach((t) => {
      drawClosed(ctx, (c) => { polyPath(c, [[t[0], t[1]], [t[2], t[3]], [t[4], t[5]]]); }, 2.4);
    });

    // Floating balloons with curly strings (left & right)
    [[118, 212], [180, 168], [624, 174], [686, 222]].forEach(([bx, by], i) => {
      drawOpen(ctx, (c) => {
        c.moveTo(bx, by + 48);
        c.bezierCurveTo(bx - 16, by + 98, bx + 18, by + 132, bx + (i < 2 ? 12 : -12), by + 182);
      }, 2.4);
      drawClosed(ctx, (c) => {
        ellipsePath(c, bx, by, 38, 46, i % 2 === 0 ? -0.1 : 0.1);
      });
      drawClosed(ctx, (c) => { polyPath(c, [[bx - 7, by + 50], [bx + 7, by + 50], [bx, by + 42]]); }, 2.4);
      drawOpen(ctx, (c) => c.arc(bx, by, 26, Math.PI * 1.15, Math.PI * 1.48), 2.4);
    });

    // Confetti stars & hearts
    drawStar(ctx, 272, 122, 13);
    drawStar(ctx, 540, 126, 13);
    drawFourPointStar(ctx, 232, 348, 12);
    drawFourPointStar(ctx, 574, 338, 12);
    drawHeart(ctx, 136, 424, 15, -0.2);
    drawHeart(ctx, 666, 426, 15, 0.2);

    // Table line
    drawOpen(ctx, (c) => { c.moveTo(-4, 466); c.lineTo(ART_W + 4, 466); }, 3.0);

    // Scalloped cake plate
    drawClosed(ctx, (c) => { ellipsePath(c, 400, 456, 182, 30, 0); });
    drawClosed(ctx, (c) => { ellipsePath(c, 400, 450, 144, 18, 0); }, 2.6);

    // Cupcake wrapper (scalloped top + vertical ridge stripes)
    drawClosed(ctx, (c) => {
      c.moveTo(278, 300);
      c.lineTo(312, 444);
      c.quadraticCurveTo(400, 462, 488, 444);
      c.lineTo(522, 300);
      c.closePath();
    });
    drawOpen(ctx, (c) => {
      [322, 360, 400, 440, 478].forEach((tx, idx) => {
        const bx = 336 + idx * 32;
        c.moveTo(tx, 306); c.lineTo(bx, 450);
      });
    }, 2.6);

    // Stacked swirled frosting tiers (bottom -> middle -> top with drawClosed!)
    // Tier 1 (widest)
    drawClosed(ctx, (c) => {
      c.moveTo(256, 302);
      c.bezierCurveTo(256, 250, 314, 240, 400, 240);
      c.bezierCurveTo(486, 240, 544, 250, 544, 302);
      c.quadraticCurveTo(516, 330, 484, 308);
      c.quadraticCurveTo(456, 334, 428, 312);
      c.quadraticCurveTo(400, 336, 372, 312);
      c.quadraticCurveTo(344, 334, 316, 308);
      c.quadraticCurveTo(284, 330, 256, 302);
      c.closePath();
    });

    // Tier 2 (middle)
    drawClosed(ctx, (c) => {
      c.moveTo(292, 248);
      c.bezierCurveTo(292, 198, 336, 188, 400, 188);
      c.bezierCurveTo(464, 188, 508, 198, 508, 248);
      c.quadraticCurveTo(468, 276, 428, 256);
      c.quadraticCurveTo(400, 278, 372, 256);
      c.quadraticCurveTo(332, 276, 292, 248);
      c.closePath();
    });

    // Tier 3 (top swirl cap)
    drawClosed(ctx, (c) => {
      c.moveTo(332, 198);
      c.bezierCurveTo(332, 146, 364, 126, 400, 134);
      c.bezierCurveTo(436, 126, 468, 146, 468, 198);
      c.quadraticCurveTo(400, 224, 332, 198);
      c.closePath();
    });

    // Birthday candle rising from center
    drawClosed(ctx, (c) => { rrPath(c, 386, 68, 28, 72, 6); });
    drawOpen(ctx, (c) => {
      c.moveTo(386, 86); c.lineTo(414, 76);
      c.moveTo(386, 108); c.lineTo(414, 98);
      c.moveTo(386, 130); c.lineTo(414, 120);
    }, 2.4);
    drawOpen(ctx, (c) => { c.moveTo(400, 68); c.lineTo(400, 56); }, 2.6);
    // Double-layer flame
    drawClosed(ctx, (c) => {
      c.moveTo(400, 16);
      c.bezierCurveTo(420, 40, 418, 60, 400, 60);
      c.bezierCurveTo(382, 60, 380, 40, 400, 16);
      c.closePath();
    }, 2.6);

    // Shiny cherry tucked beside candle!
    drawOpen(ctx, (c) => {
      c.moveTo(448, 146);
      c.quadraticCurveTo(466, 110, 496, 106);
    }, 2.8);
    drawClosed(ctx, (c) => c.arc(446, 160, 22, 0, Math.PI * 2), 3.0);
    drawOpen(ctx, (c) => c.arc(446, 160, 13, Math.PI * 1.15, Math.PI * 1.55), 2.4);

    // Cute rounded rainbow sprinkles
    [[310, 286, 0.3], [356, 276, -0.4], [442, 282, 0.5], [492, 284, -0.3], [336, 228, -0.3], [462, 224, 0.4], [364, 174, 0.4]].forEach(([sx, sy, rot]) => {
      drawClosed(ctx, (c) => {
        c.save();
        c.translate(sx, sy);
        c.rotate(rot);
        rrPath(c, -10, -4, 20, 8, 4);
        c.restore();
      }, 2.0);
    });
  }

  function sceneTreehouse(ctx) {
    drawSun(ctx, 108, 84, 32, 10, true);
    drawCloud(ctx, 688, 88, 48);
    drawCloud(ctx, 250, 74, 38);
    drawBird(ctx, 616, 148, 16);
    drawBird(ctx, 650, 132, 12);

    // Rolling grassy hills
    drawHill(ctx, 392, 356, 220, 396, 520, 382);
    drawHill(ctx, 434, 412, 280, 436, 560, 424);

    // Wide sturdy tree trunk + roots + right branch limb
    drawClosed(ctx, (c) => {
      // Root left
      c.moveTo(260, 444);
      c.quadraticCurveTo(324, 420, 326, 336);
      c.lineTo(326, 220);
      c.lineTo(444, 220);
      // Right branch sweeping out for swing
      c.quadraticCurveTo(446, 252, 514, 250);
      c.lineTo(662, 232);
      c.lineTo(666, 258);
      c.quadraticCurveTo(568, 276, 464, 284);
      // Trunk down to root right
      c.quadraticCurveTo(450, 414, 516, 444);
      c.quadraticCurveTo(392, 460, 260, 444);
      c.closePath();
    });
    // Bark texture lines
    drawOpen(ctx, (c) => {
      c.moveTo(352, 326); c.quadraticCurveTo(348, 376, 338, 418);
      c.moveTo(432, 342); c.quadraticCurveTo(436, 386, 444, 422);
    }, 2.4);

    // Rope swing hanging from right branch!
    drawOpen(ctx, (c) => {
      c.moveTo(576, 268); c.lineTo(576, 396);
      c.moveTo(626, 264); c.lineTo(626, 396);
    }, 3.0);
    drawClosed(ctx, (c) => { rrPath(c, 564, 394, 74, 16, 5); }, 3.0);

    // Unified scalloped leafy canopy (NO overlapping internal circles!)
    drawClosed(ctx, (c) => {
      c.moveTo(216, 236);
      c.bezierCurveTo(156, 236, 138, 166, 198, 148);
      c.bezierCurveTo(192, 84, 276, 56, 324, 96);
      c.bezierCurveTo(356, 36, 448, 36, 480, 96);
      c.bezierCurveTo(532, 58, 608, 90, 598, 152);
      c.bezierCurveTo(662, 168, 646, 236, 578, 236);
      c.quadraticCurveTo(498, 262, 400, 248);
      c.quadraticCurveTo(302, 262, 216, 236);
      c.closePath();
    });

    // Chimney + smoke puff
    drawClosed(ctx, (c) => c.arc(480, 62, 12, 0, Math.PI * 2), 2.4);
    drawClosed(ctx, (c) => c.arc(498, 44, 15, 0, Math.PI * 2), 2.4);
    drawClosed(ctx, (c) => { rrPath(c, 456, 86, 28, 52, 2); }, 3.0);

    // Cozy wooden treehouse cabin perched cleanly in front of canopy!
    drawClosed(ctx, (c) => { rrPath(c, 304, 148, 192, 126, 4); });
    // Cabin wood siding lines
    drawOpen(ctx, (c) => {
      c.moveTo(304, 180); c.lineTo(496, 180);
      c.moveTo(304, 212); c.lineTo(496, 212);
      c.moveTo(304, 244); c.lineTo(496, 244);
    }, 2.0);
    // Pitched roof overhanging cleanly
    drawClosed(ctx, (c) => {
      polyPath(c, [[276, 154], [400, 74], [524, 154]]);
    });
    // Round porthole window
    drawClosed(ctx, (c) => c.arc(356, 198, 26, 0, Math.PI * 2));
    drawClosed(ctx, (c) => c.arc(356, 198, 18, 0, Math.PI * 2), 2.6);
    drawOpen(ctx, (c) => {
      c.moveTo(338, 198); c.lineTo(374, 198);
      c.moveTo(356, 180); c.lineTo(356, 216);
    }, 2.4);
    // Arched wooden door + doorknob
    drawClosed(ctx, (c) => {
      c.moveTo(418, 274);
      c.lineTo(418, 212);
      c.arc(444, 212, 26, Math.PI, 0, false);
      c.lineTo(470, 274);
      c.closePath();
    });
    drawClosed(ctx, (c) => c.arc(458, 244, 4.2, 0, Math.PI * 2), 2.2);

    // Wooden balcony rail + deck floor
    drawClosed(ctx, (c) => { rrPath(c, 286, 268, 228, 18, 5); });
    for (let rx = 294; rx <= 506; rx += 26) {
      drawClosed(ctx, (c) => { rrPath(c, rx, 244, 8, 24, 2); }, 2.2);
    }
    drawClosed(ctx, (c) => { rrPath(c, 288, 238, 224, 10, 4); }, 2.4);

    // Rope ladder descending cleanly over trunk!
    drawClosed(ctx, (c) => { rrPath(c, 372, 286, 8, 160, 3); }, 2.6);
    drawClosed(ctx, (c) => { rrPath(c, 420, 286, 8, 160, 3); }, 2.6);
    for (let ly = 308; ly <= 426; ly += 28) {
      drawClosed(ctx, (c) => { rrPath(c, 370, ly, 60, 10, 4); }, 2.4);
    }

    // Flowers & bushes on hills
    drawBush(ctx, 134, 434, 0.85);
    drawFlowerStem(ctx, 198, 444, 46, 13, 5);
    drawFlowerStem(ctx, 254, 466, 30, 10, 5);
    drawFlowerStem(ctx, 686, 446, 42, 13, 6);
    drawFlowerStem(ctx, 738, 468, 28, 10, 5);
  }

  const SCENE_DRAWERS = {
    castle: sceneCastle,
    unicorn: sceneUnicorn,
    princess: scenePrincess,
    mermaid: sceneMermaid,
    dino: sceneDino,
    trex: sceneTrex,
    puppy: scenePuppy,
    kitten: sceneKitten,
    space: sceneSpace,
    racecar: sceneRacecar,
    dragon: sceneDragon,
    butterfly: sceneButterfly,
    cupcake: sceneCupcake,
    treehouse: sceneTreehouse
  };

  function drawLineArtScene(ctx, sceneId) {
    ctx.clearRect(0, 0, ART_W, ART_H);
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = DEFAULT_LW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const fn = SCENE_DRAWERS[sceneId] || sceneCastle;
    fn(ctx);

    // Outer storybook border seals edges cleanly so Paint Bucket never leaks outside!
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, ART_W - 4, ART_H - 4);
    ctx.restore();
  }

  function drawMiniStar(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.34;
      if (i === 0) ctx.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
      else ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function hexToRgb(hex) {
    const clean = String(hex || '#ef4444').replace('#', '');
    const num = parseInt(clean.length === 3
      ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
      : clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  window.Games.castleStudio = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = (storage && storage.getSection ? storage.getSection('castleStudio') : null) || { artworks: 0 };

      const state = {
        sceneId: SCENES[0].id,
        tool: 'bucket', // DEFAULT: Tap-to-Fill Paint Bucket!
        color: SWATCHES[0].color,
        brushSize: BRUSH_SIZES[1].size,
        sticker: STICKERS[0],
        artworks: saved.artworks || 0,
        hue: 0,
        drawing: false,
        lastX: 0,
        lastY: 0,
        chimeCooldown: 0,
        undoStack: [],
        drawerOpen: null, // null | 'stickers' | 'scenes'
        width: 800,
        height: 520,
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        dpr: 1,
        rafId: 0,
        lastTs: 0,
        destroyed: false,
        particles: [],
        toastTimer: 0,
        lineMask: new Uint8Array(ART_W * ART_H)
      };

      // Fixed 800x520 virtual artboard canvases keep line art & paint pixel-perfect on every resize!
      const paintCanvas = document.createElement('canvas');
      paintCanvas.width = ART_W;
      paintCanvas.height = ART_H;
      const paintCtx = paintCanvas.getContext('2d');

      const lineCanvas = document.createElement('canvas');
      lineCanvas.width = ART_W;
      lineCanvas.height = ART_H;
      const lineCtx = lineCanvas.getContext('2d');

      // Reusable typed arrays for zero-GC fast scanline flood-fill
      const fillVisited = new Uint8Array(ART_W * ART_H);
      const fillStackX = new Int32Array(ART_W * ART_H);
      const fillStackY = new Int32Array(ART_W * ART_H);

      function rebuildScene(sceneId) {
        drawLineArtScene(lineCtx, sceneId);
        const img = lineCtx.getImageData(0, 0, ART_W, ART_H).data;
        const mask = state.lineMask;
        for (let i = 0, p = 0; i < img.length; i += 4, p += 1) {
          mask[p] = img[i + 3] > 64 ? 1 : 0;
        }
      }

      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage';
      stage.style.cssText = 'display:flex;flex-direction:column;background:#1e1b4b;';

      const canvasWrap = document.createElement('div');
      canvasWrap.style.cssText = 'position:relative;flex:1;min-height:0;width:100%;overflow:hidden;background:#e2e8f0;';
      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.style.cursor = 'pointer';
      canvas.setAttribute('aria-label', 'Sticker Studio coloring canvas');
      canvasWrap.appendChild(canvas);

      const hud = document.createElement('div');
      hud.className = 'game-hud';
      hud.innerHTML = `
        <div class="hud-pills">
          <div class="hud-pill hud-gold">🎨 <span data-role="artworks">${state.artworks}</span></div>
          <button type="button" class="hud-action-btn" data-role="scenes-btn" style="background:rgba(49,46,129,0.92);">🏰 Crystal Castle ▾</button>
        </div>
        <div style="display:flex;gap:6px;pointer-events:auto;">
          <button type="button" class="hud-action-btn" data-role="undo-btn" title="Undo">↩ Undo</button>
          <button type="button" class="hud-action-btn" data-role="clear-btn" title="Clear">🧹 Clear</button>
          <button type="button" class="hud-action-btn" data-role="save-btn" style="background:linear-gradient(135deg,#22c55e,#15803d);border-color:#bbf7d0;">💾 Save!</button>
        </div>
      `;
      canvasWrap.appendChild(hud);

      // Scrollable popover panel for 14 scenes or 24 stickers
      const popover = document.createElement('div');
      popover.className = 'hidden';
      popover.style.cssText = 'position:absolute;left:12px;right:12px;bottom:10px;max-width:740px;max-height:65%;overflow-y:auto;-webkit-overflow-scrolling:touch;margin:0 auto;padding:12px;border-radius:20px;background:rgba(15,23,42,0.95);border:2.5px solid #fef08a;box-shadow:0 12px 28px rgba(0,0,0,0.45);z-index:7;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;';
      canvasWrap.appendChild(popover);

      const toast = document.createElement('div');
      toast.className = 'game-toast hidden';
      toast.textContent = '✨ Saved Masterpiece!';
      canvasWrap.appendChild(toast);

      stage.appendChild(canvasWrap);

      const toolbar = document.createElement('div');
      toolbar.className = 'studio-toolbar';
      toolbar.style.justifyContent = 'center';
      stage.appendChild(toolbar);

      container.appendChild(stage);

      const ctx = canvas.getContext('2d');
      const artworksEl = hud.querySelector('[data-role="artworks"]');
      const scenesBtn = hud.querySelector('[data-role="scenes-btn"]');
      const undoBtn = hud.querySelector('[data-role="undo-btn"]');
      const clearBtn = hud.querySelector('[data-role="clear-btn"]');
      const saveBtn = hud.querySelector('[data-role="save-btn"]');

      function currentScene() {
        return SCENES.find((s) => s.id === state.sceneId) || SCENES[0];
      }

      function toArtCoords(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        const sx = clientX - rect.left;
        const sy = clientY - rect.top;
        return {
          x: (sx - state.offsetX) / state.scale,
          y: (sy - state.offsetY) / state.scale,
          sx,
          sy
        };
      }

      function toScreenCoords(ax, ay) {
        return {
          x: state.offsetX + ax * state.scale,
          y: state.offsetY + ay * state.scale
        };
      }

      function updateCursor() {
        canvas.style.cursor = state.tool === 'bucket' || state.tool === 'sticker' ? 'pointer' : 'crosshair';
      }

      function renderPopover() {
        if (!state.drawerOpen) {
          popover.classList.add('hidden');
          return;
        }
        popover.classList.remove('hidden');
        if (state.drawerOpen === 'stickers') {
          popover.innerHTML = STICKERS.map((em) =>
            `<button type="button" class="swatch-btn${state.tool === 'sticker' && state.sticker === em ? ' active' : ''}" data-sticker="${em}" style="width:46px;height:46px;min-width:46px;font-size:1.6rem;border-radius:14px;">${em}</button>`
          ).join('');
          popover.querySelectorAll('[data-sticker]').forEach((btn) => {
            btn.addEventListener('click', () => {
              audio.unlock();
              audio.playClick();
              state.tool = 'sticker';
              state.sticker = btn.dataset.sticker;
              state.drawerOpen = null;
              updateCursor();
              renderPopover();
              renderToolbar();
            });
          });
        } else if (state.drawerOpen === 'scenes') {
          popover.innerHTML = SCENES.map((sc) =>
            `<button type="button" class="mode-pill${sc.id === state.sceneId ? ' active' : ''}" data-scene="${sc.id}">${sc.emoji} ${sc.name}</button>`
          ).join('');
          popover.querySelectorAll('[data-scene]').forEach((btn) => {
            btn.addEventListener('click', () => {
              audio.unlock();
              audio.playClick();
              state.sceneId = btn.dataset.scene;
              const s = currentScene();
              scenesBtn.textContent = `${s.emoji} ${s.name} ▾`;
              rebuildScene(state.sceneId);
              state.drawerOpen = null;
              renderPopover();
            });
          });
        }
      }

      function renderToolbar() {
        const swatchHtml = SWATCHES.map((sw) => {
          const active = (state.tool === 'bucket' || state.tool === 'brush') && state.color === sw.color;
          return `<button type="button" class="swatch-btn${active ? ' active' : ''}" data-color="${sw.color}" aria-label="${sw.name}" title="${sw.name}" style="background:${sw.color};"></button>`;
        }).join('');

        const sizesHtml = BRUSH_SIZES.map((b) => {
          const active = state.brushSize === b.size;
          return `<button type="button" class="swatch-btn${active ? ' active' : ''}" data-size="${b.size}" aria-label="Brush size ${b.label}" title="Size ${b.label}"><span style="width:${b.dot}px;height:${b.dot}px;border-radius:50%;background:#ffffff;display:block;"></span></button>`;
        }).join('');

        toolbar.innerHTML = `
          <button type="button" class="swatch-btn${state.tool === 'bucket' ? ' active' : ''}" data-tool="bucket" title="Paint Bucket (Tap to Fill)" aria-label="Paint Bucket">🪣</button>
          <button type="button" class="swatch-btn${state.tool === 'brush' ? ' active' : ''}" data-tool="brush" title="Brush" aria-label="Brush">🖌️</button>
          <button type="button" class="swatch-btn${state.tool === 'rainbow' ? ' active' : ''}" data-tool="rainbow" title="Rainbow Brush" aria-label="Rainbow Brush" style="background:conic-gradient(#ef4444,#facc15,#22c55e,#3b82f6,#a855f7,#ec4899,#ef4444);">🌈</button>
          <button type="button" class="swatch-btn${state.tool === 'sparkle' ? ' active' : ''}" data-tool="sparkle" title="Sparkle Brush" aria-label="Sparkle Brush">✨</button>
          <button type="button" class="swatch-btn${state.tool === 'eraser' ? ' active' : ''}" data-tool="eraser" title="Eraser" aria-label="Eraser">🧽</button>
          <span style="width:2px;height:26px;background:rgba(255,255,255,0.2);margin:0 2px;"></span>
          ${swatchHtml}
          <span style="width:2px;height:26px;background:rgba(255,255,255,0.2);margin:0 2px;"></span>
          ${sizesHtml}
          <span style="width:2px;height:26px;background:rgba(255,255,255,0.2);margin:0 2px;"></span>
          <button type="button" class="mode-pill${state.tool === 'sticker' || state.drawerOpen === 'stickers' ? ' active' : ''}" data-role="stickers-btn" style="min-height:38px;padding:5px 12px;font-size:0.88rem;">${state.tool === 'sticker' ? state.sticker : '🦄'} Stickers</button>
        `;

        toolbar.querySelectorAll('[data-color]').forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            audio.playClick();
            state.color = btn.dataset.color;
            // Stay on Paint Bucket if filling; otherwise switch to Brush for immediate painting
            if (state.tool !== 'bucket') state.tool = 'brush';
            state.drawerOpen = null;
            updateCursor();
            renderPopover();
            renderToolbar();
          });
        });
        toolbar.querySelectorAll('[data-tool]').forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            audio.playClick();
            state.tool = btn.dataset.tool;
            state.drawerOpen = null;
            updateCursor();
            renderPopover();
            renderToolbar();
          });
        });
        toolbar.querySelectorAll('[data-size]').forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            audio.playClick();
            state.brushSize = Number(btn.dataset.size);
            if (state.tool === 'sticker' || state.tool === 'bucket') state.tool = 'brush';
            updateCursor();
            renderToolbar();
          });
        });
        toolbar.querySelector('[data-role="stickers-btn"]').addEventListener('click', () => {
          audio.unlock();
          audio.playClick();
          state.drawerOpen = state.drawerOpen === 'stickers' ? null : 'stickers';
          renderPopover();
          renderToolbar();
        });
      }

      function pushUndoSnapshot() {
        const snap = document.createElement('canvas');
        snap.width = ART_W;
        snap.height = ART_H;
        snap.getContext('2d').drawImage(paintCanvas, 0, 0);
        state.undoStack.push(snap);
        if (state.undoStack.length > MAX_UNDO) {
          state.undoStack.shift();
        }
      }

      function performUndo() {
        if (state.undoStack.length === 0) {
          audio.playClick();
          return;
        }
        const snap = state.undoStack.pop();
        paintCtx.clearRect(0, 0, ART_W, ART_H);
        paintCtx.drawImage(snap, 0, 0, ART_W, ART_H);
        audio.playClick();
      }

      function resize() {
        const rect = canvasWrap.getBoundingClientRect();
        const nw = Math.max(300, Math.floor(rect.width));
        const nh = Math.max(220, Math.floor(rect.height));

        state.width = nw;
        state.height = nh;
        state.dpr = Math.min(window.devicePixelRatio || 1, 2);
        state.scale = Math.min(nw / ART_W, nh / ART_H);
        state.offsetX = (nw - ART_W * state.scale) * 0.5;
        state.offsetY = (nh - ART_H * state.scale) * 0.5;

        canvas.width = Math.floor(nw * state.dpr);
        canvas.height = Math.floor(nh * state.dpr);
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      }

      function spawnConfetti() {
        const palette = ['#f43f5e', '#facc15', '#4ade80', '#38bdf8', '#c084fc', '#fb923c'];
        for (let i = 0; i < 42; i += 1) {
          if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
          state.particles.push({
            kind: 'confetti',
            x: state.width * 0.5 + (Math.random() - 0.5) * 200,
            y: state.height * 0.28 + (Math.random() - 0.5) * 40,
            vx: (Math.random() - 0.5) * 420,
            vy: -120 - Math.random() * 240,
            r: 5 + Math.random() * 5,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 10,
            color: palette[i % palette.length],
            life: 0,
            maxLife: 1.4 + Math.random() * 0.6
          });
        }
      }

      function spawnSparkleFx(sx, sy, color) {
        if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
        state.particles.push({
          kind: 'star',
          x: sx + (Math.random() - 0.5) * 18,
          y: sy + (Math.random() - 0.5) * 18,
          vx: (Math.random() - 0.5) * 32,
          vy: -20 - Math.random() * 28,
          r: 6 + Math.random() * 6,
          color: color || '#fde047',
          life: 0,
          maxLife: 0.52
        });
      }

      function spawnFillBurst(ax, ay, color) {
        const p = toScreenCoords(ax, ay);
        for (let i = 0; i < 6; i += 1) {
          if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
          const a = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
          const spd = 42 + Math.random() * 48;
          state.particles.push({
            kind: 'star',
            x: p.x,
            y: p.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            r: 5 + Math.random() * 4,
            color,
            life: 0,
            maxLife: 0.42
          });
        }
      }

      // Fast iterative scanline flood-fill on 800x520 artboard using lineMask as solid ink barriers
      // Bleeds 1px strictly into ink barrier neighbors so fills meet dark ink outlines with ZERO white halo!
      function floodFill(ax, ay, hexColor) {
        let sx = Math.floor(ax);
        let sy = Math.floor(ay);
        if (sx < 0 || sx >= ART_W || sy < 0 || sy >= ART_H) return;

        const mask = state.lineMask;

        // If finger lands right on a dark ink stroke, nudge to nearest non-ink neighbor within 4px
        if (mask[sy * ART_W + sx]) {
          let found = false;
          for (let rad = 1; rad <= 4 && !found; rad += 1) {
            for (let dy = -rad; dy <= rad && !found; dy += 1) {
              const ny = sy + dy;
              if (ny < 0 || ny >= ART_H) continue;
              for (let dx = -rad; dx <= rad; dx += 1) {
                const nx = sx + dx;
                if (nx < 0 || nx >= ART_W) continue;
                if (!mask[ny * ART_W + nx]) {
                  sx = nx;
                  sy = ny;
                  found = true;
                  break;
                }
              }
            }
          }
          if (!found) return;
        }

        const paintImg = paintCtx.getImageData(0, 0, ART_W, ART_H);
        const data = paintImg.data;
        const startPos = sy * ART_W + sx;
        const startIdx = startPos * 4;
        const tr = data[startIdx];
        const tg = data[startIdx + 1];
        const tb = data[startIdx + 2];
        const ta = data[startIdx + 3];

        const [fr, fg, fb] = hexToRgb(hexColor);
        const fa = 255;

        // Skip redundant fill if already painted the same color
        if (ta > 235 && Math.abs(tr - fr) <= 6 && Math.abs(tg - fg) <= 6 && Math.abs(tb - fb) <= 6) {
          return;
        }

        pushUndoSnapshot();

        const targetEmpty = ta < 28;
        const tol = 32;

        function matches(p) {
          if (mask[p] || fillVisited[p]) return false;
          const idx = p * 4;
          const pa = data[idx + 3];
          if (targetEmpty) return pa < 28;
          if (pa < 28) return false;
          return Math.abs(data[idx] - tr) <= tol &&
            Math.abs(data[idx + 1] - tg) <= tol &&
            Math.abs(data[idx + 2] - tb) <= tol;
        }

        fillVisited.fill(0);
        let sp = 0;
        fillStackX[sp] = sx;
        fillStackY[sp] = sy;
        sp += 1;

        while (sp > 0) {
          sp -= 1;
          const cx = fillStackX[sp];
          const cy = fillStackY[sp];
          let p = cy * ART_W + cx;
          if (!matches(p)) continue;

          // Scan left to span boundary
          let lx = cx;
          while (lx > 0 && matches(p - 1)) {
            lx -= 1;
            p -= 1;
          }

          // Scan right, painting pixels and queueing spans above/below
          let spanUp = false;
          let spanDown = false;
          let rx = lx;
          while (rx < ART_W && matches(p)) {
            fillVisited[p] = 1;
            const idx = p * 4;
            data[idx] = fr;
            data[idx + 1] = fg;
            data[idx + 2] = fb;
            data[idx + 3] = fa;

            if (cy > 0) {
              const up = p - ART_W;
              if (matches(up)) {
                if (!spanUp) {
                  fillStackX[sp] = rx;
                  fillStackY[sp] = cy - 1;
                  sp += 1;
                  spanUp = true;
                }
              } else {
                spanUp = false;
              }
            }
            if (cy < ART_H - 1) {
              const dn = p + ART_W;
              if (matches(dn)) {
                if (!spanDown) {
                  fillStackX[sp] = rx;
                  fillStackY[sp] = cy + 1;
                  sp += 1;
                  spanDown = true;
                }
              } else {
                spanDown = false;
              }
            }

            rx += 1;
            p += 1;
          }
        }

        // 1px bleed pass strictly into barrier (ink outline) neighbors to eliminate white halos!
        for (let y = 1; y < ART_H - 1; y += 1) {
          const row = y * ART_W;
          for (let x = 1; x < ART_W - 1; x += 1) {
            const p = row + x;
            if (!fillVisited[p]) continue;
            // 8-connected bleed into ink pixels only (never leaks across a barrier)
            for (let dy = -1; dy <= 1; dy += 1) {
              const nrow = (y + dy) * ART_W;
              for (let dx = -1; dx <= 1; dx += 1) {
                if (dx === 0 && dy === 0) continue;
                const np = nrow + x + dx;
                if (mask[np]) {
                  const nidx = np * 4;
                  data[nidx] = fr;
                  data[nidx + 1] = fg;
                  data[nidx + 2] = fb;
                  data[nidx + 3] = 255;
                }
              }
            }
          }
        }

        paintCtx.putImageData(paintImg, 0, 0);
        audio.playBubble();
        spawnFillBurst(sx, sy, hexColor);
      }

      function drawStroke(x0, y0, x1, y1) {
        paintCtx.save();
        paintCtx.lineCap = 'round';
        paintCtx.lineJoin = 'round';
        paintCtx.lineWidth = state.brushSize;

        if (state.tool === 'eraser') {
          paintCtx.globalCompositeOperation = 'destination-out';
          paintCtx.strokeStyle = 'rgba(0,0,0,1)';
          paintCtx.beginPath();
          paintCtx.moveTo(x0, y0);
          paintCtx.lineTo(x1, y1);
          paintCtx.stroke();
        } else if (state.tool === 'rainbow') {
          state.hue = (state.hue + 6) % 360;
          paintCtx.strokeStyle = `hsl(${state.hue}, 92%, 58%)`;
          paintCtx.beginPath();
          paintCtx.moveTo(x0, y0);
          paintCtx.lineTo(x1, y1);
          paintCtx.stroke();
        } else if (state.tool === 'sparkle') {
          state.hue = (state.hue + 14) % 360;
          const col = `hsl(${state.hue}, 95%, 68%)`;
          paintCtx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
          paintCtx.lineWidth = state.brushSize * 1.15;
          paintCtx.beginPath();
          paintCtx.moveTo(x0, y0);
          paintCtx.lineTo(x1, y1);
          paintCtx.stroke();
          drawMiniStar(paintCtx, x1, y1, state.brushSize * 0.55 + 4, col);
          if (Math.random() < 0.65) {
            const sp = toScreenCoords(x1, y1);
            spawnSparkleFx(sp.x, sp.y, col);
          }
          if (state.chimeCooldown <= 0) {
            audio.playNote(72 + Math.floor(Math.random() * 12), 'marimba', 0.14);
            state.chimeCooldown = 0.16;
          }
        } else {
          paintCtx.strokeStyle = state.color;
          paintCtx.beginPath();
          paintCtx.moveTo(x0, y0);
          paintCtx.lineTo(x1, y1);
          paintCtx.stroke();
        }
        paintCtx.restore();
      }

      function stampSticker(ax, ay) {
        const size = state.brushSize === 10 ? 48 : state.brushSize === 22 ? 68 : 92;
        paintCtx.save();
        paintCtx.font = `${size}px system-ui, sans-serif`;
        paintCtx.textAlign = 'center';
        paintCtx.textBaseline = 'middle';
        paintCtx.fillText(state.sticker, ax, ay);
        paintCtx.restore();
        audio.playBubble();
        const sp = toScreenCoords(ax, ay);
        spawnSparkleFx(sp.x - 16, sp.y - 16, '#fde047');
        spawnSparkleFx(sp.x + 16, sp.y + 12, '#f472b6');
      }

      function onPointerDown(e) {
        e.preventDefault();
        audio.unlock();
        if (state.drawerOpen) {
          state.drawerOpen = null;
          renderPopover();
          renderToolbar();
        }
        const pt = toArtCoords(e.clientX, e.clientY);
        if (pt.x < 0 || pt.x >= ART_W || pt.y < 0 || pt.y >= ART_H) return;

        if (state.tool === 'bucket') {
          floodFill(pt.x, pt.y, state.color);
          return;
        }

        pushUndoSnapshot();

        if (state.tool === 'sticker') {
          stampSticker(pt.x, pt.y);
          return;
        }

        state.drawing = true;
        state.lastX = pt.x;
        state.lastY = pt.y;
        drawStroke(pt.x, pt.y, pt.x + 0.1, pt.y + 0.1);
      }

      function onPointerMove(e) {
        if (!state.drawing) return;
        e.preventDefault();
        const pt = toArtCoords(e.clientX, e.clientY);
        drawStroke(state.lastX, state.lastY, pt.x, pt.y);
        state.lastX = pt.x;
        state.lastY = pt.y;
      }

      function onPointerUp() {
        state.drawing = false;
      }

      scenesBtn.addEventListener('click', () => {
        audio.unlock();
        audio.playClick();
        state.drawerOpen = state.drawerOpen === 'scenes' ? null : 'scenes';
        renderPopover();
        renderToolbar();
      });

      undoBtn.addEventListener('click', () => {
        audio.unlock();
        performUndo();
      });

      clearBtn.addEventListener('click', () => {
        audio.unlock();
        pushUndoSnapshot();
        paintCtx.clearRect(0, 0, ART_W, ART_H);
        audio.playSwoop();
      });

      saveBtn.addEventListener('click', () => {
        audio.unlock();
        state.artworks += 1;
        if (storage && storage.updateSection) {
          storage.updateSection('castleStudio', { artworks: state.artworks });
        }
        if (onStatsChange) onStatsChange();
        artworksEl.textContent = String(state.artworks);
        audio.playWin();
        spawnConfetti();
        toast.textContent = `✨ Saved Masterpiece #${state.artworks}!`;
        toast.classList.remove('hidden');
        state.toastTimer = 2.6;
      });

      canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
      canvas.addEventListener('pointermove', onPointerMove, { passive: false });
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('resize', resize);

      function update(dt) {
        state.chimeCooldown = Math.max(0, state.chimeCooldown - dt);
        if (state.toastTimer > 0) {
          state.toastTimer -= dt;
          if (state.toastTimer <= 0) {
            toast.classList.add('hidden');
          }
        }
        for (let i = state.particles.length - 1; i >= 0; i -= 1) {
          const p = state.particles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            state.particles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.kind === 'confetti') {
            p.vy += 420 * dt;
            p.rot += p.vrot * dt;
          }
        }
      }

      function render() {
        const w = state.width;
        const h = state.height;
        const ox = state.offsetX;
        const oy = state.offsetY;
        const dw = ART_W * state.scale;
        const dh = ART_H * state.scale;

        // Soft studio desk mat background around artboard
        ctx.fillStyle = '#dbe4f0';
        ctx.fillRect(0, 0, w, h);

        // Subtle paper drop shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
        ctx.fillRect(ox + 4, oy + 6, dw, dh);

        // Layer 1: Warm cream coloring paper clipped to 800x520 artboard
        ctx.fillStyle = '#fffdf7';
        ctx.fillRect(ox, oy, dw, dh);

        ctx.save();
        ctx.beginPath();
        ctx.rect(ox, oy, dw, dh);
        ctx.clip();

        // Layer 2: User fills, brush strokes & stickers
        ctx.drawImage(paintCanvas, ox, oy, dw, dh);

        // Layer 3: Crisp masked line art composited ON TOP so fills stay neatly framed!
        ctx.drawImage(lineCanvas, ox, oy, dw, dh);
        ctx.restore();

        // Layer 4: Ephemeral sparkles & confetti
        for (let i = 0; i < state.particles.length; i += 1) {
          const p = state.particles[i];
          const a = 1 - p.life / p.maxLife;
          ctx.save();
          ctx.globalAlpha = a;
          if (p.kind === 'confetti') {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
          } else {
            drawMiniStar(ctx, p.x, p.y, p.r * a + 2, p.color);
          }
          ctx.restore();
        }
      }

      function loop(ts) {
        if (state.destroyed) return;
        const dt = state.lastTs ? Math.min(0.05, Math.max(0.001, (ts - state.lastTs) / 1000)) : 0.016;
        state.lastTs = ts;
        update(dt);
        render();
        state.rafId = window.requestAnimationFrame(loop);
      }

      rebuildScene(state.sceneId);
      resize();
      updateCursor();
      renderToolbar();
      state.rafId = window.requestAnimationFrame(loop);

      return {
        destroy() {
          state.destroyed = true;
          if (state.rafId) window.cancelAnimationFrame(state.rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('pointercancel', onPointerUp);
          window.removeEventListener('resize', resize);
          container.innerHTML = '';
        }
      };
    }
  };
})();
