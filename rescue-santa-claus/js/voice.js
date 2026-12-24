(function (global) {
  const REJECT =
    /compact|espeak|novelty|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|trinoids|whisper|zarvox|\bfred\b|\balbert\b|\bkathy\b|\bjunior\b|\bprincess\b|\bralph\b/i;
  const NEURAL = /neural|natural|\bonline\b|premium|wavenet|studio|neural2/i;
  const GOOGLE = /\bgoogle\b/i;
  const GOOGLE_WARM = /google (us english|uk english female)|samantha|aria|jenny|sonia|natasha|libby|emma|michelle|\bana\b/i;
  const APPLE_PREMIUM = /\bsamantha\b|\bava\b|\bevan\b|\bnicky\b|\bsiri\b/i;
  const LEGACY_SAPI = /desktop|\bmicrosoft (david|zira|mark|hazel|heera|hortense)\b/i;
  const LEGACY_DAVID = /\bmicrosoft david\b/i;
  const LEGACY_ZIRA = /\bmicrosoft zira\b/i;
  const SENTENCE_PAUSE_MS = 260;
  const CLAUSE_PAUSE_MS = 150;

  function scoreVoice(voice) {
    const lang = (voice.lang || "").replace("_", "-").toLowerCase();
    if (!lang.startsWith("en")) return null;
    const hay = (voice.name || "") + " " + (voice.voiceURI || "");
    if (REJECT.test(hay)) return -10000;
    let score = lang.startsWith("en-us") ? 40 : 15;
    if (NEURAL.test(hay)) score += 110;
    if (GOOGLE.test(hay)) score += 80;
    if (GOOGLE_WARM.test(hay)) score += 30;
    if (/\bnetwork\b/i.test(hay)) score += 25;
    if (APPLE_PREMIUM.test(hay)) score += 40;
    if (LEGACY_SAPI.test(hay) && !NEURAL.test(hay)) {
      score -= 90;
      if (LEGACY_DAVID.test(hay)) score -= 20;
      if (LEGACY_ZIRA.test(hay)) score += 12;
    }
    if (voice.localService) score += 4;
    return score;
  }

  function englishVoices() {
    if (!global.speechSynthesis) return [];
    return global.speechSynthesis.getVoices().filter((voice) => scoreVoice(voice) != null && scoreVoice(voice) > -1000);
  }

  function pickBestVoice() {
    const voices = englishVoices();
    let best = null;
    let bestScore = -Infinity;
    voices.forEach((voice) => {
      const score = scoreVoice(voice);
      if (score == null || score <= bestScore) return;
      best = voice;
      bestScore = score;
    });
    return best;
  }

  function pickPinnedVoice(uri) {
    if (!uri) return pickBestVoice();
    return englishVoices().find((voice) => voice.voiceURI === uri || voice.name === uri) || pickBestVoice();
  }

  function isLegacyVoice(voice) {
    if (!voice) return true;
    const hay = (voice.name || "") + " " + (voice.voiceURI || "");
    return LEGACY_SAPI.test(hay) && !NEURAL.test(hay);
  }

  function splitClauses(text) {
    const source = String(text || "").trim();
    if (!source) return [];
    const parts = [];
    let start = 0;
    for (let i = 0; i < source.length; i += 1) {
      const ch = source[i];
      const sentenceEnd = ch === "." || ch === "!" || ch === "?";
      const clauseEnd = ch === "," || ch === ";" || ch === ":";
      if (!sentenceEnd && !clauseEnd) continue;
      if (ch === "." && source[i + 1] === ".") continue;
      let end = i;
      while (end + 1 < source.length && ".!?,;:".indexOf(source[end + 1]) >= 0) end += 1;
      const chunk = source.slice(start, end + 1).trim();
      const keepClause = clauseEnd && chunk.replace(/[^A-Za-z]/g, "").length >= 12;
      if (chunk && (sentenceEnd || keepClause)) {
        parts.push({
          text: chunk.replace(/[,;:]$/, ""),
          pause: sentenceEnd ? SENTENCE_PAUSE_MS : CLAUSE_PAUSE_MS,
        });
        let next = end + 1;
        while (next < source.length && /\s/.test(source[next])) next += 1;
        start = next;
        i = next - 1;
      }
    }
    const rest = source.slice(start).trim();
    if (rest) parts.push({ text: rest, pause: SENTENCE_PAUSE_MS });
    return parts;
  }

  function contour(part, index, voice) {
    const text = part.text || "";
    const question = /\?$/.test(text);
    const cheer = /!$/.test(text);
    const sway = index % 2 === 0 ? 0.04 : -0.03;
    const legacy = isLegacyVoice(voice);
    let rate = legacy ? 1.02 : 0.96;
    let pitch = legacy ? 1.18 : 1.08;
    if (question) {
      rate += 0.02;
      pitch += 0.12;
    } else if (cheer) {
      rate += 0.04;
      pitch += 0.08;
    }
    pitch = Math.max(0.8, Math.min(1.45, pitch + sway));
    rate = Math.max(0.86, Math.min(1.12, rate));
    return { rate, pitch };
  }

  const VoiceSys = {
    muted: false,
    lastText: "",
    generation: 0,
    timer: null,
    warmed: false,
    chosen: null,
    pinned: "",

    warm() {
      if (!global.speechSynthesis) return;
      this.chosen = pickPinnedVoice(this.pinned);
      if (this.warmed) return;
      this.warmed = true;
      global.speechSynthesis.addEventListener("voiceschanged", () => {
        this.chosen = pickPinnedVoice(this.pinned);
      });
    },

    unlock() {
      this.warm();
      if (global.speechSynthesis && global.speechSynthesis.paused) {
        global.speechSynthesis.resume();
      }
    },

    stop() {
      this.generation += 1;
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
      }
      if (global.speechSynthesis) global.speechSynthesis.cancel();
      if (global.AudioSys && global.AudioSys.setSpeaking) global.AudioSys.setSpeaking(false);
    },

    speak(text) {
      if (!text) return;
      this.lastText = text;
      if (this.muted || !global.speechSynthesis) return;
      this.unlock();
      this.stop();
      const generation = this.generation;
      const parts = splitClauses(text);
      const start = () => {
        if (generation !== this.generation) return;
        this.speakParts(parts, 0, generation);
      };
      const voice = pickPinnedVoice(this.pinned);
      this.chosen = voice;
      if (!this.pinned && isLegacyVoice(voice)) {
        this.timer = setTimeout(start, 180);
        const onVoices = () => {
          if (generation !== this.generation) return;
          const better = pickPinnedVoice(this.pinned);
          if (better && !isLegacyVoice(better)) {
            this.chosen = better;
            if (this.timer) {
              clearTimeout(this.timer);
              this.timer = null;
            }
            start();
          }
        };
        global.speechSynthesis.addEventListener("voiceschanged", onVoices, { once: true });
      } else {
        this.timer = setTimeout(start, 40);
      }
    },

    speakParts(parts, index, generation) {
      if (generation !== this.generation || this.muted || !global.speechSynthesis) return;
      if (index >= parts.length) {
        if (global.AudioSys && global.AudioSys.setSpeaking) global.AudioSys.setSpeaking(false);
        return;
      }
      const part = parts[index];
      const line = new SpeechSynthesisUtterance(part.text);
      const voice = this.chosen || pickPinnedVoice(this.pinned);
      if (voice) {
        line.voice = voice;
        line.lang = voice.lang || "en-US";
      } else {
        line.lang = "en-US";
      }
      const tone = contour(part, index, voice);
      line.rate = tone.rate;
      line.pitch = tone.pitch;
      line.volume = 1;
      const next = () => {
        if (generation !== this.generation) return;
        this.timer = setTimeout(() => this.speakParts(parts, index + 1, generation), part.pause);
      };
      line.onend = next;
      line.onerror = next;
      if (global.AudioSys && global.AudioSys.setSpeaking) global.AudioSys.setSpeaking(true);
      global.speechSynthesis.speak(line);
    },

    toggle() {
      this.muted = !this.muted;
      if (this.muted) this.stop();
      else if (this.lastText) this.speak(this.lastText);
      return this.muted;
    },

    currentName() {
      const voice = this.chosen || pickPinnedVoice(this.pinned);
      if (!voice) return "Auto";
      return String(voice.name || "Voice").replace(/ - English.*$/, "");
    },

    cycle() {
      this.warm();
      const voices = englishVoices();
      if (!voices.length) return this.currentName();
      const current = this.chosen || pickPinnedVoice(this.pinned);
      const idx = Math.max(0, voices.findIndex((voice) => current && voice.voiceURI === current.voiceURI));
      const next = voices[(idx + 1) % voices.length];
      this.pinned = next.voiceURI;
      this.chosen = next;
      if (!this.muted) this.speak("This is " + this.currentName() + ".");
      return this.currentName();
    },
  };

  VoiceSys.warm();
  global.VoiceSys = VoiceSys;
})(window);
