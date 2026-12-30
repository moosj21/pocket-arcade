(function () {
  'use strict';

  const D = window.PVData || {};
  const Storage = window.PVStorage;
  const Audio = window.PVAudio;
  const UI = window.PVUI;

  const $ = (id) => document.getElementById(id);

  const el = {
    titleScreen: $('title-screen'),
    gameScreen: $('game-screen'),
    slotGrid: $('slot-grid'),
    offlineBadge: $('offline-badge'),
    titleGamepad: $('title-gamepad'),
    titleSoundBtn: $('title-sound-btn'),
    canvas: $('game-canvas'),
    hudZone: $('hud-zone'),
    hudClock: $('hud-clock'),
    hudCoins: $('hud-coins'),
    hudBoost: $('hud-boost'),
    hudGamepad: $('hud-gamepad'),
    hudDisguisePill: $('hud-disguise-pill'),
    btnGuide: $('btn-guide'),
    btnOptions: $('btn-options'),
    btnBag: $('btn-bag'),
    btnBuild: $('btn-build'),
    btnDisguise: $('btn-disguise'),
    btnJournal: $('btn-journal'),
    btnHome: $('btn-home'),
    goalBanner: $('goal-banner'),
    goalToggle: $('goal-toggle'),
    goalHide: $('goal-hide'),
    goalEmoji: $('goal-emoji'),
    goalText: $('goal-text'),
    goalHint: $('goal-hint'),
    actionBtn: $('action-btn'),
    actionIcon: $('action-icon'),
    actionLabel: $('action-label'),
    buildBar: $('build-bar'),
    buildItems: $('build-items'),
    buildErase: $('build-erase'),
    buildCraft: $('build-craft'),
    buildDone: $('build-done'),
    toast: $('toast'),
    overlay: $('modal-overlay')
  };

  let engine = null;
  let activeSlot = null;
  let buildMode = false;
  let buildTool = 'wood_floor';
  let goalExpanded = false;
  let pendingDeleteIdx = -1;
  let toastTimer = 0;
  let hudTimer = 0;
  let lastActionKey = '';
  let gpFocusEl = null;
  let gpFocusIdx = 0;
  let gpNavDir = '';
  let gpNavTimer = 0;
  let gpLastTs = 0;
  let gpRafId = 0;

  const ZONE_LABELS = {
    cabin: '🏡 Cabin Yard',
    campground: '⛺ Campground',
    lake: '🌊 Sparkle Lake'
  };

  function getZoneLabel(zone) {
    if (!zone) return ZONE_LABELS.cabin;
    if (zone.name) {
      const icon = zone.id === 'lake' ? '🌊' : zone.id === 'campground' ? '⛺' : '🏡';
      return `${icon} ${zone.name}`;
    }
    return ZONE_LABELS[zone.id] || ZONE_LABELS.cabin;
  }

  function formatClock(timeOfDay) {
    const t = Math.max(0, Math.min(1, Number(timeOfDay) || 0));
    const totalMinutes = Math.floor((6 + t * 16) * 60);
    const hrs = Math.floor(totalMinutes / 60);
    const mins = Math.floor((totalMinutes % 60) / 10) * 10;
    const ampm = hrs >= 12 ? 'PM' : 'AM';
    const hr12 = hrs % 12 === 0 ? 12 : hrs % 12;
    const icon = t < 0.55 ? '☀️' : t < 0.78 ? '🌇' : '🌙';
    return `${icon} ${hr12}:${mins < 10 ? '0' : ''}${mins} ${ampm}`;
  }

  function showToast(msg) {
    if (!msg) return;
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      el.toast.classList.add('hidden');
    }, 2800);
  }

  function updateSoundButton() {
    if (!el.titleSoundBtn) return;
    el.titleSoundBtn.textContent = Audio.isMuted() ? '🔇' : '🔊';
  }

  function saveSlot() {
    if (!activeSlot) return;
    Storage.saveActiveSlot(activeSlot);
    updateHud();
  }

  function getNextGoalStep() {
    if (!activeSlot) return null;
    const steps = Array.isArray(D.GUIDE_STEPS) ? D.GUIDE_STEPS : [];
    const done = activeSlot.guideDone || {};
    for (let i = 0; i < steps.length; i += 1) {
      if (!done[steps[i].id]) return steps[i];
    }
    return null;
  }

  function updateGoalBanner() {
    if (!activeSlot || buildMode) {
      el.goalBanner.classList.add('hidden');
      return;
    }
    const showGuide = !activeSlot.options || activeSlot.options.showGuide !== false;
    const next = getNextGoalStep();
    if (!showGuide || !next) {
      el.goalBanner.classList.add('hidden');
      return;
    }
    el.goalBanner.classList.remove('hidden');
    el.goalEmoji.textContent = next.emoji || '⭐';
    el.goalText.textContent = `Next: ${next.text}`;
    el.goalHint.textContent = next.hint || '';
    el.goalHint.classList.toggle('hidden', !goalExpanded);
  }

  function updateHud() {
    if (!activeSlot) return;
    const z = engine && engine.getZone ? engine.getZone() : { id: activeSlot.zone || 'cabin' };
    el.hudZone.textContent = getZoneLabel(z);
    el.hudClock.textContent = `Day ${activeSlot.day || 1} • ${formatClock(activeSlot.timeOfDay)}`;
    el.hudCoins.textContent = `🪙 ${activeSlot.coins || 0}`;

    const boost = Math.ceil(activeSlot.speedBoostTimer || 0);
    if (boost > 0) {
      el.hudBoost.classList.remove('hidden');
      el.hudBoost.textContent = `⚡ ${boost}s`;
    } else {
      el.hudBoost.classList.add('hidden');
    }

    const dMap = D.DISGUISE_MAP || {};
    const dis = dMap[activeSlot.equippedDisguise] || dMap.none || { emoji: '🧢', name: 'Camper' };
    const shortName = String(dis.name || 'Camper').split(' ')[0];
    el.hudDisguisePill.textContent = `${dis.emoji} ${shortName}`;
    el.btnBuild.classList.toggle('active', buildMode);

    updateGoalBanner();
  }

  function updateActionHint(act) {
    if (!act || buildMode || !el.overlay.classList.contains('hidden')) {
      if (lastActionKey !== '') {
        lastActionKey = '';
        el.actionBtn.classList.add('hidden');
      }
      return;
    }
    const key = `${act.kind}:${act.label}:${act.icon}`;
    if (key !== lastActionKey) {
      lastActionKey = key;
      el.actionIcon.textContent = act.icon || '⚡';
      el.actionLabel.textContent = act.label || 'ACT';
      el.actionBtn.classList.remove('hidden');
    }
  }

  function renderBuildToolbar() {
    if (!activeSlot) return;
    const crafted = activeSlot.crafted || {};
    const items = Array.isArray(D.BUILD_ITEMS) ? D.BUILD_ITEMS : [];
    const owned = items.filter((it) => (crafted[it.id] || 0) > 0);

    if (buildTool !== 'erase' && (!crafted[buildTool] || crafted[buildTool] <= 0)) {
      buildTool = owned.length ? owned[0].id : 'erase';
      if (engine && engine.setBuildTool) engine.setBuildTool(buildTool);
    }

    el.buildErase.classList.toggle('active', buildTool === 'erase');

    if (!owned.length) {
      el.buildItems.innerHTML = '<div class="pv-build-empty">No spare items yet — tap 🔨 Craft More!</div>';
      return;
    }
    el.buildItems.innerHTML = owned.map((it) => `
      <button type="button" class="pv-build-slot ${buildTool === it.id ? 'active' : ''}" data-btool="${it.id}">
        <span class="bi-emoji">${it.emoji}</span>
        <span>${UI.escapeHtml(it.name)}</span>
        <small>×${crafted[it.id]}</small>
      </button>
    `).join('');
    el.buildItems.querySelectorAll('[data-btool]').forEach((b) => {
      b.addEventListener('click', () => {
        Audio.playClick();
        buildTool = b.dataset.btool;
        if (engine && engine.setBuildTool) engine.setBuildTool(buildTool);
        renderBuildToolbar();
      });
    });
  }

  function cycleBuildTool(dir) {
    if (!activeSlot || !buildMode) return;
    const crafted = activeSlot.crafted || {};
    const items = Array.isArray(D.BUILD_ITEMS) ? D.BUILD_ITEMS : [];
    const toolIds = items.filter((it) => (crafted[it.id] || 0) > 0).map((it) => it.id);
    toolIds.push('erase');
    let idx = toolIds.indexOf(buildTool);
    if (idx === -1) idx = 0;
    const step = dir < 0 ? -1 : 1;
    buildTool = toolIds[(idx + step + toolIds.length) % toolIds.length];
    Audio.playClick();
    if (engine && engine.setBuildTool) engine.setBuildTool(buildTool);
    renderBuildToolbar();
    const activeBtn = buildTool === 'erase'
      ? el.buildErase
      : el.buildItems.querySelector(`[data-btool="${buildTool}"]`);
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      try { activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' }); } catch (_) {}
    }
  }

  function setBuildMode(on) {
    if (on && activeSlot && activeSlot.zone !== 'cabin') {
      showToast('Head to Cabin Yard to decorate! Tap 🏠 to warp home!');
      return;
    }
    buildMode = !!on;
    el.buildBar.classList.toggle('hidden', !buildMode);
    if (buildMode) {
      updateActionHint(null);
      renderBuildToolbar();
    }
    if (engine && engine.setBuildMode) engine.setBuildMode(buildMode, buildTool);
    updateHud();
  }

  function closeModal() {
    el.overlay.classList.add('hidden');
    el.overlay.innerHTML = '';
    if (engine && engine.setPaused) engine.setPaused(false);
    updateHud();
  }

  function openPausedModal(fn) {
    if (engine && engine.setPaused) engine.setPaused(true);
    updateActionHint(null);
    fn();
  }

  function openEditAvatar() {
    if (!activeSlot) return;
    openPausedModal(() => {
      UI.openAvatarCreator(
        el.overlay,
        Storage.getActiveSlotIndex(),
        (name, avatar) => {
          activeSlot.name = name;
          activeSlot.avatar = Object.assign({}, activeSlot.avatar, avatar);
          saveSlot();
          if (engine && engine.syncFromSlot) engine.syncFromSlot();
          showToast(`Looking great, ${name}! ✨`);
          closeModal();
        },
        closeModal,
        activeSlot
      );
    });
  }

  function warpHome() {
    if (!engine) return;
    setBuildMode(false);
    if (engine.warpHome) {
      engine.warpHome();
    } else if (activeSlot) {
      activeSlot.zone = 'cabin';
      activeSlot.px = 16 * 48 + 24;
      activeSlot.py = 12 * 48 + 24;
      if (engine.syncFromSlot) engine.syncFromSlot();
      saveSlot();
      showToast('Warped home to Cabin Yard! 🏡');
    }
    updateHud();
  }

  function openFishModal() {
    if (!window.PVFishing || !activeSlot) return;
    openPausedModal(() => {
      const prevTotal = Object.values(activeSlot.journal || {}).reduce((acc, j) => acc + (j.count || 0), 0);
      window.PVFishing.open(
        el.overlay,
        activeSlot,
        Audio,
        () => {
          const newTotal = Object.values(activeSlot.journal || {}).reduce((acc, j) => acc + (j.count || 0), 0);
          if (newTotal > prevTotal) {
            if (!activeSlot.guideDone) activeSlot.guideDone = {};
            activeSlot.guideDone.fish = true;
            saveSlot();
          }
          closeModal();
        },
        () => {
          if (!activeSlot.guideDone) activeSlot.guideDone = {};
          activeSlot.guideDone.fish = true;
          saveSlot();
        }
      );
    });
  }

  function openShopModal() {
    openPausedModal(() => {
      UI.openShop(el.overlay, activeSlot, Audio, closeModal, saveSlot, showToast);
    });
  }

  function openCraftModal() {
    openPausedModal(() => {
      UI.openCraft(el.overlay, activeSlot, Audio, () => {
        closeModal();
        if (buildMode) renderBuildToolbar();
      }, () => {
        saveSlot();
        if (buildMode) renderBuildToolbar();
      });
    });
  }

  function openDisguiseModal() {
    openPausedModal(() => {
      UI.openDisguises(el.overlay, activeSlot, Audio, closeModal, saveSlot, openEditAvatar);
    });
  }

  function openBagModal() {
    openPausedModal(() => {
      UI.openBag(el.overlay, activeSlot, Audio, closeModal, saveSlot, showToast);
    });
  }

  function openJournalModal() {
    openPausedModal(() => {
      UI.openJournal(el.overlay, activeSlot, closeModal);
    });
  }

  function openGuideModal() {
    openPausedModal(() => {
      UI.openGuide(el.overlay, closeModal);
    });
  }

  function openOptionsModal() {
    openPausedModal(() => {
      UI.openOptions(el.overlay, activeSlot, Audio, {
        onClose: closeModal,
        onSave: saveSlot,
        onEditAvatar: openEditAvatar,
        onWarpHome: () => {
          closeModal();
          warpHome();
        },
        onToast: showToast,
        onTitle: returnToTitle
      });
    });
  }

  function openVillagerModal(npcId) {
    openPausedModal(() => {
      UI.openVillager(el.overlay, npcId, activeSlot, Audio, closeModal, saveSlot, showToast);
    });
  }

  function returnToTitle() {
    saveSlot();
    setBuildMode(false);
    closeModal();
    if (engine && engine.destroy) {
      engine.destroy();
      engine = null;
    }
    if (hudTimer) {
      window.clearInterval(hudTimer);
      hudTimer = 0;
    }
    activeSlot = null;
    el.gameScreen.classList.add('hidden');
    el.titleScreen.classList.remove('hidden');
    renderTitleSlots();
  }

  function startGame(slotIdx) {
    activeSlot = Storage.selectSlot(slotIdx);
    buildMode = false;
    goalExpanded = false;
    lastActionKey = '';
    el.titleScreen.classList.add('hidden');
    el.gameScreen.classList.remove('hidden');
    el.buildBar.classList.add('hidden');
    el.actionBtn.classList.add('hidden');
    el.overlay.classList.add('hidden');

    if (engine && engine.destroy) engine.destroy();
    engine = window.PVEngine.create(
      el.canvas,
      () => activeSlot,
      {
        onSave: saveSlot,
        onZoneChange: (zone) => {
          if (zone && zone.id !== 'cabin' && buildMode) setBuildMode(false);
          updateHud();
        },
        onActionHint: updateActionHint,
        onToast: showToast,
        onFish: openFishModal,
        onShop: openShopModal,
        onCraft: openCraftModal,
        onDisguise: openDisguiseModal,
        onTalk: openVillagerModal,
        onCycleBuildTool: cycleBuildTool,
        onExitBuild: () => setBuildMode(false),
        onBuildChanged: () => {
          if (activeSlot) {
            if (!activeSlot.guideDone) activeSlot.guideDone = {};
            activeSlot.guideDone.build = true;
          }
          renderBuildToolbar();
          updateHud();
        }
      }
    );

    updateHud();
    if (hudTimer) window.clearInterval(hudTimer);
    hudTimer = window.setInterval(updateHud, 400);
    showToast(`Welcome back, ${activeSlot.name}! 🌲`);
  }

  function renderTitleSlots() {
    const slots = Storage.listSlots();
    updateSoundButton();
    el.slotGrid.innerHTML = slots.map((s, idx) => {
      if (!s.exists) {
        return `
          <div class="pv-slot-card empty">
            <div class="pv-modal-emoji">➕🏕️</div>
            <h3>Camp Slot ${idx + 1}</h3>
            <div class="pv-slot-stats">Ready for a new camper!</div>
            <div class="pv-slot-actions">
              <button type="button" class="pv-btn primary big" data-create="${idx}">Create Camper</button>
            </div>
          </div>
        `;
      }
      const fishTotal = Object.keys(s.journal || {}).length;
      const isConfirming = pendingDeleteIdx === idx;
      return `
        <div class="pv-slot-card">
          <div class="pv-slot-preview">${UI.renderAvatarPreviewSvg(s.avatar || {})}</div>
          <h3>${UI.escapeHtml(s.name)}</h3>
          <div class="pv-slot-stats">Day ${s.day || 1} • 🪙 ${s.coins || 0} • 🐟 ${fishTotal}/${(D.FISH_SPECIES || []).length || 10}</div>
          <div class="pv-slot-actions">
            <button type="button" class="pv-btn primary big" data-play="${idx}">Play! →</button>
            ${isConfirming ? `
              <button type="button" class="pv-btn danger small" data-confirm-del="${idx}">Yes, Delete</button>
              <button type="button" class="pv-btn small" data-cancel-del="1">Keep</button>
            ` : `
              <button type="button" class="pv-btn small" data-ask-del="${idx}">Delete</button>
            `}
          </div>
        </div>
      `;
    }).join('');

    el.slotGrid.querySelectorAll('[data-create]').forEach((b) => {
      b.addEventListener('click', () => {
        Audio.unlock();
        Audio.playClick();
        const idx = Number(b.dataset.create);
        pendingDeleteIdx = -1;
        UI.openAvatarCreator(
          el.overlay,
          idx,
          (name, avatar) => {
            Storage.createSlot(idx, name, avatar);
            closeModal();
            startGame(idx);
          },
          () => {
            el.overlay.classList.add('hidden');
            el.overlay.innerHTML = '';
          }
        );
      });
    });

    el.slotGrid.querySelectorAll('[data-play]').forEach((b) => {
      b.addEventListener('click', () => {
        Audio.unlock();
        Audio.playClick();
        pendingDeleteIdx = -1;
        startGame(Number(b.dataset.play));
      });
    });

    el.slotGrid.querySelectorAll('[data-ask-del]').forEach((b) => {
      b.addEventListener('click', () => {
        Audio.playClick();
        pendingDeleteIdx = Number(b.dataset.askDel);
        renderTitleSlots();
      });
    });

    el.slotGrid.querySelectorAll('[data-cancel-del]').forEach((b) => {
      b.addEventListener('click', () => {
        Audio.playClick();
        pendingDeleteIdx = -1;
        renderTitleSlots();
      });
    });

    el.slotGrid.querySelectorAll('[data-confirm-del]').forEach((b) => {
      b.addEventListener('click', () => {
        Audio.playClick();
        Storage.deleteSlot(Number(b.dataset.confirmDel));
        pendingDeleteIdx = -1;
        renderTitleSlots();
      });
    });
  }

  function registerServiceWorker() {
    var backArcadeBtn = document.getElementById('btn-back-arcade');
    var fromArcade = false;
    try {
      fromArcade = new URLSearchParams(window.location.search).get('from') === 'arcade';
    } catch (_) {}
    var inBundledApk = window.location.hostname === 'appassets.androidplatform.net';

    if ((inBundledApk || fromArcade) && backArcadeBtn) {
      backArcadeBtn.classList.remove('hidden');
    }

    if (inBundledApk) {
      el.offlineBadge.classList.remove('pending');
      el.offlineBadge.textContent = 'Offline Ready ✓';
      return;
    }

    if (!('serviceWorker' in navigator)) {
      el.offlineBadge.textContent = 'Saves On Device ✓';
      return;
    }
    el.offlineBadge.textContent = 'Offline Ready ✓';
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      if (reg.active || reg.installing || reg.waiting) {
        el.offlineBadge.classList.remove('pending');
        el.offlineBadge.textContent = 'Offline Ready ✓';
      }
    }).catch(() => {
      el.offlineBadge.textContent = 'Saves On Device ✓';
    });
  }

  // Allow the Android/Fire Tablet Back button to step back cleanly to Moos Arcade
  window.PocketArcadeHandleBack = function () {
    if (el.overlay && !el.overlay.classList.contains('hidden')) {
      closeModal();
      return 'handled';
    }
    if (buildMode) {
      setBuildMode(false);
      return 'handled';
    }
    if (el.gameScreen && !el.gameScreen.classList.contains('hidden')) {
      returnToTitle();
      return 'handled';
    }
    window.location.href = '../index.html';
    return 'handled';
  };

  function bindEvents() {
    el.titleSoundBtn.addEventListener('click', () => {
      Audio.unlock();
      Audio.toggleMute();
      updateSoundButton();
    });

    el.actionBtn.addEventListener('click', () => {
      Audio.unlock();
      if (engine && engine.triggerAction) engine.triggerAction();
    });

    el.btnGuide.addEventListener('click', () => { Audio.playClick(); openGuideModal(); });
    el.btnOptions.addEventListener('click', () => { Audio.playClick(); openOptionsModal(); });
    el.btnBag.addEventListener('click', () => { Audio.playClick(); openBagModal(); });
    el.btnBuild.addEventListener('click', () => { Audio.playClick(); setBuildMode(!buildMode); });
    el.btnDisguise.addEventListener('click', () => { Audio.playClick(); openDisguiseModal(); });
    el.hudDisguisePill.addEventListener('click', () => { Audio.playClick(); openDisguiseModal(); });
    el.btnJournal.addEventListener('click', () => { Audio.playClick(); openJournalModal(); });
    el.btnHome.addEventListener('click', () => { Audio.playClick(); warpHome(); });

    el.goalToggle.addEventListener('click', () => {
      Audio.playClick();
      goalExpanded = !goalExpanded;
      updateGoalBanner();
    });
    el.goalHide.addEventListener('click', () => {
      if (!activeSlot) return;
      Audio.playClick();
      if (!activeSlot.options) activeSlot.options = { rangerMode: 'chill', daySpeed: 'normal', showGuide: false };
      activeSlot.options.showGuide = false;
      saveSlot();
      showToast('Goal banner hidden — re-enable anytime in ⚙️ Options!');
    });

    el.buildErase.addEventListener('click', () => {
      Audio.playClick();
      buildTool = 'erase';
      if (engine && engine.setBuildTool) engine.setBuildTool('erase');
      renderBuildToolbar();
    });
    el.buildCraft.addEventListener('click', () => { Audio.playClick(); openCraftModal(); });
    el.buildDone.addEventListener('click', () => { Audio.playClick(); setBuildMode(false); });
  }

  function syncGamepadPills() {
    const connected = !!(window.PVGamepad && window.PVGamepad.isConnected && window.PVGamepad.isConnected());
    if (el.titleGamepad) el.titleGamepad.classList.toggle('hidden', !connected);
    if (el.hudGamepad) el.hudGamepad.classList.toggle('hidden', !connected);
    return connected;
  }

  function clearGpFocus() {
    if (gpFocusEl) {
      gpFocusEl.classList.remove('gp-focus');
      gpFocusEl = null;
    }
    document.querySelectorAll('.gp-focus').forEach((node) => node.classList.remove('gp-focus'));
  }

  function getVisibleButtons(root) {
    if (!root) return [];
    return Array.from(root.querySelectorAll('button:not(:disabled)')).filter((b) => {
      if (b.closest('.hidden')) return false;
      const r = b.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  }

  function setGpFocus(btn, idx, scroll) {
    if (!btn) {
      clearGpFocus();
      return;
    }
    if (gpFocusEl !== btn) {
      clearGpFocus();
      gpFocusEl = btn;
      gpFocusIdx = idx;
      gpFocusEl.classList.add('gp-focus');
      if (scroll && typeof gpFocusEl.scrollIntoView === 'function') {
        try { gpFocusEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' }); } catch (_) {}
      }
    }
  }

  function moveGpFocus(btns, dir) {
    if (!btns.length) return;
    let cur = btns.indexOf(gpFocusEl);
    if (cur === -1) cur = Math.min(gpFocusIdx, btns.length - 1);
    let next = cur;
    if (dir === 'left') {
      next = (cur - 1 + btns.length) % btns.length;
    } else if (dir === 'right') {
      next = (cur + 1) % btns.length;
    } else {
      const cr = btns[cur].getBoundingClientRect();
      const cx = cr.left + cr.width * 0.5;
      const cy = cr.top + cr.height * 0.5;
      let bestIdx = -1;
      let bestScore = Infinity;
      for (let i = 0; i < btns.length; i += 1) {
        if (i === cur) continue;
        const r = btns[i].getBoundingClientRect();
        const dy = (r.top + r.height * 0.5) - cy;
        if (dir === 'up' && dy >= -10) continue;
        if (dir === 'down' && dy <= 10) continue;
        const dx = Math.abs((r.left + r.width * 0.5) - cx);
        const score = Math.abs(dy) + dx * 1.4;
        if (score < bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
      next = bestIdx !== -1
        ? bestIdx
        : (dir === 'up' ? (cur - 1 + btns.length) % btns.length : (cur + 1) % btns.length);
    }
    setGpFocus(btns[next], next, true);
  }

  function updateGpMenuNav(root, gp, dt) {
    const btns = getVisibleButtons(root);
    if (!btns.length) {
      clearGpFocus();
      return;
    }
    if (!gpFocusEl || !gpFocusEl.isConnected || btns.indexOf(gpFocusEl) === -1) {
      const clamped = Math.max(0, Math.min(gpFocusIdx, btns.length - 1));
      setGpFocus(btns[clamped], clamped, false);
    }
    let dir = '';
    if (gp.up || gp.ly < -0.4) dir = 'up';
    else if (gp.down || gp.ly > 0.4) dir = 'down';
    else if (gp.left || gp.lx < -0.4) dir = 'left';
    else if (gp.right || gp.lx > 0.4) dir = 'right';

    if (dir) {
      if (dir !== gpNavDir) {
        gpNavDir = dir;
        gpNavTimer = 0.24;
        moveGpFocus(btns, dir);
      } else {
        gpNavTimer -= dt;
        if (gpNavTimer <= 0) {
          gpNavTimer = 0.14;
          moveGpFocus(btns, dir);
        }
      }
    } else {
      gpNavDir = '';
      gpNavTimer = 0;
    }
  }

  function pollGamepadLoop(ts) {
    const dt = Math.min(0.05, gpLastTs ? (ts - gpLastTs) / 1000 : 0.016);
    gpLastTs = ts;
    const api = window.PVGamepad;
    if (api && typeof api.poll === 'function') {
      const gp = api.poll();
      const connected = syncGamepadPills();
      if (connected && gp) {
        const modalOpen = !el.overlay.classList.contains('hidden');
        const onTitle = !el.titleScreen.classList.contains('hidden');

        if (modalOpen) {
          // Fishing modal manages its own A/B phases in fishing.js
          if (el.overlay.querySelector('.fishing-modal')) {
            clearGpFocus();
          } else {
            updateGpMenuNav(el.overlay, gp, dt);
            if (api.consumePress('a') && gpFocusEl && !gpFocusEl.disabled) {
              Audio.unlock();
              gpFocusEl.click();
            } else if (api.consumePress('b')) {
              const cancelBtn = el.overlay.querySelector('[data-role="cancel"]') || el.overlay.querySelector('[data-role="close"]');
              if (cancelBtn) {
                cancelBtn.click();
              } else if (onTitle) {
                el.overlay.classList.add('hidden');
                el.overlay.innerHTML = '';
              } else {
                closeModal();
              }
            }
          }
        } else if (onTitle) {
          updateGpMenuNav(el.titleScreen, gp, dt);
          if (api.consumePress('a') && gpFocusEl && !gpFocusEl.disabled) {
            Audio.unlock();
            gpFocusEl.click();
          } else if (api.consumePress('b') && pendingDeleteIdx !== -1) {
            Audio.playClick();
            pendingDeleteIdx = -1;
            renderTitleSlots();
          }
        } else if (activeSlot) {
          clearGpFocus();
          gpNavDir = '';
          gpNavTimer = 0;

          if (api.consumePress('x')) {
            Audio.playClick();
            openBagModal();
          } else if (api.consumePress('y')) {
            Audio.playClick();
            setBuildMode(!buildMode);
          } else if (api.consumePress('start')) {
            Audio.playClick();
            openOptionsModal();
          } else if (api.consumePress('select')) {
            Audio.playClick();
            openGuideModal();
          } else if (!buildMode) {
            if (api.consumePress('lb')) {
              Audio.playClick();
              openDisguiseModal();
            } else if (api.consumePress('rb')) {
              Audio.playClick();
              openJournalModal();
            }
          }
        }
      } else {
        clearGpFocus();
        gpNavDir = '';
        gpNavTimer = 0;
      }
    }
    gpRafId = window.requestAnimationFrame(pollGamepadLoop);
  }

  function initGamepad() {
    if (!window.PVGamepad) return;
    if (window.PVGamepad.onConnectionChange) {
      window.PVGamepad.onConnectionChange((connected) => {
        syncGamepadPills();
        if (!connected) clearGpFocus();
      });
    }
    syncGamepadPills();
    if (!gpRafId) gpRafId = window.requestAnimationFrame(pollGamepadLoop);
  }

  bindEvents();
  renderTitleSlots();
  registerServiceWorker();
  initGamepad();
})();
