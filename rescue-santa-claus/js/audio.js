(function (global) {
  const STORM_MELODY = [330, 349, 392, 349, 330, 294, 330, 294, 262, 294, 330, 349];
  const STORM_BASS = [131, 147, 131, 123, 131, 147, 165, 147];
  const TRAIL_MELODY = [392, 440, 494, 523, 494, 440, 392, 349, 392, 440, 523, 587];
  const TRAIL_BASS = [196, 196, 175, 165, 196, 220, 196, 175];
  const BOSS_MELODY = [262, 311, 330, 311, 262, 247, 262, 294, 330, 294];
  const BOSS_BASS = [98, 104, 110, 104];
  const WIN_MELODY = [523, 659, 784, 659, 698, 784, 880, 784, 1046];
  const WIN_BASS = [196, 220, 196, 175];

  const AudioSys = {
    ctx: null,
    muted: false,
    speaking: false,
    musicOn: false,
    musicStep: 0,
    musicTimer: null,
    tempo: 440,
    melody: STORM_MELODY,
    bass: STORM_BASS,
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
      this.setMood(mode || "storm");
      if (this.musicTimer) return;
      this.musicTimer = setInterval(() => this.tickMusic(), this.tempo);
    },

    setMood(mode) {
      this.tempo = mode === "win" ? 280 : mode === "boss" ? 300 : mode === "trail" ? 360 : 460;
      if (mode === "win") {
        this.melody = WIN_MELODY;
        this.bass = WIN_BASS;
        this.sparkleNote = 1174;
      } else if (mode === "boss") {
        this.melody = BOSS_MELODY;
        this.bass = BOSS_BASS;
        this.sparkleNote = 622;
      } else if (mode === "trail") {
        this.melody = TRAIL_MELODY;
        this.bass = TRAIL_BASS;
        this.sparkleNote = 880;
      } else {
        this.melody = STORM_MELODY;
        this.bass = STORM_BASS;
        this.sparkleNote = 698;
      }
      this.musicStep = 0;
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = setInterval(() => this.tickMusic(), this.tempo);
      }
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

    jump() {
      this.tone(420, 0.08, "triangle", 0.05);
      this.tone(640, 0.1, "sine", 0.04, 0.04);
    },

    dash() {
      this.tone(520, 0.07, "sawtooth", 0.03);
      this.tone(780, 0.1, "sine", 0.04, 0.03);
    },

    bash() {
      this.tone(180, 0.12, "square", 0.05);
      this.tone(320, 0.1, "triangle", 0.04, 0.04);
    },

    hit() {
      this.tone(180, 0.14, "sawtooth", 0.035);
    },

    crack() {
      this.tone(240, 0.08, "square", 0.04);
      this.tone(160, 0.12, "triangle", 0.03, 0.04);
    },

    sparkle() {
      this.tone(980, 0.08, "sine", 0.05);
      this.tone(1320, 0.12, "sine", 0.04, 0.05);
    },

    success() {
      [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.18, "triangle", 0.07, i * 0.09));
    },

    win() {
      [392, 523, 659, 784, 1046, 784, 659, 1046].forEach((f, i) =>
        this.tone(f, 0.2, "triangle", 0.06, i * 0.12)
      );
    },
  };

  global.AudioSys = AudioSys;
})(window);
