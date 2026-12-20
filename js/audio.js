// Procedural Web Audio Foley & Ambient Engine for The Curator's Cabinet
(function() {
  class CabinetAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.ambientStarted = false;
      this.lensOsc = null;
      this.lensGain = null;
      this.noiseBuf = null;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.75;
      this.master.connect(this.ctx.destination);

      // Pre-generate 2s noise buffer
      const sr = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, sr * 2, sr);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      this.startAmbient();
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.master && this.ctx && !this._adPaused) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.75, this.ctx.currentTime, 0.05);
      }
    }

    pauseForAd() {
      this._adPaused = true;
      if (this.master && this.ctx) {
        try {
          this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
        } catch (e) {}
      }
      if (this.ctx && this.ctx.state === "running") {
        this.ctx.suspend().catch(() => {});
      }
    }

    resumeAfterAd() {
      this._adPaused = false;
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      if (this.master && this.ctx) {
        try {
          this.master.gain.setTargetAtTime(this.muted ? 0 : 0.75, this.ctx.currentTime, 0.05);
        } catch (e) {}
      }
    }

    startAmbient() {
      if (!this.ctx || this.ambientStarted) return;
      this.ambientStarted = true;
      const t = this.ctx.currentTime;

      // Warm quiet room tone + distant Hanoi night rain/air
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 260;
      const g = this.ctx.createGain();
      g.gain.value = 0.045;
      src.connect(lp); lp.connect(g); g.connect(this.master);
      src.start(t);

      // Subtle warm desk lamp filament hum
      const hum = this.ctx.createOscillator();
      hum.type = "sine";
      hum.frequency.value = 100;
      const hg = this.ctx.createGain();
      hg.gain.value = 0.012;
      hum.connect(hg); hg.connect(this.master);
      hum.start(t);

      // Distant antique clock tick every 1.2s (very subtle)
      this._tickTimer = setInterval(() => {
        if (!this.ctx || this.muted || this.ctx.state !== "running") return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(1400, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.018);
        og.gain.setValueAtTime(0.014, now);
        og.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
        osc.connect(og); og.connect(this.master);
        osc.start(now); osc.stop(now + 0.03);
      }, 1250);
    }

    // Crisp wooden inlay tile slide & snap
    playWoodSnap(aligned = false) {
      this.init(); if (!this.ctx) return;
      const t = this.ctx.currentTime;
      // Wood friction burst
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 2.5;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.16, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      n.connect(bp); bp.connect(ng); ng.connect(this.master);
      n.start(t); n.stop(t + 0.08);

      // Wooden knock body
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(aligned ? 540 : 380, t + 0.025);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.09);
      const og = this.ctx.createGain();
      og.gain.setValueAtTime(0.28, t + 0.025);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(og); og.connect(this.master);
      osc.start(t + 0.025); osc.stop(t + 0.12);

      if (aligned) {
        const chime = this.ctx.createOscillator();
        chime.type = "sine";
        chime.frequency.setValueAtTime(880, t + 0.04);
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(0.07, t + 0.04);
        cg.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        chime.connect(cg); cg.connect(this.master);
        chime.start(t + 0.04); chime.stop(t + 0.3);
      }
    }

    // Heavy lacquer drawer slide & pop
    playDrawerSlide() {
      this.init(); if (!this.ctx) return;
      const t = this.ctx.currentTime;
      // Latch release click
      this.playBrassClick(1.2);
      // Sliding wood rumble
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.setValueAtTime(320, t + 0.06);
      bp.frequency.linearRampToValueAtTime(520, t + 0.55);
      bp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t + 0.05);
      g.gain.linearRampToValueAtTime(0.24, t + 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      n.connect(bp); bp.connect(g); g.connect(this.master);
      n.start(t + 0.05); n.stop(t + 0.68);
    }

    // Crisp antique brass gear / ring ratchet click
    playBrassClick(pitch = 1.0) {
      this.init(); if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const freqs = [1650 * pitch, 2480 * pitch, 620 * pitch];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = idx === 2 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.74, t + 0.055);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(idx === 0 ? 0.14 : 0.08, t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + (idx === 2 ? 0.06 : 0.12));
        osc.connect(g); g.connect(this.master);
        osc.start(t); osc.stop(t + 0.14);
      });
      // Subtle low cabinet wood resonance thump beneath brass click
      const thud = this.ctx.createOscillator();
      thud.type = "sine";
      thud.frequency.setValueAtTime(145 * Math.min(1.3, pitch), t);
      thud.frequency.exponentialRampToValueAtTime(62, t + 0.048);
      const tg = this.ctx.createGain();
      tg.gain.setValueAtTime(0.11, t);
      tg.gain.exponentialRampToValueAtTime(0.0008, t + 0.055);
      thud.connect(tg); tg.connect(this.master);
      thud.start(t); thud.stop(t + 0.06);
    }

    // Layered tactile puzzle lock-in: warm wood thud + crisp brass click + resonant chime
    playLockChime(pitch = 1.0) {
      this.init(); if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.playBrassClick(1.18 * pitch);
      // Resonant bronze bell triad shimmer
      [587.33 * pitch, 880 * pitch, 1174.66 * pitch].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t + 0.03 + idx * 0.035);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0008, t + 0.03 + idx * 0.035);
        g.gain.linearRampToValueAtTime(0.075 - idx * 0.015, t + 0.045 + idx * 0.035);
        g.gain.exponentialRampToValueAtTime(0.0006, t + 0.48 + idx * 0.08);
        osc.connect(g); g.connect(this.master);
        osc.start(t + 0.03 + idx * 0.035);
        osc.stop(t + 0.62 + idx * 0.08);
      });
    }

    // Key insertion, turn, and heavy latch pop
    playKeyUnlock() {
      this.init(); if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [0, 0.16, 0.34].forEach((dt, i) => {
        const osc = this.ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(1100 + i * 320, t + dt);
        osc.frequency.exponentialRampToValueAtTime(420, t + dt + 0.09);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.2, t + dt);
        g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.12);
        osc.connect(g); g.connect(this.master);
        osc.start(t + dt); osc.stop(t + dt + 0.13);
      });
      // Resonance spring pop
      const pop = this.ctx.createOscillator();
      pop.type = "sine";
      pop.frequency.setValueAtTime(240, t + 0.44);
      pop.frequency.exponentialRampToValueAtTime(85, t + 0.62);
      const pg = this.ctx.createGain();
      pg.gain.setValueAtTime(0.28, t + 0.44);
      pg.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      pop.connect(pg); pg.connect(this.master);
      pop.start(t + 0.44); pop.stop(t + 0.66);
    }

    // Bronze weight clinking on brass balance pan
    playBalanceClink(balanced = false) {
      this.init(); if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const base = balanced ? 1180 : 920;
      [1, 1.51, 2.38].forEach((m, i) => {
        const osc = this.ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(base * m, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.14 / (i + 1), t);
        g.gain.exponentialRampToValueAtTime(0.0005, t + (balanced ? 0.55 : 0.28));
        osc.connect(g); g.connect(this.master);
        osc.start(t); osc.stop(t + 0.6);
      });
    }

    // Interlocking brass gear train + double doors swinging open
    playDoorsUnlock() {
      this.init(); if (!this.ctx) return;
      const t = this.ctx.currentTime;
      for (let i = 0; i < 6; i++) {
        setTimeout(() => this.playBrassClick(0.85 + i * 0.08), i * 110);
      }
      // Deep resonant wood creak & chime
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.setValueAtTime(220, t + 0.65);
      bp.frequency.linearRampToValueAtTime(410, t + 1.5);
      bp.Q.value = 3.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t + 0.65);
      g.gain.linearRampToValueAtTime(0.18, t + 0.9);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
      n.connect(bp); bp.connect(g); g.connect(this.master);
      n.start(t + 0.65); n.stop(t + 1.65);
    }

    // Eerie smoked-glass lens shimmer hum toggle
    setLensHum(active) {
      this.init(); if (!this.ctx) return;
      const t = this.ctx.currentTime;
      if (active) {
        if (this.lensOsc) return;
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        osc1.type = "sine"; osc1.frequency.value = 396;
        osc2.type = "sine"; osc2.frequency.value = 399.5; // gentle beating shimmer
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.045, t + 0.35);
        osc1.connect(g); osc2.connect(g); g.connect(this.master);
        osc1.start(t); osc2.start(t);
        this.lensOsc = [osc1, osc2];
        this.lensGain = g;
      } else if (this.lensOsc) {
        const oscs = this.lensOsc;
        const g = this.lensGain;
        this.lensOsc = null; this.lensGain = null;
        g.gain.setTargetAtTime(0.0001, t, 0.12);
        setTimeout(() => { oscs.forEach(o => { try { o.stop(); } catch(e){} }); }, 400);
      }
    }

    // Item pickup chime
    playPickup() {
      this.init(); if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [587.33, 880].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, t + i * 0.08);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.11, t + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.0008, t + i * 0.08 + 0.35);
        osc.connect(g); g.connect(this.master);
        osc.start(t + i * 0.08); osc.stop(t + i * 0.08 + 0.38);
      });
    }

    // Warm Vietnamese dan tranh-like pentatonic chord when final vault opens
    playDanTranhFinale() {
      this.init(); if (!this.ctx) return;
      const t = this.ctx.currentTime;
      // Vietnamese pentatonic (D4, F4, G4, A4, C5, D5, F5, A5)
      const notes = [293.66, 349.23, 392.00, 440.00, 523.25, 587.33, 698.46, 880.00];
      notes.forEach((freq, i) => {
        const start = t + i * 0.11;
        const osc = this.ctx.createOscillator();
        const over = this.ctx.createOscillator();
        osc.type = "triangle";
        over.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        over.frequency.setValueAtTime(freq * 2.0, start);
        // Gentle pitch bend (rung nhan)
        osc.frequency.linearRampToValueAtTime(freq * 1.008, start + 0.25);
        osc.frequency.linearRampToValueAtTime(freq, start + 0.65);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.15, start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0006, start + 2.4);

        const og = this.ctx.createGain();
        og.gain.setValueAtTime(0.06, start);
        og.gain.exponentialRampToValueAtTime(0.0004, start + 1.1);

        osc.connect(g); g.connect(this.master);
        over.connect(og); og.connect(this.master);
        osc.start(start); osc.stop(start + 2.5);
        over.start(start); over.stop(start + 1.2);
      });
    }
  }

  window.CabinetAudio = new CabinetAudio();
})();
