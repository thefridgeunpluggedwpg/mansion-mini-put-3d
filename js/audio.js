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
      if (!this.muted) {
        navigator.vibrate?.(pattern);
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
    this.vibrate(Math.round(25 + p * 40));
  }

  wallBonk(speed = 4) {
    const s = Math.max(0.15, Math.min(1, speed / 12));
    this.playTone(170 + s * 90, 0.07, "square", 0.06 + s * 0.08, 85);
    this.vibrate(14);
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

  // Short filtered noise transient (rim clack / plastic knock)
  knock(delay, freq, dur, vol, q = 2.2) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const n = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(bp); bp.connect(g); g.connect(ctx.destination);
    src.start(now);
  }

  // Resonant hollow cup-cavity thunk
  cupThunk(delay, freq, dur, vol) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc2.type = "triangle";
    osc.frequency.setValueAtTime(freq * 1.35, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.025);
    osc2.frequency.setValueAtTime(freq * 2.7, now);
    osc2.frequency.exponentialRampToValueAtTime(freq * 2.0, now + 0.03);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    const g2 = ctx.createGain();
    g2.gain.value = 0.28;
    osc.connect(g);
    osc2.connect(g2); g2.connect(g);
    g.connect(ctx.destination);
    osc.start(now); osc2.start(now);
    osc.stop(now + dur + 0.02); osc2.stop(now + dur + 0.02);
  }

  // Bright bell-like chime note
  chime(freq, delay, dur, vol) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    [[1, 1], [2.01, 0.32], [3.0, 0.1]].forEach(([mult, amp]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = freq * mult;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol * amp, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + dur + 0.02);
    });
  }

  cupSink(strokes, par) {
    // Unmistakable cup-drop vibration matching rim clack + hollow rattle + settle
    this.vibrate([35, 40, 30, 45, 80]);
    // 1) Crisp rim clack as the ball drops in
    this.knock(0.0, 2600, 0.035, 0.55, 1.6);
    this.cupThunk(0.0, 210, 0.12, 0.22);
    // 2) 4 rapid staggered hollow rattles, descending as the ball settles
    const rattles = [
      [0.055, 1750, 196, 0.34],
      [0.105, 1500, 182, 0.28],
      [0.150, 1320, 170, 0.22],
      [0.190, 1180, 160, 0.17],
    ];
    for (const [t, kf, tf, v] of rattles) {
      this.knock(t, kf, 0.03, v, 2.6);
      this.cupThunk(t, tf, 0.11, v * 0.7);
    }
    // Final settle thunk at the bottom of the cup
    this.cupThunk(0.235, 150, 0.2, 0.2);

    // 3) Warm celebratory chime ~180ms after the drop (after the rattle begins settling)
    const t0 = 0.36;
    if (strokes === 1 || strokes <= par - 2) {
      [783.99, 987.77, 1318.51, 1567.98].forEach((f, i) => this.chime(f, t0 + i * 0.085, 0.55, 0.17));
      this.chime(2093, t0 + 0.36, 0.7, 0.08);
    } else if (strokes === par - 1) {
      [783.99, 987.77, 1318.51].forEach((f, i) => this.chime(f, t0 + i * 0.09, 0.5, 0.16));
      this.vibrate([20, 35, 45]);
    } else if (strokes === par) {
      [659.25, 783.99, 987.77].forEach((f, i) => this.chime(f, t0 + i * 0.1, 0.45, 0.13));
      this.vibrate([20, 30]);
    } else {
      this.chime(587.33, t0, 0.4, 0.11);
      this.chime(493.88, t0 + 0.14, 0.5, 0.1);
      this.vibrate(25);
    }
  }

  uiClick() {
    // Crisp wooden signboard "tock" + light haptic
    this.knock(0, 1150, 0.022, 0.28, 3.2);
    this.playTone(320, 0.032, "triangle", 0.08, 180);
    this.vibrate(8);
  }
}

export const sound = new SoundEngine();
