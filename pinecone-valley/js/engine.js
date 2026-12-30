(function () {
  'use strict';

  const D = window.PVData;
  const Z = window.PVZones;
  const TILE = D.TILE;
  const MAX_PARTICLES = 60;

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

  window.PVEngine = {
    create(canvas, getSlot, callbacks) {
      const ctx = canvas.getContext('2d');
      const zones = Z.makeZones();
      const particles = [];
      const popups = [];

      const st = {
        width: 800,
        height: 500,
        dpr: 1,
        time: 0,
        camX: 16 * TILE,
        camY: 12 * TILE,
        stepAccum: 0,
        buildMode: false,
        buildTool: 'wood_floor',
        buildCursorGx: Math.floor((D.YARD_RECT.x1 + D.YARD_RECT.x2) / 2),
        buildCursorGy: Math.floor((D.YARD_RECT.y1 + D.YARD_RECT.y2) / 2),
        buildCursorDir: '',
        buildCursorTimer: 0,
        buildCursorActive: false,
        paused: false,
        rafId: 0,
        lastTs: 0,
        destroyed: false,
        keys: {},
        joy: { active: false, pointerId: null, originX: 0, originY: 0, curX: 0, curY: 0, dx: 0, dy: 0, moved: false },
        walkTarget: null,
        walkStuckTimer: 0,
        bounceCooldown: 0,
        portalCooldown: 0,
        idleSparkleAccum: 0
      };

      function safeCb(name, arg) {
        if (callbacks && typeof callbacks[name] === 'function') callbacks[name](arg);
      }

      function markGuide(slot, key) {
        if (!slot) return;
        if (!slot.guideDone) slot.guideDone = {};
        slot.guideDone[key] = true;
      }

      function warpHome() {
        const slot = getSlot();
        if (!slot) return;
        slot.zone = 'cabin';
        player.x = 16 * TILE + 24;
        player.y = 12 * TILE + 24;
        player.hidden = false;
        player.jumpZ = 0;
        player.jumpVz = 0;
        player.snatchAlertTimer = 0;
        slot.px = player.x;
        slot.py = player.y;
        st.camX = player.x;
        st.camY = player.y;
        st.portalCooldown = 0.6;
        st.joy.active = false;
        st.joy.dx = 0;
        st.joy.dy = 0;
        st.joy.moved = false;
        st.walkTarget = null;
        st.walkStuckTimer = 0;
        if (zones.campground && zones.campground.ranger) {
          zones.campground.ranger.alert = 'patrol';
          zones.campground.ranger.alertTimer = 0;
        }
        spawnParticles(player.x, player.y, 12, ['#fde047', '#86efac', '#ffffff'], 35, 105, -20);
        addPopup(player.x, player.y - 42, '🏡 Cabin Clearing!', '#fef08a');
        safeCb('onSave');
        safeCb('onZoneChange', zones.cabin);
        safeCb('onToast', 'Warped home to Cabin Clearing! 🏡');
      }

      const player = {
        x: 16 * TILE + 24,
        y: 12 * TILE + 24,
        facingX: 0,
        facingY: 1,
        moving: false,
        walkPhase: 0,
        jumpZ: 0,
        jumpVz: 0,
        hidden: false,
        snatchAlertTimer: 0
      };

      function syncFromSlot() {
        const slot = getSlot();
        if (!slot) return;
        player.x = slot.px || 16 * TILE + 24;
        player.y = slot.py || 12 * TILE + 24;
        st.camX = player.x;
        st.camY = player.y;
      }

      function currentZone() {
        const slot = getSlot();
        return zones[slot && slot.zone ? slot.zone : 'cabin'] || zones.cabin;
      }

      function spawnParticles(x, y, count, colors, spdMin, spdMax, gravity) {
        for (let i = 0; i < count; i += 1) {
          if (particles.length >= MAX_PARTICLES) particles.shift();
          const ang = Math.random() * Math.PI * 2;
          const spd = spdMin + Math.random() * (spdMax - spdMin);
          particles.push({
            x, y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 20,
            color: colors[i % colors.length],
            size: 4 + Math.random() * 4,
            life: 0.45 + Math.random() * 0.35,
            maxLife: 0.8,
            gravity: gravity || 0
          });
        }
      }

      function addPopup(x, y, text, color) {
        if (popups.length >= 8) popups.shift();
        popups.push({ x, y, text, color: color || '#fef08a', life: 1.0, maxLife: 1.0 });
      }

      function getNearestAction() {
        const slot = getSlot();
        const zone = currentZone();
        if (!slot || st.buildMode) return null;

        // 1. Pier fishing
        if (Z.isNearPierEdge(zone, player.x, player.y)) {
          return { kind: 'fish', label: 'FISH', icon: '🎣', target: null };
        }
        // 2. NPCs
        for (let i = 0; i < zone.npcs.length; i += 1) {
          const n = zone.npcs[i];
          if (Math.hypot(player.x - n.gx * TILE, player.y - n.gy * TILE) < 86) {
            return { kind: 'npc', label: 'TALK', icon: '💬', target: n };
          }
        }
        // 3. Buildings (Craft Bench / Wardrobe / Shop)
        for (let i = 0; i < zone.buildings.length; i += 1) {
          const b = zone.buildings[i];
          if (!b.interact) continue;
          const cx = (b.gx + b.w * 0.5) * TILE;
          const cy = (b.gy + b.h) * TILE;
          if (Math.hypot(player.x - cx, player.y - cy) < 84) {
            return {
              kind: b.interact,
              label: b.interact === 'craft' ? 'CRAFT' : b.interact === 'shop' ? 'SHOP' : 'HATS',
              icon: b.interact === 'craft' ? '🔨' : b.interact === 'shop' ? '🐻' : '🎭',
              target: b
            };
          }
        }
        // 4. Placed Cozy Bed in Cabin Yard
        if (zone.id === 'cabin') {
          for (let i = 0; i < slot.placedItems.length; i += 1) {
            const pi = slot.placedItems[i];
            if (pi.type === 'cozy_bed') {
              const cx = pi.gx * TILE + 24;
              const cy = pi.gy * TILE + 24;
              if (Math.hypot(player.x - cx, player.y - cy) < 72) {
                return { kind: 'sleep', label: 'SLEEP', icon: '🛏️', target: pi };
              }
            }
          }
        }
        // 5. Picnic snacks
        for (let i = 0; i < zone.picnics.length; i += 1) {
          const p = zone.picnics[i];
          if (p.taken) continue;
          const cx = (p.gx + 0.5) * TILE;
          const cy = (p.gy + 0.5) * TILE;
          if (Math.hypot(player.x - cx, player.y - cy) < 78) {
            return { kind: 'snatch', label: 'SNATCH', icon: '🧺', target: p };
          }
        }
        // 6. Berry bushes
        for (let i = 0; i < zone.berryBushes.length; i += 1) {
          const b = zone.berryBushes[i];
          if (!b.hasBerry) continue;
          if (Math.hypot(player.x - (b.gx * TILE + 24), player.y - (b.gy * TILE + 24)) < 72) {
            return { kind: 'berry', label: 'PICK', icon: '🫐', target: b };
          }
        }
        // 7. Chop trees
        for (let i = 0; i < zone.trees.length; i += 1) {
          const tr = zone.trees[i];
          if (!tr.alive) continue;
          if (Math.hypot(player.x - (tr.gx * TILE + 24), player.y - (tr.gy * TILE + 28)) < 78) {
            return { kind: 'tree', label: 'CHOP', icon: '🪓', target: tr };
          }
        }
        // 8. Rocks
        for (let i = 0; i < zone.rocks.length; i += 1) {
          const rk = zone.rocks[i];
          if (!rk.alive) continue;
          if (Math.hypot(player.x - (rk.gx * TILE + 24), player.y - (rk.gy * TILE + 24)) < 74) {
            return { kind: 'rock', label: 'MINE', icon: '⛏️', target: rk };
          }
        }
        return null;
      }

      function triggerAction() {
        const act = getNearestAction();
        if (!act) return;
        const slot = getSlot();
        const zone = currentZone();
        const audio = window.PVAudio;
        audio.unlock();

        if (act.kind === 'fish') {
          safeCb('onFish');
        } else if (act.kind === 'shop') {
          audio.playTalk();
          safeCb('onShop');
        } else if (act.kind === 'craft') {
          audio.playClick();
          safeCb('onCraft');
        } else if (act.kind === 'disguise') {
          audio.playClick();
          safeCb('onDisguise');
        } else if (act.kind === 'npc') {
          audio.playTalk();
          markGuide(slot, 'talk');
          if (act.target.id === 'maple') markGuide(slot, 'talk_maple');
          safeCb('onTalk', act.target.id);
        } else if (act.kind === 'sleep') {
          audio.playSleep();
          slot.day += 1;
          slot.timeOfDay = 0.12;
          slot.energy = 100;
          slot.quests = {
            day: slot.day,
            mapleDone: false,
            pippaDone: false,
            brambleDone: false,
            wafflesDone: false,
            pebbleDone: false
          };
          Z.regrowAll(zones);
          addPopup(player.x, player.y - 44, `☀️ Day ${slot.day}! Fresh morning!`, '#fde047');
          spawnParticles(player.x, player.y - 20, 14, ['#fde047', '#fef9c3', '#c4b5fd'], 40, 110, 0);
          safeCb('onSave');
          safeCb('onToast', `Good morning! Day ${slot.day} — trees & picnic snacks regrew!`);
        } else if (act.kind === 'snatch') {
          const p = act.target;
          p.taken = true;
          const sn = D.SNACKS[p.snack];
          slot.inventory[p.snack] = (slot.inventory[p.snack] || 0) + 1;
          player.snatchAlertTimer = 2.0;
          markGuide(slot, 'snatch');
          markGuide(slot, 'snack');
          audio.playSnatch();
          addPopup(p.gx * TILE + 24, p.gy * TILE, `+1 ${sn.emoji} ${sn.name}!`, '#fde047');
          spawnParticles(p.gx * TILE + 24, p.gy * TILE + 12, 10, ['#fde047', '#fb923c', '#ffffff'], 50, 140, 80);
          safeCb('onSave');
          window.PVSneak.alertRangerFromSnatch(zone, player, {
            onSpot: () => {
              audio.playWhistle();
              safeCb('onToast', 'UH-OH! Ranger Rick spotted you! Hide in a bush! 🌿');
            }
          });
        } else if (act.kind === 'berry') {
          const b = act.target;
          b.hasBerry = false;
          slot.inventory.berry = (slot.inventory.berry || 0) + 2;
          markGuide(slot, 'pick');
          markGuide(slot, 'gather');
          audio.playSnatch();
          addPopup(b.gx * TILE + 24, b.gy * TILE, '+2 🫐 Berries', '#e9d5ff');
          spawnParticles(b.gx * TILE + 24, b.gy * TILE + 16, 8, ['#a855f7', '#ec4899', '#4ade80'], 40, 100, 60);
          safeCb('onSave');
        } else if (act.kind === 'tree') {
          const tr = act.target;
          tr.alive = false;
          slot.inventory.wood = (slot.inventory.wood || 0) + tr.wood;
          markGuide(slot, 'chop');
          markGuide(slot, 'gather');
          audio.playChop();
          addPopup(tr.gx * TILE + 24, tr.gy * TILE, `+${tr.wood} 🪵 Wood`, '#fed7aa');
          spawnParticles(tr.gx * TILE + 24, tr.gy * TILE + 18, 12, ['#92400e', '#b45309', '#4ade80'], 60, 150, 160);
          safeCb('onSave');
        } else if (act.kind === 'rock') {
          const rk = act.target;
          rk.alive = false;
          slot.inventory.stone = (slot.inventory.stone || 0) + rk.stone;
          markGuide(slot, 'chop');
          markGuide(slot, 'gather');
          audio.playChop();
          addPopup(rk.gx * TILE + 24, rk.gy * TILE, `+${rk.stone} 🪨 Stone`, '#e2e8f0');
          spawnParticles(rk.gx * TILE + 24, rk.gy * TILE + 20, 10, ['#94a3b8', '#cbd5e1', '#ffffff'], 60, 140, 160);
          safeCb('onSave');
        }
      }

      function resize() {
        const rect = canvas.parentElement.getBoundingClientRect();
        st.width = Math.max(300, Math.floor(rect.width || window.innerWidth));
        st.height = Math.max(300, Math.floor(rect.height || window.innerHeight));
        st.dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.floor(st.width * st.dpr);
        canvas.height = Math.floor(st.height * st.dpr);
        ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      }

      function update(dt) {
        st.time += dt;
        const slot = getSlot();
        if (!slot || st.paused) return;
        const zone = currentZone();

        // Advance cozy clock slowly based on daySpeed option
        const dayRate = (slot.options && slot.options.daySpeed === 'relaxed') ? 0.0018 : 0.004;
        if (!st.buildMode) {
          slot.timeOfDay = Math.min(1.0, slot.timeOfDay + dt * dayRate);
        }
        if (slot.speedBoostTimer > 0) {
          slot.speedBoostTimer = Math.max(0, slot.speedBoostTimer - dt);
        }
        if (st.portalCooldown > 0) st.portalCooldown -= dt;
        if (st.bounceCooldown > 0) st.bounceCooldown -= dt;
        if (player.snatchAlertTimer > 0) player.snatchAlertTimer -= dt;

        // Player movement (joystick + keyboard + gamepad + tap-to-walk)
        const gpApi = window.PVGamepad;
        const gp = gpApi && gpApi.getState ? gpApi.getState() : null;
        const gpConnected = !!(gp && gp.connected);

        if (st.buildMode) {
          const yr = D.YARD_RECT;
          if (gpConnected) {
            st.buildCursorActive = true;
            let cd = '';
            if (gp.left || gp.lx < -0.35) cd = 'left';
            else if (gp.right || gp.lx > 0.35) cd = 'right';
            else if (gp.up || gp.ly < -0.35) cd = 'up';
            else if (gp.down || gp.ly > 0.35) cd = 'down';

            if (cd) {
              const step = (dir) => {
                if (dir === 'left') st.buildCursorGx -= 1;
                else if (dir === 'right') st.buildCursorGx += 1;
                else if (dir === 'up') st.buildCursorGy -= 1;
                else if (dir === 'down') st.buildCursorGy += 1;
                st.buildCursorGx = Math.max(yr.x1, Math.min(yr.x2, st.buildCursorGx));
                st.buildCursorGy = Math.max(yr.y1, Math.min(yr.y2, st.buildCursorGy));
              };
              if (cd !== st.buildCursorDir) {
                st.buildCursorDir = cd;
                st.buildCursorTimer = 0.14;
                step(cd);
              } else {
                st.buildCursorTimer -= dt;
                if (st.buildCursorTimer <= 0) {
                  st.buildCursorTimer = 0.14;
                  step(cd);
                }
              }
            } else {
              st.buildCursorDir = '';
              st.buildCursorTimer = 0;
            }

            if (gpApi.consumePress('a')) {
              placeAtTile(st.buildCursorGx, st.buildCursorGy);
            }
            if (gpApi.consumePress('lb')) {
              safeCb('onCycleBuildTool', -1);
            } else if (gpApi.consumePress('rb')) {
              safeCb('onCycleBuildTool', 1);
            }
            if (gpApi.consumePress('b')) {
              safeCb('onExitBuild');
            }
          } else {
            st.buildCursorDir = '';
            st.buildCursorTimer = 0;
          }
        } else {
          st.buildCursorDir = '';
          st.buildCursorTimer = 0;
          if (gpConnected && gpApi.consumePress('a')) {
            triggerAction();
          }
        }

        let ix = st.joy.dx;
        let iy = st.joy.dy;
        const keyInput = !!(st.keys.ArrowLeft || st.keys.KeyA || st.keys.ArrowRight || st.keys.KeyD || st.keys.ArrowUp || st.keys.KeyW || st.keys.ArrowDown || st.keys.KeyS);
        if (st.keys.ArrowLeft || st.keys.KeyA) ix -= 1;
        if (st.keys.ArrowRight || st.keys.KeyD) ix += 1;
        if (st.keys.ArrowUp || st.keys.KeyW) iy -= 1;
        if (st.keys.ArrowDown || st.keys.KeyS) iy += 1;
        let gpInput = false;
        if (gpConnected && !st.buildMode) {
          if (Math.abs(gp.lx) > 0 || Math.abs(gp.ly) > 0) {
            ix += gp.lx;
            iy += gp.ly;
            gpInput = true;
          }
          if (gp.left) { ix -= 1; gpInput = true; }
          if (gp.right) { ix += 1; gpInput = true; }
          if (gp.up) { iy -= 1; gpInput = true; }
          if (gp.down) { iy += 1; gpInput = true; }
        }
        let mag = Math.hypot(ix, iy);
        if (keyInput || gpInput || (st.joy.moved && mag > 0.08)) {
          st.walkTarget = null;
          st.walkStuckTimer = 0;
        } else if (!st.buildMode && st.walkTarget) {
          st.walkTarget.timer -= dt;
          const dx = st.walkTarget.x - player.x;
          const dy = st.walkTarget.y - player.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 10 || st.walkTarget.timer <= 0) {
            st.walkTarget = null;
            st.walkStuckTimer = 0;
          } else {
            ix = dx / dist;
            iy = dy / dist;
            mag = 1;
          }
        }
        if (mag > 1) { ix /= mag; iy /= mag; }

        const eqDisguise = slot.equippedDisguise;
        const isSpeedy = eqDisguise === 'shades' || eqDisguise === 'ninja' || slot.speedBoostTimer > 0;

        if (!st.buildMode && mag > 0.08) {
          let speed = 182;
          if (eqDisguise === 'shades') speed = 220;
          else if (eqDisguise === 'ninja') speed = 226;
          if (slot.speedBoostTimer > 0) speed += 48;

          player.facingX = ix;
          player.facingY = iy;
          player.moving = true;
          player.walkPhase += dt * (isSpeedy ? 13 : 11);
          markGuide(slot, 'walk');
          st.stepAccum += dt;
          if (st.stepAccum > (isSpeedy ? 0.2 : 0.28)) {
            st.stepAccum = 0;
            window.PVAudio.playStep();
            if (eqDisguise === 'crown') {
              spawnParticles(player.x, player.y + 8, 2, ['#fde047', '#facc15', '#ffffff'], 12, 38, -8);
            } else if (eqDisguise === 'tiara') {
              spawnParticles(player.x, player.y + 6, 2, ['#f472b6', '#fbcfe8', '#ffffff'], 10, 34, -8);
            }
            if (isSpeedy && !player.hidden) {
              const puffCols = slot.speedBoostTimer > 0
                ? ['#fde047', '#fb923c', '#ffffff']
                : eqDisguise === 'ninja'
                  ? ['#94a3b8', '#e2e8f0', '#38bdf8']
                  : ['#e2e8f0', '#ffffff', '#bae6fd'];
              spawnParticles(player.x - ix * 8, player.y + 10 - iy * 4, 2, puffCols, 10, 28, -6);
            }
          }

          const prevX = player.x;
          const prevY = player.y;
          const nx = player.x + ix * speed * dt;
          if (!Z.isSolidAt(zone, nx, player.y, slot.placedItems)) player.x = nx;
          const ny = player.y + iy * speed * dt;
          if (!Z.isSolidAt(zone, player.x, ny, slot.placedItems)) player.y = ny;

          if (st.walkTarget) {
            if (Math.hypot(player.x - prevX, player.y - prevY) < 0.5) {
              st.walkStuckTimer += dt;
              if (st.walkStuckTimer > 0.25) {
                st.walkTarget = null;
                st.walkStuckTimer = 0;
              }
            } else {
              st.walkStuckTimer = 0;
            }
          }

          slot.px = player.x;
          slot.py = player.y;
        } else {
          player.moving = false;
          // Gentle idle hop sparkle while wearing bumper helmet!
          if (!st.buildMode && !player.hidden && eqDisguise === 'helmet') {
            st.idleSparkleAccum += dt;
            if (st.idleSparkleAccum > 1.35) {
              st.idleSparkleAccum = 0;
              spawnParticles(player.x, player.y - 34, 2, ['#38bdf8', '#fde047', '#ffffff'], 14, 34, -18);
              if (player.jumpZ === 0 && player.jumpVz === 0) {
                player.jumpVz = 105;
              }
            }
          } else {
            st.idleSparkleAccum = 0;
          }
        }

        // Jump bounce physics (trampoline!)
        if (player.jumpZ > 0 || player.jumpVz !== 0) {
          player.jumpVz -= 560 * dt;
          player.jumpZ += player.jumpVz * dt;
          if (player.jumpZ <= 0) {
            player.jumpZ = 0;
            player.jumpVz = 0;
          }
        }

        // Trampoline interaction in cabin yard
        if (zone.id === 'cabin' && st.bounceCooldown <= 0) {
          for (let i = 0; i < slot.placedItems.length; i += 1) {
            const pi = slot.placedItems[i];
            if (pi.type === 'trampoline' && Math.hypot(player.x - (pi.gx * TILE + 24), player.y - (pi.gy * TILE + 24)) < 26) {
              const hasHelmet = eqDisguise === 'helmet';
              player.jumpVz = hasHelmet ? 380 : 290;
              st.bounceCooldown = 0.65;
              window.PVAudio.playBounce();
              spawnParticles(player.x, player.y + 8, hasHelmet ? 12 : 8, ['#fde047', '#f472b6', '#38bdf8', '#ffffff'], 45, 130, 40);
              if (hasHelmet) addPopup(player.x, player.y - 44, 'MEGA BOUNCE!', '#bae6fd');
            }
          }
        }

        // Bush hiding check
        const wasHidden = player.hidden;
        player.hidden = !!Z.isHiddenInBush(zone, player.x, player.y);
        if (player.hidden && !wasHidden) {
          markGuide(slot, 'hide');
          window.PVAudio.playHide();
          spawnParticles(player.x, player.y, 6, ['#4ade80', '#16a34a'], 30, 80, 30);
          addPopup(player.x, player.y - 34, '🌿 HIDDEN!', '#bbf7d0');
        }

        // Zone portal transitions
        if (st.portalCooldown <= 0 && !st.buildMode) {
          const pgx = player.x / TILE;
          const pgy = player.y / TILE;
          for (let i = 0; i < zone.portals.length; i += 1) {
            const pt = zone.portals[i];
            if (pgx >= pt.x1 && pgx <= pt.x2 + 1 && pgy >= pt.y1 && pgy <= pt.y2 + 1) {
              slot.zone = pt.toZone;
              player.x = pt.spawnGx * TILE;
              player.y = pt.spawnGy * TILE;
              slot.px = player.x;
              slot.py = player.y;
              st.camX = player.x;
              st.camY = player.y;
              st.walkTarget = null;
              st.walkStuckTimer = 0;
              st.portalCooldown = 0.9;
              safeCb('onSave');
              safeCb('onZoneChange', zones[pt.toZone]);
              break;
            }
          }
        }

        // Ranger Rick patrol & chase
        if (zone.ranger && !st.buildMode) {
          window.PVSneak.updateRanger(zone, player, slot, dt, {
            onSpot: () => {
              window.PVAudio.playWhistle();
              safeCb('onToast', 'UH-OH! Ranger Rick spotted you! Duck into a bush! 🌿');
            },
            onEscape: () => {
              addPopup(player.x, player.y - 44, 'Phew! Safe! 🌿', '#86efac');
            },
            onCatch: () => {
              window.PVAudio.playWhistle();
              // Friendly catch: return to Cabin Clearing (keep coins/buildings!)
              slot.zone = 'cabin';
              player.x = 16 * TILE + 24;
              player.y = 12 * TILE + 24;
              slot.px = player.x;
              slot.py = player.y;
              st.camX = player.x;
              st.camY = player.y;
              st.walkTarget = null;
              st.walkStuckTimer = 0;
              safeCb('onSave');
              safeCb('onZoneChange', zones.cabin);
              safeCb('onToast', 'Ranger Rick walked you home! "No sneaking snacks!" 😄');
            }
          });
        }

        // Swimming fish shadows in Sparkle Lake
        if (zone.fishShadows) {
          zone.fishShadows.forEach((f) => {
            f.x += f.dir * f.spd * dt;
            if (f.x < 7.5 * TILE) f.dir = 1;
            if (f.x > 28.5 * TILE) f.dir = -1;
          });
        }

        // Smooth camera follow clamped inside world
        const worldW = D.ZONE_COLS * TILE;
        const worldH = D.ZONE_ROWS * TILE;
        const targetX = st.buildMode ? 17 * TILE : player.x;
        const targetY = st.buildMode ? 12.8 * TILE : player.y;
        st.camX += (targetX - st.camX) * Math.min(1, dt * 7);
        st.camY += (targetY - st.camY) * Math.min(1, dt * 7);
        const halfW = st.width * 0.5;
        const halfH = st.height * 0.5;
        st.camX = worldW > st.width ? Math.max(halfW, Math.min(worldW - halfW, st.camX)) : worldW * 0.5;
        st.camY = worldH > st.height ? Math.max(halfH, Math.min(worldH - halfH, st.camY)) : worldH * 0.5;

        // Particles & popups
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life -= dt;
          if (p.life <= 0) { particles.splice(i, 1); continue; }
          p.vy += p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
        for (let i = popups.length - 1; i >= 0; i -= 1) {
          popups[i].life -= dt;
          popups[i].y -= 36 * dt;
          if (popups[i].life <= 0) popups.splice(i, 1);
        }

        safeCb('onActionHint', getNearestAction());
      }

      function drawBackAccessory(back, moving, jumpZ) {
        if (!back || back === 'none') return;
        const sway = Math.sin(st.time * (moving ? 10 : 3.5));
        if (back === 'pack') {
          // Cozy trail backpack + rolled bedroll
          ctx.fillStyle = '#b45309';
          roundRect(ctx, -17, -14, 34, 18, 7);
          ctx.fill();
          ctx.strokeStyle = 'rgba(15,23,42,0.35)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = '#4ade80';
          roundRect(ctx, -15, -18, 30, 6, 3);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.fillRect(-16, -6, 3, 4);
          ctx.fillRect(13, -6, 3, 4);
        } else if (back === 'wings') {
          // Fluttering fairy wings
          const flap = Math.sin(st.time * (moving ? 14 : 6)) * 0.24;
          [-1, 1].forEach((side) => {
            ctx.save();
            ctx.translate(side * 6, -9);
            ctx.rotate(side * (-0.35 + flap));
            ctx.fillStyle = 'rgba(244, 114, 182, 0.72)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(side * 12, -4, 13, 8, side * -0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
            ctx.beginPath();
            ctx.ellipse(side * 9, 5, 9, 5.5, side * 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          });
        } else if (back === 'jetpack') {
          // Mini twin thruster jetpack
          ctx.fillStyle = '#475569';
          ctx.fillRect(-12, -13, 24, 10);
          [-13, 7].forEach((tx) => {
            roundRect(ctx, tx, -16, 6, 19, 3);
            ctx.fillStyle = '#cbd5e1';
            ctx.fill();
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(tx, -16, 6, 5);
            if (moving || jumpZ > 2) {
              const flame = 6 + Math.sin(st.time * 28 + tx) * 3;
              ctx.fillStyle = '#fb923c';
              ctx.beginPath();
              ctx.moveTo(tx, 3);
              ctx.lineTo(tx + 3, 3 + flame + 4);
              ctx.lineTo(tx + 6, 3);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              ctx.moveTo(tx + 1.5, 3);
              ctx.lineTo(tx + 3, 3 + flame);
              ctx.lineTo(tx + 4.5, 3);
              ctx.closePath();
              ctx.fill();
            }
          });
        } else if (back === 'cape') {
          // Flowing hero cape
          const wave = sway * (moving ? 5 : 2);
          ctx.fillStyle = '#dc2626';
          ctx.strokeStyle = '#991b1b';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-12, -14);
          ctx.lineTo(12, -14);
          ctx.quadraticCurveTo(18 + wave * 0.5, 2, 16 + wave, 11);
          ctx.quadraticCurveTo(0, 14 + Math.abs(wave) * 0.3, -16 + wave, 11);
          ctx.quadraticCurveTo(-18 + wave * 0.5, 2, -12, -14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-13, -14, 26, 3.5);
        } else if (back === 'guitar') {
          // Angled acoustic guitar
          ctx.save();
          ctx.translate(-2, -6);
          ctx.rotate(-0.68);
          ctx.fillStyle = '#d97706';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 6, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, -3, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#451a03';
          ctx.fillRect(-2, -24, 4, 18);
          ctx.fillStyle = '#78350f';
          ctx.fillRect(-3.2, -28, 6.4, 5);
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.arc(0, 2, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      function drawAvatar(x, y, avatar, disguise, walkPhase, moving, hidden, jumpZ, back) {
        const av = avatar || {};
        const ears = av.ears || 'none';
        const skinColor = av.skinColor || '#f6d0b1';
        const shirtColor = av.shirtColor || '#38bdf8';
        const hairColor = av.hairColor || '#78350f';
        const backAcc = back || av.back || 'none';

        const bob = moving ? Math.abs(Math.sin(walkPhase)) * 4.5 : Math.sin(st.time * 3) * 1.2;
        ctx.save();
        ctx.translate(x, y);

        // Soft shadow
        const shScale = Math.max(0.45, 1 - jumpZ / 160);
        ctx.fillStyle = 'rgba(0,0,0,0.26)';
        ctx.beginPath();
        ctx.ellipse(0, 12, 16 * shScale, 7 * shScale, 0, 0, Math.PI * 2);
        ctx.fill();

        if (hidden) {
          // Cute peeking eyes inside bush!
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(-5, -4, 3, 0, Math.PI * 2);
          ctx.arc(5, -4, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-4, -5, 1.2, 0, Math.PI * 2);
          ctx.arc(6, -5, 1.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          return;
        }

        ctx.translate(0, -jumpZ - bob);

        // Back accessories drawn behind torso!
        drawBackAccessory(backAcc, moving, jumpZ);

        // Legs
        const swing = moving ? Math.sin(walkPhase) * 4 : 0;
        ctx.fillStyle = disguise === 'ninja' ? '#0f172a' : '#334155';
        ctx.fillRect(-8, 2 + swing * 0.4, 6, 10);
        ctx.fillRect(2, 2 - swing * 0.4, 6, 10);

        // Cozy tunic / shirt
        roundRect(ctx, -13, -15, 26, 20, 8);
        ctx.fillStyle = disguise === 'ranger'
          ? '#15803d'
          : disguise === 'chef'
            ? '#f8fafc'
            : disguise === 'ninja'
              ? '#1e293b'
              : shirtColor;
        ctx.fill();
        ctx.strokeStyle = 'rgba(15,23,42,0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Subtle outfit accents
        if (disguise === 'ranger') {
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(6, -8, 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (disguise === 'chef') {
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.arc(0, -9, 1.6, 0, Math.PI * 2);
          ctx.arc(0, -3, 1.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (disguise === 'ninja') {
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-13, -4, 26, 4);
        }

        // Ears behind head (all 10 styles!)
        if (ears === 'bear') {
          [-11, 11].forEach((ex) => {
            ctx.fillStyle = hairColor;
            ctx.beginPath(); ctx.arc(ex, -36, 6.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(253,230,138,0.6)';
            ctx.beginPath(); ctx.arc(ex, -36, 3.2, 0, Math.PI * 2); ctx.fill();
          });
        } else if (ears === 'bunny') {
          [-7, 7].forEach((ex) => {
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath(); ctx.ellipse(ex, -44, 5, 11, ex < 0 ? -0.15 : 0.15, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fbcfe8';
            ctx.beginPath(); ctx.ellipse(ex, -44, 2.4, 7, ex < 0 ? -0.15 : 0.15, 0, Math.PI * 2); ctx.fill();
          });
        } else if (ears === 'cat') {
          [-10, 10].forEach((ex) => {
            ctx.fillStyle = hairColor;
            ctx.beginPath();
            ctx.moveTo(ex - 6, -32); ctx.lineTo(ex, -46); ctx.lineTo(ex + 6, -32); ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#f9a8d4';
            ctx.beginPath();
            ctx.moveTo(ex - 3, -34); ctx.lineTo(ex, -42); ctx.lineTo(ex + 3, -34); ctx.closePath();
            ctx.fill();
          });
        } else if (ears === 'fox') {
          [-10, 10].forEach((ex) => {
            ctx.fillStyle = '#ea580c';
            ctx.beginPath();
            ctx.moveTo(ex - 6.5, -31); ctx.lineTo(ex, -47); ctx.lineTo(ex + 6.5, -31); ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fef3c7';
            ctx.beginPath();
            ctx.moveTo(ex - 3, -33); ctx.lineTo(ex, -42); ctx.lineTo(ex + 3, -33); ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#451a03';
            ctx.beginPath();
            ctx.moveTo(ex - 2, -43); ctx.lineTo(ex, -47); ctx.lineTo(ex + 2, -43); ctx.closePath();
            ctx.fill();
          });
        } else if (ears === 'dino') {
          ctx.fillStyle = '#4ade80';
          ctx.strokeStyle = '#16a34a';
          ctx.lineWidth = 1.2;
          [-7, 0, 7].forEach((dx, idx) => {
            const topY = idx === 1 ? -49 : -44;
            ctx.beginPath();
            ctx.moveTo(dx - 4, -36); ctx.lineTo(dx, topY); ctx.lineTo(dx + 4, -36); ctx.closePath();
            ctx.fill();
            ctx.stroke();
          });
        } else if (ears === 'puppy') {
          // Floppy side ears
          [-15, 15].forEach((ex) => {
            ctx.fillStyle = hairColor;
            ctx.beginPath();
            ctx.ellipse(ex, -22, 5.5, 10.5, ex < 0 ? 0.25 : -0.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(15,23,42,0.22)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          });
        } else if (ears === 'antenna') {
          const bounce = Math.sin(st.time * 6) * 2.2;
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.2;
          [-1, 1].forEach((side) => {
            const bx = side * 12;
            const by = -46 + bounce * side * 0.4;
            ctx.beginPath();
            ctx.moveTo(side * 5, -36);
            ctx.quadraticCurveTo(side * 10, -43, bx, by);
            ctx.stroke();
            ctx.fillStyle = 'rgba(253,224,71,0.38)';
            ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = side < 0 ? '#38bdf8' : '#fde047';
            ctx.beginPath(); ctx.arc(bx, by, 4.2, 0, Math.PI * 2); ctx.fill();
          });
        } else if (ears === 'frog') {
          // Cute dome frog eyes perched atop the head
          [-9, 9].forEach((ex) => {
            ctx.fillStyle = '#4ade80';
            ctx.strokeStyle = '#15803d';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(ex, -38, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(ex, -38.5, 4.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(ex, -38.5, 2.2, 0, Math.PI * 2); ctx.fill();
          });
        }

        // Round head
        ctx.fillStyle = skinColor;
        ctx.beginPath();
        ctx.arc(0, -25, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(15,23,42,0.28)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Hair cap
        ctx.fillStyle = hairColor;
        ctx.beginPath();
        ctx.arc(0, -28, 15, Math.PI * 1.05, -0.05);
        ctx.fill();

        // Unicorn spiral horn + rainbow tuft (layered cleanly above forehead)
        if (ears === 'unicorn') {
          const tuftColors = ['#f472b6', '#facc15', '#38bdf8'];
          tuftColors.forEach((tc, idx) => {
            ctx.fillStyle = tc;
            ctx.beginPath();
            ctx.ellipse(-6 + idx * 5, -38 + (idx === 1 ? -1.5 : 0), 5.2, 3.8, -0.2 + idx * 0.25, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-4.5, -36);
          ctx.lineTo(0, -54);
          ctx.lineTo(4.5, -36);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#eab308';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(-3.2, -40); ctx.lineTo(3, -41.5);
          ctx.moveTo(-2, -45); ctx.lineTo(1.8, -46.5);
          ctx.stroke();
        }

        // Eyes & cheeks
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(-5, -24, 2.3, 0, Math.PI * 2);
        ctx.arc(5, -24, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(244,114,182,0.45)';
        ctx.beginPath();
        ctx.arc(-9, -20, 3.2, 0, Math.PI * 2);
        ctx.arc(9, -20, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // All 8 disguises!
        if (disguise === 'ranger') {
          ctx.fillStyle = '#78350f';
          ctx.beginPath();
          ctx.ellipse(0, -37, 19, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(-10, -48, 20, 11);
          ctx.fillStyle = '#d97706';
          ctx.fillRect(-10, -40, 20, 3);
        } else if (disguise === 'chef') {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = 'rgba(15,23,42,0.22)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(-7, -45, 7, 0, Math.PI * 2);
          ctx.arc(0, -48, 8, 0, Math.PI * 2);
          ctx.arc(7, -45, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(-11, -41, 22, 7);
          ctx.strokeRect(-11, -41, 22, 7);
        } else if (disguise === 'shades') {
          ctx.fillStyle = '#0f172a';
          roundRect(ctx, -12, -28, 10, 7, 2);
          ctx.fill();
          roundRect(ctx, 2, -28, 10, 7, 2);
          ctx.fill();
          ctx.fillRect(-2, -26, 4, 2);
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-10, -23); ctx.lineTo(-6, -27);
          ctx.moveTo(4, -23); ctx.lineTo(8, -27);
          ctx.stroke();
        } else if (disguise === 'ninja') {
          const flutter = Math.sin(st.time * (moving ? 14 : 6)) * 3;
          // Trailing red scarf behind right side
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.moveTo(12, -33);
          ctx.quadraticCurveTo(22, -31 + flutter, 26, -26 + flutter);
          ctx.lineTo(22, -22 + flutter);
          ctx.quadraticCurveTo(17, -27 + flutter * 0.5, 11, -29);
          ctx.closePath();
          ctx.fill();
          // Sleek dark headband across forehead
          ctx.fillStyle = '#0f172a';
          roundRect(ctx, -15.5, -35, 31, 6, 2);
          ctx.fill();
          ctx.fillStyle = '#cbd5e1';
          roundRect(ctx, -6, -34, 12, 4, 1.5);
          ctx.fill();
        } else if (disguise === 'tiara') {
          ctx.fillStyle = '#f472b6';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-11, -35);
          ctx.lineTo(-9, -43);
          ctx.lineTo(-4, -39);
          ctx.lineTo(0, -47);
          ctx.lineTo(4, -39);
          ctx.lineTo(9, -43);
          ctx.lineTo(11, -35);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.arc(0, -43, 2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath(); ctx.arc(-6, -39, 1.4, 0, Math.PI * 2); ctx.arc(6, -39, 1.4, 0, Math.PI * 2); ctx.fill();
        } else if (disguise === 'helmet') {
          // Sporty bumper helmet
          ctx.fillStyle = '#0ea5e9';
          ctx.strokeStyle = '#0369a1';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, -30, 16.5, Math.PI * 1.02, -0.02);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-3.5, -46, 7, 16);
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath(); ctx.ellipse(-7, -39, 4.5, 2.2, -0.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#0f172a';
          roundRect(ctx, -15, -31, 30, 3.5, 2);
          ctx.fill();
        } else if (disguise === 'crown') {
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-11, -36); ctx.lineTo(-12, -48); ctx.lineTo(-4, -41);
          ctx.lineTo(0, -51); ctx.lineTo(4, -41); ctx.lineTo(12, -48); ctx.lineTo(11, -36);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath(); ctx.arc(0, -40, 2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.arc(-6, -39, 1.5, 0, Math.PI * 2); ctx.arc(6, -39, 1.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      function render() {
        const slot = getSlot();
        if (!slot) return;
        const zone = currentZone();
        const w = st.width;
        const h = st.height;
        const ox = Math.round(w * 0.5 - st.camX);
        const oy = Math.round(h * 0.5 - st.camY);

        ctx.save();
        ctx.fillStyle = '#1e3a2f';
        ctx.fillRect(0, 0, w, h);
        ctx.translate(ox, oy);

        // 1. Grass checkerboard tiles
        for (let gy = 0; gy < D.ZONE_ROWS; gy += 1) {
          for (let gx = 0; gx < D.ZONE_COLS; gx += 1) {
            ctx.fillStyle = (gx + gy) % 2 === 0 ? zone.grassA : zone.grassB;
            ctx.fillRect(gx * TILE, gy * TILE, TILE + 1, TILE + 1);
          }
        }

        // 2. Dirt trails
        ctx.fillStyle = '#d6b078';
        zone.pathRects.forEach((p) => {
          roundRect(ctx, p.x1 * TILE, p.y1 * TILE, (p.x2 - p.x1 + 1) * TILE, (p.y2 - p.y1 + 1) * TILE, 18);
          ctx.fill();
        });

        // 3. Lake water + shimmering ripples + fish shadows
        zone.waterRects.forEach((wr) => {
          const rx = wr.x1 * TILE;
          const ry = wr.y1 * TILE;
          const rw = (wr.x2 - wr.x1 + 1) * TILE;
          const rh = (wr.y2 - wr.y1 + 1) * TILE;
          // Sandy shore
          ctx.fillStyle = '#fde68a';
          roundRect(ctx, rx - 14, ry - 14, rw + 28, rh + 28, 36);
          ctx.fill();
          const wg = ctx.createLinearGradient(rx, ry, rx, ry + rh);
          wg.addColorStop(0, '#38bdf8');
          wg.addColorStop(1, '#0284c7');
          ctx.fillStyle = wg;
          roundRect(ctx, rx, ry, rw, rh, 28);
          ctx.fill();

          // Soft ripples
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 2.5;
          for (let i = 0; i < 8; i += 1) {
            const wx = rx + 60 + ((i * 150 + st.time * 18) % (rw - 120));
            const wy = ry + 40 + (i * 53) % (rh - 80);
            ctx.beginPath();
            ctx.moveTo(wx, wy);
            ctx.lineTo(wx + 28, wy);
            ctx.stroke();
          }
          if (zone.fishShadows) {
            zone.fishShadows.forEach((f) => {
              ctx.fillStyle = 'rgba(12, 74, 110, 0.35)';
              ctx.beginPath();
              ctx.ellipse(f.x, f.y + Math.sin(st.time * 3 + f.phase) * 4, f.r * 1.4, f.r * 0.65, 0, 0, Math.PI * 2);
              ctx.fill();
            });
          }
        });

        // 4. Wooden Pier
        if (zone.pierRect) {
          const pr = zone.pierRect;
          const px = pr.x1 * TILE;
          const py = pr.y1 * TILE;
          const pw = (pr.x2 - pr.x1 + 1) * TILE;
          const ph = (pr.y2 - pr.y1 + 0.7) * TILE;
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.fillRect(px + 6, py + 8, pw, ph);
          ctx.fillStyle = '#92400e';
          ctx.fillRect(px, py, pw, ph);
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2;
          for (let y = py; y < py + ph; y += 16) {
            ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px + pw, y); ctx.stroke();
          }
          // Glowing fishing spot cue
          ctx.fillStyle = 'rgba(254, 240, 138, 0.72)';
          ctx.font = '800 13px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🎣 FISH HERE', px + pw * 0.5, py + ph - 12);
        }

        // 5. Cabin Yard Grid Overlay (when in Build Mode)
        if (zone.id === 'cabin') {
          const yr = D.YARD_RECT;
          const yx = yr.x1 * TILE;
          const yy = yr.y1 * TILE;
          const yw = (yr.x2 - yr.x1 + 1) * TILE;
          const yh = (yr.y2 - yr.y1 + 1) * TILE;
          ctx.fillStyle = st.buildMode ? 'rgba(254, 249, 195, 0.22)' : 'rgba(255, 255, 255, 0.06)';
          roundRect(ctx, yx, yy, yw, yh, 12);
          ctx.fill();
          if (st.buildMode) {
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
            ctx.lineWidth = 2;
            for (let gx = yr.x1; gx <= yr.x2 + 1; gx += 1) {
              ctx.beginPath(); ctx.moveTo(gx * TILE, yy); ctx.lineTo(gx * TILE, yy + yh); ctx.stroke();
            }
            for (let gy = yr.y1; gy <= yr.y2 + 1; gy += 1) {
              ctx.beginPath(); ctx.moveTo(yx, gy * TILE); ctx.lineTo(yx + yw, gy * TILE); ctx.stroke();
            }
            const gpDraw = window.PVGamepad && window.PVGamepad.isConnected && window.PVGamepad.isConnected();
            if (gpDraw || st.buildCursorActive) {
              const cx = st.buildCursorGx * TILE;
              const cy = st.buildCursorGy * TILE;
              const pulse = 0.55 + Math.sin(st.time * 7) * 0.35;
              ctx.save();
              ctx.fillStyle = `rgba(254, 240, 138, ${0.18 + pulse * 0.2})`;
              roundRect(ctx, cx + 2, cy + 2, TILE - 4, TILE - 4, 6);
              ctx.fill();
              ctx.strokeStyle = `rgba(254, 240, 138, ${0.65 + pulse * 0.35})`;
              ctx.lineWidth = 4;
              roundRect(ctx, cx + 2, cy + 2, TILE - 4, TILE - 4, 6);
              ctx.stroke();
              const def = st.buildTool !== 'erase' ? D.BUILD_MAP[st.buildTool] : null;
              if (def) {
                ctx.globalAlpha = 0.72;
                ctx.font = '26px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(def.emoji, cx + TILE * 0.5, cy + TILE * 0.5);
              } else if (st.buildTool === 'erase') {
                ctx.globalAlpha = 0.85;
                ctx.font = '22px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('🧹', cx + TILE * 0.5, cy + TILE * 0.5);
              }
              ctx.restore();
            }
          }
          // Draw walkable placed items first
          slot.placedItems.forEach((pi) => {
            const def = D.BUILD_MAP[pi.type];
            if (!def || !def.walkable) return;
            const bx = pi.gx * TILE;
            const by = pi.gy * TILE;
            if (pi.type === 'wood_floor') {
              ctx.fillStyle = '#b45309';
              ctx.fillRect(bx + 1, by + 1, TILE - 2, TILE - 2);
              ctx.strokeStyle = '#78350f';
              ctx.strokeRect(bx + 1, by + 1, TILE - 2, TILE - 2);
            } else if (pi.type === 'stone_path') {
              ctx.fillStyle = '#cbd5e1';
              roundRect(ctx, bx + 4, by + 4, TILE - 8, TILE - 8, 12);
              ctx.fill();
            } else if (pi.type === 'rainbow_rug') {
              const cols = ['#fb7185', '#facc15', '#4ade80', '#38bdf8'];
              cols.forEach((c, idx) => { ctx.fillStyle = c; ctx.fillRect(bx + 2, by + 4 + idx * 10, TILE - 4, 10); });
            } else if (pi.type === 'grass_carpet') {
              ctx.fillStyle = '#22c55e';
              roundRect(ctx, bx + 1, by + 1, TILE - 2, TILE - 2, 6);
              ctx.fill();
              ctx.strokeStyle = '#15803d';
              ctx.lineWidth = 1.5;
              ctx.stroke();
              ctx.fillStyle = '#86efac';
              [[11, 14], [32, 16], [19, 31], [35, 34]].forEach(([dx, dy]) => {
                ctx.beginPath(); ctx.ellipse(bx + dx, by + dy, 3.2, 1.8, -0.3, 0, Math.PI * 2); ctx.fill();
              });
              ctx.fillStyle = '#fef08a';
              ctx.beginPath(); ctx.arc(bx + 26, by + 13, 2.2, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.beginPath(); ctx.arc(bx + 12, by + 34, 2, 0, Math.PI * 2); ctx.fill();
            } else if (pi.type === 'stepping_stones') {
              const stones = [[13, 14, 9, 6.5], [33, 18, 8.5, 6], [21, 33, 10.5, 7], [36, 36, 5.5, 4]];
              stones.forEach(([sx, sy, rx, ry]) => {
                ctx.fillStyle = '#94a3b8';
                ctx.beginPath(); ctx.ellipse(bx + sx, by + sy + 1.5, rx, ry, -0.15, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#cbd5e1';
                ctx.beginPath(); ctx.ellipse(bx + sx, by + sy, rx, ry, -0.15, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#f1f5f9';
                ctx.beginPath(); ctx.ellipse(bx + sx - 2, by + sy - 1.5, rx * 0.45, ry * 0.38, -0.2, 0, Math.PI * 2); ctx.fill();
              });
            } else {
              ctx.fillStyle = '#ffffff';
              ctx.font = '32px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(def.emoji, bx + 24, by + 25);
            }
          });
        }

        // Tap-to-walk target marker
        if (st.walkTarget && !st.buildMode) {
          const wt = st.walkTarget;
          const ringR = 12 + Math.sin(st.time * 8) * 3;
          ctx.save();
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(wt.x, wt.y, ringR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(wt.x, wt.y, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 6. Ranger Rick Flashlight / Vision Cone
        if (zone.ranger) {
          const r = zone.ranger;
          const cfg = window.PVSneak && window.PVSneak.getModeConfig
            ? window.PVSneak.getModeConfig(slot)
            : { visionRange: r.visionRange, visionHalfAngle: r.visionHalfAngle };
          ctx.save();
          ctx.translate(r.x, r.y);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, cfg.visionRange, r.angle - cfg.visionHalfAngle, r.angle + cfg.visionHalfAngle);
          ctx.closePath();
          ctx.fillStyle = r.alert === 'chase' ? 'rgba(244, 63, 94, 0.28)' : 'rgba(253, 224, 71, 0.22)';
          ctx.fill();
          ctx.restore();
        }

        // 7. Y-Sorted World Drawables
        const drawList = [];

        zone.buildings.forEach((b) => {
          drawList.push({
            y: (b.gy + b.h) * TILE,
            draw: () => {
              const bx = b.gx * TILE;
              const by = b.gy * TILE;
              const bw = b.w * TILE;
              const bh = b.h * TILE;
              ctx.fillStyle = 'rgba(0,0,0,0.22)';
              roundRect(ctx, bx + 8, by + bh - 18, bw, 24, 10);
              ctx.fill();
              if (b.kind === 'cabin') {
                ctx.fillStyle = '#92400e';
                roundRect(ctx, bx, by + 48, bw, bh - 48, 12);
                ctx.fill();
                ctx.fillStyle = '#dc2626';
                ctx.beginPath();
                ctx.moveTo(bx - 14, by + 56);
                ctx.lineTo(bx + bw * 0.5, by);
                ctx.lineTo(bx + bw + 14, by + 56);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#451a03';
                roundRect(ctx, bx + bw * 0.5 - 20, by + bh - 54, 40, 54, 10);
                ctx.fill();
                ctx.fillStyle = '#fef08a';
                ctx.fillRect(bx + 26, by + 76, 30, 28);
                ctx.fillRect(bx + bw - 56, by + 76, 30, 28);
              } else if (b.kind === 'shop') {
                ctx.fillStyle = '#78350f';
                roundRect(ctx, bx, by + 32, bw, bh - 32, 10);
                ctx.fill();
                // Striped awning
                for (let s = 0; s < 5; s += 1) {
                  ctx.fillStyle = s % 2 === 0 ? '#ef4444' : '#ffffff';
                  ctx.fillRect(bx + s * (bw / 5), by + 6, bw / 5, 32);
                }
              } else {
                ctx.fillStyle = b.kind === 'bench' ? '#b45309' : '#7c3aed';
                roundRect(ctx, bx, by + 8, bw, bh - 8, 10);
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.font = '26px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(b.kind === 'bench' ? '🔨' : '🎭', bx + bw * 0.5, by + bh * 0.65);
              }
              ctx.fillStyle = '#ffffff';
              ctx.font = '800 12px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeStyle = 'rgba(15,23,42,0.78)';
              ctx.lineWidth = 3.5;
              ctx.lineJoin = 'round';
              ctx.strokeText(b.label, bx + bw * 0.5, by + bh + 16);
              ctx.fillText(b.label, bx + bw * 0.5, by + bh + 16);
            }
          });
        });

        zone.tents.forEach((t) => {
          drawList.push({
            y: (t.gy + 2) * TILE,
            draw: () => {
              const tx = (t.gx + 1) * TILE;
              const ty = (t.gy + 1.8) * TILE;
              ctx.fillStyle = 'rgba(0,0,0,0.2)';
              ctx.beginPath(); ctx.ellipse(tx, ty + 2, 52, 18, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = t.color;
              ctx.beginPath();
              ctx.moveTo(tx - 50, ty);
              ctx.lineTo(tx, ty - 74);
              ctx.lineTo(tx + 50, ty);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = t.stripe;
              ctx.beginPath();
              ctx.moveTo(tx - 16, ty);
              ctx.lineTo(tx, ty - 74);
              ctx.lineTo(tx + 16, ty);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#1e293b';
              ctx.beginPath();
              ctx.moveTo(tx - 14, ty);
              ctx.lineTo(tx, ty - 34);
              ctx.lineTo(tx + 14, ty);
              ctx.closePath();
              ctx.fill();
            }
          });
        });

        zone.picnics.forEach((p) => {
          drawList.push({
            y: (p.gy + 0.8) * TILE,
            draw: () => {
              const px = p.gx * TILE;
              const py = p.gy * TILE;
              ctx.fillStyle = '#92400e';
              roundRect(ctx, px - 6, py + 8, 60, 32, 8);
              ctx.fill();
              ctx.fillStyle = '#f8fafc';
              roundRect(ctx, px + 8, py + 10, 32, 26, 4);
              ctx.fill();
              if (!p.taken) {
                ctx.fillStyle = '#ffffff';
                ctx.font = '26px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(D.SNACKS[p.snack].emoji, px + 24, py + 18 + Math.sin(st.time * 4) * 2);
              }
            }
          });
        });

        zone.trees.forEach((tr) => {
          if (!tr.alive) return;
          drawList.push({
            y: tr.gy * TILE + 34,
            draw: () => {
              const cx = tr.gx * TILE + 24;
              const by = tr.gy * TILE + 38;
              const sway = Math.sin(st.time * 1.5 + tr.gx) * 3;
              ctx.fillStyle = 'rgba(0,0,0,0.22)';
              ctx.beginPath(); ctx.ellipse(cx, by, 26, 10, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#78350f';
              ctx.fillRect(cx - 8, by - 22, 16, 24);
              const greens = ['#15803d', '#16a34a', '#22c55e'];
              [0, 1, 2].forEach((tier) => {
                ctx.fillStyle = greens[tier];
                ctx.beginPath();
                ctx.moveTo(cx - 32 + tier * 6 + sway * tier * 0.4, by - 16 - tier * 20);
                ctx.lineTo(cx + sway * (tier + 1) * 0.5, by - 58 - tier * 20);
                ctx.lineTo(cx + 32 - tier * 6 + sway * tier * 0.4, by - 16 - tier * 20);
                ctx.closePath();
                ctx.fill();
              });
            }
          });
        });

        zone.berryBushes.forEach((b) => {
          drawList.push({
            y: b.gy * TILE + 30,
            draw: () => {
              const cx = b.gx * TILE + 24;
              const cy = b.gy * TILE + 24;
              ctx.fillStyle = '#16a34a';
              ctx.beginPath();
              ctx.arc(cx - 10, cy + 2, 15, 0, Math.PI * 2);
              ctx.arc(cx + 10, cy + 2, 15, 0, Math.PI * 2);
              ctx.arc(cx, cy - 8, 16, 0, Math.PI * 2);
              ctx.fill();
              if (b.hasBerry) {
                ctx.fillStyle = '#c084fc';
                [[-8, -4], [6, -1], [0, 8]].forEach(([dx, dy]) => {
                  ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 4.5, 0, Math.PI * 2); ctx.fill();
                });
              }
            }
          });
        });

        zone.rocks.forEach((rk) => {
          if (!rk.alive) return;
          drawList.push({
            y: rk.gy * TILE + 30,
            draw: () => {
              const cx = rk.gx * TILE + 24;
              const cy = rk.gy * TILE + 24;
              ctx.fillStyle = 'rgba(0,0,0,0.18)';
              ctx.beginPath(); ctx.ellipse(cx, cy + 10, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#94a3b8';
              ctx.beginPath(); ctx.ellipse(cx, cy, 20, 15, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#cbd5e1';
              ctx.beginPath(); ctx.ellipse(cx - 5, cy - 4, 9, 5, -0.3, 0, Math.PI * 2); ctx.fill();
            }
          });
        });

        zone.hideBushes.forEach((hb) => {
          drawList.push({
            y: hb.gy * TILE + 32,
            draw: () => {
              const cx = hb.gx * TILE + 24;
              const cy = hb.gy * TILE + 22;
              ctx.fillStyle = 'rgba(0,0,0,0.2)';
              ctx.beginPath(); ctx.ellipse(cx, cy + 14, 28, 10, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#15803d';
              ctx.beginPath();
              ctx.arc(cx - 14, cy + 4, 18, 0, Math.PI * 2);
              ctx.arc(cx + 14, cy + 4, 18, 0, Math.PI * 2);
              ctx.arc(cx, cy - 6, 20, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#22c55e';
              ctx.beginPath(); ctx.arc(cx - 6, cy - 9, 8, 0, Math.PI * 2); ctx.fill();
            }
          });
        });

        zone.signs.forEach((sg) => {
          drawList.push({
            y: sg.gy * TILE + 36,
            draw: () => {
              const cx = sg.gx * TILE + 24;
              const cy = sg.gy * TILE + 20;
              ctx.fillStyle = '#78350f';
              ctx.fillRect(cx - 4, cy, 8, 24);
              ctx.font = '800 10px system-ui, sans-serif';
              const boardW = Math.max(108, Math.ceil(ctx.measureText(sg.text).width) + 22);
              roundRect(ctx, cx - boardW * 0.5, cy - 22, boardW, 26, 6);
              ctx.fillStyle = '#fef3c7';
              ctx.fill();
              ctx.strokeStyle = '#92400e';
              ctx.lineWidth = 2;
              ctx.stroke();
              ctx.fillStyle = '#451a03';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'alphabetic';
              ctx.fillText(sg.text, cx, cy - 5);
            }
          });
        });

        // Non-walkable placed yard items
        if (zone.id === 'cabin') {
          slot.placedItems.forEach((pi) => {
            const def = D.BUILD_MAP[pi.type];
            if (!def || def.walkable) return;
            drawList.push({
              y: pi.gy * TILE + 34,
              draw: () => {
                const bx = pi.gx * TILE;
                const by = pi.gy * TILE;
                const cx = bx + 24;
                const cy = by + 24;
                if (pi.type === 'cherry_tree') {
                  const sway = Math.sin(st.time * 1.6 + pi.gx) * 2.5;
                  ctx.fillStyle = 'rgba(0,0,0,0.2)';
                  ctx.beginPath(); ctx.ellipse(cx, by + 38, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
                  ctx.fillStyle = '#78350f';
                  ctx.fillRect(cx - 5, by + 12, 10, 26);
                  ctx.fillStyle = '#f472b6';
                  ctx.beginPath(); ctx.arc(cx - 12 + sway * 0.6, by + 6, 13, 0, Math.PI * 2); ctx.fill();
                  ctx.beginPath(); ctx.arc(cx + 12 + sway * 0.6, by + 6, 13, 0, Math.PI * 2); ctx.fill();
                  ctx.fillStyle = '#f9a8d4';
                  ctx.beginPath(); ctx.arc(cx + sway, by - 5, 16, 0, Math.PI * 2); ctx.fill();
                  ctx.fillStyle = '#fce7f3';
                  ctx.beginPath(); ctx.arc(cx - 5 + sway, by - 9, 7, 0, Math.PI * 2); ctx.fill();
                  // Falling blossom petal
                  const pyOff = (st.time * 16 + pi.gx * 9) % 34;
                  ctx.fillStyle = '#fbcfe8';
                  ctx.beginPath(); ctx.arc(cx + Math.sin(st.time * 3 + pi.gy) * 14, by + 4 + pyOff, 2.2, 0, Math.PI * 2); ctx.fill();
                } else if (pi.type === 'cozy_tent') {
                  ctx.fillStyle = 'rgba(0,0,0,0.22)';
                  ctx.beginPath(); ctx.ellipse(cx, by + 38, 25, 8, 0, 0, Math.PI * 2); ctx.fill();
                  ctx.fillStyle = '#fb7185';
                  ctx.beginPath();
                  ctx.moveTo(cx - 24, by + 37);
                  ctx.lineTo(cx, by - 2);
                  ctx.lineTo(cx + 24, by + 37);
                  ctx.closePath();
                  ctx.fill();
                  ctx.fillStyle = '#fff1f2';
                  ctx.beginPath();
                  ctx.moveTo(cx - 8, by + 37);
                  ctx.lineTo(cx, by - 2);
                  ctx.lineTo(cx + 8, by + 37);
                  ctx.closePath();
                  ctx.fill();
                  ctx.fillStyle = '#1e293b';
                  ctx.beginPath();
                  ctx.moveTo(cx - 7, by + 37);
                  ctx.lineTo(cx, by + 17);
                  ctx.lineTo(cx + 7, by + 37);
                  ctx.closePath();
                  ctx.fill();
                  // Cute pennant flag on top
                  ctx.fillStyle = '#fde047';
                  ctx.beginPath();
                  ctx.moveTo(cx, by - 2);
                  ctx.lineTo(cx, by - 12);
                  ctx.lineTo(cx + 10, by - 8);
                  ctx.closePath();
                  ctx.fill();
                } else if (pi.type === 'duck_pond') {
                  ctx.fillStyle = '#94a3b8';
                  ctx.beginPath(); ctx.ellipse(cx, cy + 4, 24, 17, 0, 0, Math.PI * 2); ctx.fill();
                  const pg = ctx.createLinearGradient(cx, cy - 10, cx, cy + 18);
                  pg.addColorStop(0, '#7dd3fc');
                  pg.addColorStop(1, '#0284c7');
                  ctx.fillStyle = pg;
                  ctx.beginPath(); ctx.ellipse(cx, cy + 4, 20, 13.5, 0, 0, Math.PI * 2); ctx.fill();
                  // Animated ripples
                  const rip = (st.time * 10) % 10;
                  ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.7 - rip / 14)})`;
                  ctx.lineWidth = 1.5;
                  ctx.beginPath(); ctx.ellipse(cx - 4, cy + 4, 3 + rip * 1.1, 1.8 + rip * 0.65, 0, 0, Math.PI * 2); ctx.stroke();
                  // Lily pad
                  ctx.fillStyle = '#22c55e';
                  ctx.beginPath(); ctx.arc(cx + 8, cy + 9, 4.5, 0.4, Math.PI * 2 - 0.1); ctx.lineTo(cx + 8, cy + 9); ctx.fill();
                  // Cute bobbing duck
                  const dbob = Math.sin(st.time * 3.5 + pi.gx) * 1.4;
                  ctx.fillStyle = '#facc15';
                  ctx.beginPath(); ctx.ellipse(cx - 5, cy + 3 + dbob, 5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
                  ctx.beginPath(); ctx.arc(cx - 2, cy - 1 + dbob, 3.2, 0, Math.PI * 2); ctx.fill();
                  ctx.fillStyle = '#f97316';
                  ctx.fillRect(cx + 0.5, cy - 1.5 + dbob, 3, 1.8);
                } else if (pi.type === 'star_fountain') {
                  const pulse = 0.55 + Math.sin(st.time * 4) * 0.25;
                  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34);
                  halo.addColorStop(0, `rgba(253,224,71,${0.32 * pulse})`);
                  halo.addColorStop(1, 'rgba(253,224,71,0)');
                  ctx.fillStyle = halo;
                  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill();
                  // Basin
                  ctx.fillStyle = '#cbd5e1';
                  ctx.beginPath(); ctx.ellipse(cx, by + 30, 22, 12, 0, 0, Math.PI * 2); ctx.fill();
                  ctx.fillStyle = '#38bdf8';
                  ctx.beginPath(); ctx.ellipse(cx, by + 28, 17, 9, 0, 0, Math.PI * 2); ctx.fill();
                  // Pedestal
                  ctx.fillStyle = '#e2e8f0';
                  ctx.fillRect(cx - 5, by + 8, 10, 20);
                  // Arching water jets
                  ctx.strokeStyle = 'rgba(224,242,254,0.88)';
                  ctx.lineWidth = 2;
                  [-1, 1].forEach((side) => {
                    ctx.beginPath();
                    ctx.moveTo(cx, by + 10);
                    ctx.quadraticCurveTo(cx + side * 12, by + 2, cx + side * 13, by + 27);
                    ctx.stroke();
                  });
                  // Glowing star topper
                  ctx.fillStyle = '#fde047';
                  ctx.beginPath();
                  for (let k = 0; k < 10; k += 1) {
                    const ang = -Math.PI * 0.5 + (k * Math.PI) / 5 + Math.sin(st.time * 2) * 0.08;
                    const rr = k % 2 === 0 ? 8.5 : 4;
                    const px = cx + Math.cos(ang) * rr;
                    const py = by + 2 + Math.sin(ang) * rr;
                    if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                  }
                  ctx.closePath();
                  ctx.fill();
                  // Orbiting sparkle dots
                  for (let s = 0; s < 3; s += 1) {
                    const sa = st.time * 2.5 + (s * Math.PI * 2) / 3;
                    ctx.fillStyle = s % 2 === 0 ? '#ffffff' : '#fef08a';
                    ctx.beginPath();
                    ctx.arc(cx + Math.cos(sa) * 16, by + 12 + Math.sin(sa) * 7, 2.1, 0, Math.PI * 2);
                    ctx.fill();
                  }
                } else if (pi.type === 'rainbow_slide') {
                  ctx.fillStyle = 'rgba(0,0,0,0.2)';
                  ctx.beginPath(); ctx.ellipse(cx, by + 39, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
                  // Ladder & frame on left
                  ctx.strokeStyle = '#92400e';
                  ctx.lineWidth = 3.5;
                  ctx.beginPath(); ctx.moveTo(bx + 8, by + 38); ctx.lineTo(bx + 12, by + 4); ctx.stroke();
                  ctx.beginPath(); ctx.moveTo(bx + 18, by + 38); ctx.lineTo(bx + 18, by + 4); ctx.stroke();
                  ctx.lineWidth = 2;
                  [14, 22, 30].forEach((ry) => {
                    ctx.beginPath(); ctx.moveTo(bx + 9, by + ry); ctx.lineTo(bx + 18, by + ry); ctx.stroke();
                  });
                  // Sweeping rainbow chute
                  const rCols = ['#fb7185', '#facc15', '#4ade80', '#38bdf8'];
                  rCols.forEach((col, i) => {
                    ctx.strokeStyle = col;
                    ctx.lineWidth = 4.2;
                    ctx.beginPath();
                    ctx.moveTo(bx + 14, by + 5 + i * 3);
                    ctx.bezierCurveTo(bx + 26, by + 6 + i * 3, bx + 28, by + 30 + i * 2.5, bx + 44, by + 34 + i * 1.6);
                    ctx.stroke();
                  });
                  // Top platform cap
                  ctx.fillStyle = '#f59e0b';
                  roundRect(ctx, bx + 7, by + 1, 14, 6, 3);
                  ctx.fill();
                } else if (pi.type === 'treehouse') {
                  ctx.fillStyle = 'rgba(0,0,0,0.24)';
                  ctx.beginPath(); ctx.ellipse(cx, by + 40, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
                  // Trunk
                  ctx.fillStyle = '#78350f';
                  ctx.fillRect(cx - 8, by + 12, 16, 28);
                  // Rope ladder
                  ctx.strokeStyle = '#fef3c7';
                  ctx.lineWidth = 1.6;
                  ctx.beginPath();
                  ctx.moveTo(cx - 5, by + 16); ctx.lineTo(cx - 5, by + 38);
                  ctx.moveTo(cx + 5, by + 16); ctx.lineTo(cx + 5, by + 38);
                  [21, 27, 33].forEach((ly) => { ctx.moveTo(cx - 5, by + ly); ctx.lineTo(cx + 5, by + ly); });
                  ctx.stroke();
                  // Cozy cabin platform
                  ctx.fillStyle = '#b45309';
                  roundRect(ctx, bx + 4, by - 4, 40, 22, 5);
                  ctx.fill();
                  ctx.strokeStyle = '#451a03';
                  ctx.lineWidth = 1.5;
                  ctx.stroke();
                  // Glowing window
                  ctx.fillStyle = '#fde047';
                  roundRect(ctx, cx - 7, by + 1, 14, 11, 3);
                  ctx.fill();
                  // Leafy roof
                  ctx.fillStyle = '#16a34a';
                  ctx.beginPath();
                  ctx.arc(cx - 12, by - 6, 13, 0, Math.PI * 2);
                  ctx.arc(cx + 12, by - 6, 13, 0, Math.PI * 2);
                  ctx.arc(cx, by - 14, 15, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.fillStyle = '#4ade80';
                  ctx.beginPath();
                  ctx.arc(cx - 5, by - 17, 7, 0, Math.PI * 2);
                  ctx.fill();
                } else {
                  ctx.fillStyle = '#ffffff';
                  ctx.font = pi.type === 'campfire' ? '34px system-ui, sans-serif' : '32px system-ui, sans-serif';
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillText(def.emoji, cx, by + 22);
                }
              }
            });
          });
        }

        // Villagers
        zone.npcs.forEach((n) => {
          const v = D.VILLAGERS[n.id];
          if (!v) return;
          drawList.push({
            y: n.gy * TILE + 12,
            draw: () => {
              const cx = n.gx * TILE;
              const cy = n.gy * TILE;
              ctx.fillStyle = 'rgba(0,0,0,0.22)';
              ctx.beginPath(); ctx.ellipse(cx, cy + 12, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.font = '38px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(v.emoji, cx, cy - 6 + Math.sin(st.time * 3 + n.gx) * 2);
              ctx.fillStyle = '#ffffff';
              ctx.font = '800 11px system-ui, sans-serif';
              ctx.strokeStyle = 'rgba(15,23,42,0.75)';
              ctx.lineWidth = 3;
              ctx.strokeText(v.name, cx, cy - 34);
              ctx.fillText(v.name, cx, cy - 34);

              // Floating Quest Badge (! ready to claim / 💬 available), skip shopkeeper barnaby
              if (n.id !== 'barnaby' && typeof D.getDailyQuest === 'function') {
                const q = D.getDailyQuest(n.id, slot.day || 1);
                const qDone = slot.quests && slot.quests[`${n.id}Done`];
                if (q && !qDone) {
                  const fishCount = Object.values((slot.inventory && slot.inventory.fish) || {}).reduce((a, b) => a + b, 0);
                  const haveCount = q.need === 'any_fish' ? fishCount : ((slot.inventory && slot.inventory[q.need]) || 0);
                  const ready = haveCount >= q.count;
                  const by = cy - 54 + Math.sin(st.time * 5 + n.gx) * 3;
                  ctx.save();
                  if (ready) {
                    ctx.fillStyle = '#facc15';
                    ctx.strokeStyle = '#92400e';
                    ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(cx, by, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#451a03';
                    ctx.font = '900 16px system-ui, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('!', cx, by + 1);
                  } else {
                    ctx.fillStyle = 'rgba(255,255,255,0.92)';
                    ctx.strokeStyle = '#0f172a';
                    ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(cx, by, 11.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#0f172a';
                    ctx.font = '13px system-ui, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('💬', cx, by + 1);
                  }
                  ctx.restore();
                }
              }
            }
          });
        });

        // Ranger Rick
        if (zone.ranger) {
          const r = zone.ranger;
          drawList.push({
            y: r.y + 12,
            draw: () => {
              drawAvatar(r.x, r.y, { ears: 'none', skinColor: '#fde2cc', shirtColor: '#15803d', hairColor: '#78350f' }, 'ranger', st.time * 8, true, false, 0, 'none');
              if (r.alert === 'chase') {
                ctx.fillStyle = '#f43f5e';
                ctx.font = '900 28px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('!', r.x, r.y - 58);
              }
            }
          });
        }

        // Player
        drawList.push({
          y: player.y + 12,
          draw: () => drawAvatar(
            player.x,
            player.y,
            slot.avatar,
            slot.equippedDisguise,
            player.walkPhase,
            player.moving,
            player.hidden,
            player.jumpZ,
            (slot.avatar && slot.avatar.back) || 'none'
          )
        });

        drawList.sort((a, b) => a.y - b.y);
        drawList.forEach((item) => item.draw());

        // Particles & Popups
        particles.forEach((p) => {
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        });
        ctx.globalAlpha = 1;
        popups.forEach((pop) => {
          ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
          ctx.font = '900 15px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = 'rgba(15,23,42,0.85)';
          ctx.lineWidth = 4;
          ctx.strokeText(pop.text, pop.x, pop.y);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, pop.x, pop.y);
        });
        ctx.globalAlpha = 1;

        // Cozy Sunset / Twilight ambient tint + Campfire/Lantern radial light pools!
        const dusk = Math.max(0, (slot.timeOfDay - 0.58) / 0.42);
        if (dusk > 0.02) {
          ctx.fillStyle = `rgba(30, 27, 75, ${dusk * 0.48})`;
          ctx.fillRect(0, 0, D.ZONE_COLS * TILE, D.ZONE_ROWS * TILE);
          if (zone.id === 'cabin') {
            slot.placedItems.forEach((pi) => {
              const def = D.BUILD_MAP[pi.type];
              if (!def || !def.glow) return;
              const gx = pi.gx * TILE + 24;
              const gy = pi.gy * TILE + 24;
              const lg = ctx.createRadialGradient(gx, gy, 8, gx, gy, def.glow);
              lg.addColorStop(0, `rgba(254, 240, 138, ${0.42 * dusk})`);
              lg.addColorStop(1, 'rgba(254, 240, 138, 0)');
              ctx.fillStyle = lg;
              ctx.beginPath(); ctx.arc(gx, gy, def.glow, 0, Math.PI * 2); ctx.fill();
            });
          }
        }

        ctx.restore();

        // Floating Virtual Joystick ring (when dragging on left side)
        if (st.joy.active && !st.buildMode) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.fillStyle = 'rgba(15,23,42,0.28)';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(st.joy.originX, st.joy.originY, 46, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.beginPath(); ctx.arc(st.joy.curX, st.joy.curY, 20, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      function placeAtTile(gx, gy) {
        const slot = getSlot();
        if (!slot) return;
        const res = window.PVBuilder.placeOrRemove(slot, gx, gy, st.buildTool);
        if (res.ok) {
          window.PVAudio.playBuild();
          markGuide(slot, 'build');
          spawnParticles(gx * TILE + 24, gy * TILE + 24, 8, ['#fde047', '#4ade80', '#ffffff'], 40, 110, 40);
          safeCb('onSave');
          safeCb('onBuildChanged');
        } else if (res.reason) {
          safeCb('onToast', res.reason);
        }
      }

      function onPointerDown(e) {
        if (st.paused) return;
        e.preventDefault();
        window.PVAudio.unlock();
        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;

        if (st.buildMode) {
          const wx = sx - (st.width * 0.5 - st.camX);
          const wy = sy - (st.height * 0.5 - st.camY);
          const gx = Math.floor(wx / TILE);
          const gy = Math.floor(wy / TILE);
          if (window.PVBuilder.inYard(gx, gy)) {
            st.buildCursorGx = gx;
            st.buildCursorGy = gy;
          }
          placeAtTile(gx, gy);
          return;
        }

        // Virtual joystick or tap-to-walk
        st.joy.active = true;
        st.joy.pointerId = e.pointerId;
        st.joy.originX = sx;
        st.joy.originY = sy;
        st.joy.curX = sx;
        st.joy.curY = sy;
        st.joy.dx = 0;
        st.joy.dy = 0;
        st.joy.moved = false;
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        }
      }

      function onPointerMove(e) {
        if (!st.joy.active || e.pointerId !== st.joy.pointerId) return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const dx = sx - st.joy.originX;
        const dy = sy - st.joy.originY;
        const d = Math.hypot(dx, dy);
        if (d > 12) {
          st.joy.moved = true;
          st.walkTarget = null;
          st.walkStuckTimer = 0;
        }
        const maxR = 46;
        const scale = d > maxR ? maxR / d : 1;
        st.joy.curX = st.joy.originX + dx * scale;
        st.joy.curY = st.joy.originY + dy * scale;
        st.joy.dx = (dx * scale) / maxR;
        st.joy.dy = (dy * scale) / maxR;
      }

      function onPointerUp(e) {
        if (e.pointerId !== st.joy.pointerId) return;
        const wasTap = !st.joy.moved && !st.buildMode && !st.paused;
        st.joy.active = false;
        st.joy.pointerId = null;
        st.joy.dx = 0;
        st.joy.dy = 0;
        st.joy.moved = false;
        if (wasTap) {
          const rect = canvas.getBoundingClientRect();
          const sx = e.clientX - rect.left;
          const sy = e.clientY - rect.top;
          let wx = sx - (st.width * 0.5 - st.camX);
          let wy = sy - (st.height * 0.5 - st.camY);
          if (Math.hypot(wx - player.x, wy - player.y) < 42 && getNearestAction()) {
            triggerAction();
          } else {
            wx = Math.max(TILE, Math.min((D.ZONE_COLS - 1) * TILE, wx));
            wy = Math.max(TILE * 1.2, Math.min((D.ZONE_ROWS - 1) * TILE, wy));
            st.walkTarget = { x: wx, y: wy, timer: 4.5 };
            st.walkStuckTimer = 0;
          }
        }
      }

      function onKeyDown(e) {
        st.keys[e.code] = true;
        if ((e.code === 'Space' || e.code === 'KeyE') && !st.paused && !st.buildMode) {
          triggerAction();
        }
      }
      function onKeyUp(e) { st.keys[e.code] = false; }

      function loop(ts) {
        if (st.destroyed) return;
        const dt = Math.min(0.05, st.lastTs ? (ts - st.lastTs) / 1000 : 0.016);
        st.lastTs = ts;
        update(dt);
        render();
        st.rafId = window.requestAnimationFrame(loop);
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);

      resize();
      syncFromSlot();
      st.rafId = window.requestAnimationFrame(loop);

      return {
        syncFromSlot,
        triggerAction,
        setPaused(p) {
          st.paused = !!p;
          st.joy.active = false; st.joy.dx = 0; st.joy.dy = 0; st.joy.moved = false;
          if (st.paused) { st.walkTarget = null; st.walkStuckTimer = 0; }
        },
        setBuildMode(on, tool) {
          st.buildMode = !!on;
          if (tool) st.buildTool = tool;
          st.joy.active = false; st.joy.dx = 0; st.joy.dy = 0; st.joy.moved = false;
          if (st.buildMode) {
            const yr = D.YARD_RECT;
            st.buildCursorGx = Math.max(yr.x1, Math.min(yr.x2, st.buildCursorGx));
            st.buildCursorGy = Math.max(yr.y1, Math.min(yr.y2, st.buildCursorGy));
            st.buildCursorActive = !!(window.PVGamepad && window.PVGamepad.isConnected && window.PVGamepad.isConnected());
            st.buildCursorDir = '';
            st.buildCursorTimer = 0;
            st.walkTarget = null;
            st.walkStuckTimer = 0;
          }
        },
        setBuildTool(tool) { st.buildTool = tool; },
        getZone() { return currentZone(); },
        warpHome,
        destroy() {
          st.destroyed = true;
          window.cancelAnimationFrame(st.rafId);
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          canvas.removeEventListener('pointerup', onPointerUp);
          canvas.removeEventListener('pointercancel', onPointerUp);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
        }
      };
    }
  };
})();
