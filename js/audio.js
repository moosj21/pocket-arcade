(function () {
  'use strict';

  let ctx = null;
  let noiseBuffer = null;

  function getContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch (_) {
      return null;
    }
    return ctx;
  }

  function getNoiseBuffer(ac) {
    if (noiseBuffer) return noiseBuffer;
    const len = Math.floor(ac.sampleRate * 0.45);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    noiseBuffer = buffer;
    return buffer;
  }

  function canPlay() {
    if (window.ArcadeStorage && window.ArcadeStorage.isMuted()) return null;
    const ac = getContext();
    if (!ac) return null;
    if (ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
    return ac;
  }

  function tone(ac, type, freqStart, freqEnd, duration, volume, delay) {
    const start = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), start);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(start);
    osc.stop(start + duration + 0.025);
  }

  window.ArcadeAudio = {
    unlock() {
      const ac = getContext();
      if (ac && ac.state === 'suspended') {
        ac.resume().catch(() => {});
      }
    },
    isMuted() {
      return window.ArcadeStorage ? window.ArcadeStorage.isMuted() : false;
    },
    toggleMute() {
      const next = !this.isMuted();
      if (window.ArcadeStorage) {
        window.ArcadeStorage.setMuted(next);
      }
      if (!next) {
        this.unlock();
        this.playClick();
      }
      return next;
    },
    playClick() {
      const ac = canPlay();
      if (!ac) return;
      tone(ac, 'triangle', 520, 680, 0.07, 0.12);
    },
    playSplash() {
      const ac = canPlay();
      if (!ac) return;
      const now = ac.currentTime;
      const src = ac.createBufferSource();
      src.buffer = getNoiseBuffer(ac);
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(260, now + 0.25);
      filter.Q.value = 1.6;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(now);
      src.stop(now + 0.28);
      tone(ac, 'sine', 240, 120, 0.14, 0.14, 0);
      tone(ac, 'sine', 380, 620, 0.12, 0.09, 0.06);
    },
    playOink() {
      const ac = canPlay();
      if (!ac) return;
      tone(ac, 'sawtooth', 190, 260, 0.09, 0.06, 0);
      tone(ac, 'sawtooth', 260, 180, 0.1, 0.06, 0.08);
      tone(ac, 'triangle', 320, 460, 0.08, 0.07, 0.01);
    },
    playBubble() {
      const ac = canPlay();
      if (!ac) return;
      tone(ac, 'sine', 420, 980, 0.09, 0.14);
    },
    playSparkle() {
      const ac = canPlay();
      if (!ac) return;
      tone(ac, 'sine', 784, 784, 0.11, 0.1, 0);
      tone(ac, 'sine', 1046, 1046, 0.14, 0.1, 0.06);
      tone(ac, 'sine', 1318, 1568, 0.18, 0.08, 0.12);
    },
    playJump() {
      const ac = canPlay();
      if (!ac) return;
      tone(ac, 'triangle', 260, 560, 0.14, 0.14);
    },
    playDoubleJump() {
      const ac = canPlay();
      if (!ac) return;
      tone(ac, 'triangle', 380, 760, 0.13, 0.13);
      tone(ac, 'sine', 640, 960, 0.11, 0.08, 0.04);
    },
    playCoin() {
      const ac = canPlay();
      if (!ac) return;
      tone(ac, 'square', 659, 659, 0.06, 0.06, 0);
      tone(ac, 'square', 988, 988, 0.14, 0.06, 0.055);
    },
    playShield() {
      const ac = canPlay();
      if (!ac) return;
      tone(ac, 'sine', 440, 880, 0.18, 0.12, 0);
      tone(ac, 'triangle', 660, 1180, 0.22, 0.09, 0.05);
    },
    playBonk() {
      const ac = canPlay();
      if (!ac) return;
      tone(ac, 'sawtooth', 190, 72, 0.2, 0.14);
      tone(ac, 'triangle', 120, 55, 0.22, 0.14, 0.02);
    },
    playWin() {
      const ac = canPlay();
      if (!ac) return;
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, idx) => {
        tone(ac, 'triangle', n, n, 0.18, 0.12, idx * 0.085);
      });
    },
    playNote(midiNote, voice, duration) {
      const ac = canPlay();
      if (!ac) return;
      const freq = 440 * Math.pow(2, (midiNote - 69) / 12);
      const dur = Math.max(0.08, Math.min(2.0, duration || 0.42));
      const v = voice || 'piano';
      if (v === 'marimba') {
        tone(ac, 'sine', freq, freq, dur * 0.65, 0.18, 0);
        tone(ac, 'triangle', freq * 4, freq * 2, 0.045, 0.06, 0);
      } else if (v === 'synth') {
        tone(ac, 'square', freq, freq, dur * 0.85, 0.055, 0);
        tone(ac, 'triangle', freq * 0.5, freq * 0.5, dur, 0.09, 0);
      } else {
        // Warm piano-like decay
        tone(ac, 'triangle', freq, freq, dur, 0.16, 0);
        tone(ac, 'sine', freq * 2, freq * 2, dur * 0.55, 0.055, 0);
      }
    },
    playSlice() {
      const ac = canPlay();
      if (!ac) return;
      const now = ac.currentTime;
      const src = ac.createBufferSource();
      src.buffer = getNoiseBuffer(ac);
      const filter = ac.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.exponentialRampToValueAtTime(520, now + 0.14);
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(now);
      src.stop(now + 0.17);
      tone(ac, 'sine', 620, 220, 0.09, 0.08, 0);
    },
    playLaser() {
      const ac = canPlay();
      if (!ac) return;
      tone(ac, 'sawtooth', 980, 240, 0.11, 0.055, 0);
      tone(ac, 'triangle', 1240, 320, 0.09, 0.045, 0);
    },
    playExplosion() {
      const ac = canPlay();
      if (!ac) return;
      const now = ac.currentTime;
      const src = ac.createBufferSource();
      src.buffer = getNoiseBuffer(ac);
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(90, now + 0.34);
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(now);
      src.stop(now + 0.38);
      tone(ac, 'sine', 120, 42, 0.28, 0.16, 0);
    },
    playSwoop() {
      const ac = canPlay();
      if (!ac) return;
      tone(ac, 'sine', 280, 740, 0.26, 0.12, 0);
      tone(ac, 'triangle', 420, 1080, 0.24, 0.06, 0.04);
    },
    playBounce() {
      const ac = canPlay();
      if (!ac) return;
      tone(ac, 'sine', 210, 620, 0.18, 0.16, 0);
      tone(ac, 'triangle', 310, 780, 0.14, 0.07, 0.03);
    }
  };
})();
