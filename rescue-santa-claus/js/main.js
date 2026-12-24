(function () {
  const A = window.Art;
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const hintEl = document.getElementById("hint");
  const btnSound = document.getElementById("btn-sound");
  const btnVoice = document.getElementById("btn-voice");
  const btnVoicePick = document.getElementById("btn-voice-pick");
  const btnHome = document.getElementById("btn-home");
  const SAVE_KEY = "rescue-santa-claus";

  const GROUND = 548;
  const WORLD = 7600;
  const GRAVITY = 1750;
  const flakes = A.makeSnow(140);
  const input = { x: 640, y: 360, keys: {}, hold: {} };

  const GAPS = [
    { x1: 2080, x2: 2220 },
    { x1: 2360, x2: 2540 },
    { x1: 2660, x2: 2780 },
  ];
  const BASE_PLATFORMS = [
    { x: 2095, y: 500, w: 110 },
    { x: 2388, y: 478, w: 90 },
    { x: 2488, y: 512, w: 70 },
    { x: 2678, y: 492, w: 88 },
  ];
  const SNOW_PATCHES = [
    { x1: 4020, x2: 4280 },
    { x1: 4380, x2: 4680 },
    { x1: 4760, x2: 4920 },
  ];
  const CHECKPOINTS = [140, 940, 1960, 2940, 3960, 4980, 5860];
  const PRESENT_SPOTS = [
    { x: 420, y: GROUND - 34 },
    { x: 860, y: GROUND - 34 },
    { x: 1280, y: GROUND - 72 },
    { x: 1680, y: GROUND - 34 },
    { x: 2148, y: 468 },
    { x: 2432, y: 446 },
    { x: 2720, y: 460 },
    { x: 3210, y: GROUND - 34 },
    { x: 3720, y: GROUND - 34 },
    { x: 4480, y: GROUND - 52 },
    { x: 5280, y: GROUND - 70 },
    { x: 6120, y: GROUND - 34 },
  ];
  const ZONE_HINTS = [
    { id: "ice", x: 900, text: "Falling ice! Jump, or use Sprint." },
    { id: "gaps", x: 1960, text: "Icy gaps ahead. Jump to the snowy ledges." },
    { id: "walls", x: 2940, text: "Ice walls! Wait for a crack, or Bash through." },
    { id: "snow", x: 3960, text: "Deep snow slows most friends. Tundra can Trudge." },
    { id: "wind", x: 4980, text: "Wind and snowballs! Keep going to Santa." },
  ];

  const state = {
    screen: "title",
    t: 0,
    hover: null,
    mode: "cozy",
    helper: A.HELPERS[0],
    hasRun: false,
    camX: 0,
    checkpoint: 140,
    hearts: 3,
    invuln: 0,
    toast: "",
    toastT: 0,
    winT: 0,
    player: null,
    walls: [],
    icicles: [],
    rollers: [],
    snowballs: [],
    wind: 0,
    windT: 0,
    spawnT: 0,
    boss: null,
    presents: [],
    presentsGot: 0,
    bestPresents: 0,
    zoneSpoken: {},
    pads: { left: false, right: false, jump: false, ability: false },
  };

  function speak(text) {
    window.VoiceSys.speak(text);
  }

  function refreshVoicePick() {
    if (!btnVoicePick) return;
    btnVoicePick.textContent = "Voice: " + window.VoiceSys.currentName();
  }

  function cozy() {
    return state.mode !== "challenge";
  }

  function tune() {
    if (cozy()) {
      return {
        iceEvery: 0.88,
        iceVy: [130, 190],
        rollerEvery: 1.85,
        rollerVx: -155,
        wind: 110,
        snowSlow: 0.58,
        wallOpenAfter: 1.65,
        dizzy: 4.6,
        angry: 3.1,
        throwEvery: 1.55,
        snowballVx: -210,
      };
    }
    return {
      iceEvery: 0.36,
      iceVy: [230, 330],
      rollerEvery: 0.95,
      rollerVx: -275,
      wind: 210,
      snowSlow: 0.32,
      wallOpenAfter: 2.55,
      dizzy: 2.15,
      angry: 2.0,
      throwEvery: 0.82,
      snowballVx: -310,
    };
  }

  function platforms() {
    const grow = cozy() ? 24 : -18;
    return BASE_PLATFORMS.map((p) => ({
      x: p.x - grow / 2,
      y: p.y,
      w: Math.max(52, p.w + grow),
    }));
  }

  function presentSpots() {
    const plats = platforms();
    return PRESENT_SPOTS.map((spot, i) => {
      if (i === 4) return { x: plats[0].x + plats[0].w / 2, y: plats[0].y - 32 };
      if (i === 5) return { x: plats[1].x + plats[1].w / 2, y: plats[1].y - 32 };
      if (i === 6) return { x: plats[3].x + plats[3].w / 2, y: plats[3].y - 32 };
      return spot;
    });
  }

  function readStore() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (err) {
      return {};
    }
  }

  function writeStore(data) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (err) {
      /* ignore */
    }
  }

  function loadBest() {
    const data = readStore();
    state.bestPresents = data.bestPresents || 0;
    state.mode = data.mode === "challenge" ? "challenge" : "cozy";
    state.hasRun = !!(data.run && data.run.helperId);
  }

  function saveBest() {
    const data = readStore();
    data.bestPresents = state.bestPresents;
    data.mode = state.mode;
    writeStore(data);
  }

  function runPayload() {
    return {
      mode: state.mode,
      helperId: state.helper.id,
      checkpoint: state.checkpoint,
      hearts: state.hearts,
      presents: state.presents.map((gift) => !!gift.got),
      walls: state.walls.map((w) => !!w.smash),
      zoneSpoken: state.zoneSpoken,
      boss: state.boss
        ? { mode: state.boss.mode, hits: state.boss.hits, timer: state.boss.timer }
        : null,
    };
  }

  function saveRun() {
    if (state.screen !== "play" || !state.player) return;
    const data = readStore();
    data.bestPresents = state.bestPresents;
    data.mode = state.mode;
    data.run = runPayload();
    writeStore(data);
    state.hasRun = true;
  }

  function clearRun() {
    const data = readStore();
    data.bestPresents = state.bestPresents;
    data.mode = state.mode;
    data.run = null;
    writeStore(data);
    state.hasRun = false;
  }

  function makePresents(gotFlags) {
    state.presents = presentSpots().map((spot, i) => ({
      x: spot.x,
      y: spot.y,
      got: !!(gotFlags && gotFlags[i]),
    }));
    state.presentsGot = state.presents.filter((gift) => gift.got).length;
    if (!gotFlags) state.zoneSpoken = {};
  }

  function setHint(text) {
    hintEl.textContent = text;
  }

  function toast(text) {
    state.toast = text;
    state.toastT = 2.2;
  }

  function canvasPointFromClient(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * A.W,
      y: ((clientY - r.top) / r.height) * A.H,
    };
  }

  function canvasPoint(ev) {
    const src = ev.touches ? ev.touches[0] || ev.changedTouches[0] : ev;
    return canvasPointFromClient(src.clientX, src.clientY);
  }

  function inGap(x) {
    return GAPS.some((g) => x > g.x1 && x < g.x2);
  }

  function inDeepSnow(x) {
    return SNOW_PATCHES.some((p) => x >= p.x1 && x <= p.x2);
  }

  function surfaceAt(x, feetY, vy) {
    let best = null;
    if (!inGap(x) && feetY >= GROUND - 8) best = GROUND;
    platforms().forEach((p) => {
      if (x >= p.x && x <= p.x + p.w) {
        if (vy >= 0 && feetY >= p.y - 10 && feetY <= p.y + 18) {
          if (best == null || p.y < best) best = p.y;
        }
      }
    });
    return best;
  }

  function resetWalls() {
    state.walls = [
      { x: 3080, w: 38, h: 128, open: 0, smash: false },
      { x: 3340, w: 38, h: 128, open: 0, smash: false },
      { x: 3620, w: 38, h: 128, open: 0, smash: false },
    ];
  }

  function makePlayer(x) {
    return {
      x: x,
      y: GROUND,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: true,
      jumps: 0,
      dashT: 0,
      dashCd: 0,
      bashT: 0,
      bashCd: 0,
    };
  }

  function startJourney(saved) {
    state.screen = "play";
    btnHome.style.display = "inline-block";
    state.invuln = 0;
    state.icicles = [];
    state.rollers = [];
    state.snowballs = [];
    state.wind = 0;
    state.windT = 2;
    state.spawnT = 0.4;
    resetWalls();
    if (saved) {
      state.mode = saved.mode === "challenge" ? "challenge" : "cozy";
      state.helper = A.HELPERS.find((h) => h.id === saved.helperId) || A.HELPERS[0];
      state.hearts = saved.hearts || 3;
      state.checkpoint = saved.checkpoint || 140;
      state.player = makePlayer(state.checkpoint);
      state.camX = A.clamp(state.checkpoint - 420, 0, WORLD - A.W);
      makePresents(saved.presents);
      state.zoneSpoken = saved.zoneSpoken || {};
      (saved.walls || []).forEach((smash, i) => {
        if (state.walls[i]) state.walls[i].smash = !!smash;
      });
      state.boss = null;
      if (saved.boss) {
        startBoss();
        state.boss.mode = saved.boss.mode || "angry";
        state.boss.hits = saved.boss.hits || 0;
        state.boss.timer = saved.boss.timer || 1.2;
        if (state.boss.mode === "dizzy") {
          setHint("The snowman is dizzy! Jump on him, bump him, or use " + state.helper.ability + ".");
        } else if (state.boss.mode === "sit") {
          setHint("The snowman sits down. Santa is just ahead!");
        }
      }
    } else {
      state.hearts = 3;
      state.checkpoint = 140;
      state.camX = 0;
      state.player = makePlayer(140);
      state.boss = null;
      makePresents();
    }
    window.AudioSys.setMood(state.boss ? "boss" : "trail");
    const h = state.helper;
    const pace = cozy() ? "Cozy" : "Challenge";
    const line = state.boss
      ? "The snowman is blocking the way! When he gets dizzy, jump on him, bump him, or use " + h.ability + "."
      : saved
        ? h.name + " is back on the " + pace + " trail!"
        : h.name +
          " is on the way! Walk with arrows or the buttons. Jump over trouble. Use " +
          h.ability +
          " when you need it. Grab Santa's lost presents!";
    setHint(line);
    speak(line);
    saveRun();
  }

  function continuePlay() {
    const data = readStore();
    if (!data.run || !data.run.helperId) return;
    window.AudioSys.ensure();
    window.AudioSys.startMusic("trail");
    window.AudioSys.click();
    startJourney(data.run);
  }

  function goCamp() {
    if (state.screen === "play") saveRun();
    state.screen = "title";
    state.player = null;
    btnHome.style.display = "none";
    window.AudioSys.setMood("storm");
    window.VoiceSys.stop();
    setHint("Pick Cozy or Challenge, then PLAY. Continue returns to the trail.");
  }

  function hurt(fromX) {
    if (state.invuln > 0 || state.screen !== "play") return;
    const p = state.player;
    if (p.dashT > 0) return;
    state.hearts -= 1;
    state.invuln = 1.25;
    p.vx = (p.x < fromX ? -1 : 1) * 220;
    p.vy = -280;
    p.onGround = false;
    window.AudioSys.hit();
    if (state.hearts <= 0) {
      state.hearts = 3;
      respawn("Try again from here. You can do it!");
    } else {
      toast("Oof! " + state.hearts + " hearts left.");
    }
    saveRun();
  }

  function respawn(msg) {
    state.player = makePlayer(state.checkpoint);
    state.invuln = 1.4;
    toast(msg);
    speak(msg);
    saveRun();
  }

  function markCheckpoint(x) {
    const before = state.checkpoint;
    CHECKPOINTS.forEach((c) => {
      if (x >= c) state.checkpoint = c;
    });
    if (state.checkpoint !== before) saveRun();
  }

  function useAbility() {
    const p = state.player;
    const h = state.helper;
    if (!p) return;
    if (h.id === "dash" && p.dashCd <= 0) {
      p.dashT = 0.32;
      p.dashCd = 1.05;
      p.vx = p.facing * 560;
      window.AudioSys.dash();
      tryAbilityHitBoss(170);
    } else if (h.id === "hoppy") {
      if (p.onGround) {
        p.vy = -700;
        p.onGround = false;
        p.jumps = 1;
        window.AudioSys.jump();
      } else if (p.jumps < 2) {
        p.vy = -620;
        p.jumps = 2;
        window.AudioSys.jump();
      }
      tryAbilityHitBoss(190);
    } else if (h.id === "tundra" && p.bashCd <= 0) {
      p.bashT = 0.22;
      p.bashCd = 0.8;
      window.AudioSys.bash();
      state.rollers = state.rollers.filter((r) => Math.abs(r.x - p.x) > 90);
      state.snowballs = state.snowballs.filter((b) => Math.hypot(b.x - p.x, b.y - (p.y - 24)) > 90);
      tryAbilityHitBoss(170);
    } else if (h.id === "bruno" && p.bashCd <= 0) {
      p.bashT = 0.22;
      p.bashCd = 0.7;
      window.AudioSys.bash();
      state.walls.forEach((w) => {
        if (!w.smash && Math.abs(p.x - w.x) < 78) {
          w.smash = true;
          window.AudioSys.crack();
          toast("Crash! The ice wall broke.");
          saveRun();
        }
      });
      state.rollers = state.rollers.filter((r) => Math.abs(r.x - p.x) > 70);
      state.snowballs = state.snowballs.filter((b) => Math.hypot(b.x - p.x, b.y - (p.y - 24)) > 78);
      tryAbilityHitBoss(170);
    }
  }

  function pushFromBoss(dist) {
    const b = state.boss;
    const p = state.player;
    if (!b || !p) return;
    p.dashT = 0;
    p.x = b.x + (p.x <= b.x ? -dist : dist);
    p.vx = 0;
  }

  function tryAbilityHitBoss(range) {
    const p = state.player;
    if (state.boss && state.boss.mode === "dizzy" && p && Math.abs(p.x - state.boss.x) < range) {
      hitBoss();
      pushFromBoss(120);
    }
  }

  function bumpBoss() {
    const b = state.boss;
    const p = state.player;
    if (!b || !p || b.mode !== "dizzy") return false;
    const dx = Math.abs(p.x - b.x);
    const stomping = !p.onGround && dx < 78 && p.y < GROUND - 8 && p.y > GROUND - 180;
    const bumping = dx < 70 && p.y > GROUND - 96;
    if (!stomping && !bumping) return false;
    hitBoss();
    pushFromBoss(120);
    if (stomping) {
      p.vy = -460;
      p.onGround = false;
    }
    return true;
  }

  function blockBoss(p) {
    const b = state.boss;
    if (!b || b.mode === "sit") return;
    const gap = b.mode === "dizzy" ? 62 : 92;
    if (p.x > b.x - gap && p.x < b.x + gap) {
      p.x = p.x < b.x ? b.x - gap : b.x + gap;
    }
  }

  function tapBoss(px, py) {
    if (!state.boss || state.boss.mode !== "dizzy" || !state.player) return false;
    const bx = state.boss.x - state.camX;
    if (Math.hypot(px - bx, py - (GROUND - 90)) < 130 && Math.abs(state.player.x - state.boss.x) < 240) {
      hitBoss();
      pushFromBoss(120);
      return true;
    }
    return false;
  }

  function tryJump() {
    const p = state.player;
    if (!p) return;
    if (p.onGround) {
      p.vy = state.helper.id === "hoppy" ? -680 : -610;
      p.onGround = false;
      p.jumps = 1;
      window.AudioSys.jump();
    } else if (state.helper.id === "hoppy" && p.jumps < 2) {
      p.vy = -600;
      p.jumps = 2;
      window.AudioSys.jump();
    }
  }

  function hitBoss() {
    const b = state.boss;
    if (!b || b.mode !== "dizzy") return;
    b.hits += 1;
    b.mode = b.hits >= 3 ? "sit" : "angry";
    b.timer = b.hits >= 3 ? 99 : 2.4;
    window.AudioSys.sparkle();
    if (b.hits >= 3) {
      toast("The snowman sits down. Santa is just ahead!");
      setHint("The snowman sits down. Santa is just ahead!");
      speak("The snowman sits down. Santa is just ahead!");
    } else {
      const line = "Nice! " + (3 - b.hits) + " more snow hugs.";
      toast(line);
      setHint(line);
    }
    saveRun();
  }

  function startBoss() {
    if (state.boss) return;
    const t = tune();
    state.boss = {
      x: 6680,
      mode: "angry",
      timer: 1.2,
      hits: 0,
      throwT: t.throwEvery,
    };
    window.AudioSys.setMood("boss");
    const line = "An abominable snowman blocks the way! When he gets dizzy, jump on him, bump him, or use your special skill.";
    setHint(line);
    speak(line);
  }

  function winGame() {
    state.screen = "win";
    state.winT = 0;
    window.AudioSys.setMood("win");
    window.AudioSys.win();
    if (state.presentsGot > state.bestPresents) {
      state.bestPresents = state.presentsGot;
    }
    clearRun();
    btnHome.style.display = "none";
    const line =
      "You found Santa! " +
      state.helper.name +
      " saved the day and found " +
      state.presentsGot +
      " presents.";
    setHint(line);
    speak(line);
  }

  function maybeZoneHint(x) {
    ZONE_HINTS.forEach((zone) => {
      if (x >= zone.x && !state.zoneSpoken[zone.id]) {
        state.zoneSpoken[zone.id] = true;
        toast(zone.text);
        speak(zone.text);
      }
    });
  }

  function collectPresents(p) {
    state.presents.forEach((gift) => {
      if (gift.got) return;
      if (Math.hypot(gift.x - p.x, gift.y - (p.y - 28)) < 34) {
        gift.got = true;
        state.presentsGot += 1;
        window.AudioSys.sparkle();
        toast("A present! " + state.presentsGot + " of " + state.presents.length);
        saveRun();
      }
    });
  }

  function updatePlay(dt) {
    const p = state.player;
    const left = input.keys.ArrowLeft || input.keys.a || input.keys.A || state.pads.left;
    const right = input.keys.ArrowRight || input.keys.d || input.keys.D || state.pads.right;
    const jumpHeld = input.keys[" "] || input.keys.ArrowUp || input.keys.w || input.keys.W || state.pads.jump;
    const abilityHeld =
      input.keys.Shift || input.keys.e || input.keys.E || state.pads.ability;

    if (jumpHeld && !input.hold.jump) tryJump();
    if (abilityHeld && !input.hold.ability) useAbility();
    input.hold.jump = jumpHeld;
    input.hold.ability = abilityHeld;

    let speed = 250;
    if (state.helper.id === "dash") speed = 290;
    if (state.helper.id === "tundra") speed = 230;
    if (inDeepSnow(p.x) && state.helper.id !== "tundra") speed *= tune().snowSlow;

    p.dashCd = Math.max(0, p.dashCd - dt);
    p.bashCd = Math.max(0, p.bashCd - dt);
    p.bashT = Math.max(0, p.bashT - dt);
    if (p.dashT > 0) {
      p.dashT -= dt;
      p.vx = p.facing * 560;
    } else {
      p.vx = 0;
      if (left) {
        p.vx = -speed;
        p.facing = -1;
      }
      if (right) {
        p.vx = speed;
        p.facing = 1;
      }
    }

    state.windT -= dt;
    if (p.x > 5000 && p.x < 5860) {
      if (state.windT <= 0) {
        state.wind = state.wind > 0 ? 0 : tune().wind;
        state.windT = state.wind ? 1.6 : 2.4;
        if (state.wind) toast("A wind gust! Lean into it.");
      }
    } else {
      state.wind = 0;
    }
    if (p.dashT <= 0) p.vx -= state.wind;

    p.vy += GRAVITY * dt;
    p.x = A.clamp(p.x + p.vx * dt, 40, WORLD - 40);
    p.y += p.vy * dt;

    state.walls.forEach((w) => {
      if (w.smash) return;
      w.open = (state.t % 3.4) > tune().wallOpenAfter ? 1 : 0;
      if (w.open) return;
      const half = 18;
      if (Math.abs(p.x - w.x) < half + 16 && p.y > GROUND - w.h) {
        if (p.x < w.x) p.x = w.x - half - 16;
        else p.x = w.x + half + 16;
      }
    });

    const ground = surfaceAt(p.x, p.y, p.vy);
    if (ground != null && p.y >= ground && p.vy >= 0) {
      p.y = ground;
      p.vy = 0;
      p.onGround = true;
      p.jumps = 0;
    } else {
      p.onGround = false;
    }

    if (p.y > 760) {
      state.hearts -= 1;
      window.AudioSys.hit();
      if (state.hearts <= 0) state.hearts = 3;
      respawn("Splash! Back to the last safe spot.");
    }

    markCheckpoint(p.x);
    maybeZoneHint(p.x);
    collectPresents(p);
    state.camX = A.clamp(p.x - 420, 0, WORLD - A.W);
    state.invuln = Math.max(0, state.invuln - dt);

    state.spawnT -= dt;
    const pace = tune();
    if (p.x > 900 && p.x < 1900 && state.spawnT <= 0) {
      state.icicles.push({
        x: state.camX + 80 + Math.random() * 1100,
        y: -20,
        vy: pace.iceVy[0] + Math.random() * (pace.iceVy[1] - pace.iceVy[0]),
      });
      state.spawnT = pace.iceEvery;
    }
    if (p.x > 4980 && p.x < 5840 && state.spawnT <= 0) {
      state.rollers.push({ x: p.x + 520, y: GROUND - 18, vx: pace.rollerVx });
      state.spawnT = pace.rollerEvery;
    }

    state.icicles.forEach((ice) => {
      ice.y += ice.vy * dt;
    });
    state.icicles = state.icicles.filter((ice) => ice.y < 740);
    state.icicles.forEach((ice) => {
      if (Math.abs(ice.x - p.x) < 22 && ice.y > p.y - 58 && ice.y < p.y + 6) hurt(ice.x);
    });

    state.rollers.forEach((r) => {
      r.x += r.vx * dt;
    });
    state.rollers = state.rollers.filter((r) => r.x > state.camX - 40);
    state.rollers.forEach((r) => {
      if (Math.abs(r.x - p.x) < 28 && Math.abs(r.y - (p.y - 16)) < 28) hurt(r.x);
    });

    if (p.x > 5860) startBoss();
    blockBoss(p);

    if (state.boss && state.boss.mode !== "sit") {
      const b = state.boss;
      b.timer -= dt;
      b.throwT -= dt;
      if (b.mode === "angry" && b.throwT <= 0) {
        state.snowballs.push({
          x: b.x - 40,
          y: GROUND - 90,
          vx: tune().snowballVx,
          vy: -220,
        });
        b.throwT = tune().throwEvery;
      }
      if (b.mode === "angry" && b.timer <= 0) {
        b.mode = "dizzy";
        b.timer = tune().dizzy;
        toast("The snowman is dizzy! Jump on him or bump him!");
        setHint("The snowman is dizzy! Jump on him, bump him, or use " + state.helper.ability + ".");
        speak("The snowman is dizzy! Jump on him or bump him!");
        saveRun();
      } else if (b.mode === "dizzy" && b.timer <= 0) {
        b.mode = "angry";
        b.timer = tune().angry;
        saveRun();
      }
      if (b.mode === "angry" && Math.abs(p.x - b.x) < 70 && p.y > GROUND - 80) {
        hurt(b.x);
        if (state.player && state.screen === "play" && Math.abs(state.player.x - b.x) < 110) {
          pushFromBoss(130);
          state.player.vy = -240;
          state.player.onGround = false;
        }
      } else bumpBoss();
    }

    state.snowballs.forEach((ball) => {
      ball.vy += 520 * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
    });
    state.snowballs = state.snowballs.filter((ball) => ball.y < 760 && ball.x > state.camX - 40);
    state.snowballs.forEach((ball) => {
      if (Math.hypot(ball.x - p.x, ball.y - (p.y - 24)) < 28) hurt(ball.x);
    });

    if (state.boss && state.boss.mode === "sit" && p.x > 7040) winGame();
  }

  function update(dt) {
    state.t += dt;
    A.stepSnow(flakes, dt, state.screen === "play" ? -50 : -20);
    if (state.toastT > 0) state.toastT -= dt;
    if (state.screen === "play") updatePlay(dt);
    if (state.screen === "win") state.winT += dt;
  }

  function drawWorld() {
    A.drawSky(ctx, state.t, 0.85);
    A.drawHills(ctx, state.camX);

    for (let i = 0; i < 28; i++) {
      const wx = i * 280 + 40;
      const sx = wx - state.camX * 0.55;
      if (sx > -60 && sx < A.W + 60) A.drawPine(ctx, sx, 392 + (i % 3) * 8, 0.85 + (i % 4) * 0.08);
    }

    ctx.fillStyle = "#f7fbff";
    ctx.fillRect(0, GROUND, A.W, A.H - GROUND);
    ctx.fillStyle = "#d7e8f8";
    ctx.fillRect(0, GROUND, A.W, 10);

    GAPS.forEach((g) => {
      const x = g.x1 - state.camX;
      ctx.fillStyle = "#7fb3d9";
      ctx.fillRect(x, GROUND, g.x2 - g.x1, A.H - GROUND);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(x, GROUND + 10, g.x2 - g.x1, 8);
    });

    platforms().forEach((p) => {
      const x = p.x - state.camX;
      A.fillRound(ctx, x, p.y, p.w, 16, 8, "#eef6ff");
      ctx.fillStyle = "#9ec4e6";
      ctx.fillRect(x, p.y + 12, p.w, 6);
    });

    SNOW_PATCHES.forEach((s) => {
      const x = s.x1 - state.camX;
      const w = s.x2 - s.x1;
      ctx.fillStyle = "#9eb6d4";
      ctx.beginPath();
      ctx.moveTo(x, GROUND);
      ctx.quadraticCurveTo(x + w * 0.25, GROUND - 34, x + w * 0.5, GROUND - 22);
      ctx.quadraticCurveTo(x + w * 0.75, GROUND - 38, x + w, GROUND);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.beginPath();
      ctx.arc(x + w * 0.3, GROUND - 16, 3, 0, Math.PI * 2);
      ctx.arc(x + w * 0.62, GROUND - 20, 2.4, 0, Math.PI * 2);
      ctx.fill();
    });

    state.walls.forEach((w) => {
      if (w.smash) return;
      const x = w.x - state.camX;
      ctx.globalAlpha = w.open ? 0.28 : 1;
      A.fillRound(ctx, x - 18, GROUND - w.h, 36, w.h, 8, "#7eb7de");
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fillRect(x - 12, GROUND - w.h + 10, 8, w.h - 22);
      ctx.strokeStyle = "#3f7eab";
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 18, GROUND - w.h, 36, w.h);
      ctx.globalAlpha = 1;
    });

    const santaX = 7240 - state.camX;
    if (santaX > -120 && santaX < A.W + 120) {
      A.drawSanta(ctx, santaX, GROUND - 36, state.t, state.screen !== "win", state.screen === "win");
    }

    if (state.boss) {
      A.drawSnowman(ctx, state.boss.x - state.camX, GROUND, state.t, state.boss.mode);
    }

    state.presents.forEach((gift) => {
      if (gift.got) return;
      const x = gift.x - state.camX;
      if (x > -30 && x < A.W + 30) A.drawPresent(ctx, x, gift.y, state.t);
    });

    state.icicles.forEach((ice) => {
      const x = ice.x - state.camX;
      ctx.fillStyle = "#d7f1ff";
      ctx.beginPath();
      ctx.moveTo(x, ice.y + 22);
      ctx.lineTo(x - 8, ice.y - 10);
      ctx.lineTo(x + 8, ice.y - 10);
      ctx.closePath();
      ctx.fill();
    });

    state.rollers.concat(state.snowballs).forEach((ball) => {
      const x = ball.x - state.camX;
      ctx.fillStyle = "#f4f8ff";
      ctx.beginPath();
      ctx.arc(x, ball.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#c5d8ee";
      ctx.stroke();
    });

    const p = state.player;
    if (p) {
      if (p.dashT > 0) A.glow(ctx, p.x - state.camX, p.y - 24, 40, "#9fd0ff", 0.45);
      if (p.bashT > 0) A.glow(ctx, p.x - state.camX + p.facing * 28, p.y - 20, 36, "#ffd56a", 0.5);
      A.drawHelper(
        ctx,
        state.helper.kind,
        p.x - state.camX,
        p.y - 30,
        1.05,
        state.t,
        false,
        p.facing,
        state.invuln > 0
      );
    }

    A.drawSnow(ctx, flakes);

    for (let i = 0; i < 3; i++) A.drawHeart(ctx, 36 + i * 34, 28, i < state.hearts);

    ctx.fillStyle = "#fff6e4";
    ctx.font = "700 20px Trebuchet MS, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(
      state.helper.name + " · " + state.helper.ability + " · " + (cozy() ? "Cozy" : "Challenge"),
      24,
      72
    );
    A.drawPresent(ctx, 250, 62, state.t);
    ctx.fillStyle = "#fff6e4";
    ctx.font = "700 20px Trebuchet MS, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(state.presentsGot + " / " + state.presents.length, 270, 70);

    const progress = A.clamp(p.x / 7240, 0, 1);
    A.fillRound(ctx, 430, 22, 420, 16, 8, "rgba(8,12,28,0.45)");
    A.fillRound(ctx, 430, 22, 420 * progress, 16, 8, "#ffd56a");

    const layout = pads();
    drawPad(layout.left, "◀", state.pads.left);
    drawPad(layout.jump, "JUMP", state.pads.jump);
    drawPad(layout.right, "▶", state.pads.right);
    drawPad(layout.ability, state.helper.ability.toUpperCase(), state.pads.ability);

    if (state.toastT > 0) {
      A.fillRound(ctx, 360, 100, 560, 48, 16, "rgba(8,12,28,0.7)");
      ctx.fillStyle = "#fff6e4";
      ctx.font = "700 20px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.toast, 640, 130);
    }
  }

  function drawPad(pad, label, on) {
    const radius = Math.min(28, pad.w / 2, pad.h / 2);
    A.fillRound(ctx, pad.x, pad.y + 6, pad.w, pad.h, radius, "rgba(90, 48, 8, 0.35)");
    A.fillRound(ctx, pad.x, pad.y, pad.w, pad.h, radius, on ? "#ffe08a" : "rgba(255,201,87,0.94)");
    ctx.fillStyle = "#2a1840";
    const size = pad.h >= 120 ? 34 : pad.h >= 90 ? 28 : 22;
    ctx.font = "700 " + size + "px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, pad.x + pad.w / 2, pad.y + pad.h / 2 + 1);
  }

  function useHandPads() {
    const html = document.documentElement;
    if (html.classList.contains("is-compact") || html.classList.contains("is-short")) return true;
    if (window.matchMedia("(pointer: coarse)").matches) return true;
    const r = canvas.getBoundingClientRect();
    return r.height > 0 && r.height < 640;
  }

  function pads() {
    if (useHandPads()) {
      // Landscape thumbs: walk on the left, jump and the helper skill on the right.
      return {
        left: { x: 16, y: 558, w: 150, h: 146 },
        right: { x: 178, y: 558, w: 150, h: 146 },
        ability: { x: 876, y: 558, w: 180, h: 146 },
        jump: { x: 1072, y: 558, w: 188, h: 146 },
      };
    }
    return {
      left: { x: 70, y: 640, w: 90, h: 56 },
      jump: { x: 180, y: 640, w: 110, h: 56 },
      right: { x: 310, y: 640, w: 90, h: 56 },
      ability: { x: 1080, y: 640, w: 150, h: 56 },
    };
  }

  function padAt(x, y) {
    const layout = pads();
    const slop = useHandPads() ? 16 : 2;
    const names = ["left", "right", "jump", "ability"];
    let best = null;
    let bestDist = Infinity;
    names.forEach((name) => {
      const pad = layout[name];
      if (!A.hit(x, y, pad.x - slop, pad.y - slop, pad.w + slop * 2, pad.h + slop * 2)) return;
      const dist = Math.hypot(x - (pad.x + pad.w / 2), y - (pad.y + pad.h / 2));
      if (dist < bestDist) {
        bestDist = dist;
        best = name;
      }
    });
    return best;
  }

  function applyTouchPads(touchList) {
    state.pads.left = false;
    state.pads.right = false;
    state.pads.jump = false;
    state.pads.ability = false;
    if (state.screen !== "play" || !touchList) return;
    for (let i = 0; i < touchList.length; i++) {
      const p = canvasPointFromClient(touchList[i].clientX, touchList[i].clientY);
      const pad = padAt(p.x, p.y);
      if (pad) state.pads[pad] = true;
    }
  }

  function drawTitle() {
    A.drawSky(ctx, state.t, 1);
    A.drawHills(ctx, 0);
    A.drawPine(ctx, 160, 400, 1.2);
    A.drawPine(ctx, 1120, 410, 1.3);
    ctx.fillStyle = "#f7fbff";
    ctx.fillRect(0, 548, A.W, 172);
    A.drawSanta(ctx, 860, 512, state.t, true, false);
    A.drawHelper(ctx, "fox", 300, 530, 1.4, state.t, true, 1, false);
    A.drawSnow(ctx, flakes);

    ctx.fillStyle = "#fff6e4";
    ctx.font = "700 64px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Rescue Santa Claus", 640, 150);
    ctx.font = "700 24px Trebuchet MS, sans-serif";
    ctx.fillText("Santa is stuck in a wild snowstorm!", 640, 196);
    if (state.bestPresents) {
      ctx.font = "700 18px Trebuchet MS, sans-serif";
      ctx.fillText("Best presents: " + state.bestPresents + " / " + PRESENT_SPOTS.length, 640, 224);
    }

    function modeButton(x, label, selected) {
      const hot = A.hit(input.x, input.y, x, 236, 220, 52);
      A.fillRound(ctx, x, 236, 220, 52, 18, selected || hot ? "#ffe08a" : "#fff6e4");
      ctx.fillStyle = "#2a1840";
      ctx.font = "700 24px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x + 110, 262);
      ctx.textBaseline = "alphabetic";
    }
    modeButton(300, "Cozy", state.mode === "cozy");
    modeButton(760, "Challenge", state.mode === "challenge");

    A.drawButton(ctx, 470, 304, 340, 74, "PLAY", state.hover === "play");
    if (state.hasRun) A.drawButton(ctx, 470, 388, 340, 64, "Continue", state.hover === "continue");
  }

  function drawStory() {
    A.drawSky(ctx, state.t, 1);
    A.drawHills(ctx, 40);
    ctx.fillStyle = "#f7fbff";
    ctx.fillRect(0, 548, A.W, 172);
    A.drawSanta(ctx, 640, 500, state.t, true, false);
    A.drawSnow(ctx, flakes);
    A.fillRound(ctx, 220, 120, 840, 180, 20, "rgba(8,12,28,0.62)");
    ctx.fillStyle = "#fff6e4";
    ctx.font = "700 28px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("A storm buried Santa's sleigh.", 640, 175);
    ctx.font = "700 22px Trebuchet MS, sans-serif";
    ctx.fillText("Choose a friend, gather lost presents,", 640, 220);
    ctx.fillText("and help Santa get home.", 640, 255);
    A.drawButton(ctx, 470, 340, 340, 74, "CHOOSE", state.hover === "choose");
  }

  function drawPick() {
    A.drawSky(ctx, state.t, 0.7);
    A.drawHills(ctx, 0);
    ctx.fillStyle = "#f7fbff";
    ctx.fillRect(0, 600, A.W, 120);
    ctx.fillStyle = "#fff6e4";
    ctx.font = "700 40px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Who will help Santa?", 640, 78);
    ctx.font = "700 20px Trebuchet MS, sans-serif";
    ctx.fillText(cozy() ? "Cozy trail" : "Challenge trail", 640, 112);

    A.HELPERS.forEach((h, i) => {
      const x = 70 + i * 300;
      const hover = state.hover === h.id;
      A.fillRound(ctx, x, 150, 270, 400, 22, hover ? "rgba(255,224,138,0.28)" : "rgba(8,12,28,0.35)");
      A.drawHelper(ctx, h.kind, x + 135, 300, 1.8, state.t, hover, 1, false);
      ctx.fillStyle = "#fff6e4";
      ctx.font = "700 28px Trebuchet MS, sans-serif";
      ctx.fillText(h.name, x + 135, 400);
      ctx.font = "700 18px Trebuchet MS, sans-serif";
      ctx.fillText(h.title, x + 135, 430);
      ctx.fillStyle = "#ffd56a";
      ctx.fillText(h.ability, x + 135, 462);
      ctx.fillStyle = "#fff6e4";
      ctx.font = "16px Trebuchet MS, sans-serif";
      wrapText(h.blurb, x + 135, 500, 230, 22);
    });
    A.drawSnow(ctx, flakes);
  }

  function wrapText(text, x, y, max, lh) {
    const words = text.split(" ");
    let line = "";
    let yy = y;
    words.forEach((word) => {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > max) {
        ctx.fillText(line, x, yy);
        line = word;
        yy += lh;
      } else line = test;
    });
    if (line) ctx.fillText(line, x, yy);
  }

  function drawWin() {
    A.drawSky(ctx, state.t, 0.2);
    A.drawHills(ctx, 0);
    ctx.fillStyle = "#f7fbff";
    ctx.fillRect(0, 548, A.W, 172);
    A.drawSanta(ctx, 760, 512, state.t, false, true);
    A.drawHelper(ctx, state.helper.kind, 500, 530, 1.5, state.t, true, 1, false);
    A.drawSnowman(ctx, 980, 548, state.t, "sit");
    A.drawSnow(ctx, flakes);
    ctx.fillStyle = "#fff6e4";
    ctx.font = "700 52px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Santa is safe!", 640, 140);
    ctx.font = "700 24px Trebuchet MS, sans-serif";
    ctx.fillText(state.helper.name + " made it through the storm.", 640, 186);
    ctx.fillText("Presents found: " + state.presentsGot + " of " + state.presents.length, 640, 218);
    A.drawButton(ctx, 470, 268, 340, 74, "AGAIN", state.hover === "again");
  }

  function draw() {
    if (state.screen === "title") drawTitle();
    else if (state.screen === "story") drawStory();
    else if (state.screen === "pick") drawPick();
    else if (state.screen === "play") drawWorld();
    else drawWin();
  }

  function hoverAt(p) {
    if (state.screen === "title" && A.hit(p.x, p.y, 300, 236, 220, 52)) return "cozy";
    if (state.screen === "title" && A.hit(p.x, p.y, 760, 236, 220, 52)) return "challenge";
    if (state.screen === "title" && A.hit(p.x, p.y, 470, 304, 340, 74)) return "play";
    if (state.screen === "title" && state.hasRun && A.hit(p.x, p.y, 470, 388, 340, 64)) return "continue";
    if (state.screen === "story" && A.hit(p.x, p.y, 470, 340, 340, 74)) return "choose";
    if (state.screen === "win" && A.hit(p.x, p.y, 470, 268, 340, 74)) return "again";
    if (state.screen === "pick") {
      for (let i = 0; i < A.HELPERS.length; i++) {
        const x = 70 + i * 300;
        if (A.hit(p.x, p.y, x, 150, 270, 400)) return A.HELPERS[i].id;
      }
    }
    return null;
  }

  function onPointer(p, click, down) {
    input.x = p.x;
    input.y = p.y;
    state.hover = hoverAt(p);
    if (state.screen === "play") {
      const pad = padAt(p.x, p.y);
      if (down) {
        state.pads.left = pad === "left";
        state.pads.right = pad === "right";
        state.pads.jump = pad === "jump";
        state.pads.ability = pad === "ability";
      }
      if (!down) {
        state.pads.left = false;
        state.pads.right = false;
        state.pads.jump = false;
        state.pads.ability = false;
      }
      if (click) tapBoss(p.x, p.y);
      return;
    }
    if (!click) return;
    window.AudioSys.ensure();
    window.VoiceSys.unlock();
    if (state.screen === "title" && state.hover === "cozy") {
      state.mode = "cozy";
      saveBest();
      window.AudioSys.click();
    } else if (state.screen === "title" && state.hover === "challenge") {
      state.mode = "challenge";
      saveBest();
      window.AudioSys.click();
    } else if (state.screen === "title" && state.hover === "play") {
      window.AudioSys.startMusic("storm");
      window.AudioSys.click();
      clearRun();
      state.screen = "story";
      setHint("Santa needs a helper.");
      speak("Santa is stuck in a wild snowstorm. Choose a friend, gather lost presents, and help him home.");
    } else if (state.screen === "title" && state.hover === "continue") {
      continuePlay();
    } else if (state.screen === "story" && state.hover === "choose") {
      window.AudioSys.click();
      state.screen = "pick";
      setHint("Click a helper. Each friend has a special skill.");
      speak("Who will help Santa? Each friend has a special skill.");
    } else if (state.screen === "pick" && state.hover) {
      state.helper = A.HELPERS.find((h) => h.id === state.hover) || A.HELPERS[0];
      window.AudioSys.click();
      startJourney();
    } else if (state.screen === "win" && state.hover === "again") {
      window.AudioSys.click();
      window.AudioSys.setMood("storm");
      state.screen = "title";
      setHint("Pick Cozy or Challenge, then PLAY. Continue returns to the trail.");
    }
  }

  canvas.addEventListener("mousemove", (e) => onPointer(canvasPoint(e), false, e.buttons === 1));
  canvas.addEventListener("mousedown", (e) => onPointer(canvasPoint(e), true, true));
  canvas.addEventListener("mouseup", (e) => onPointer(canvasPoint(e), false, false));
  canvas.addEventListener("mouseleave", () => {
    state.pads.left = state.pads.right = state.pads.jump = state.pads.ability = false;
  });
  canvas.addEventListener(
    "touchstart",
    (e) => {
      e.preventDefault();
      window.AudioSys.ensure();
      window.VoiceSys.unlock();
      if (state.screen === "play") {
        applyTouchPads(e.touches);
        const t = e.changedTouches[0];
        if (t) {
          const p = canvasPointFromClient(t.clientX, t.clientY);
          if (!padAt(p.x, p.y)) tapBoss(p.x, p.y);
        }
        return;
      }
      onPointer(canvasPoint(e), true, true);
    },
    { passive: false }
  );
  canvas.addEventListener(
    "touchmove",
    (e) => {
      e.preventDefault();
      if (state.screen === "play") {
        applyTouchPads(e.touches);
        return;
      }
      onPointer(canvasPoint(e), false, true);
    },
    { passive: false }
  );
  canvas.addEventListener("touchend", (e) => {
    e.preventDefault();
    if (state.screen === "play") {
      applyTouchPads(e.touches);
      return;
    }
    onPointer(canvasPoint(e), false, false);
  });
  canvas.addEventListener("touchcancel", (e) => {
    e.preventDefault();
    if (state.screen === "play") applyTouchPads(e.touches);
  });

  window.addEventListener("keydown", (e) => {
    input.keys[e.key] = true;
    if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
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

  if (btnHome) btnHome.addEventListener("click", goCamp);

  loadBest();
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
