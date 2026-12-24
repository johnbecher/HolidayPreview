(function () {
  const A = window.Art;
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const hintEl = document.getElementById("hint");
  const btnSound = document.getElementById("btn-sound");
  const btnVoice = document.getElementById("btn-voice");
  const btnVoicePick = document.getElementById("btn-voice-pick");
  const btnHome = document.getElementById("btn-home");
  const SAVE_KEY = "holiday-cheer-village";

  const flakes = A.makeSnow(90);
  const bits = [];
  const input = { x: 640, y: 360, down: false, keys: {} };

  const state = {
    screen: "title",
    t: 0,
    mode: "cozy",
    playerCount: 1,
    picking: 0,
    players: [],
    turn: 0,
    lit: {},
    best: {},
    plays: {},
    hoverHouse: null,
    hoverBtn: null,
    game: null,
    holiday: null,
    intro: false,
    result: null,
    partyT: 0,
    helperX: 500,
    helperY: 470,
    walkTo: null,
    firstLight: true,
    partySeen: false,
    playT: 0,
    quests: [],
    villageSpoken: false,
    hasSave: false,
  };

  function speak(text) {
    window.VoiceSys.speak(text);
  }

  function blankProgress() {
    A.HOLIDAYS.forEach((h) => {
      state.lit[h.id] = false;
      state.best[h.id] = 0;
      state.plays[h.id] = 0;
    });
  }

  blankProgress();

  function litCount() {
    return A.HOLIDAYS.filter((h) => state.lit[h.id]).length;
  }

  function currentPlayer() {
    return state.players[state.turn] || A.HELPERS[0];
  }

  function setHint(text) {
    hintEl.textContent = text;
  }

  function canvasPoint(ev) {
    const r = canvas.getBoundingClientRect();
    const src = ev.touches ? ev.touches[0] || ev.changedTouches[0] : ev;
    return {
      x: ((src.clientX - r.left) / r.width) * A.W,
      y: ((src.clientY - r.top) / r.height) * A.H,
    };
  }

  function houseTier(id) {
    const plays = state.plays[id] || 0;
    const best = state.best[id] || 0;
    if (state.mode === "challenge") {
      return plays >= 1 && best >= 3 ? "mastery" : "challenge";
    }
    if (!state.lit[id] && plays <= 0) return "cozy";
    if (plays >= 2 && best >= 3) return "mastery";
    return "challenge";
  }

  function refreshVoicePick() {
    if (!btnVoicePick) return;
    btnVoicePick.textContent = "Voice: " + window.VoiceSys.currentName();
  }

  function makeQuests() {
    const unlit = A.HOLIDAYS.filter((h) => !state.lit[h.id]);
    const lit = A.HOLIDAYS.filter((h) => state.lit[h.id]);
    const lightTarget = unlit[0] || A.HOLIDAYS[0];
    const replayTarget = lit[0] || lightTarget;
    state.quests = [
      {
        id: "visit",
        text: unlit.length ? "Light " + lightTarget.place : "Visit " + replayTarget.place,
        house: (unlit.length ? lightTarget : replayTarget).id,
        done: false,
      },
      { id: "stars", text: "Earn 6 stars", need: 6, got: 0, done: false },
      { id: "replay", text: "Play a glowing house again", done: !lit.length && unlit.length === 8 ? false : false },
    ];
  }

  function saveGame() {
    if (!state.players.length) return;
    const payload = {
      mode: state.mode,
      players: state.players,
      turn: state.turn,
      lit: state.lit,
      best: state.best,
      plays: state.plays,
      partySeen: state.partySeen,
      helperX: state.helperX,
      helperY: state.helperY,
      quests: state.quests,
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      state.hasSave = true;
    } catch (err) {
      state.hasSave = false;
    }
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (err) {
      return null;
    }
  }

  function clearSave() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (err) {
      /* ignore */
    }
    state.hasSave = false;
  }

  function applySave(data) {
    state.mode = data.mode === "challenge" ? "challenge" : "cozy";
    state.players = data.players || [];
    state.playerCount = state.players.length || 1;
    state.turn = data.turn || 0;
    blankProgress();
    A.HOLIDAYS.forEach((h) => {
      state.lit[h.id] = !!(data.lit && data.lit[h.id]);
      state.best[h.id] = (data.best && data.best[h.id]) || 0;
      state.plays[h.id] = (data.plays && data.plays[h.id]) || (state.lit[h.id] ? 1 : 0);
    });
    state.partySeen = !!data.partySeen;
    state.helperX = data.helperX || 500;
    state.helperY = data.helperY || 470;
    state.quests = data.quests && data.quests.length ? data.quests : [];
    if (!state.quests.length) makeQuests();
    state.game = null;
    state.holiday = null;
    state.result = null;
    state.walkTo = null;
    state.screen = "village";
    btnHome.style.display = "none";
    const line = currentPlayer().name + " is back in the village!";
    setHint(line);
    speak(line);
    state.villageSpoken = true;
  }

  function resetVillage() {
    blankProgress();
    state.players.forEach((p) => {
      p.stars = 0;
      p.misses = 0;
      p.time = 0;
    });
    state.turn = 0;
    state.game = null;
    state.holiday = null;
    state.result = null;
    state.helperX = 500;
    state.helperY = 470;
    state.walkTo = null;
    state.partySeen = false;
    state.villageSpoken = false;
    makeQuests();
    state.screen = "village";
    btnHome.style.display = "none";
    setHint("Click a glowing house. Light the whole village!");
    speak("Click a glowing house. Light the whole village!");
    state.villageSpoken = true;
    saveGame();
  }

  function startPlay() {
    window.AudioSys.ensure();
    window.AudioSys.startMusic("village");
    window.AudioSys.click();
    clearSave();
    state.screen = "count";
    setHint("How many helpers are playing?");
    speak("Welcome to Holiday Cheer Village! How many helpers are playing?");
  }

  function continuePlay() {
    const data = loadSave();
    if (!data || !data.players || !data.players.length) return;
    window.AudioSys.ensure();
    window.AudioSys.startMusic("village");
    window.AudioSys.click();
    applySave(data);
  }

  function chooseCount(n) {
    window.AudioSys.click();
    state.playerCount = n;
    state.players = [];
    state.picking = 0;
    state.screen = "pick";
    setHint("Pick a helper for player 1.");
    speak("Pick a helper for player 1.");
  }

  function chooseHelper(helper) {
    if (state.players.some((p) => p.id === helper.id)) return;
    window.AudioSys.sparkle();
    state.players.push({ ...helper, stars: 0, misses: 0, time: 0 });
    state.picking += 1;
    if (state.players.length >= state.playerCount) {
      resetVillage();
    } else {
      const line = "Pick a helper for player " + (state.players.length + 1) + ".";
      setHint(line);
      speak(line);
    }
  }

  function showIntro() {
    if (state.lit[state.holiday.id]) {
      beginMini();
      return;
    }
    state.intro = true;
    state.game = null;
    state.screen = "intro";
    btnHome.style.display = "inline-block";
    setHint(state.holiday.hint);
    speak(state.holiday.name + ". " + state.holiday.fact + " " + state.holiday.hint);
  }

  function openHouse(hol) {
    window.AudioSys.click();
    state.holiday = hol;
    state.walkTo = { x: hol.x, y: hol.y + 36 };
    state.screen = "walk";
    btnHome.style.display = "inline-block";
    const going = state.lit[hol.id]
      ? currentPlayer().name + " is visiting " + hol.place + " again!"
      : currentPlayer().name + " is going to " + hol.place + "!";
    setHint(going);
    speak(going);
  }

  function beginMini() {
    window.AudioSys.click();
    const tier = houseTier(state.holiday.id);
    state.game = window.MiniGames.create(state.holiday.id, { tier: tier, mode: state.mode });
    state.playT = 0;
    state.screen = "play";
    window.AudioSys.setMood("play");
    window.AudioSys.setHoliday(state.holiday.id);
    const hint = state.game.hint ? state.game.hint() : state.holiday.hint;
    setHint(hint);
    speak(hint);
  }

  function noteQuest(kind, amount) {
    state.quests.forEach((q) => {
      if (q.done) return;
      if (kind === "visit" && q.id === "visit" && state.holiday && q.house === state.holiday.id) q.done = true;
      if (kind === "replay" && q.id === "replay" && !state.firstLight) q.done = true;
      if (kind === "stars" && q.id === "stars") {
        q.got = (q.got || 0) + amount;
        if (q.got >= q.need) q.done = true;
      }
    });
    if (state.quests.length && state.quests.every((q) => q.done)) {
      currentPlayer().stars += 1;
      makeQuests();
      speak("Quest board complete! You earned a bonus star.");
    }
  }

  function finishMini() {
    const stars = state.game.stars();
    const misses = state.game.misses ? state.game.misses() : 0;
    const playedTier = houseTier(state.holiday.id);
    const player = currentPlayer();
    player.stars += stars;
    player.misses = (player.misses || 0) + misses;
    player.time = (player.time || 0) + state.playT;
    state.firstLight = !state.lit[state.holiday.id];
    state.lit[state.holiday.id] = true;
    state.best[state.holiday.id] = Math.max(state.best[state.holiday.id] || 0, stars);
    state.plays[state.holiday.id] = (state.plays[state.holiday.id] || 0) + 1;
    A.burst(bits, state.holiday.x, state.holiday.y, state.holiday.accent, 24);
    state.result = { stars, name: state.holiday.name, misses, time: state.playT, tier: playedTier };
    state.screen = "result";
    window.AudioSys.success();
    noteQuest("visit");
    noteQuest("replay");
    noteQuest("stars", stars);
    const line = state.firstLight ? "Lovely! The house is glowing." : "Lovely! You earned more stars.";
    setHint(line);
    speak(state.firstLight ? "Lovely! " + state.holiday.name + " is shining bright." : "Lovely! You earned more stars.");
    saveGame();
  }

  function villageTurnHint(speakIt) {
    const line =
      litCount() >= A.HOLIDAYS.length
        ? currentPlayer().name + "'s turn! Visit a glowing house to play again."
        : currentPlayer().name + "'s turn! Click a house that still needs light.";
    setHint(line);
    if (speakIt) speak(line);
  }

  function afterResult() {
    window.AudioSys.click();
    state.game = null;
    state.result = null;
    if (state.firstLight && litCount() >= A.HOLIDAYS.length && !state.partySeen) {
      state.partySeen = true;
      state.screen = "party";
      state.partyT = 0;
      btnHome.style.display = "none";
      window.AudioSys.setMood("party");
      window.AudioSys.party();
      setHint("The whole village is shining!");
      speak("Village party! Every house is glowing. You brought holiday cheer!");
      saveGame();
      return;
    }
    state.turn = (state.turn + 1) % state.players.length;
    state.helperX = 500;
    state.helperY = 470;
    state.screen = "village";
    window.AudioSys.setMood("village");
    btnHome.style.display = "none";
    villageTurnHint(false);
    saveGame();
  }

  function keepPlaying() {
    window.AudioSys.click();
    state.screen = "village";
    state.helperX = 500;
    state.helperY = 470;
    window.AudioSys.setMood("village");
    btnHome.style.display = "none";
    const line = "Keep playing! Visit a glowing house for more stars.";
    setHint(line);
    saveGame();
  }

  function goVillage() {
    if (state.screen === "play" || state.screen === "intro" || state.screen === "result" || state.screen === "walk") {
      state.game = null;
      state.walkTo = null;
      state.screen = "village";
      window.AudioSys.setMood("village");
      window.VoiceSys.stop();
      btnHome.style.display = "none";
      setHint("Click a glowing house.");
    }
  }

  function rankPlayers() {
    return [...state.players].sort((a, b) => {
      if (b.stars !== a.stars) return b.stars - a.stars;
      if ((a.misses || 0) !== (b.misses || 0)) return (a.misses || 0) - (b.misses || 0);
      return (a.time || 0) - (b.time || 0);
    });
  }

  function drawTitle() {
    A.drawSky(ctx, state.t, 0);
    A.drawHills(ctx);
    A.drawPlazaTree(ctx, 8, state.t);
    A.HELPERS.forEach((h, i) => {
      A.drawHelper(ctx, h.kind, 280 + i * 240, 575, 1.45, state.t + i, true);
    });
    A.fillRound(ctx, 250, 48, 780, 120, 28, "rgba(16,24,56,0.72)");
    ctx.fillStyle = "#ffd56a";
    ctx.font = "700 58px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Holiday Cheer", 640, 108);
    ctx.fillStyle = "#fff6e4";
    ctx.font = "22px Trebuchet MS, sans-serif";
    ctx.fillText("A village of lights, lanterns, candles, and kindness", 640, 146);
    function modeButton(x, label, selected) {
      const hot = A.hit(input.x, input.y, x, 188, 220, 58);
      A.fillRound(ctx, x, 188, 220, 58, 18, selected || hot ? "#ffe08a" : "#fff6e4");
      ctx.fillStyle = "#2a1840";
      ctx.font = "700 26px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label, x + 110, 226);
    }
    modeButton(300, "Cozy", state.mode === "cozy");
    modeButton(760, "Challenge", state.mode === "challenge");
    const playHot = A.hit(input.x, input.y, 470, 262, 340, 74);
    A.drawButton(ctx, 470, 262, 340, 74, "PLAY", playHot);
    if (state.hasSave) {
      const contHot = A.hit(input.x, input.y, 470, 350, 340, 64);
      A.drawButton(ctx, 470, 350, 340, 64, "Continue", contHot);
    }
  }

  function drawCount() {
    A.drawSky(ctx, state.t, 0);
    A.drawHills(ctx);
    A.drawBanner(ctx, "How many helpers?", 80);
    [1, 2, 3, 4].forEach((n, i) => {
      const x = 220 + i * 230;
      const hot = A.hit(input.x, input.y, x, 280, 180, 180);
      A.fillRound(ctx, x, 280, 180, 180, 24, hot ? "#ffe08a" : "#fff6e4");
      ctx.fillStyle = "#2a1840";
      ctx.font = "700 64px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(n), x + 90, 370);
      ctx.font = "20px Trebuchet MS, sans-serif";
      ctx.fillText(n === 1 ? "Just me" : n + " friends", x + 90, 410);
    });
  }

  function drawPick() {
    A.drawSky(ctx, state.t, 0);
    A.drawHills(ctx);
    A.drawBanner(ctx, "Player " + (state.players.length + 1) + ", pick a helper!", 80);
    A.HELPERS.forEach((h, i) => {
      const x = 200 + i * 240;
      const taken = state.players.some((p) => p.id === h.id);
      const hot = !taken && A.hit(input.x, input.y, x, 240, 200, 260);
      A.fillRound(ctx, x, 240, 200, 260, 24, taken ? "rgba(255,255,255,0.25)" : hot ? "#ffe08a" : "#fff6e4");
      A.drawHelper(ctx, h.kind, x + 100, 360, 1.8, state.t, hot);
      ctx.fillStyle = "#2a1840";
      ctx.font = "700 28px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(h.name, x + 100, 460);
    });
  }

  function drawHudVillage() {
    A.fillRound(ctx, 24, 18, 520, 64, 16, "rgba(16,24,56,0.72)");
    A.drawHelper(ctx, currentPlayer().kind, 56, 50, 0.7, state.t, true);
    ctx.fillStyle = "#fff6e4";
    ctx.font = "700 22px Trebuchet MS, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(currentPlayer().name + "'s turn  ·  " + (state.mode === "challenge" ? "Challenge" : "Cozy"), 86, 46);
    ctx.font = "16px Trebuchet MS, sans-serif";
    ctx.fillText("Houses lit: " + litCount() + " / 8", 86, 68);

    state.players.forEach((p, i) => {
      const x = 900 - (state.players.length - 1 - i) * 78;
      A.drawHelper(ctx, p.kind, x, 50, 0.55, state.t, i === state.turn);
      ctx.fillStyle = "#ffd56a";
      ctx.font = "700 14px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("★ " + p.stars, x, 82);
      ctx.fillStyle = "#fff6e4";
      ctx.font = "12px Trebuchet MS, sans-serif";
      ctx.fillText((p.misses || 0) + " miss", x, 98);
    });

    A.fillRound(ctx, 24, 678, 1232, 32, 14, "rgba(16,24,56,0.72)");
    ctx.font = "700 14px Trebuchet MS, sans-serif";
    ctx.textAlign = "left";
    let qx = 40;
    ctx.fillStyle = "#ffd56a";
    ctx.fillText("Quests", qx, 699);
    qx += 68;
    state.quests.forEach((q) => {
      ctx.fillStyle = q.done ? "#9ad29a" : "#fff6e4";
      const extra = q.id === "stars" ? " " + Math.min(q.got || 0, q.need) + "/" + q.need : "";
      const label = (q.done ? "✓ " : "• ") + q.text + extra;
      ctx.fillText(label, qx, 699);
      qx += ctx.measureText(label).width + 22;
    });
  }

  function houseAt(x, y) {
    return A.HOLIDAYS.find((h) => A.dist(x, y, h.x, h.y) < 98) || null;
  }

  function drawVillage() {
    A.drawSky(ctx, state.t, 0);
    A.drawHills(ctx);
    A.drawStringLights(ctx, state.t);
    A.drawPlazaTree(ctx, litCount(), state.t);
    A.HOLIDAYS.forEach((h) => {
      A.drawHouse(ctx, h, state.t, state.lit[h.id], state.hoverHouse === h);
      ctx.fillStyle = "#1b2433";
      ctx.font = "700 16px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(h.name, h.x, h.y + 74);
      if ((state.best[h.id] || 0) > 0) {
        ctx.fillStyle = "#c9841d";
        ctx.font = "700 13px Trebuchet MS, sans-serif";
        ctx.fillText("★ " + state.best[h.id], h.x, h.y + 92);
      }
    });
    A.drawHelper(ctx, currentPlayer().kind, state.helperX, state.helperY, 1.15, state.t, true);
    drawHudVillage();
    if (state.hoverHouse) {
      A.fillRound(ctx, 390, 612, 500, 54, 16, "rgba(16,24,56,0.78)");
      ctx.fillStyle = "#fff6e4";
      ctx.font = "700 20px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      const h = state.hoverHouse;
      const tier = houseTier(h.id);
      const label = state.lit[h.id]
        ? h.place + " · " + tier + " visit for stars"
        : h.place + (state.mode === "challenge" ? " · Challenge" : "");
      ctx.fillText(label, 640, 646);
    }
  }

  function drawWalk() {
    drawVillage();
    A.fillRound(ctx, 390, 612, 500, 54, 16, "rgba(16,24,56,0.78)");
    ctx.fillStyle = "#fff6e4";
    ctx.font = "700 20px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    const walkLine = state.lit[state.holiday.id]
      ? currentPlayer().name + " is visiting " + state.holiday.place + " again!"
      : currentPlayer().name + " is going to " + state.holiday.place + "!";
    ctx.fillText(walkLine, 640, 646);
  }

  function drawIntro() {
    drawVillage();
    ctx.fillStyle = "rgba(8,12,28,0.55)";
    ctx.fillRect(0, 0, A.W, A.H);
    A.fillRound(ctx, 240, 150, 800, 400, 28, "#fff6e4");
    ctx.fillStyle = state.holiday.accent;
    ctx.font = "700 42px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(state.holiday.name, 640, 220);
    ctx.fillStyle = "#2a1840";
    ctx.font = "24px Trebuchet MS, sans-serif";
    wrapText(state.holiday.fact, 640, 280, 680, 32);
    ctx.font = "700 22px Trebuchet MS, sans-serif";
    ctx.fillText(state.holiday.hint, 640, 370);
    A.drawHelper(ctx, currentPlayer().kind, 640, 428, 1.2, state.t, true);
    const hot = A.hit(input.x, input.y, 470, 462, 340, 74);
    A.drawButton(ctx, 470, 462, 340, 74, "Let's play!", hot);
  }

  function wrapText(text, x, y, max, lh) {
    const words = text.split(" ");
    let line = "";
    let yy = y;
    words.forEach((w) => {
      const test = line + w + " ";
      if (ctx.measureText(test).width > max) {
        ctx.fillText(line, x, yy);
        line = w + " ";
        yy += lh;
      } else line = test;
    });
    ctx.fillText(line, x, yy);
  }

  function drawResult() {
    if (state.game) state.game.draw(ctx, state.t);
    ctx.fillStyle = "rgba(8,12,28,0.5)";
    ctx.fillRect(0, 0, A.W, A.H);
    A.fillRound(ctx, 340, 180, 600, 340, 28, "#fff6e4");
    ctx.fillStyle = "#2a1840";
    ctx.font = "700 40px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(state.firstLight ? "House glowing!" : "More stars!", 640, 245);
    ctx.font = "24px Trebuchet MS, sans-serif";
    ctx.fillText(state.firstLight ? state.holiday.name + " is shining bright." : state.holiday.name + " is still shining.", 640, 290);
    ctx.fillStyle = "#c9841d";
    ctx.font = "700 32px Trebuchet MS, sans-serif";
    ctx.fillText("★ ".repeat(state.result.stars).trim(), 640, 338);
    ctx.fillStyle = "#2a1840";
    ctx.font = "18px Trebuchet MS, sans-serif";
    ctx.fillText(
      Math.round(state.result.time) + "s   ·   " + state.result.misses + " misses   ·   " + state.result.tier,
      640,
      372
    );
    const hot = A.hit(input.x, input.y, 470, 404, 340, 74);
    A.drawButton(ctx, 470, 404, 340, 74, "Next!", hot);
  }

  function drawParty() {
    A.drawSky(ctx, state.t, 0.4);
    A.drawHills(ctx);
    A.drawStringLights(ctx, state.t);
    A.HOLIDAYS.forEach((h) => A.drawHouse(ctx, h, state.t, true, false));
    A.drawPlazaTree(ctx, 8, state.t);
    state.players.forEach((p, i) => {
      const x = 640 + (i - (state.players.length - 1) / 2) * 150;
      const hop = Math.abs(Math.sin(state.t * 5 + i)) * 16;
      A.drawHelper(ctx, p.kind, x, 545 - hop, 1.55, state.t + i, true);
    });
    A.fillRound(ctx, 220, 36, 840, 200, 24, "rgba(16,24,56,0.78)");
    ctx.fillStyle = "#ffd56a";
    ctx.font = "700 48px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Village Party!", 640, 92);
    ctx.fillStyle = "#fff6e4";
    ctx.font = "22px Trebuchet MS, sans-serif";
    ctx.fillText("Every house is glowing. You brought holiday cheer!", 640, 130);
    const ranked = rankPlayers();
    ctx.fillText("Cheer Captain: " + ranked[0].name + "   ★ " + ranked[0].stars, 640, 162);
    ctx.font = "18px Trebuchet MS, sans-serif";
    ranked.forEach((p, i) => {
      ctx.fillText(
        p.name + "  ★ " + p.stars + "   " + (p.misses || 0) + " misses   " + Math.round(p.time || 0) + "s",
        640,
        190 + i * 22
      );
    });
    const keepHot = A.hit(input.x, input.y, 250, 624, 340, 74);
    const againHot = A.hit(input.x, input.y, 690, 624, 340, 74);
    A.drawButton(ctx, 250, 624, 340, 74, "Keep playing", keepHot);
    A.drawButton(ctx, 690, 624, 340, 74, "Play again", againHot);

    if (Math.random() < 0.55) A.burst(bits, A.rand(80, 1200), A.rand(80, 260), ["#ffd56a", "#e23d4a", "#4c8dff", "#2ec4b6"][Math.floor(Math.random() * 4)], 3);
  }

  function update(dt) {
    state.t += dt;
    A.stepSnow(flakes, dt, Math.sin(state.t * 0.4) * 10);
    A.stepBits(bits, dt);
    if (state.screen === "village") {
      state.hoverHouse = houseAt(input.x, input.y);
    } else {
      state.hoverHouse = null;
    }
    if (state.screen === "walk" && state.walkTo) {
      const dx = state.walkTo.x - state.helperX;
      const dy = state.walkTo.y - state.helperY;
      const dist = Math.hypot(dx, dy);
      const step = 280 * dt;
      if (dist <= step) {
        state.helperX = state.walkTo.x;
        state.helperY = state.walkTo.y;
        state.walkTo = null;
        showIntro();
      } else {
        state.helperX += (dx / dist) * step;
        state.helperY += (dy / dist) * step;
      }
    }
    if (state.screen === "play" && state.game) {
      state.playT += dt;
      state.game.update(dt, input, state.t);
      if (state.game.hint) {
        const nextHint = state.game.hint();
        if (nextHint && hintEl.textContent !== nextHint) setHint(nextHint);
      }
      if (state.game.done) finishMini();
    }
    if (state.screen === "party") state.partyT += dt;
  }

  function draw() {
    ctx.clearRect(0, 0, A.W, A.H);
    if (state.screen === "title") drawTitle();
    else if (state.screen === "count") drawCount();
    else if (state.screen === "pick") drawPick();
    else if (state.screen === "village") drawVillage();
    else if (state.screen === "walk") drawWalk();
    else if (state.screen === "intro") drawIntro();
    else if (state.screen === "play" && state.game) state.game.draw(ctx, state.t);
    else if (state.screen === "result") drawResult();
    else if (state.screen === "party") drawParty();
    A.drawSnow(ctx, flakes);
    A.drawBits(ctx, bits);
  }

  function onPointer(p, click) {
    input.x = p.x;
    input.y = p.y;
    if (!click) {
      if (state.screen === "play" && state.game && state.game.pointerMove) state.game.pointerMove(p.x, p.y);
      return;
    }
    window.AudioSys.ensure();
    window.VoiceSys.unlock();
    if (state.screen === "title") {
      if (A.hit(p.x, p.y, 300, 188, 220, 58)) {
        state.mode = "cozy";
        window.AudioSys.click();
      } else if (A.hit(p.x, p.y, 760, 188, 220, 58)) {
        state.mode = "challenge";
        window.AudioSys.click();
      } else if (A.hit(p.x, p.y, 470, 262, 340, 74)) startPlay();
      else if (state.hasSave && A.hit(p.x, p.y, 470, 350, 340, 64)) continuePlay();
    } else if (state.screen === "count") {
      [1, 2, 3, 4].forEach((n, i) => {
        const x = 220 + i * 230;
        if (A.hit(p.x, p.y, x, 280, 180, 180)) chooseCount(n);
      });
    } else if (state.screen === "pick") {
      A.HELPERS.forEach((h, i) => {
        const x = 200 + i * 240;
        if (A.hit(p.x, p.y, x, 240, 200, 260)) chooseHelper(h);
      });
    } else if (state.screen === "village") {
      const h = houseAt(p.x, p.y);
      if (h) openHouse(h);
    } else if (state.screen === "intro" && A.hit(p.x, p.y, 470, 462, 340, 74)) beginMini();
    else if (state.screen === "play" && state.game) state.game.pointer(p.x, p.y);
    else if (state.screen === "result" && A.hit(p.x, p.y, 470, 404, 340, 74)) afterResult();
    else if (state.screen === "party" && A.hit(p.x, p.y, 250, 624, 340, 74)) keepPlaying();
    else if (state.screen === "party" && A.hit(p.x, p.y, 690, 624, 340, 74)) {
      clearSave();
      state.screen = "title";
      state.hasSave = false;
      window.AudioSys.setMood("village");
      window.VoiceSys.stop();
      setHint("Move the mouse. Click big glowing things. Have fun!");
    }
  }

  canvas.addEventListener("mousemove", (e) => onPointer(canvasPoint(e), false));
  canvas.addEventListener("mousedown", (e) => onPointer(canvasPoint(e), true));
  canvas.addEventListener("touchstart", (e) => {
    e.preventDefault();
    onPointer(canvasPoint(e), true);
  }, { passive: false });
  canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    onPointer(canvasPoint(e), false);
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    input.keys[e.key] = true;
  });
  window.addEventListener("keyup", (e) => {
    input.keys[e.key] = false;
  });

  btnSound.addEventListener("click", () => {
    const muted = window.AudioSys.toggle();
    btnSound.textContent = muted ? "Sound Off" : "Sound On";
  });
  btnVoice.addEventListener("click", () => {
    window.VoiceSys.unlock();
    const muted = window.VoiceSys.toggle();
    btnVoice.textContent = muted ? "Voice Off" : "Voice On";
  });
  if (btnVoicePick) {
    btnVoicePick.addEventListener("click", () => {
      window.VoiceSys.unlock();
      window.VoiceSys.cycle();
      refreshVoicePick();
    });
  }
  btnHome.addEventListener("click", goVillage);

  state.hasSave = !!loadSave();
  refreshVoicePick();
  window.speechSynthesis && window.speechSynthesis.addEventListener("voiceschanged", refreshVoicePick);

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
