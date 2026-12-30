(function () {
  'use strict';

  const D = window.PVData;

  window.PVFishing = {
    open(overlay, slot, audio, onClose, onSave) {
      const rod = D.ROD_LEVELS.find((r) => r.level === slot.rodLevel) || D.ROD_LEVELS[0];
      let phase = 'cast'; // 'cast' | 'wait' | 'bite' | 'reel' | 'caught'
      let timer = 0;
      let biteAt = 1.6 + Math.random() * 1.9;
      let reelPos = 0.5;
      let reelDir = 1;
      let targetStart = 0.5 - rod.zoneWidth * 0.5;
      let progress = 35;
      let rafId = 0;
      let lastTs = 0;
      let closed = false;

      function pickFish() {
        let roll = Math.random();
        roll = Math.max(0, roll - rod.rareBonus * 0.25);
        // Sort rare first when bonus active
        let acc = 0;
        for (let i = 0; i < D.FISH_SPECIES.length; i += 1) {
          acc += D.FISH_SPECIES[i].rarity;
          if (roll <= acc) return D.FISH_SPECIES[i];
        }
        return D.FISH_SPECIES[0];
      }

      let currentFish = pickFish();

      function cleanup() {
        closed = true;
        if (rafId) window.cancelAnimationFrame(rafId);
      }

      function render() {
        overlay.classList.remove('hidden');
        if (phase === 'cast') {
          overlay.innerHTML = `
            <div class="pv-modal fishing-modal">
              <div class="pv-modal-emoji">🎣🌊</div>
              <h2>Sparkle Lake Pier</h2>
              <p>Using <strong>${rod.emoji} ${rod.name}</strong> — cast your bobber and watch for a splash!</p>
              <div class="pv-modal-actions">
                <button type="button" class="pv-btn primary" data-role="cast">Cast Bobber!</button>
                <button type="button" class="pv-btn" data-role="close">Leave Pier</button>
              </div>
            </div>
          `;
          overlay.querySelector('[data-role="cast"]').addEventListener('click', () => {
            audio.unlock();
            audio.playFishCast();
            phase = 'wait';
            timer = 0;
            biteAt = 1.3 + Math.random() * 1.7;
            currentFish = pickFish();
            render();
          });
          overlay.querySelector('[data-role="close"]').addEventListener('click', () => {
            cleanup();
            onClose();
          });
        } else if (phase === 'wait' || phase === 'bite') {
          const isBite = phase === 'bite';
          overlay.innerHTML = `
            <div class="pv-modal fishing-modal">
              <div class="pv-pond ${isBite ? 'splashing' : ''}" style="cursor:pointer;">
                <div class="pv-bobber ${isBite ? 'bite' : ''}">🔴</div>
                <div class="pv-ripple"></div>
                <div class="pv-pond-msg">${isBite ? '❗ TAP NOW! ❗' : 'Waiting for a nibble...'}</div>
              </div>
              <div class="pv-modal-actions">
                <button type="button" class="pv-btn ${isBite ? 'accent' : 'primary'}" data-role="hook">${isBite ? 'HOOK IT!' : 'Pull Line'}</button>
                <button type="button" class="pv-btn" data-role="close">Cancel</button>
              </div>
            </div>
          `;
          const handleHook = () => {
            if (phase === 'bite') {
              audio.playBounce();
              phase = 'reel';
              reelPos = 0.5;
              reelDir = 1;
              progress = 38;
              targetStart = 0.25 + Math.random() * (0.5 - rod.zoneWidth * 0.5);
              if (targetStart + rod.zoneWidth > 0.92) targetStart = 0.92 - rod.zoneWidth;
              render();
            } else {
              phase = 'cast';
              render();
            }
          };
          overlay.querySelector('[data-role="hook"]').addEventListener('click', handleHook);
          const pondEl = overlay.querySelector('.pv-pond');
          if (pondEl) {
            pondEl.addEventListener('click', () => {
              if (phase === 'bite') handleHook();
            });
          }
          overlay.querySelector('[data-role="close"]').addEventListener('click', () => {
            cleanup();
            onClose();
          });
        } else if (phase === 'reel') {
          overlay.innerHTML = `
            <div class="pv-modal fishing-modal">
              <div class="pv-modal-emoji">🐟💨</div>
              <h2>Reel It In!</h2>
              <p>Tap <strong>REEL!</strong> when the bobber is inside the green bar!</p>
              <div class="pv-reel-track" style="cursor:pointer;">
                <div class="pv-reel-zone" style="left:${targetStart * 100}%;width:${rod.zoneWidth * 100}%;"></div>
                <div class="pv-reel-marker" data-role="marker" style="left:${reelPos * 100}%;"></div>
              </div>
              <div class="pv-progress-bg"><div class="pv-progress-fill" data-role="prog" style="width:${progress}%;"></div></div>
              <div class="pv-modal-actions">
                <button type="button" class="pv-btn primary big" data-role="reel-tap">REEL!</button>
                <button type="button" class="pv-btn" data-role="close">Cancel</button>
              </div>
            </div>
          `;
          const handleReelTap = () => {
            const inside = reelPos >= targetStart && reelPos <= targetStart + rod.zoneWidth;
            if (inside) {
              progress = Math.min(100, progress + 32);
              audio.playCoin();
              targetStart = Math.max(0.08, Math.min(0.92 - rod.zoneWidth, Math.random() * (0.84 - rod.zoneWidth) + 0.08));
              const zoneEl = overlay.querySelector('.pv-reel-zone');
              if (zoneEl) zoneEl.style.left = `${targetStart * 100}%`;
              if (progress >= 100) {
                finishCatch();
              }
            } else {
              progress = Math.max(8, progress - 7);
              audio.playClick();
            }
          };
          overlay.querySelector('[data-role="reel-tap"]').addEventListener('click', handleReelTap);
          const trackEl = overlay.querySelector('.pv-reel-track');
          if (trackEl) trackEl.addEventListener('click', handleReelTap);
          overlay.querySelector('[data-role="close"]').addEventListener('click', () => {
            cleanup();
            onClose();
          });
        } else if (phase === 'caught') {
          const size = currentFish._caughtSize;
          overlay.innerHTML = `
            <div class="pv-modal fishing-modal">
              <div class="pv-modal-emoji" style="font-size:3.2rem;">${currentFish.emoji}✨</div>
              <h2>Caught a ${currentFish.name}!</h2>
              <p>Size: <strong>${size} cm</strong> • Worth <strong>${currentFish.price} Pinecoins</strong> at Barnaby's Shop!</p>
              <div class="pv-modal-actions">
                <button type="button" class="pv-btn primary" data-role="again">Fish Again!</button>
                <button type="button" class="pv-btn" data-role="close">Done</button>
              </div>
            </div>
          `;
          overlay.querySelector('[data-role="again"]').addEventListener('click', () => {
            audio.playClick();
            phase = 'cast';
            render();
          });
          overlay.querySelector('[data-role="close"]').addEventListener('click', () => {
            cleanup();
            onClose();
          });
        }
      }

      function finishCatch() {
        const size = Math.round(currentFish.minCm + Math.random() * (currentFish.maxCm - currentFish.minCm));
        currentFish = Object.assign({}, currentFish, { _caughtSize: size });
        slot.inventory.fish[currentFish.id] = (slot.inventory.fish[currentFish.id] || 0) + 1;
        const j = slot.journal[currentFish.id] || { count: 0, bestSize: 0 };
        j.count += 1;
        j.bestSize = Math.max(j.bestSize, size);
        slot.journal[currentFish.id] = j;
        audio.playCatch();
        onSave();
        phase = 'caught';
        render();
      }

      function loop(ts) {
        if (closed) return;
        const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
        lastTs = ts;

        // Bluetooth Controller support inside pier fishing modal
        const gpApi = window.PVGamepad;
        if (gpApi && gpApi.isConnected && gpApi.isConnected()) {
          if (typeof gpApi.poll === 'function') gpApi.poll();
          if (gpApi.consumePress('b')) {
            const closeBtn = overlay.querySelector('[data-role="close"]');
            if (closeBtn) closeBtn.click();
            else { cleanup(); onClose(); }
            return;
          }
          if (gpApi.consumePress('a')) {
            if (phase === 'cast') {
              const castBtn = overlay.querySelector('[data-role="cast"]');
              if (castBtn) castBtn.click();
            } else if (phase === 'bite') {
              const hookBtn = overlay.querySelector('[data-role="hook"]');
              if (hookBtn) hookBtn.click();
            } else if (phase === 'reel') {
              const reelBtn = overlay.querySelector('[data-role="reel-tap"]');
              if (reelBtn) reelBtn.click();
            } else if (phase === 'caught') {
              const againBtn = overlay.querySelector('[data-role="again"]');
              if (againBtn) againBtn.click();
            }
          }
        }

        if (phase === 'wait') {
          timer += dt;
          if (timer >= biteAt) {
            phase = 'bite';
            timer = 0;
            audio.playFishBite();
            render();
          }
        } else if (phase === 'bite') {
          timer += dt;
          if (timer >= 4.0) {
            phase = 'cast';
            render();
          }
        } else if (phase === 'reel') {
          const speed = 0.68;
          reelPos += reelDir * speed * dt;
          if (reelPos >= 0.96) { reelPos = 0.96; reelDir = -1; }
          if (reelPos <= 0.04) { reelPos = 0.04; reelDir = 1; }
          progress = Math.max(8, progress - dt * 3.5);
          const mk = overlay.querySelector('[data-role="marker"]');
          const pg = overlay.querySelector('[data-role="prog"]');
          if (mk) mk.style.left = `${reelPos * 100}%`;
          if (pg) pg.style.width = `${progress}%`;
        }
        rafId = window.requestAnimationFrame(loop);
      }

      render();
      rafId = window.requestAnimationFrame(loop);
      return { close: cleanup };
    }
  };
})();
