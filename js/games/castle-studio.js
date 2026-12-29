(function () {
  'use strict';

  window.Games = window.Games || {};

  const MAX_PARTICLES = 60;
  const MAX_UNDO = 10;

  const SWATCHES = [
    { id: 'red', color: '#ef4444', name: 'Red' },
    { id: 'orange', color: '#f97316', name: 'Orange' },
    { id: 'yellow', color: '#facc15', name: 'Yellow' },
    { id: 'green', color: '#22c55e', name: 'Green' },
    { id: 'cyan', color: '#06b6d4', name: 'Cyan' },
    { id: 'blue', color: '#3b82f6', name: 'Blue' },
    { id: 'purple', color: '#a855f7', name: 'Purple' },
    { id: 'pink', color: '#ec4899', name: 'Pink' },
    { id: 'brown', color: '#92400e', name: 'Brown' },
    { id: 'navy', color: '#1e293b', name: 'Navy' }
  ];

  const BRUSH_SIZES = [
    { id: 'sm', size: 10, dot: 10, label: 'S' },
    { id: 'md', size: 22, dot: 16, label: 'M' },
    { id: 'lg', size: 38, dot: 22, label: 'L' }
  ];

  const STICKERS = [
    '🦄', '👸', '🏰', '🦕', '🚀', '🐶',
    '🐱', '🌈', '⭐', '❤️', '🦋', '👑',
    '🧁', '🐸', '🦆', '🪐', '🚗', '🌸'
  ];

  const SCENES = [
    { id: 'castle', name: 'Crystal Castle', emoji: '🏰' },
    { id: 'unicorn', name: 'Unicorn Meadow', emoji: '🦄' },
    { id: 'ocean', name: 'Ocean Reef', emoji: '🐠' },
    { id: 'space', name: 'Space Station', emoji: '🚀' },
    { id: 'dino', name: 'Dino Valley', emoji: '🦕' },
    { id: 'treehouse', name: 'Treehouse', emoji: '🌳' }
  ];

  function drawLineArtScene(ctx, sceneId, w, h) {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = Math.max(2.6, Math.min(4.2, w * 0.0046));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const cx = w * 0.5;

    function cloud(x, y, s) {
      ctx.beginPath();
      ctx.arc(x - s * 0.5, y, s * 0.36, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(x, y - s * 0.25, s * 0.44, Math.PI, Math.PI * 2);
      ctx.arc(x + s * 0.5, y, s * 0.36, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.stroke();
    }

    function flower(x, y, r) {
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, y, r * 0.48, 0, Math.PI * 2);
      ctx.stroke();
    }

    function star(x, y, r) {
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const a = -Math.PI * 0.5 + (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? r : r * 0.45;
        if (i === 0) ctx.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
        else ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.stroke();
    }

    if (sceneId === 'castle') {
      // Rainbow arc behind castle
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.arc(cx, h * 0.78, Math.min(w, h) * (0.62 - i * 0.05), Math.PI, 0);
        ctx.stroke();
      }
      // Rolling hills
      ctx.beginPath();
      ctx.moveTo(0, h * 0.78);
      ctx.quadraticCurveTo(w * 0.25, h * 0.65, cx, h * 0.75);
      ctx.quadraticCurveTo(w * 0.78, h * 0.62, w, h * 0.78);
      ctx.stroke();
      // Main keep
      const kw = Math.min(w * 0.26, 210);
      const kh = h * 0.34;
      const ky = h * 0.78 - kh;
      ctx.strokeRect(cx - kw * 0.5, ky, kw, kh);
      // Battlements
      for (let i = 0; i < 5; i += 1) {
        const bx = cx - kw * 0.5 + i * (kw / 5);
        ctx.strokeRect(bx, ky - 16, kw / 7, 16);
      }
      // Side towers
      [-1, 1].forEach((side) => {
        const tw = kw * 0.36;
        const th = kh * 1.24;
        const tx = side < 0 ? cx - kw * 0.5 - tw : cx + kw * 0.5;
        const ty = h * 0.78 - th;
        ctx.strokeRect(tx, ty, tw, th);
        // Spire roof
        ctx.beginPath();
        ctx.moveTo(tx - 8, ty);
        ctx.lineTo(tx + tw * 0.5, ty - h * 0.14);
        ctx.lineTo(tx + tw + 8, ty);
        ctx.closePath();
        ctx.stroke();
        // Flag
        ctx.beginPath();
        ctx.moveTo(tx + tw * 0.5, ty - h * 0.14);
        ctx.lineTo(tx + tw * 0.5, ty - h * 0.21);
        ctx.lineTo(tx + tw * 0.5 + 26, ty - h * 0.19);
        ctx.lineTo(tx + tw * 0.5, ty - h * 0.17);
        ctx.stroke();
        // Window
        ctx.beginPath();
        ctx.roundRect(tx + tw * 0.28, ty + th * 0.2, tw * 0.44, th * 0.18, 12);
        ctx.stroke();
      });
      // Center tall spire
      ctx.beginPath();
      ctx.moveTo(cx - kw * 0.22, ky);
      ctx.lineTo(cx, ky - h * 0.22);
      ctx.lineTo(cx + kw * 0.22, ky);
      ctx.closePath();
      ctx.stroke();
      // Arched castle gate
      ctx.beginPath();
      ctx.moveTo(cx - kw * 0.18, h * 0.78);
      ctx.lineTo(cx - kw * 0.18, h * 0.65);
      ctx.arc(cx, h * 0.65, kw * 0.18, Math.PI, 0);
      ctx.lineTo(cx + kw * 0.18, h * 0.78);
      ctx.stroke();
      // Clouds & flowers
      cloud(w * 0.16, h * 0.2, 46);
      cloud(w * 0.84, h * 0.22, 48);
      flower(w * 0.14, h * 0.86, 13);
      flower(w * 0.26, h * 0.89, 10);
      flower(w * 0.76, h * 0.87, 12);
      flower(w * 0.88, h * 0.84, 14);
      star(w * 0.34, h * 0.16, 12);
      star(w * 0.66, h * 0.14, 14);
    } else if (sceneId === 'unicorn') {
      // Sun with rays
      const sx = w * 0.84;
      const sy = h * 0.18;
      ctx.beginPath();
      ctx.arc(sx, sy, 34, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(a) * 42, sy + Math.sin(a) * 42);
        ctx.lineTo(sx + Math.cos(a) * 58, sy + Math.sin(a) * 58);
        ctx.stroke();
      }
      // Meadow hills
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      ctx.quadraticCurveTo(w * 0.32, h * 0.56, w * 0.62, h * 0.72);
      ctx.quadraticCurveTo(w * 0.82, h * 0.62, w, h * 0.7);
      ctx.stroke();
      // Rainbow
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.arc(w * 0.28, h * 0.72, Math.min(w, h) * (0.45 - i * 0.045), Math.PI, Math.PI * 1.85);
        ctx.stroke();
      }
      // Cute large unicorn in center
      const ux = cx;
      const uy = h * 0.6;
      const s = Math.min(w, h) / 480;
      ctx.save();
      ctx.translate(ux, uy);
      ctx.scale(s, s);
      // Body
      ctx.beginPath();
      ctx.ellipse(-10, 12, 82, 50, -0.04, 0, Math.PI * 2);
      ctx.stroke();
      // Legs
      [-55, -24, 24, 52].forEach((lx) => {
        ctx.beginPath();
        ctx.roundRect(lx, 46, 22, 68, 10);
        ctx.stroke();
      });
      // Neck & head
      ctx.beginPath();
      ctx.ellipse(68, -48, 42, 30, -0.25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(46, -24);
      ctx.lineTo(30, 8);
      ctx.moveTo(86, -22);
      ctx.lineTo(66, 24);
      ctx.stroke();
      // Horn
      ctx.beginPath();
      ctx.moveTo(74, -74);
      ctx.lineTo(106, -138);
      ctx.lineTo(94, -68);
      ctx.closePath();
      ctx.stroke();
      // Flowing mane curls
      ctx.beginPath();
      ctx.arc(38, -68, 22, Math.PI * 0.4, Math.PI * 1.7);
      ctx.arc(16, -42, 22, Math.PI * 0.6, Math.PI * 1.8);
      ctx.arc(6, -14, 18, Math.PI * 0.5, Math.PI * 1.6);
      ctx.stroke();
      // Tail
      ctx.beginPath();
      ctx.moveTo(-90, 6);
      ctx.bezierCurveTo(-148, -22, -162, 58, -116, 78);
      ctx.bezierCurveTo(-98, 48, -124, 22, -90, 26);
      ctx.stroke();
      // Eye & smile
      ctx.beginPath();
      ctx.arc(76, -52, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(92, -38, 10, 0.2, 1.3);
      ctx.stroke();
      ctx.restore();
      // Flowers & clouds
      cloud(w * 0.16, h * 0.18, 44);
      flower(w * 0.16, h * 0.84, 16);
      flower(w * 0.34, h * 0.88, 12);
      flower(w * 0.72, h * 0.84, 15);
      flower(w * 0.88, h * 0.82, 13);
      star(w * 0.48, h * 0.16, 13);
    } else if (sceneId === 'ocean') {
      // Wavy surface
      ctx.beginPath();
      for (let x = 0; x <= w; x += 28) {
        const y = h * 0.14 + Math.sin(x * 0.04) * 10;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      // Sandy sea floor
      ctx.beginPath();
      ctx.moveTo(0, h * 0.84);
      ctx.quadraticCurveTo(w * 0.3, h * 0.76, w * 0.62, h * 0.86);
      ctx.quadraticCurveTo(w * 0.85, h * 0.9, w, h * 0.8);
      ctx.stroke();
      // Big smiling fish
      ctx.save();
      ctx.translate(cx - w * 0.08, h * 0.44);
      ctx.beginPath();
      ctx.ellipse(0, 0, 88, 52, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Tail
      ctx.beginPath();
      ctx.moveTo(-84, 0);
      ctx.lineTo(-136, -42);
      ctx.lineTo(-122, 0);
      ctx.lineTo(-136, 42);
      ctx.closePath();
      ctx.stroke();
      // Fin & stripes & eye
      ctx.beginPath();
      ctx.moveTo(-10, -48);
      ctx.quadraticCurveTo(22, -88, 36, -46);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(46, -12, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(62, 12, 12, 0.2, 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-10, 0, 44, -0.7, 0.7);
      ctx.stroke();
      ctx.restore();
      // Little fish
      ctx.save();
      ctx.translate(w * 0.78, h * 0.34);
      ctx.beginPath();
      ctx.ellipse(0, 0, 42, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(40, 0);
      ctx.lineTo(68, -22);
      ctx.lineTo(68, 22);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-20, -6, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      // Kelp & coral & starfish
      [w * 0.12, w * 0.2, w * 0.88].forEach((kx, idx) => {
        ctx.beginPath();
        ctx.moveTo(kx, h * 0.84);
        ctx.bezierCurveTo(kx - 28, h * 0.68, kx + 28, h * 0.56, kx - 6, h * (0.42 + idx * 0.04));
        ctx.stroke();
      });
      star(w * 0.62, h * 0.88, 24);
      // Bubbles
      [[0.52, 0.26, 12], [0.58, 0.32, 9], [0.28, 0.28, 14], [0.7, 0.52, 11], [0.46, 0.68, 10]].forEach(([bx, by, br]) => {
        ctx.beginPath();
        ctx.arc(w * bx, h * by, br, 0, Math.PI * 2);
        ctx.stroke();
      });
    } else if (sceneId === 'space') {
      // Friendly Rocket in center
      ctx.save();
      ctx.translate(cx, h * 0.5);
      ctx.rotate(-0.22);
      ctx.beginPath();
      ctx.ellipse(0, 0, 48, 112, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Nose stripe
      ctx.beginPath();
      ctx.moveTo(-36, -64);
      ctx.quadraticCurveTo(0, -48, 36, -64);
      ctx.stroke();
      // Round porthole windows
      ctx.beginPath();
      ctx.arc(0, -24, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 26, 14, 0, Math.PI * 2);
      ctx.stroke();
      // Fins
      ctx.beginPath();
      ctx.moveTo(-40, 56);
      ctx.lineTo(-82, 108);
      ctx.lineTo(-26, 98);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(40, 56);
      ctx.lineTo(82, 108);
      ctx.lineTo(26, 98);
      ctx.stroke();
      // Flames
      ctx.beginPath();
      ctx.moveTo(-22, 110);
      ctx.lineTo(0, 168);
      ctx.lineTo(22, 110);
      ctx.stroke();
      ctx.restore();
      // Ringed planet
      ctx.save();
      ctx.translate(w * 0.8, h * 0.28);
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 4, 88, 22, -0.25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      // Crescent moon
      ctx.save();
      ctx.translate(w * 0.18, h * 0.24);
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0.4, Math.PI * 1.65);
      ctx.quadraticCurveTo(-18, 0, Math.cos(0.4) * 46, Math.sin(0.4) * 46);
      ctx.stroke();
      ctx.restore();
      // Planet 2 with craters
      ctx.beginPath();
      ctx.arc(w * 0.2, h * 0.78, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w * 0.18, h * 0.74, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w * 0.23, h * 0.82, 8, 0, Math.PI * 2);
      ctx.stroke();
      // Stars
      [[0.36, 0.16, 14], [0.64, 0.14, 11], [0.82, 0.74, 16], [0.66, 0.84, 10], [0.1, 0.52, 12]].forEach(([sx, sy, sr]) => {
        star(w * sx, h * sy, sr);
      });
    } else if (sceneId === 'dino') {
      // Ground & hills
      ctx.beginPath();
      ctx.moveTo(0, h * 0.8);
      ctx.quadraticCurveTo(w * 0.3, h * 0.72, w * 0.55, h * 0.8);
      ctx.quadraticCurveTo(w * 0.8, h * 0.7, w, h * 0.82);
      ctx.stroke();
      // Volcano in background
      ctx.beginPath();
      ctx.moveTo(w * 0.62, h * 0.78);
      ctx.lineTo(w * 0.74, h * 0.34);
      ctx.lineTo(w * 0.84, h * 0.34);
      ctx.lineTo(w * 0.96, h * 0.78);
      ctx.stroke();
      cloud(w * 0.79, h * 0.2, 42);
      // Cute long-neck dino
      ctx.save();
      ctx.translate(w * 0.34, h * 0.64);
      // Body
      ctx.beginPath();
      ctx.ellipse(0, 12, 76, 52, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Long neck & head
      ctx.beginPath();
      ctx.moveTo(42, -26);
      ctx.bezierCurveTo(64, -84, 62, -138, 108, -142);
      ctx.bezierCurveTo(148, -146, 152, -96, 108, -98);
      ctx.bezierCurveTo(84, -98, 92, -40, 72, 12);
      ctx.stroke();
      // Eye & smile
      ctx.beginPath();
      ctx.arc(114, -124, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(124, -110, 10, 0.2, 1.3);
      ctx.stroke();
      // Tail
      ctx.beginPath();
      ctx.moveTo(-74, 16);
      ctx.quadraticCurveTo(-150, 18, -172, 58);
      ctx.quadraticCurveTo(-112, 62, -62, 42);
      ctx.stroke();
      // Legs
      [-40, -10, 22, 48].forEach((lx) => {
        ctx.strokeRect(lx, 52, 22, 50);
      });
      // Back spots
      [[-20, -14, 12], [10, -8, 10], [-42, 4, 8]].forEach(([bx, by, br]) => {
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.restore();
      // Big hatching egg
      ctx.beginPath();
      ctx.ellipse(w * 0.68, h * 0.78, 30, 38, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.68 - 28, h * 0.78);
      ctx.lineTo(w * 0.68 - 10, h * 0.74);
      ctx.lineTo(w * 0.68 + 8, h * 0.8);
      ctx.lineTo(w * 0.68 + 28, h * 0.75);
      ctx.stroke();
      // Sun
      ctx.beginPath();
      ctx.arc(w * 0.14, h * 0.18, 30, 0, Math.PI * 2);
      ctx.stroke();
      cloud(w * 0.42, h * 0.16, 40);
    } else if (sceneId === 'treehouse') {
      // Ground
      ctx.beginPath();
      ctx.moveTo(0, h * 0.84);
      ctx.quadraticCurveTo(cx, h * 0.76, w, h * 0.84);
      ctx.stroke();
      // Giant tree trunk
      ctx.beginPath();
      ctx.moveTo(cx - 54, h * 0.82);
      ctx.quadraticCurveTo(cx - 42, h * 0.58, cx - 50, h * 0.42);
      ctx.moveTo(cx + 54, h * 0.82);
      ctx.quadraticCurveTo(cx + 42, h * 0.58, cx + 50, h * 0.42);
      ctx.stroke();
      // Fluffy leafy canopy
      cloud(cx, h * 0.24, Math.min(w * 0.24, 150));
      cloud(cx - w * 0.14, h * 0.34, Math.min(w * 0.14, 92));
      cloud(cx + w * 0.14, h * 0.34, Math.min(w * 0.14, 92));
      // Cozy wooden house perched in branches
      const hw = 132;
      const hh = 96;
      const hx = cx - hw * 0.5;
      const hy = h * 0.52 - hh;
      ctx.strokeRect(hx, hy, hw, hh);
      // Roof
      ctx.beginPath();
      ctx.moveTo(hx - 18, hy);
      ctx.lineTo(cx, hy - 56);
      ctx.lineTo(hx + hw + 18, hy);
      ctx.closePath();
      ctx.stroke();
      // Round window
      ctx.beginPath();
      ctx.arc(cx, hy + 42, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 22, hy + 42);
      ctx.lineTo(cx + 22, hy + 42);
      ctx.moveTo(cx, hy + 20);
      ctx.lineTo(cx, hy + 64);
      ctx.stroke();
      // Rope ladder
      ctx.beginPath();
      ctx.moveTo(cx - 18, hy + hh);
      ctx.lineTo(cx - 18, h * 0.82);
      ctx.moveTo(cx + 18, hy + hh);
      ctx.lineTo(cx + 18, h * 0.82);
      ctx.stroke();
      for (let ry = hy + hh + 20; ry < h * 0.82; ry += 22) {
        ctx.beginPath();
        ctx.moveTo(cx - 18, ry);
        ctx.lineTo(cx + 18, ry);
        ctx.stroke();
      }
      // Swing on right branch
      ctx.beginPath();
      ctx.moveTo(cx + 112, h * 0.44);
      ctx.lineTo(cx + 112, h * 0.7);
      ctx.moveTo(cx + 150, h * 0.44);
      ctx.lineTo(cx + 150, h * 0.7);
      ctx.stroke();
      ctx.strokeRect(cx + 104, h * 0.7, 54, 12);
      // Flowers & clouds
      flower(w * 0.16, h * 0.88, 13);
      flower(w * 0.28, h * 0.9, 10);
      flower(w * 0.8, h * 0.88, 14);
      cloud(w * 0.15, h * 0.18, 38);
      cloud(w * 0.85, h * 0.2, 40);
    }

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

  window.Games.castleStudio = {
    mount(container, { storage, audio, onStatsChange }) {
      const saved = storage.getSection('castleStudio') || { artworks: 0 };

      const state = {
        sceneId: SCENES[0].id,
        tool: 'brush', // 'brush' | 'rainbow' | 'sparkle' | 'eraser' | 'sticker'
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
        height: 440,
        dpr: 1,
        rafId: 0,
        lastTs: 0,
        destroyed: false,
        particles: [],
        toastTimer: 0
      };

      // Offscreen layers: paintCanvas (user paint & stickers), lineCanvas (crisp line art on top)
      const paintCanvas = document.createElement('canvas');
      const paintCtx = paintCanvas.getContext('2d');
      const lineCanvas = document.createElement('canvas');
      const lineCtx = lineCanvas.getContext('2d');

      container.innerHTML = '';
      const stage = document.createElement('div');
      stage.className = 'game-stage';
      stage.style.cssText = 'display:flex;flex-direction:column;background:#1e1b4b;';

      // Canvas wrap takes all remaining vertical space
      const canvasWrap = document.createElement('div');
      canvasWrap.style.cssText = 'position:relative;flex:1;min-height:0;width:100%;overflow:hidden;background:#fffdf7;';
      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      canvas.style.cursor = 'crosshair';
      canvas.setAttribute('aria-label', 'Sticker Studio drawing canvas');
      canvasWrap.appendChild(canvas);

      // Compact top HUD overlaid on paper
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

      // Popover panel for stickers or scenes
      const popover = document.createElement('div');
      popover.className = 'hidden';
      popover.style.cssText = 'position:absolute;left:12px;right:12px;bottom:10px;max-width:680px;margin:0 auto;padding:10px 12px;border-radius:20px;background:rgba(15,23,42,0.94);border:2.5px solid #fef08a;box-shadow:0 12px 28px rgba(0,0,0,0.42);z-index:7;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;';
      canvasWrap.appendChild(popover);

      // Toast banner
      const toast = document.createElement('div');
      toast.className = 'game-toast hidden';
      toast.textContent = '✨ Saved Masterpiece!';
      canvasWrap.appendChild(toast);

      stage.appendChild(canvasWrap);

      // Clean bottom .studio-toolbar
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

      function renderPopover() {
        if (!state.drawerOpen) {
          popover.classList.add('hidden');
          return;
        }
        popover.classList.remove('hidden');
        if (state.drawerOpen === 'stickers') {
          popover.innerHTML = STICKERS.map((em) =>
            `<button type="button" class="swatch-btn${state.tool === 'sticker' && state.sticker === em ? ' active' : ''}" data-sticker="${em}" style="width:44px;height:44px;min-width:44px;font-size:1.55rem;border-radius:14px;">${em}</button>`
          ).join('');
          popover.querySelectorAll('[data-sticker]').forEach((btn) => {
            btn.addEventListener('click', () => {
              audio.unlock();
              audio.playClick();
              state.tool = 'sticker';
              state.sticker = btn.dataset.sticker;
              state.drawerOpen = null;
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
              drawLineArtScene(lineCtx, state.sceneId, state.width, state.height);
              state.drawerOpen = null;
              renderPopover();
            });
          });
        }
      }

      function renderToolbar() {
        const swatchHtml = SWATCHES.map((sw) => {
          const active = state.tool === 'brush' && state.color === sw.color;
          return `<button type="button" class="swatch-btn${active ? ' active' : ''}" data-color="${sw.color}" aria-label="${sw.name}" style="background:${sw.color};"></button>`;
        }).join('');

        const sizesHtml = BRUSH_SIZES.map((b) => {
          const active = state.brushSize === b.size;
          return `<button type="button" class="swatch-btn${active ? ' active' : ''}" data-size="${b.size}" aria-label="Brush size ${b.label}" title="${b.label}"><span style="width:${b.dot}px;height:${b.dot}px;border-radius:50%;background:#ffffff;display:block;"></span></button>`;
        }).join('');

        toolbar.innerHTML = `
          ${swatchHtml}
          <span style="width:2px;height:26px;background:rgba(255,255,255,0.2);margin:0 2px;"></span>
          <button type="button" class="swatch-btn${state.tool === 'rainbow' ? ' active' : ''}" data-tool="rainbow" title="Rainbow Brush" style="background:conic-gradient(#ef4444,#facc15,#22c55e,#3b82f6,#a855f7,#ec4899,#ef4444);">🌈</button>
          <button type="button" class="swatch-btn${state.tool === 'sparkle' ? ' active' : ''}" data-tool="sparkle" title="Sparkle Brush">✨</button>
          <button type="button" class="swatch-btn${state.tool === 'eraser' ? ' active' : ''}" data-tool="eraser" title="Eraser">🧽</button>
          <span style="width:2px;height:26px;background:rgba(255,255,255,0.2);margin:0 2px;"></span>
          ${sizesHtml}
          <span style="width:2px;height:26px;background:rgba(255,255,255,0.2);margin:0 2px;"></span>
          <button type="button" class="mode-pill${state.tool === 'sticker' || state.drawerOpen === 'stickers' ? ' active' : ''}" data-role="stickers-btn" style="min-height:38px;padding:5px 12px;font-size:0.88rem;">${state.tool === 'sticker' ? state.sticker : '🦄'} Stickers</button>
        `;

        toolbar.querySelectorAll('[data-color]').forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            audio.playClick();
            state.tool = 'brush';
            state.color = btn.dataset.color;
            state.drawerOpen = null;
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
            renderPopover();
            renderToolbar();
          });
        });
        toolbar.querySelectorAll('[data-size]').forEach((btn) => {
          btn.addEventListener('click', () => {
            audio.unlock();
            audio.playClick();
            state.brushSize = Number(btn.dataset.size);
            if (state.tool === 'sticker') state.tool = 'brush';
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
        if (paintCanvas.width <= 0 || paintCanvas.height <= 0) return;
        const snap = document.createElement('canvas');
        snap.width = paintCanvas.width;
        snap.height = paintCanvas.height;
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
        paintCtx.clearRect(0, 0, state.width, state.height);
        paintCtx.drawImage(snap, 0, 0, state.width, state.height);
        audio.playClick();
      }

      function resize() {
        const rect = canvasWrap.getBoundingClientRect();
        const nw = Math.max(300, Math.floor(rect.width));
        const nh = Math.max(220, Math.floor(rect.height));

        // Preserve existing artwork on resize
        let temp = null;
        if (paintCanvas.width > 0 && paintCanvas.height > 0) {
          temp = document.createElement('canvas');
          temp.width = paintCanvas.width;
          temp.height = paintCanvas.height;
          temp.getContext('2d').drawImage(paintCanvas, 0, 0);
        }

        state.width = nw;
        state.height = nh;
        state.dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.floor(nw * state.dpr);
        canvas.height = Math.floor(nh * state.dpr);
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

        paintCanvas.width = nw;
        paintCanvas.height = nh;
        if (temp) {
          paintCtx.drawImage(temp, 0, 0, nw, nh);
        }

        lineCanvas.width = nw;
        lineCanvas.height = nh;
        drawLineArtScene(lineCtx, state.sceneId, nw, nh);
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

      function spawnSparkleFx(x, y, color) {
        if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
        state.particles.push({
          kind: 'star',
          x: x + (Math.random() - 0.5) * 18,
          y: y + (Math.random() - 0.5) * 18,
          vx: (Math.random() - 0.5) * 32,
          vy: -20 - Math.random() * 28,
          r: 6 + Math.random() * 6,
          color: color || '#fde047',
          life: 0,
          maxLife: 0.52
        });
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
          if (Math.random() < 0.65) spawnSparkleFx(x1, y1, col);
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

      function stampSticker(x, y) {
        const size = state.brushSize === 10 ? 48 : state.brushSize === 22 ? 68 : 92;
        paintCtx.save();
        paintCtx.font = `${size}px system-ui, sans-serif`;
        paintCtx.textAlign = 'center';
        paintCtx.textBaseline = 'middle';
        paintCtx.fillText(state.sticker, x, y);
        paintCtx.restore();
        audio.playBubble();
        spawnSparkleFx(x - 16, y - 16, '#fde047');
        spawnSparkleFx(x + 16, y + 12, '#f472b6');
      }

      function onPointerDown(e) {
        e.preventDefault();
        audio.unlock();
        if (state.drawerOpen) {
          state.drawerOpen = null;
          renderPopover();
          renderToolbar();
        }
        const rect = canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;

        pushUndoSnapshot();

        if (state.tool === 'sticker') {
          stampSticker(px, py);
          return;
        }

        state.drawing = true;
        state.lastX = px;
        state.lastY = py;
        drawStroke(px, py, px + 0.1, py + 0.1);
      }

      function onPointerMove(e) {
        if (!state.drawing) return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        drawStroke(state.lastX, state.lastY, px, py);
        state.lastX = px;
        state.lastY = py;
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
        paintCtx.clearRect(0, 0, state.width, state.height);
        audio.playSwoop();
      });

      saveBtn.addEventListener('click', () => {
        audio.unlock();
        state.artworks += 1;
        storage.updateSection('castleStudio', { artworks: state.artworks });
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

        // Layer 1: Warm cozy cream coloring paper
        ctx.fillStyle = '#fffdf7';
        ctx.fillRect(0, 0, w, h);

        // Soft storybook frame border
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, w - 10, h - 10);

        // Layer 2: User drawing & stickers offscreen layer
        ctx.drawImage(paintCanvas, 0, 0, w, h);

        // Layer 3: Crisp line art composited cleanly ON TOP so colors stay framed!
        ctx.drawImage(lineCanvas, 0, 0, w, h);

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

      resize();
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
