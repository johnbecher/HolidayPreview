(function (global) {
  const W = 1280;
  const H = 720;

  const HELPERS = [
    { id: "pip", name: "Pip", kind: "penguin", color: "#e23d4a" },
    { id: "maple", name: "Maple", kind: "fox", color: "#3cb371" },
    { id: "luna", name: "Luna", kind: "owl", color: "#4c8dff" },
    { id: "cocoa", name: "Cocoa", kind: "bear", color: "#f0b429" },
  ];

  const HOLIDAYS = [
    {
      id: "christmas",
      name: "Christmas",
      place: "Tree Cottage",
      fact: "Families decorate trees, share gifts, and sing together.",
      hint: "Move the basket. Catch the ornaments!",
      x: 640,
      y: 168,
      accent: "#e23d4a",
      roof: "#9b1d2a",
    },
    {
      id: "hanukkah",
      name: "Hanukkah",
      place: "Light House",
      fact: "Hanukkah is a festival of lights. A menorah shines for eight nights.",
      hint: "Click the glowing candle. Then spin the dreidel!",
      x: 1048,
      y: 198,
      accent: "#4c8dff",
      roof: "#1d4f9b",
    },
    {
      id: "lunar",
      name: "Lunar New Year",
      place: "Lantern Gate",
      fact: "Red lanterns, lucky wishes, and family feasts welcome the new year.",
      hint: "Click lanterns that match the big color!",
      x: 1135,
      y: 392,
      accent: "#ff4d4d",
      roof: "#b01d2a",
    },
    {
      id: "eid",
      name: "Eid",
      place: "Sweet Table",
      fact: "Eid is a joyful celebration of sharing sweets with family and friends.",
      hint: "Click a sweet, then click a friend to share!",
      x: 1048,
      y: 575,
      accent: "#2ec4b6",
      roof: "#0f7a72",
    },
    {
      id: "kwanzaa",
      name: "Kwanzaa",
      place: "Harvest Hut",
      fact: "Kwanzaa celebrates community, harvest, and seven glowing candles.",
      hint: "Click fruit to toss it into the basket. Then light the candles!",
      x: 640,
      y: 612,
      accent: "#2f9e44",
      roof: "#1f6b32",
    },
    {
      id: "posadas",
      name: "Las Posadas",
      place: "Star Inn",
      fact: "A friendly procession follows a star and knocks with hope and song.",
      hint: "Click the glowing stars to follow the path!",
      x: 232,
      y: 575,
      accent: "#f4a261",
      roof: "#c46b2c",
    },
    {
      id: "diwali",
      name: "Diwali",
      place: "Diya Courtyard",
      fact: "Diwali is a festival of lights, lamps, and bright rangoli colors.",
      hint: "Fill the rangoli, then light the lamps!",
      x: 145,
      y: 392,
      accent: "#ff9f1c",
      roof: "#c45c12",
    },
    {
      id: "solstice",
      name: "Winter Solstice",
      place: "Star Hill",
      fact: "On the longest night, people watch for stars and the return of light.",
      hint: "Click the drifting stars to bring back the dawn!",
      x: 232,
      y: 198,
      accent: "#c3b6ff",
      roof: "#4b3f8f",
    },
  ];

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function dist(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return Math.hypot(dx, dy);
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function fillRound(ctx, x, y, w, h, r, fill) {
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function glow(ctx, x, y, r, color, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = a == null ? 0.55 : a;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawSky(ctx, t, dawn) {
    const d = dawn || 0;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, d > 0.5 ? "#f7b267" : "#14285c");
    g.addColorStop(0.45, d > 0.2 ? "#f6d6a8" : "#1d3b7a");
    g.addColorStop(1, "#d9eefc");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(255,255,255," + (0.85 - d * 0.5) + ")";
    for (let i = 0; i < 40; i++) {
      const sx = (i * 97 + 40) % W;
      const sy = 20 + ((i * 53) % 180);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
      ctx.globalAlpha = tw * (1 - d);
      ctx.beginPath();
      ctx.arc(sx, sy, i % 5 === 0 ? 2.2 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = d > 0.4 ? "#ffe29a" : "#f4f0d8";
    ctx.beginPath();
    ctx.arc(1080, 90, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d > 0.4 ? "rgba(247,178,103,0.25)" : "rgba(244,240,216,0.18)";
    ctx.beginPath();
    ctx.arc(1080, 90, 52, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHills(ctx) {
    ctx.fillStyle = "#8fb7d9";
    ctx.beginPath();
    ctx.moveTo(0, 300);
    ctx.quadraticCurveTo(220, 230, 460, 300);
    ctx.quadraticCurveTo(760, 370, 1280, 270);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.fill();

    ctx.fillStyle = "#eef6ff";
    ctx.beginPath();
    ctx.moveTo(0, 340);
    ctx.quadraticCurveTo(300, 290, 640, 350);
    ctx.quadraticCurveTo(980, 410, 1280, 330);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.fill();

    ctx.fillStyle = "#f7fbff";
    ctx.beginPath();
    ctx.ellipse(640, 760, 780, 260, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSnow(ctx, flakes) {
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    flakes.forEach((f) => {
      ctx.globalAlpha = f.a;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function makeSnow(n) {
    const flakes = [];
    for (let i = 0; i < n; i++) {
      flakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: rand(1.2, 3.4),
        s: rand(18, 48),
        drift: rand(-12, 12),
        a: rand(0.4, 0.95),
      });
    }
    return flakes;
  }

  function stepSnow(flakes, dt, wind) {
    flakes.forEach((f) => {
      f.y += f.s * dt;
      f.x += (f.drift + (wind || 0)) * dt;
      if (f.y > H + 6) {
        f.y = -6;
        f.x = Math.random() * W;
      }
      if (f.x < -8) f.x = W + 8;
      if (f.x > W + 8) f.x = -8;
    });
  }

  function drawHelper(ctx, kind, x, y, scale, t, happy) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 3) * 2);
    ctx.scale(scale, scale);

    ctx.fillStyle = "rgba(20,30,50,0.18)";
    ctx.beginPath();
    ctx.ellipse(0, 30, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (kind === "penguin") {
      ctx.fillStyle = "#1b2433";
      ctx.beginPath();
      ctx.ellipse(0, 4, 20, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f7fbff";
      ctx.beginPath();
      ctx.ellipse(0, 10, 12, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f4a261";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(12, 5);
      ctx.lineTo(0, 9);
      ctx.fill();
      ctx.fillStyle = "#e23d4a";
      ctx.fillRect(-12, 8, 24, 6);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(-6, -8, 3.2, 0, Math.PI * 2);
      ctx.arc(6, -8, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1b2433";
      ctx.beginPath();
      ctx.arc(-5, -8, 1.5, 0, Math.PI * 2);
      ctx.arc(7, -8, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "fox") {
      ctx.fillStyle = "#e07a3d";
      ctx.beginPath();
      ctx.moveTo(-16, -6);
      ctx.lineTo(-22, -28);
      ctx.lineTo(-6, -14);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(16, -6);
      ctx.lineTo(22, -28);
      ctx.lineTo(6, -14);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 4, 20, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff4e6";
      ctx.beginPath();
      ctx.ellipse(0, 12, 11, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#3cb371";
      ctx.beginPath();
      ctx.moveTo(-14, -16);
      ctx.lineTo(0, -30);
      ctx.lineTo(14, -16);
      ctx.fill();
      ctx.fillStyle = "#1b2433";
      ctx.beginPath();
      ctx.arc(-6, -2, 2, 0, Math.PI * 2);
      ctx.arc(6, -2, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "owl") {
      ctx.fillStyle = "#6d5a8a";
      ctx.beginPath();
      ctx.ellipse(0, 4, 22, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#efe6ff";
      ctx.beginPath();
      ctx.arc(-8, -2, 8, 0, Math.PI * 2);
      ctx.arc(8, -2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1b2433";
      ctx.beginPath();
      ctx.arc(-8, -2, 3.4, 0, Math.PI * 2);
      ctx.arc(8, -2, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f0b429";
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(6, 10);
      ctx.lineTo(-6, 10);
      ctx.fill();
      ctx.fillStyle = "#4c8dff";
      ctx.fillRect(-12, 14, 24, 5);
    } else {
      ctx.fillStyle = "#8a5a32";
      ctx.beginPath();
      ctx.arc(-14, -16, 8, 0, Math.PI * 2);
      ctx.arc(14, -16, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 4, 22, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#d7b089";
      ctx.beginPath();
      ctx.ellipse(0, 10, 12, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f0b429";
      ctx.fillRect(-13, -20, 26, 7);
      ctx.fillStyle = "#1b2433";
      ctx.beginPath();
      ctx.arc(-6, -2, 2, 0, Math.PI * 2);
      ctx.arc(6, -2, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (happy) {
      ctx.strokeStyle = "#1b2433";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 8, 6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawWindows(ctx, lit) {
    fillRound(ctx, -30, 6, 20, 20, 4, lit ? "#ffe08a" : "#8aa0b8");
    fillRound(ctx, 10, 6, 20, 20, 4, lit ? "#ffe08a" : "#8aa0b8");
    if (lit) {
      glow(ctx, -20, 16, 16, "#ffe08a", 0.45);
      glow(ctx, 20, 16, 16, "#ffe08a", 0.45);
    }
    fillRound(ctx, -11, 22, 22, 28, 4, "#6b4a32");
  }

  function drawHouse(ctx, hol, t, lit, hover) {
    const x = hol.x;
    const y = hol.y;
    const pulse = 0.22 + 0.12 * Math.sin(t * 3 + x);
    ctx.save();
    ctx.translate(x, y);

    glow(ctx, 0, -8, lit ? 104 : 82, hol.accent, lit ? 0.55 : hover ? 0.42 : pulse);

    ctx.fillStyle = "rgba(30,40,70,0.18)";
    ctx.beginPath();
    ctx.ellipse(0, 50, 62, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    if (hol.id === "christmas") {
      fillRound(ctx, -50, -8, 100, 60, 8, "#c4453c");
      ctx.fillStyle = "#8f2430";
      ctx.beginPath();
      ctx.moveTo(-62, -6);
      ctx.lineTo(0, -62);
      ctx.lineTo(62, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f7fbff";
      ctx.beginPath();
      ctx.moveTo(-62, -6);
      ctx.quadraticCurveTo(-20, -28, 0, -62);
      ctx.quadraticCurveTo(18, -30, 62, -6);
      ctx.lineTo(48, -8);
      ctx.quadraticCurveTo(0, -42, -48, -8);
      ctx.fill();
      ctx.fillStyle = "#6b4a32";
      ctx.fillRect(28, -58, 12, 22);
      ctx.strokeStyle = "#1f7a3a";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 8, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#e23d4a";
      ctx.beginPath();
      ctx.arc(0, 18, 4, 0, Math.PI * 2);
      ctx.fill();
      fillRound(ctx, -34, 10, 18, 18, 4, lit ? "#ffe08a" : "#f4d7a1");
      fillRound(ctx, 16, 10, 18, 18, 4, lit ? "#ffe08a" : "#f4d7a1");
      fillRound(ctx, -10, 24, 20, 26, 4, "#5a341f");
      ctx.fillStyle = "#1f7a3a";
      ctx.beginPath();
      ctx.moveTo(58, 46);
      ctx.lineTo(84, -4);
      ctx.lineTo(110, 46);
      ctx.fill();
      ctx.fillStyle = "#186433";
      ctx.beginPath();
      ctx.moveTo(58, 28);
      ctx.lineTo(84, -18);
      ctx.lineTo(110, 28);
      ctx.fill();
      ctx.fillStyle = "#ffd56a";
      ctx.beginPath();
      ctx.moveTo(84, -28);
      ctx.lineTo(89, -16);
      ctx.lineTo(79, -16);
      ctx.fill();
      ["#e23d4a", "#4c8dff", "#f0b429", "#fff"].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(74 + (i % 3) * 10, 8 + Math.floor(i / 3) * 16, 4, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (hol.id === "hanukkah") {
      fillRound(ctx, -50, -6, 100, 58, 8, "#d9e7fb");
      ctx.fillStyle = "#1d4f9b";
      ctx.beginPath();
      ctx.moveTo(-60, -4);
      ctx.lineTo(0, -54);
      ctx.lineTo(60, -4);
      ctx.closePath();
      ctx.fill();
      drawWindows(ctx, lit);
      ctx.strokeStyle = lit ? "#ffd56a" : "#c9b16a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-28, -18);
      ctx.lineTo(28, -18);
      ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const cx = -24 + i * 6;
        ctx.beginPath();
        ctx.moveTo(cx, -18);
        ctx.lineTo(cx, i === 4 ? -42 : -34);
        ctx.stroke();
        ctx.fillStyle = lit ? "#ffb703" : "#f4efe2";
        ctx.fillRect(cx - 2, i === 4 ? -50 : -42, 4, i === 4 ? 8 : 8);
        if (lit) glow(ctx, cx, i === 4 ? -54 : -46, 9, "#ffd56a", 0.75);
      }
    } else if (hol.id === "kwanzaa") {
      fillRound(ctx, -52, -4, 104, 56, 10, "#f0d7a8");
      ctx.fillStyle = "#1f6b32";
      ctx.beginPath();
      ctx.moveTo(-62, -2);
      ctx.lineTo(-40, -48);
      ctx.lineTo(40, -48);
      ctx.lineTo(62, -2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#e23d4a";
      ctx.fillRect(-52, 44, 104, 8);
      ctx.fillStyle = "#111";
      ctx.fillRect(-52, 36, 104, 8);
      drawWindows(ctx, lit);
      ctx.fillStyle = "#111";
      ctx.fillRect(-24, -28, 48, 5);
      ["#e23d4a", "#111111", "#2f9e44", "#111111", "#e23d4a", "#111111", "#2f9e44"].forEach((c, i) => {
        ctx.fillStyle = lit ? "#ffd56a" : c;
        ctx.fillRect(-22 + i * 6.4, -48, 4, 20);
        if (lit) glow(ctx, -20 + i * 6.4, -52, 8, "#ffd56a", 0.55);
      });
    } else if (hol.id === "diwali") {
      fillRound(ctx, -54, -2, 108, 54, 8, "#f6d7a8");
      ctx.fillStyle = "#c45c12";
      ctx.beginPath();
      ctx.moveTo(-64, 0);
      ctx.quadraticCurveTo(0, -70, 64, 0);
      ctx.lineTo(50, 0);
      ctx.quadraticCurveTo(0, -50, -50, 0);
      ctx.fill();
      ctx.fillStyle = "#ff9f1c";
      ctx.beginPath();
      ctx.arc(0, -28, 10, 0, Math.PI * 2);
      ctx.fill();
      drawWindows(ctx, lit);
      for (let i = 0; i < 4; i++) {
        const dx = -30 + i * 20;
        ctx.fillStyle = "#e09a4a";
        ctx.beginPath();
        ctx.ellipse(dx, 48, 10, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = lit ? "#ffe08a" : "#f0d48a";
        ctx.beginPath();
        ctx.ellipse(dx, 40, 3, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        if (lit) glow(ctx, dx, 40, 12, "#ffd56a", 0.6);
      }
    } else if (hol.id === "lunar") {
      fillRound(ctx, -50, -4, 100, 56, 8, "#fff1f1");
      ctx.fillStyle = "#b01d2a";
      ctx.beginPath();
      ctx.moveTo(-66, 2);
      ctx.quadraticCurveTo(-40, -28, -18, -18);
      ctx.quadraticCurveTo(0, -62, 18, -18);
      ctx.quadraticCurveTo(40, -28, 66, 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffd56a";
      ctx.fillRect(-8, -58, 16, 8);
      drawWindows(ctx, lit);
      [-46, 46].forEach((lx) => {
        ctx.strokeStyle = "#f0d48a";
        ctx.beginPath();
        ctx.moveTo(lx, -18);
        ctx.lineTo(lx, -4);
        ctx.stroke();
        ctx.fillStyle = "#e23d4a";
        ctx.beginPath();
        ctx.ellipse(lx, 10, 12, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffd56a";
        ctx.fillRect(lx - 6, 24, 12, 5);
        if (lit) glow(ctx, lx, 10, 18, "#ff4d4d", 0.45);
      });
    } else if (hol.id === "posadas") {
      fillRound(ctx, -52, -4, 104, 56, 6, "#f3c79a");
      ctx.fillStyle = "#c46b2c";
      ctx.beginPath();
      ctx.moveTo(-60, -2);
      ctx.lineTo(-48, -40);
      ctx.lineTo(48, -40);
      ctx.lineTo(60, -2);
      ctx.closePath();
      ctx.fill();
      drawWindows(ctx, lit);
      ctx.fillStyle = "#ffd56a";
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        const a2 = a + Math.PI / 5;
        ctx.lineTo(Math.cos(a) * 13, -62 + Math.sin(a) * 13);
        ctx.lineTo(Math.cos(a2) * 6, -62 + Math.sin(a2) * 6);
      }
      ctx.closePath();
      ctx.fill();
      glow(ctx, 0, -62, 18, "#ffd56a", 0.45);
    } else if (hol.id === "solstice") {
      fillRound(ctx, -48, 0, 96, 52, 8, "#d9d4f5");
      ctx.fillStyle = "#4b3f8f";
      ctx.beginPath();
      ctx.arc(0, -8, 42, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#2d275c";
      ctx.fillRect(-8, -8, 16, 20);
      drawWindows(ctx, lit);
      ctx.fillStyle = lit ? "#fff4c2" : "#c3b6ff";
      ctx.beginPath();
      ctx.arc(0, -58, 8 + Math.sin(t * 3), 0, Math.PI * 2);
      ctx.fill();
      glow(ctx, 0, -58, 18, "#c3b6ff", 0.45);
    } else {
      fillRound(ctx, -50, -2, 100, 54, 8, "#e7fffb");
      ctx.fillStyle = "#0f7a72";
      ctx.beginPath();
      ctx.arc(0, -6, 40, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#f0d48a";
      ctx.fillRect(-4, -50, 8, 16);
      drawWindows(ctx, lit);
      ctx.strokeStyle = "#f0d48a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(28, -28, 13, 0.35, Math.PI * 1.65);
      ctx.stroke();
    }

    if (lit) {
      ctx.fillStyle = "#ffd56a";
      ctx.font = "700 20px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("★", 0, -72);
    }

    ctx.restore();
  }

  function drawStringLights(ctx, t) {
    ctx.strokeStyle = "rgba(255, 230, 160, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, 118);
    ctx.quadraticCurveTo(640, 168, 1240, 118);
    ctx.stroke();
    for (let i = 0; i < 18; i++) {
      const x = 70 + i * 66;
      const y = 122 + Math.sin(i * 0.7) * 16;
      const colors = ["#ffd56a", "#e23d4a", "#4c8dff", "#2ec4b6", "#f0b429"];
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(x, y + 8, 5, 0, Math.PI * 2);
      ctx.fill();
      glow(ctx, x, y + 8, 12, colors[i % colors.length], 0.35 + 0.15 * Math.sin(t * 4 + i));
    }
  }

  function drawPlazaTree(ctx, litCount, t) {
    const x = 640;
    const y = 400;
    ctx.fillStyle = "#6b4a32";
    ctx.fillRect(x - 8, y + 10, 16, 28);
    ctx.fillStyle = "#1f7a3a";
    ctx.beginPath();
    ctx.moveTo(x, y - 70);
    ctx.lineTo(x + 48, y + 16);
    ctx.lineTo(x - 48, y + 16);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y - 40);
    ctx.lineTo(x + 58, y + 36);
    ctx.lineTo(x - 58, y + 36);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 213, 106, " + (0.25 + litCount * 0.08) + ")";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 40, y - 28);
    ctx.quadraticCurveTo(x, y - 8 + Math.sin(t * 2) * 2, x + 40, y - 28);
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
      const on = i < litCount;
      const ox = x - 30 + (i % 4) * 20;
      const oy = y - 20 + Math.floor(i / 4) * 22;
      ctx.fillStyle = on ? HOLIDAYS[i].accent : "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.arc(ox, oy, on ? 6 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (on) glow(ctx, ox, oy, 14, HOLIDAYS[i].accent, 0.55);
    }

    for (let i = 0; i < litCount; i++) {
      const px = x - 46 + (i % 4) * 24;
      const py = y + 40 + Math.floor(i / 4) * 16;
      ctx.fillStyle = HOLIDAYS[i].accent;
      fillRound(ctx, px, py, 16, 12, 3, HOLIDAYS[i].accent);
      ctx.fillStyle = "#ffd56a";
      ctx.fillRect(px + 6, py, 4, 12);
    }

    ctx.fillStyle = "#ffd56a";
    ctx.beginPath();
    ctx.moveTo(x, y - 86);
    ctx.lineTo(x + 8, y - 72);
    ctx.lineTo(x - 8, y - 72);
    ctx.fill();
    glow(ctx, x, y - 78, 18 + Math.sin(t * 4) * 2 + litCount, "#ffd56a", 0.5);
  }

  function drawBanner(ctx, text, y) {
    fillRound(ctx, 340, y, 600, 54, 18, "rgba(16, 24, 56, 0.78)");
    ctx.fillStyle = "#fff6e4";
    ctx.font = "700 26px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(text, 640, y + 35);
  }

  function drawButton(ctx, x, y, w, h, label, hot) {
    fillRound(ctx, x, y, w, h, 18, hot ? "#ffe08a" : "#ffd56a");
    ctx.fillStyle = "#2a1840";
    ctx.font = "700 26px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, x + w / 2, y + h / 2 + 9);
  }

  function hit(px, py, x, y, w, h) {
    return px >= x && px <= x + w && py >= y && py <= y + h;
  }

  function burst(list, x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(40, 160);
      list.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life: rand(0.4, 0.9),
        color,
        r: rand(2, 5),
      });
    }
  }

  function stepBits(list, dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 180 * dt;
      if (p.life <= 0) list.splice(i, 1);
    }
  }

  function drawBits(ctx, list) {
    list.forEach((p) => {
      ctx.globalAlpha = clamp(p.life * 1.6, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  global.Art = {
    W,
    H,
    HELPERS,
    HOLIDAYS,
    lerp,
    clamp,
    rand,
    dist,
    roundRect,
    fillRound,
    glow,
    drawSky,
    drawHills,
    drawSnow,
    makeSnow,
    stepSnow,
    drawHelper,
    drawHouse,
    drawStringLights,
    drawPlazaTree,
    drawBanner,
    drawButton,
    hit,
    burst,
    stepBits,
    drawBits,
  };
})(window);
