(function (global) {
  const VILLAGE_MELODY = [392, 440, 494, 523, 587, 523, 494, 440, 392, 330, 349, 392, 440, 392, 349, 330];
  const VILLAGE_BASS = [196, 196, 175, 165, 196, 220, 196, 175];
  const HOLIDAY_TUNES = {
    christmas: { melody: [523, 659, 784, 659, 698, 784, 880, 784], bass: [196, 196, 175, 165] },
    hanukkah: { melody: [440, 523, 587, 659, 587, 523, 494, 440], bass: [175, 196, 220, 196] },
    kwanzaa: { melody: [392, 494, 587, 494, 440, 523, 587, 523], bass: [196, 185, 175, 165] },
    diwali: { melody: [587, 659, 740, 784, 740, 659, 622, 587], bass: [196, 208, 220, 233] },
    lunar: { melody: [523, 587, 659, 784, 659, 587, 523, 494], bass: [196, 220, 196, 175] },
    posadas: { melody: [494, 523, 587, 659, 587, 523, 494, 440], bass: [185, 196, 220, 196] },
    solstice: { melody: [330, 392, 440, 494, 440, 392, 349, 330], bass: [165, 175, 165, 147] },
    eid: { melody: [440, 494, 554, 659, 554, 494, 440, 415], bass: [175, 185, 196, 185] },
  };

  const AudioSys = {
    ctx: null,
    muted: false,
    speaking: false,
    musicOn: false,
    musicStep: 0,
    musicTimer: null,
    tempo: 420,
    melody: VILLAGE_MELODY,
    bass: VILLAGE_BASS,
    sparkleNote: 784,

    ensure() {
      if (!this.ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) this.ctx = new Ctx();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    },

    toggle() {
      this.muted = !this.muted;
      return this.muted;
    },

    tone(freq, dur, type, gain, when) {
      if (this.muted) return;
      this.ensure();
      if (!this.ctx) return;
      const t0 = this.ctx.currentTime + (when || 0);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain || 0.08, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },

    startMusic(mode) {
      this.ensure();
      this.musicOn = true;
      this.setMood(mode || "village");
      if (this.musicTimer) return;
      this.musicTimer = setInterval(() => this.tickMusic(), this.tempo);
    },

    setMood(mode) {
      this.tempo = mode === "party" ? 280 : mode === "play" ? 360 : 440;
      if (mode !== "play") this.setHoliday(null);
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = setInterval(() => this.tickMusic(), this.tempo);
      }
    },

    setHoliday(id) {
      const tune = id && HOLIDAY_TUNES[id];
      this.melody = tune ? tune.melody : VILLAGE_MELODY;
      this.bass = tune ? tune.bass : VILLAGE_BASS;
      this.sparkleNote = tune ? tune.melody[tune.melody.length - 1] * 1.5 : 784;
      this.musicStep = 0;
    },

    setSpeaking(on) {
      this.speaking = !!on;
    },

    tickMusic() {
      if (!this.musicOn || this.muted) return;
      const i = this.musicStep;
      const duck = this.speaking ? 0.35 : 1;
      this.tone(this.melody[i % this.melody.length], 0.34, "sine", 0.03 * duck);
      if (i % 2 === 0) this.tone(this.bass[Math.floor(i / 2) % this.bass.length], 0.4, "triangle", 0.018 * duck);
      if (i % 8 === 0) this.tone(this.sparkleNote, 0.18, "sine", 0.015 * duck);
      this.musicStep += 1;
    },

    click() {
      this.tone(740, 0.08, "triangle", 0.07);
    },

    pop() {
      this.tone(520, 0.07, "square", 0.04);
      this.tone(880, 0.1, "sine", 0.05, 0.03);
    },

    sparkle() {
      this.tone(980, 0.08, "sine", 0.05);
      this.tone(1320, 0.12, "sine", 0.04, 0.05);
    },

    miss() {
      this.tone(220, 0.12, "sawtooth", 0.03);
    },

    success() {
      [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.18, "triangle", 0.07, i * 0.09));
    },

    party() {
      [392, 523, 659, 784, 1046, 784, 659, 1046].forEach((f, i) =>
        this.tone(f, 0.2, "triangle", 0.06, i * 0.12)
      );
    },

    light() {
      this.tone(440, 0.12, "sine", 0.06);
      this.tone(660, 0.16, "sine", 0.05, 0.06);
    },
  };

  global.AudioSys = AudioSys;
})(window);
