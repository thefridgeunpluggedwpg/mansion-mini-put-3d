// Procedural Web Audio SFX + phone haptics (zero external audio files needed)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  setMuted(m) {
    this.muted = !!m;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  vibrate(pattern) {
    try {
      if (!this.muted && navigator.vibrate) {
        navigator.vibrate(pattern);
      }
    } catch {}
  }

  playTone(freq, dur, type = "sine", vol = 0.16, freqEnd = null, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playNoise(dur, vol = 0.09, filterFreq = 1400) {
    const ctx = this.ensure();
    if (!ctx) return;
    const bufSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.35));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  putt(power = 0.5) {
    const p = Math.max(0.15, Math.min(1, power));
    this.playTone(210 + p * 140, 0.075, "triangle", 0.14 + p * 0.12, 95);
    this.playNoise(0.04, 0.07 + p * 0.05, 1900);
    this.vibrate(12 + Math.round(p * 18));
  }

  wallBonk(speed = 4) {
    const s = Math.max(0.15, Math.min(1, speed / 12));
    this.playTone(170 + s * 90, 0.07, "square", 0.06 + s * 0.08, 85);
    this.vibrate(10);
  }

  bumperBoing() {
    this.playTone(260, 0.18, "sine", 0.2, 520);
    this.playTone(520, 0.12, "triangle", 0.12, 340, 0.06);
    this.vibrate([18, 20, 14]);
  }

  boost() {
    this.playTone(320, 0.22, "sawtooth", 0.09, 880);
    this.vibrate(25);
  }

  splash() {
    this.playNoise(0.28, 0.16, 850);
    this.playTone(220, 0.18, "sine", 0.12, 85);
    this.vibrate([30, 30, 30]);
  }

  cupSink(strokes, par) {
    // Cup rattle
    this.playTone(580, 0.06, "triangle", 0.15, 420, 0.0);
    this.playTone(690, 0.07, "triangle", 0.14, 510, 0.06);
    this.playTone(460, 0.09, "sine", 0.16, 320, 0.12);
    // Fanfare based on score
    if (strokes === 1 || strokes <= par - 2) {
      // Hole in one / Eagle fanfare!
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.playTone(f, 0.28, "triangle", 0.18, null, 0.18 + i * 0.09);
      });
      this.vibrate([25, 40, 25, 40, 60]);
    } else if (strokes === par - 1) {
      // Birdie
      [523.25, 659.25, 783.99].forEach((f, i) => {
        this.playTone(f, 0.24, "triangle", 0.16, null, 0.18 + i * 0.09);
      });
      this.vibrate([20, 35, 45]);
    } else if (strokes === par) {
      // Par
      [440, 554.37, 659.25].forEach((f, i) => {
        this.playTone(f, 0.2, "sine", 0.14, null, 0.18 + i * 0.08);
      });
      this.vibrate([20, 30]);
    } else {
      // Over par gentle chime
      this.playTone(392, 0.18, "sine", 0.12, null, 0.18);
      this.playTone(329.63, 0.24, "sine", 0.12, null, 0.3);
      this.vibrate(25);
    }
  }

  uiClick() {
    this.playTone(620, 0.04, "sine", 0.08, 760);
  }
}

export const sound = new SoundEngine();
