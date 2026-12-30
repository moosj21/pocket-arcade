(function () {
  'use strict';

  let ctx = null;
  let noiseBuf = null;

  function getCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch (_) {
      return null;
    }
    return ctx;
  }

  function getNoise(ac) {
    if (noiseBuf) return noiseBuf;
    const len = Math.floor(ac.sampleRate * 0.35);
    const b = ac.createBuffer(1, len, ac.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    noiseBuf = b;
    return b;
  }

  function ready() {
    if (window.PVStorage && window.PVStorage.isMuted()) return null;
    const ac = getCtx();
    if (!ac) return null;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }

  function tone(ac, type, f0, f1, dur, vol, delay) {
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), t0);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  window.PVAudio = {
    unlock() {
      const ac = getCtx();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    isMuted() {
      return window.PVStorage ? window.PVStorage.isMuted() : false;
    },
    toggleMute() {
      const next = !this.isMuted();
      if (window.PVStorage) window.PVStorage.setMuted(next);
      if (!next) {
        this.unlock();
        this.playClick();
      }
      return next;
    },
    playClick() {
      const ac = ready();
      if (!ac) return;
      tone(ac, 'triangle', 520, 690, 0.07, 0.11);
    },
    playStep() {
      const ac = ready();
      if (!ac) return;
      tone(ac, 'sine', 165 + Math.random() * 45, 95, 0.055, 0.04);
    },
    playSnatch() {
      const ac = ready();
      if (!ac) return;
      tone(ac, 'triangle', 420, 880, 0.1, 0.12);
      tone(ac, 'sine', 780, 1180, 0.12, 0.09, 0.06);
    },
    playWhistle() {
      const ac = ready();
      if (!ac) return;
      tone(ac, 'sine', 1120, 1520, 0.12, 0.1, 0);
      tone(ac, 'sine', 1520, 920, 0.16, 0.09, 0.12);
    },
    playHide() {
      const ac = ready();
      if (!ac) return;
      const src = ac.createBufferSource();
      src.buffer = getNoise(ac);
      const fl = ac.createBiquadFilter();
      fl.type = 'bandpass';
      fl.frequency.value = 1200;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.09, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.18);
      src.connect(fl);
      fl.connect(g);
      g.connect(ac.destination);
      src.start();
      src.stop(ac.currentTime + 0.2);
    },
    playFishCast() {
      const ac = ready();
      if (!ac) return;
      tone(ac, 'sine', 640, 240, 0.16, 0.1);
      tone(ac, 'triangle', 320, 560, 0.08, 0.08, 0.16);
    },
    playFishBite() {
      const ac = ready();
      if (!ac) return;
      tone(ac, 'square', 680, 940, 0.08, 0.07, 0);
      tone(ac, 'square', 820, 1120, 0.09, 0.07, 0.1);
    },
    playCatch() {
      const ac = ready();
      if (!ac) return;
      [523, 659, 784, 1046].forEach((f, i) => tone(ac, 'triangle', f, f, 0.18, 0.12, i * 0.08));
    },
    playChop() {
      const ac = ready();
      if (!ac) return;
      tone(ac, 'sawtooth', 170, 68, 0.11, 0.1);
      tone(ac, 'triangle', 320, 140, 0.07, 0.08, 0.01);
    },
    playBuild() {
      const ac = ready();
      if (!ac) return;
      tone(ac, 'triangle', 360, 540, 0.09, 0.12, 0);
      tone(ac, 'sine', 620, 760, 0.11, 0.09, 0.05);
    },
    playBounce() {
      const ac = ready();
      if (!ac) return;
      tone(ac, 'sine', 210, 640, 0.22, 0.15);
    },
    playCoin() {
      const ac = ready();
      if (!ac) return;
      tone(ac, 'square', 740, 740, 0.06, 0.055, 0);
      tone(ac, 'square', 1108, 1108, 0.14, 0.055, 0.05);
    },
    playTalk() {
      const ac = ready();
      if (!ac) return;
      const base = 340 + Math.random() * 140;
      tone(ac, 'triangle', base, base * 1.2, 0.08, 0.08, 0);
      tone(ac, 'triangle', base * 1.1, base * 0.92, 0.08, 0.07, 0.07);
    },
    playSleep() {
      const ac = ready();
      if (!ac) return;
      [440, 392, 330, 262].forEach((f, i) => tone(ac, 'sine', f, f, 0.24, 0.09, i * 0.16));
    },
    playFanfare() {
      const ac = ready();
      if (!ac) return;
      [523, 659, 784, 988, 1046].forEach((f, i) => tone(ac, 'triangle', f, f, 0.22, 0.11, i * 0.09));
    }
  };
})();
