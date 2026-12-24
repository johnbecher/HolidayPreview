(function (global) {
  const W = 1280;
  const H = 720;

  const HELPERS = [
    {
      id: "dash",
      name: "Dash",
      kind: "fox",
      title: "Arctic Fox",
      color: "#f0a15a",
      ability: "Sprint",
      blurb: "Dash zooms through falling ice.",
    },
    {
      id: "hoppy",
      name: "Hoppy",
      kind: "hare",
      title: "Snow Hare",
      color: "#dfe9f7",
      ability: "Leap",
      blurb: "Hoppy jumps twice over icy gaps.",
    },
    {
      id: "bruno",
      name: "Bruno",
      kind: "bear",
      title: "Bear Cub",
      color: "#8a5a32",
      ability: "Bash",
      blurb: "Bruno smashes ice walls and snowballs.",
    },
    {
      id: "tundra",
      name: "Tundra",
      kind: "moose",
      title: "Moose",
      color: "#7a4e32",
      ability: "Trudge",
      blurb: "Tundra walks through deep snow.",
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

  function hit(px, py, x, y, w, h) {
    return px >= x && px <= x + w && py >= y && py <= y + h;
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

  function makeSnow(n) {
    const flakes = [];
    for (let i = 0; i < n; i++) {
      flakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: rand(1.2, 3.6),
        s: rand(22, 70),
        drift: rand(-28, 18),
        a: rand(0.35, 0.95),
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

  function drawSnow(ctx, flakes) {
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    flakes.forEach((f) => {
      ctx.globalAlpha = f.a;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawSky(ctx, t, storm) {
    const s = storm == null ? 1 : storm;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, s > 0.5 ? "#1a2748" : "#243868");
    g.addColorStop(0.5, s > 0.5 ? "#2a3f6e" : "#3d5a8c");
    g.addColorStop(1, "#d7e8f8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 36; i++) {
      const sx = (i * 97 + 40) % W;
      const sy = 18 + ((i * 53) % 160);
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i));
      ctx.globalAlpha = tw * (1 - s * 0.45);
      ctx.beginPath();
      ctx.arc(sx, sy, i % 5 === 0 ? 2.1 : 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = "#f4f0d8";
    ctx.beginPath();
    ctx.arc(1080, 88, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(244,240,216,0.16)";
    ctx.beginPath();
    ctx.arc(1080, 88, 50, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHills(ctx, camX) {
    const p1 = (camX || 0) * 0.15;
    const p2 = (camX || 0) * 0.28;
    ctx.fillStyle = "#6f92b8";
    ctx.beginPath();
    ctx.moveTo(0, 310);
    for (let x = 0; x <= W; x += 40) {
      ctx.lineTo(x, 280 + Math.sin((x + p1) * 0.01) * 28);
    }
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();

    ctx.fillStyle = "#e8f3ff";
    ctx.beginPath();
    ctx.moveTo(0, 360);
    for (let x = 0; x <= W; x += 40) {
      ctx.lineTo(x, 330 + Math.sin((x + p2) * 0.012 + 1.2) * 22);
    }
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();
  }

  function drawPine(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = "#5a3a24";
    ctx.fillRect(-5, 18, 10, 22);
    ctx.fillStyle = "#1f6b3a";
    ctx.beginPath();
    ctx.moveTo(0, -46);
    ctx.lineTo(24, 8);
    ctx.lineTo(-24, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#2a8a4a";
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(20, 18);
    ctx.lineTo(-20, 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(247,251,255,0.85)";
    ctx.beginPath();
    ctx.moveTo(0, -46);
    ctx.lineTo(10, -28);
    ctx.lineTo(-8, -26);
    ctx.fill();
    ctx.restore();
  }

  function drawHelper(ctx, kind, x, y, scale, t, happy, facing, flash) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 8) * (scale > 0.9 ? 1.5 : 2));
    ctx.scale((facing || 1) * scale, scale);
    if (flash) ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 18));

    ctx.fillStyle = "rgba(20,30,50,0.18)";
    ctx.beginPath();
    ctx.ellipse(0, 30, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (kind === "fox") {
      ctx.fillStyle = "#f0a15a";
      ctx.beginPath();
      ctx.moveTo(-16, -6);
      ctx.lineTo(-24, -30);
      ctx.lineTo(-6, -14);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(16, -6);
      ctx.lineTo(24, -30);
      ctx.lineTo(6, -14);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 4, 20, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff4e6";
      ctx.beginPath();
      ctx.ellipse(0, 12, 11, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#3a7bd5";
      ctx.fillRect(-13, -18, 26, 7);
      ctx.fillStyle = "#1b2433";
      ctx.beginPath();
      ctx.arc(-6, -2, 2, 0, Math.PI * 2);
      ctx.arc(6, -2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e07a3d";
      ctx.beginPath();
      ctx.moveTo(16, 8);
      ctx.quadraticCurveTo(34, 4, 28, 18);
      ctx.quadraticCurveTo(20, 14, 16, 12);
      ctx.fill();
    } else if (kind === "hare") {
      ctx.fillStyle = "#eef4fb";
      ctx.beginPath();
      ctx.ellipse(-8, -28, 6, 22, -0.2, 0, Math.PI * 2);
      ctx.ellipse(8, -28, 6, 22, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f7b6c8";
      ctx.beginPath();
      ctx.ellipse(-8, -28, 3, 14, -0.2, 0, Math.PI * 2);
      ctx.ellipse(8, -28, 3, 14, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#eef4fb";
      ctx.beginPath();
      ctx.ellipse(0, 6, 20, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#d5e2f2";
      ctx.beginPath();
      ctx.ellipse(0, 12, 12, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4c8dff";
      ctx.fillRect(-12, -8, 24, 6);
      ctx.fillStyle = "#1b2433";
      ctx.beginPath();
      ctx.arc(-6, 0, 2.1, 0, Math.PI * 2);
      ctx.arc(6, 0, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f0b429";
      ctx.beginPath();
      ctx.ellipse(0, 8, 3, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "moose") {
      ctx.strokeStyle = "#c9a36a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-10, -18);
      ctx.lineTo(-22, -36);
      ctx.lineTo(-30, -28);
      ctx.moveTo(-22, -36);
      ctx.lineTo(-18, -44);
      ctx.moveTo(10, -18);
      ctx.lineTo(22, -36);
      ctx.lineTo(30, -28);
      ctx.moveTo(22, -36);
      ctx.lineTo(18, -44);
      ctx.stroke();
      ctx.fillStyle = "#7a4e32";
      ctx.beginPath();
      ctx.ellipse(0, 6, 22, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c9a07a";
      ctx.beginPath();
      ctx.ellipse(0, 12, 12, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2f9e44";
      ctx.fillRect(-13, -16, 26, 7);
      ctx.fillStyle = "#1b2433";
      ctx.beginPath();
      ctx.arc(-6, -2, 2, 0, Math.PI * 2);
      ctx.arc(6, -2, 2, 0, Math.PI * 2);
      ctx.fill();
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
      ctx.fillStyle = "#e23d4a";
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

  function drawSanta(ctx, x, y, t, stuck, happy) {
    ctx.save();
    ctx.translate(x, y);
    glow(ctx, 0, -10, 70, "#ffd56a", happy ? 0.45 : 0.22);

    ctx.fillStyle = "#6b4a32";
    ctx.beginPath();
    ctx.moveTo(-70, 28);
    ctx.lineTo(-48, 8);
    ctx.lineTo(58, 8);
    ctx.lineTo(78, 28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c4453c";
    ctx.fillRect(-50, -2, 108, 14);
    ctx.strokeStyle = "#d9b36a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-62, 30);
    ctx.quadraticCurveTo(-20, 42, 70, 30);
    ctx.stroke();

    ctx.fillStyle = "#c4453c";
    ctx.beginPath();
    ctx.ellipse(0, -8, 26, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4d7a1";
    ctx.beginPath();
    ctx.arc(0, -34, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f7fbff";
    ctx.beginPath();
    ctx.ellipse(0, -22, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c4453c";
    ctx.beginPath();
    ctx.moveTo(-16, -42);
    ctx.lineTo(0, -68);
    ctx.lineTo(16, -42);
    ctx.fill();
    ctx.fillStyle = "#f7fbff";
    ctx.beginPath();
    ctx.arc(0, -68, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1b2433";
    ctx.beginPath();
    ctx.arc(-6, -36, 1.8, 0, Math.PI * 2);
    ctx.arc(6, -36, 1.8, 0, Math.PI * 2);
    ctx.fill();

    if (stuck) {
      ctx.fillStyle = "#eef6ff";
      ctx.beginPath();
      ctx.ellipse(0, 18, 46, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "700 18px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Help!", 0, -86 + Math.sin(t * 4) * 3);
    }

    ctx.restore();
  }

  function drawSnowman(ctx, x, y, t, mood) {
    ctx.save();
    ctx.translate(x, y);
    const angry = mood === "angry";
    const dizzy = mood === "dizzy";
    const sit = mood === "sit";
    ctx.fillStyle = "rgba(20,30,50,0.2)";
    ctx.beginPath();
    ctx.ellipse(0, 8, 54, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f4f8ff";
    ctx.beginPath();
    ctx.arc(0, sit ? -18 : -28, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, sit ? -78 : -96, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1b2433";
    ctx.beginPath();
    ctx.arc(-12, sit ? -84 : -102, 4, 0, Math.PI * 2);
    ctx.arc(12, sit ? -84 : -102, 4, 0, Math.PI * 2);
    ctx.fill();
    if (angry) {
      ctx.strokeStyle = "#1b2433";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-20, sit ? -94 : -112);
      ctx.lineTo(-6, sit ? -88 : -106);
      ctx.moveTo(20, sit ? -94 : -112);
      ctx.lineTo(6, sit ? -88 : -106);
      ctx.stroke();
    }
    ctx.fillStyle = "#f0a15a";
    ctx.beginPath();
    ctx.moveTo(0, sit ? -78 : -96);
    ctx.lineTo(22, sit ? -74 : -92);
    ctx.lineTo(0, sit ? -70 : -88);
    ctx.fill();

    ctx.strokeStyle = "#6b4a32";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-40, sit ? -30 : -40);
    ctx.lineTo(-78, sit ? -8 : -70 + Math.sin(t * 6) * 8);
    ctx.moveTo(40, sit ? -30 : -40);
    ctx.lineTo(78, sit ? -8 : -70 - Math.sin(t * 6) * 8);
    ctx.stroke();

    ctx.fillStyle = "#c4453c";
    ctx.fillRect(-22, sit ? -52 : -68, 44, 10);
    ctx.fillStyle = "#1d4f9b";
    ctx.beginPath();
    ctx.moveTo(-18, sit ? -108 : -126);
    ctx.lineTo(0, sit ? -138 : -158);
    ctx.lineTo(18, sit ? -108 : -126);
    ctx.fill();

    if (dizzy) {
      ctx.fillStyle = "#ffd56a";
      for (let i = 0; i < 3; i++) {
        const a = t * 4 + i * 2.1;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 28, (sit ? -120 : -140) + Math.sin(a) * 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawButton(ctx, x, y, w, h, label, hover) {
    fillRound(ctx, x, y, w, h, 18, hover ? "#ffe08a" : "#ffc857");
    ctx.fillStyle = "#c9841d";
    fillRound(ctx, x, y + h - 8, w, 8, 8, "#c9841d");
    ctx.fillStyle = "#2a1840";
    ctx.font = "700 28px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + w / 2, y + h / 2 - 2);
  }

  function drawPresent(ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 4 + x * 0.02) * 3);
    glow(ctx, 0, 0, 22, "#ffd56a", 0.4);
    fillRound(ctx, -12, -10, 24, 20, 4, "#e23d4a");
    ctx.fillStyle = "#ffd56a";
    ctx.fillRect(-2, -10, 4, 20);
    ctx.fillRect(-12, -2, 24, 4);
    ctx.beginPath();
    ctx.ellipse(-6, -12, 6, 4, -0.4, 0, Math.PI * 2);
    ctx.ellipse(6, -12, 6, 4, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHeart(ctx, x, y, on) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = on ? "#e23d4a" : "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-12, -6, -18, 8, 0, 18);
    ctx.bezierCurveTo(18, 8, 12, -6, 0, 6);
    ctx.fill();
    ctx.restore();
  }

  global.Art = {
    W,
    H,
    HELPERS,
    lerp,
    clamp,
    rand,
    hit,
    roundRect,
    fillRound,
    glow,
    makeSnow,
    stepSnow,
    drawSnow,
    drawSky,
    drawHills,
    drawPine,
    drawHelper,
    drawSanta,
    drawSnowman,
    drawButton,
    drawPresent,
    drawHeart,
  };
})(window);
