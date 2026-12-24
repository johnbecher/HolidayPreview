(function (global) {
  const A = global.Art;

  function panel(ctx, title, sub, tier) {
    const tag = tier && tier !== "cozy" ? "  ·  " + tier.charAt(0).toUpperCase() + tier.slice(1) : "";
    A.fillRound(ctx, 40, 24, 1200, 72, 18, "rgba(16,24,56,0.72)");
    ctx.fillStyle = "#fff6e4";
    ctx.font = "700 28px Trebuchet MS, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(title + tag, 64, 56);
    ctx.font = "18px Trebuchet MS, sans-serif";
    ctx.fillStyle = "#ffe9a8";
    ctx.fillText(sub, 64, 82);
  }

  function tierOf(opts) {
    return (opts && opts.tier) || "cozy";
  }

  function starsFor(tier, misses, perfect) {
    if (tier === "cozy") return misses <= 2 ? 3 : 2;
    if (perfect && misses === 0) return 3;
    if (misses <= 2) return 2;
    return 1;
  }

  function christmasCatch(opts) {
    const tier = tierOf(opts);
    const ornaments = [];
    const bits = [];
    let basketX = 640;
    let caught = 0;
    let missed = 0;
    let spawn = 0;
    let done = false;
    const goal = tier === "mastery" ? 14 : tier === "challenge" ? 16 : 12;
    const spawnWait = tier === "mastery" ? 0.4 : tier === "challenge" ? 0.5 : 0.62;
    const fall = tier === "mastery" ? [120, 175] : tier === "challenge" ? [95, 145] : [70, 115];

    function spawnOrn() {
      const coal = tier === "mastery" && Math.random() < 0.22;
      const gold = !coal && Math.random() < (tier === "cozy" ? 0.18 : 0.24);
      ornaments.push({
        x: A.rand(80, 1200),
        y: 110,
        r: gold ? 20 : 17,
        vy: A.rand(fall[0], fall[1]),
        sway: A.rand(0, Math.PI * 2),
        color: coal ? "#3a3a3a" : gold ? "#ffd56a" : ["#e23d4a", "#3cb371", "#4c8dff", "#f0b429"][Math.floor(Math.random() * 4)],
        gold,
        coal,
      });
    }

    return {
      update(dt, input) {
        if (done) return;
        basketX = A.clamp(input.x, 70, 1210);
        if (input.keys.ArrowLeft) basketX -= 420 * dt;
        if (input.keys.ArrowRight) basketX += 420 * dt;
        basketX = A.clamp(basketX, 70, 1210);
        spawn -= dt;
        if (spawn <= 0) {
          spawnOrn();
          spawn = spawnWait;
        }
        for (let i = ornaments.length - 1; i >= 0; i--) {
          const o = ornaments[i];
          o.y += o.vy * dt;
          o.x += Math.sin(o.sway + o.y * 0.02) * 20 * dt;
          if (o.y > 610 && Math.abs(o.x - basketX) < 78) {
            if (o.coal) {
              missed += 1;
              caught = Math.max(0, caught - 1);
              global.AudioSys.miss();
              A.burst(bits, o.x, 600, "#666", 8);
            } else {
              caught += o.gold ? 2 : 1;
              A.burst(bits, o.x, 600, o.color, 10);
              global.AudioSys.pop();
            }
            ornaments.splice(i, 1);
            if (caught >= goal) {
              done = true;
              global.AudioSys.success();
            }
          } else if (o.y > 700) {
            if (!o.coal) missed += 1;
            ornaments.splice(i, 1);
          }
        }
        A.stepBits(bits, dt);
      },
      draw(ctx) {
        A.drawSky(ctx, performance.now() / 1000, 0);
        A.drawHills(ctx);
        const tip =
          tier === "mastery"
            ? "Catch ornaments and dodge the coal!  "
            : tier === "challenge"
              ? "Catch " + goal + " ornaments! They fall faster.  "
              : "Catch " + goal + " ornaments!   ";
        panel(ctx, "Christmas  ·  Tree Cottage", tip + Math.min(caught, goal) + " / " + goal, tier);
        ornaments.forEach((o) => {
          A.glow(ctx, o.x, o.y, 22, o.color, 0.4);
          ctx.fillStyle = o.color;
          ctx.beginPath();
          ctx.ellipse(o.x, o.y + 2, o.r, o.r + 3, 0, 0, Math.PI * 2);
          ctx.fill();
          if (o.coal) {
            ctx.fillStyle = "#5a4638";
            ctx.beginPath();
            ctx.ellipse(o.x - 5, o.y + 4, 8, 5, -0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#8a7360";
            ctx.beginPath();
            ctx.ellipse(o.x + 4, o.y - 3, 5, 3, 0.5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = "#fff6e4";
            ctx.globalAlpha = 0.35;
            ctx.beginPath();
            ctx.ellipse(o.x - 4, o.y - 2, 4, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
            ctx.fillStyle = "#ffd56a";
            ctx.fillRect(o.x - 4, o.y - o.r - 8, 8, 7);
          }
        });
        ctx.fillStyle = "#8a4b2f";
        A.roundRect(ctx, basketX - 70, 626, 140, 50, 14);
        ctx.fill();
        ctx.fillStyle = "#c46b2c";
        ctx.fillRect(basketX - 76, 618, 152, 14);
        ctx.strokeStyle = "#f4d2a8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(basketX, 624, 28, Math.PI, 0);
        ctx.stroke();
        A.drawBits(ctx, bits);
      },
      pointer() {},
      hint() {
        if (tier === "mastery") return "Catch ornaments. Let the coal fall!";
        if (tier === "challenge") return "Catch 16 ornaments! They fall faster this visit.";
        return "Move the basket. Catch the ornaments!";
      },
      misses() {
        return missed;
      },
      get done() {
        return done;
      },
      stars() {
        return starsFor(tier, missed, caught >= goal + 3);
      },
    };
  }

  function hanukkahLights(opts) {
    const bits = [];
    const candles = [];
    for (let i = 0; i < 8; i++) candles.push({ lit: false });
    const order = [0, 1, 2, 3, 4, 5, 6, 7];
    const tier = tierOf(opts);
    if (tier === "mastery") {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = order[i];
        order[i] = order[j];
        order[j] = tmp;
      }
    }
    let shamash = false;
    let phase = "lights";
    let next = 0;
    let spins = 0;
    let gelt = 0;
    let spinT = 0;
    let face = 0;
    let done = false;
    let missed = 0;
    let preview = tier === "mastery" ? 2.6 : 0;
    const spinGoal = tier === "cozy" ? 3 : 4;
    const faces = ["N", "G", "H", "S"];
    const names = ["Nun", "Gimel", "Hey", "Shin"];
    const candleX = [300, 380, 460, 540, 740, 820, 900, 980];

    return {
      update(dt) {
        A.stepBits(bits, dt);
        if (preview > 0) preview -= dt;
        if (spinT > 0) {
          spinT -= dt;
          face = Math.floor(performance.now() / 80) % 4;
          if (spinT <= 0) {
            face = Math.floor(Math.random() * 4);
            spins += 1;
            if (face === 1) {
              gelt += 1;
              global.AudioSys.sparkle();
            } else {
              global.AudioSys.click();
            }
            if (spins >= spinGoal) {
              done = true;
              global.AudioSys.success();
            }
          }
        }
      },
      draw(ctx, t) {
        A.drawSky(ctx, t, 0.05);
        A.fillRound(ctx, 0, 500, 1280, 220, 0, "#1a2744");
        if (phase === "lights") {
          const need = order[next];
          const prompt = !shamash
            ? "Click the helper candle in the middle!"
            : preview > 0
              ? "Watch the candle order!"
              : tier === "mastery"
                ? "Light the candles in the order you saw!  " + next + " / 8"
                : "Click the glowing candle!  " + next + " / 8";
          panel(ctx, "Hanukkah  ·  Light House", prompt, tier);
        } else {
          panel(ctx, "Hanukkah  ·  Dreidel Time", "Spin " + spinGoal + " times! Gimel brings chocolate coins.  Spins " + spins + " / " + spinGoal, tier);
        }

        const baseY = 430;
        ctx.strokeStyle = "#d9c27a";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(280, baseY);
        ctx.lineTo(1000, baseY);
        ctx.stroke();
        ctx.fillStyle = "#c9b16a";
        ctx.fillRect(620, baseY, 40, 70);

        function candle(x, y, h, lit, pulse, label) {
          if (pulse) A.glow(ctx, x, y - h, 28, "#ffd56a", 0.55);
          ctx.fillStyle = "#f4efe2";
          ctx.fillRect(x - 11, y - h, 22, h);
          ctx.fillStyle = "#d9c27a";
          ctx.fillRect(x - 12, y - 8, 24, 10);
          if (lit) {
            ctx.fillStyle = "#ffb703";
            ctx.beginPath();
            ctx.ellipse(x, y - h - 12, 6, 12 + Math.sin(t * 10) * 2, 0, 0, Math.PI * 2);
            ctx.fill();
            A.glow(ctx, x, y - h - 12, 22, "#ffd56a", 0.7);
          }
          if (label) {
            ctx.fillStyle = "#fff6e4";
            ctx.font = "700 18px Trebuchet MS, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(String(label), x, y - h - 28);
          }
        }

        candle(640, baseY - 36, 120, shamash, !shamash);
        for (let i = 0; i < 8; i++) {
          const x = candleX[i];
          const showOrder = preview > 0 || (tier !== "mastery" && shamash && i === order[next] && !candles[i].lit);
          const pulse = shamash && preview <= 0 && i === order[next] && !candles[i].lit && tier !== "mastery";
          const label = preview > 0 ? order.indexOf(i) + 1 : null;
          candle(x, baseY, 86, candles[i].lit, pulse || showOrder, label);
        }

        if (phase === "spin") {
          A.fillRound(ctx, 500, 552, 280, 84, 20, spinT > 0 ? "#ffe08a" : "#ffd56a");
          ctx.fillStyle = "#2a1840";
          ctx.font = "700 28px Trebuchet MS, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(spinT > 0 ? "Spinning..." : "SPIN", 640, 606);

          ctx.save();
          ctx.translate(640, 250);
          ctx.rotate(spinT > 0 ? t * 12 : face * 0.4);
          ctx.fillStyle = "#4c8dff";
          A.roundRect(ctx, -42, -42, 84, 84, 12);
          ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.font = "700 36px Trebuchet MS, sans-serif";
          ctx.fillText(faces[face], 0, 12);
          ctx.restore();

          ctx.fillStyle = "#fff6e4";
          ctx.font = "22px Trebuchet MS, sans-serif";
          ctx.fillText(names[face] + "   ·   chocolate coins " + gelt, 640, 530);
        }
        A.drawBits(ctx, bits);
      },
      pointer(x, y) {
        if (done) return;
        if (phase === "lights") {
          if (!shamash && A.dist(x, y, 640, 340) < 56) {
            shamash = true;
            global.AudioSys.light();
            A.burst(bits, 640, 300, "#ffd56a", 12);
            return;
          }
          if (shamash && preview <= 0 && next < 8) {
            const want = order[next];
            const cx = candleX[want];
            if (A.dist(x, y, cx, 390) < 52) {
              candles[want].lit = true;
              next += 1;
              global.AudioSys.light();
              A.burst(bits, cx, 340, "#ffd56a", 10);
              if (next >= 8) phase = "spin";
              return;
            }
            if (tier === "mastery") {
              for (let i = 0; i < 8; i++) {
                if (!candles[i].lit && A.dist(x, y, candleX[i], 390) < 52) {
                  missed += 1;
                  global.AudioSys.miss();
                }
              }
            }
          }
        } else if (phase === "spin" && spinT <= 0 && A.hit(x, y, 500, 552, 280, 84)) {
          spinT = 0.9;
          global.AudioSys.click();
        }
      },
      hint() {
        if (phase === "spin") return "Spin the dreidel. Gimel brings chocolate coins!";
        if (tier === "mastery") return "Watch the order, then light the candles from memory!";
        return "Click the glowing candle. Then spin the dreidel!";
      },
      misses() {
        return missed;
      },
      get done() {
        return done;
      },
      stars() {
        return starsFor(tier, missed, gelt >= (tier === "cozy" ? 2 : 1));
      },
    };
  }

  function kwanzaaHarvest(opts) {
    const bits = [];
    const fruits = [];
    const tier = tierOf(opts);
    const kinds = [
      { name: "apple", color: "#e23d4a" },
      { name: "orange", color: "#ff9f1c" },
      { name: "pear", color: "#b5d96a" },
      { name: "corn", color: "#f0d36a" },
      { name: "berry", color: "#7b2cbf" },
      { name: "yam", color: "#c46b2c" },
      { name: "banana", color: "#ffe066" },
    ];
    const baskets =
      tier === "cozy"
        ? [{ x: 640, color: null, label: "Harvest basket" }]
        : [
            { x: 360, color: "#e23d4a", label: "Red" },
            { x: 640, color: "#ff9f1c", label: "Gold" },
            { x: 920, color: "#7b2cbf", label: "Purple" },
          ];
    kinds.forEach((k, i) => {
      const color = tier === "cozy" ? k.color : baskets[i % 3].color;
      fruits.push({
        ...k,
        color,
        x: 220 + (i % 4) * 220,
        y: 250 + Math.floor(i / 4) * 150,
        hx: 220 + (i % 4) * 220,
        hy: 250 + Math.floor(i / 4) * 150,
        got: false,
        flying: false,
        tx: 640,
        ty: 590,
      });
    });
    let phase = "harvest";
    const candles = [false, false, false, false, false, false, false];
    const candleOrder = tier === "mastery" ? [0, 6, 1, 5, 2, 4, 3] : [0, 1, 2, 3, 4, 5, 6];
    let nextCandle = 0;
    let done = false;
    let missed = 0;
    let held = -1;

    return {
      update(dt, input, t) {
        fruits.forEach((f) => {
          if (f.flying && !f.got) {
            f.x = A.lerp(f.x, f.tx, 1 - Math.pow(0.0008, dt));
            f.y = A.lerp(f.y, f.ty, 1 - Math.pow(0.0008, dt));
            if (A.dist(f.x, f.y, f.tx, f.ty) < 24) {
              f.got = true;
              f.flying = false;
              A.burst(bits, f.tx, f.ty, f.color, 10);
            }
          } else if (!f.got) {
            const drift = tier === "cozy" ? 10 : 16;
            f.x = f.hx + Math.sin(t * 2 + f.hx) * drift;
            f.y = f.hy + Math.cos(t * 2.4 + f.hy) * (drift - 2);
          }
        });
        if (phase === "harvest" && fruits.every((f) => f.got)) phase = "candles";
        A.stepBits(bits, dt);
      },
      draw(ctx, t) {
        A.drawSky(ctx, t, 0.1);
        ctx.fillStyle = "#2f9e44";
        ctx.fillRect(0, 520, 1280, 200);
        ctx.fillStyle = "#111";
        ctx.fillRect(0, 520, 1280, 16);
        ctx.fillStyle = "#e23d4a";
        ctx.fillRect(0, 536, 1280, 16);

        if (phase === "harvest") {
          const got = fruits.filter((f) => f.got).length;
          const tip =
            tier === "cozy"
              ? "Click fruit to toss it into the basket!  "
              : "Click fruit, then the matching basket!  ";
          panel(ctx, "Kwanzaa  ·  Harvest Hut", tip + got + " / 7", tier);
          baskets.forEach((b) => {
            ctx.fillStyle = "#8a5a32";
            A.roundRect(ctx, b.x - 90, 568, 180, 78, 18);
            ctx.fill();
            ctx.fillStyle = b.color || "#c9a36a";
            ctx.fillRect(b.x - 78, 560, 156, 18);
            ctx.fillStyle = "#2a1840";
            ctx.font = "700 20px Trebuchet MS, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(b.label, b.x, 616);
          });
          fruits.forEach((f, i) => {
            if (f.got) return;
            A.glow(ctx, f.x, f.y, 40, f.color, held === i ? 0.7 : 0.35);
            ctx.fillStyle = f.color;
            if (f.name === "banana") {
              ctx.beginPath();
              ctx.ellipse(f.x, f.y, 34, 16, -0.5, 0, Math.PI * 2);
              ctx.fill();
            } else if (f.name === "corn") {
              A.roundRect(ctx, f.x - 14, f.y - 28, 28, 52, 12);
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.arc(f.x, f.y, 30, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = "#1f7a3a";
            ctx.beginPath();
            ctx.ellipse(f.x + 8, f.y - 28, 10, 5, 0.4, 0, Math.PI * 2);
            ctx.fill();
          });
        } else {
          const lit = candles.filter(Boolean).length;
          const tip =
            tier === "mastery"
              ? "Light the kinara from the outside in!  "
              : "Click the candles to light all seven!  ";
          panel(ctx, "Kwanzaa  ·  Kinara", tip + lit + " / 7", tier);
          ctx.fillStyle = "#111";
          ctx.fillRect(300, 500, 680, 18);
          for (let i = 0; i < 7; i++) {
            const x = 360 + i * 90;
            const h = i === 3 ? 150 : 110;
            const pulse = !candles[i] && (tier !== "mastery" || i === candleOrder[nextCandle]);
            if (pulse) A.glow(ctx, x, 500 - h, 26, "#ffd56a", 0.4);
            ctx.fillStyle = i < 3 ? "#e23d4a" : i === 3 ? "#111" : "#2f9e44";
            ctx.fillRect(x - 10, 500 - h, 20, h);
            if (candles[i]) {
              ctx.fillStyle = "#ffb703";
              ctx.beginPath();
              ctx.ellipse(x, 500 - h - 12, 6, 12, 0, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        A.drawBits(ctx, bits);
      },
      pointer(x, y) {
        if (done) return;
        if (phase === "harvest") {
          if (tier === "cozy") {
            fruits.forEach((f) => {
              if (!f.got && !f.flying && A.dist(x, y, f.x, f.y) < 52) {
                f.flying = true;
                f.tx = 640;
                f.ty = 590;
                global.AudioSys.pop();
                A.burst(bits, f.x, f.y, f.color, 8);
              }
            });
            return;
          }
          let hitFruit = -1;
          fruits.forEach((f, i) => {
            if (!f.got && !f.flying && A.dist(x, y, f.x, f.y) < 52) hitFruit = i;
          });
          if (hitFruit >= 0) {
            held = hitFruit;
            global.AudioSys.click();
            return;
          }
          if (held >= 0) {
            const fruit = fruits[held];
            const basket = baskets.find((b) => Math.abs(x - b.x) < 90 && y > 550);
            if (basket) {
              if (basket.color === fruit.color) {
                fruit.flying = true;
                fruit.tx = basket.x;
                fruit.ty = 590;
                held = -1;
                global.AudioSys.pop();
                A.burst(bits, fruit.x, fruit.y, fruit.color, 8);
              } else {
                missed += 1;
                held = -1;
                global.AudioSys.miss();
              }
            }
          }
        } else {
          for (let i = 0; i < 7; i++) {
            const cx = 360 + i * 90;
            if (!candles[i] && Math.abs(x - cx) < 40 && y > 280 && y < 520) {
              if (tier === "mastery" && i !== candleOrder[nextCandle]) {
                missed += 1;
                global.AudioSys.miss();
                return;
              }
              candles[i] = true;
              nextCandle += 1;
              global.AudioSys.light();
              A.burst(bits, cx, 340, "#ffd56a", 10);
            }
          }
          if (candles.every(Boolean)) {
            done = true;
            global.AudioSys.success();
          }
        }
      },
      hint() {
        if (phase === "candles") {
          return tier === "mastery" ? "Light the kinara from the outside in!" : "Click the candles to light all seven!";
        }
        return tier === "cozy" ? "Click fruit to toss it into the basket. Then light the candles!" : "Match each fruit to the same color basket!";
      },
      misses() {
        return missed;
      },
      get done() {
        return done;
      },
      stars() {
        return starsFor(tier, missed, true);
      },
    };
  }

  function diwaliDiyas(opts) {
    const bits = [];
    const tier = tierOf(opts);
    const palette = [
      { name: "pink", color: "#ff5d8f" },
      { name: "gold", color: "#ffd56a" },
      { name: "orange", color: "#ff9f1c" },
      { name: "teal", color: "#2ec4b6" },
      { name: "purple", color: "#9b5de5" },
    ];
    const pots = palette.map((p, i) => ({ ...p, x: 250 + i * 195, y: 638 }));
    const cells = [{ x: 640, y: 378, rx: 48, ry: 48, rot: 0, color: palette[1].color, filled: false, hit: 50 }];
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 4;
      cells.push({
        x: 640 + Math.cos(a) * 108,
        y: 378 + Math.sin(a) * 108,
        rx: 34,
        ry: 52,
        rot: a + Math.PI / 2,
        color: palette[i % 2 === 0 ? 0 : 2].color,
        filled: false,
        hit: 46,
      });
    }
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + Math.PI / 8 + (i * Math.PI) / 4;
      cells.push({
        x: 640 + Math.cos(a) * 188,
        y: 378 + Math.sin(a) * 168,
        rx: 26,
        ry: 26,
        rot: 0,
        color: palette[i % 2 === 0 ? 3 : 4].color,
        filled: false,
        hit: 34,
      });
    }
    const diyas = [];
    for (let i = 0; i < 12; i++) {
      diyas.push({
        x: 160 + (i % 4) * 280 + (Math.floor(i / 4) % 2) * 40,
        y: 240 + Math.floor(i / 4) * 130,
        hx: 160 + (i % 4) * 280 + (Math.floor(i / 4) % 2) * 40,
        hy: 240 + Math.floor(i / 4) * 130,
        lit: false,
      });
    }
    let phase = "rangoli";
    let selected = -1;
    let done = false;
    let spark = 0;
    let missed = 0;
    let preview = tier === "mastery" ? 2.8 : 0;
    const sway = tier === "mastery" ? 16 : tier === "challenge" ? 12 : 8;
    const sparkleOnly = tier !== "cozy";

    function drawCourtyard(ctx, t, glow) {
      A.drawSky(ctx, t, glow);
      ctx.fillStyle = "#f3d2a2";
      ctx.fillRect(0, 180, 1280, 540);
      ctx.fillStyle = "rgba(196, 92, 18, 0.12)";
      for (let i = 0; i < 8; i++) ctx.fillRect(80 + i * 150, 200, 70, 480);
    }

    function drawCell(ctx, cell, t) {
      ctx.save();
      ctx.translate(cell.x, cell.y);
      ctx.rotate(cell.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, cell.rx, cell.ry, 0, 0, Math.PI * 2);
      const hideColor = preview <= 0 && tier === "mastery" && !cell.filled;
      if (cell.filled) {
        ctx.fillStyle = cell.color;
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(255,246,228,0.55)";
        ctx.fill();
        if (!hideColor) {
          ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 3 + cell.x);
          ctx.fillStyle = cell.color;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      ctx.lineWidth = 3;
      ctx.strokeStyle = cell.filled ? "#fff6e4" : hideColor ? "#c9a36a" : cell.color;
      ctx.stroke();
      ctx.restore();
    }

    function drawDiyas(ctx, t) {
      const lit = diyas.filter((d) => d.lit).length;
      const tip = sparkleOnly ? "Light the sparkling lamp!  " : "Follow the sparkle and light each lamp!  ";
      panel(ctx, "Diwali  ·  Diya Courtyard", tip + lit + " / 12", tier);
      diyas.forEach((d, i) => {
        if (!d.lit) A.glow(ctx, d.x, d.y, i === spark ? 70 : 42, "#ffd56a", i === spark ? 0.85 : 0.22 + 0.1 * Math.sin(t * 4 + d.x));
        ctx.fillStyle = d.lit ? "#ffb703" : "#c9844a";
        ctx.beginPath();
        ctx.ellipse(d.x, d.y + 12, 38, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#a35b2a";
        ctx.beginPath();
        ctx.ellipse(d.x, d.y + 18, 28, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = d.lit ? "#ffe08a" : "#f0d48a";
        ctx.beginPath();
        ctx.ellipse(d.x, d.y - 10, 7, 14 + Math.sin(t * 9 + d.x) * 2, 0, 0, Math.PI * 2);
        ctx.fill();
        if (d.lit) A.glow(ctx, d.x, d.y - 10, 32, "#ffd56a", 0.75);
      });
    }

    return {
      update(dt, input, t) {
        if (preview > 0) preview -= dt;
        if (phase === "lamps") {
          diyas.forEach((d, i) => {
            d.x = d.hx + Math.sin(t * 1.6 + i) * sway;
            d.y = d.hy + Math.cos(t * 1.3 + i) * (sway - 2);
          });
          if (diyas[spark].lit) {
            const next = diyas.findIndex((d) => !d.lit);
            spark = next < 0 ? 0 : next;
          }
        }
        A.stepBits(bits, dt);
      },
      draw(ctx, t) {
        if (phase === "rangoli") {
          const filled = cells.filter((c) => c.filled).length;
          drawCourtyard(ctx, t, filled / 28);
          const tip =
            preview > 0
              ? "Remember the colors!  "
              : tier === "mastery"
                ? "Fill the rangoli from memory!  "
                : "Click a color, then fill the matching shapes!  ";
          panel(ctx, "Diwali  ·  Rangoli", tip + filled + " / " + cells.length, tier);
          cells.forEach((cell) => drawCell(ctx, cell, t));
          pots.forEach((pot, i) => {
            if (selected === i) A.glow(ctx, pot.x, pot.y, 48, pot.color, 0.7);
            ctx.fillStyle = "#8a5a32";
            ctx.beginPath();
            ctx.ellipse(pot.x, pot.y + 16, 42, 16, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = pot.color;
            ctx.beginPath();
            ctx.arc(pot.x, pot.y, 30, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#2a1840";
            ctx.font = "700 16px Trebuchet MS, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(pot.name, pot.x, pot.y + 52);
          });
        } else {
          drawCourtyard(ctx, t, diyas.filter((d) => d.lit).length / 18);
          drawDiyas(ctx, t);
        }
        A.drawBits(ctx, bits);
      },
      pointer(x, y) {
        if (done) return;
        if (phase === "rangoli") {
          let hitPot = -1;
          pots.forEach((pot, i) => {
            if (A.dist(x, y, pot.x, pot.y) < 46) hitPot = i;
          });
          if (hitPot >= 0) {
            selected = hitPot;
            global.AudioSys.click();
            return;
          }
          cells.forEach((cell) => {
            if (cell.filled || A.dist(x, y, cell.x, cell.y) >= cell.hit) return;
            if (selected < 0) {
              global.AudioSys.miss();
              return;
            }
            if (pots[selected].color === cell.color) {
              cell.filled = true;
              global.AudioSys.pop();
              A.burst(bits, cell.x, cell.y, cell.color, 10);
            } else {
              missed += 1;
              global.AudioSys.miss();
            }
          });
          if (cells.every((c) => c.filled)) {
            phase = "lamps";
            selected = -1;
            global.AudioSys.sparkle();
            A.burst(bits, 640, 378, "#ffd56a", 22);
            global.VoiceSys.speak(
              sparkleOnly ? "Beautiful rangoli! Now light only the sparkling lamp." : "Beautiful rangoli! Now follow the sparkle and light the lamps."
            );
          }
          return;
        }
        diyas.forEach((d, i) => {
          if (!d.lit && A.dist(x, y, d.x, d.y) < 56) {
            if (sparkleOnly && i !== spark) {
              missed += 1;
              global.AudioSys.miss();
              return;
            }
            d.lit = true;
            global.AudioSys.light();
            A.burst(bits, d.x, d.y, "#ffd56a", 12);
          }
        });
        if (diyas.every((d) => d.lit)) {
          done = true;
          global.AudioSys.success();
        }
      },
      get done() {
        return done;
      },
      hint() {
        if (phase === "rangoli") {
          return tier === "mastery" ? "Watch the colors, then fill the rangoli from memory!" : "Click a color, then fill the matching shapes!";
        }
        return sparkleOnly ? "Light only the sparkling lamp!" : "Follow the sparkle and light each lamp!";
      },
      misses() {
        return missed;
      },
      stars() {
        return starsFor(tier, missed, true);
      },
    };
  }

  function lunarLanterns(opts) {
    const bits = [];
    const colors = [
      { name: "RED", color: "#ff4d4d" },
      { name: "GOLD", color: "#ffd56a" },
      { name: "PINK", color: "#ff8fab" },
      { name: "ORANGE", color: "#ff9f1c" },
    ];
    const tier = tierOf(opts);
    let round = 0;
    let target = colors[0];
    let lanterns = [];
    let need = 0;
    let done = false;
    let missed = 0;
    const rounds = tier === "mastery" ? 3 : tier === "challenge" ? 7 : 5;
    let sequence = [];
    let seqAt = 0;
    let showSeq = 0;
    let watch = false;

    function dealMatch() {
      target = colors[round % colors.length];
      lanterns = [];
      need = 0;
      const bag = [target, target, colors[(round + 1) % 4], colors[(round + 2) % 4], colors[(round + 3) % 4], colors[(round + 1) % 4]];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = bag[i];
        bag[i] = bag[j];
        bag[j] = tmp;
      }
      for (let i = 0; i < 6; i++) {
        const c = bag[i].name === target.name ? target : bag[i];
        if (c.name === target.name) need += 1;
        lanterns.push({
          x: 160 + i * 180,
          y: 280 + (i % 2) * 80,
          c,
          gone: false,
        });
      }
    }

    function dealMemory() {
      sequence = [];
      for (let i = 0; i < 4 + round; i++) sequence.push(colors[Math.floor(Math.random() * 4)]);
      seqAt = 0;
      showSeq = 0;
      watch = true;
      lanterns = colors.map((c, i) => ({
        x: 250 + i * 240,
        y: 340,
        c,
        gone: false,
      }));
    }

    if (tier === "mastery") dealMemory();
    else dealMatch();

    return {
      update(dt, input, t) {
        lanterns.forEach((l, i) => {
          l.y += Math.sin(t * (tier === "cozy" ? 2 : 3) + i) * (tier === "cozy" ? 8 : 14) * dt;
        });
        if (watch) {
          showSeq += dt;
          if (showSeq > sequence.length * 0.7 + 0.4) watch = false;
        }
        A.stepBits(bits, dt);
      },
      draw(ctx, t) {
        A.drawSky(ctx, t, 0);
        if (tier === "mastery") {
          const step = Math.min(sequence.length - 1, Math.floor(showSeq / 0.7));
          const prompt = watch
            ? "Watch the lantern order!"
            : "Click the colors in order!  " + seqAt + " / " + sequence.length;
          panel(ctx, "Lunar New Year  ·  Lantern Gate", prompt + "   Round " + (round + 1) + " / " + rounds, tier);
          lanterns.forEach((l, i) => {
            const glowOn = watch && sequence[step] && sequence[step].name === l.c.name;
            A.glow(ctx, l.x, l.y, glowOn ? 54 : 36, l.c.color, glowOn ? 0.8 : 0.4);
            ctx.fillStyle = l.c.color;
            ctx.beginPath();
            ctx.ellipse(l.x, l.y, 40, 52, 0, 0, Math.PI * 2);
            ctx.fill();
          });
        } else {
          panel(ctx, "Lunar New Year  ·  Lantern Gate", "Click the " + target.name + " lanterns!   Round " + (round + 1) + " / " + rounds, tier);
          ctx.fillStyle = target.color;
          ctx.beginPath();
          ctx.arc(1120, 60, 22, 0, Math.PI * 2);
          ctx.fill();
          lanterns.forEach((l) => {
            if (l.gone) return;
            A.glow(ctx, l.x, l.y, 36, l.c.color, 0.4);
            ctx.strokeStyle = "#f0d48a";
            ctx.beginPath();
            ctx.moveTo(l.x, l.y - 50);
            ctx.lineTo(l.x, l.y - 28);
            ctx.stroke();
            ctx.fillStyle = l.c.color;
            ctx.beginPath();
            ctx.ellipse(l.x, l.y, 34, 44, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffd56a";
            ctx.fillRect(l.x - 10, l.y + 34, 20, 8);
          });
        }
        A.drawBits(ctx, bits);
      },
      pointer(x, y) {
        if (done || watch) return;
        if (tier === "mastery") {
          lanterns.forEach((l) => {
            if (A.dist(x, y, l.x, l.y) < 60) {
              if (l.c.name === sequence[seqAt].name) {
                seqAt += 1;
                global.AudioSys.pop();
                A.burst(bits, l.x, l.y, l.c.color, 12);
                if (seqAt >= sequence.length) {
                  round += 1;
                  if (round >= rounds) {
                    done = true;
                    global.AudioSys.success();
                  } else dealMemory();
                }
              } else {
                missed += 1;
                global.AudioSys.miss();
                dealMemory();
              }
            }
          });
          return;
        }
        lanterns.forEach((l) => {
          if (l.gone) return;
          if (A.dist(x, y, l.x, l.y) < 56) {
            if (l.c.name === target.name) {
              l.gone = true;
              need -= 1;
              global.AudioSys.pop();
              A.burst(bits, l.x, l.y, l.c.color, 12);
              if (need <= 0) {
                round += 1;
                if (round >= rounds) {
                  done = true;
                  global.AudioSys.success();
                } else {
                  dealMatch();
                }
              }
            } else {
              missed += 1;
              global.AudioSys.miss();
            }
          }
        });
      },
      hint() {
        return tier === "mastery" ? "Watch the lanterns, then click the colors in order!" : "Click lanterns that match the big color!";
      },
      misses() {
        return missed;
      },
      get done() {
        return done;
      },
      stars() {
        return starsFor(tier, missed, true);
      },
    };
  }

  function posadasStars(opts) {
    const bits = [];
    const tier = tierOf(opts);
    const stars =
      tier === "cozy"
        ? [
            { x: 180, y: 520 },
            { x: 340, y: 430 },
            { x: 500, y: 500 },
            { x: 680, y: 390 },
            { x: 860, y: 470 },
            { x: 1040, y: 340 },
          ]
        : [
            { x: 160, y: 540 },
            { x: 300, y: 400 },
            { x: 470, y: 520 },
            { x: 620, y: 360 },
            { x: 790, y: 500 },
            { x: 940, y: 330 },
            { x: 1080, y: 470 },
            { x: 1160, y: 300 },
          ];
    const decoys =
      tier === "cozy"
        ? []
        : [
            { x: 260, y: 300 },
            { x: 540, y: 280 },
            { x: 760, y: 300 },
            { x: 1000, y: 560 },
          ];
    let next = 0;
    let walk = 0;
    let done = false;
    let missed = 0;
    const goal = stars.length;
    return {
      update(dt) {
        if (next > 0) walk = A.lerp(walk, next, 1 - Math.pow(0.001, dt));
        A.stepBits(bits, dt);
      },
      draw(ctx, t) {
        A.drawSky(ctx, t, 0);
        A.drawHills(ctx);
        const tip = tier === "cozy" ? "Click the glowing star to follow the friendly path!  " : "Follow the gold stars. Skip the pale ones!  ";
        panel(ctx, "Las Posadas  ·  Star Inn", tip + next + " / " + goal, tier);
        ctx.strokeStyle = "rgba(255,213,106,0.45)";
        ctx.lineWidth = 6;
        ctx.beginPath();
        stars.forEach((s, i) => (i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y)));
        ctx.stroke();
        decoys.forEach((s) => {
          ctx.fillStyle = "rgba(217,194,122,0.55)";
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
            const a2 = a + Math.PI / 5;
            ctx.lineTo(s.x + Math.cos(a) * 18, s.y + Math.sin(a) * 18);
            ctx.lineTo(s.x + Math.cos(a2) * 8, s.y + Math.sin(a2) * 8);
          }
          ctx.closePath();
          ctx.fill();
        });
        stars.forEach((s, i) => {
          const lit = i < next;
          const pulse = i === next;
          if (pulse) A.glow(ctx, s.x, s.y, 42, "#ffd56a", 0.6);
          ctx.fillStyle = lit || pulse ? "#ffd56a" : "#d9c27a";
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
            const a2 = a + Math.PI / 5;
            ctx.lineTo(s.x + Math.cos(a) * 24, s.y + Math.sin(a) * 24);
            ctx.lineTo(s.x + Math.cos(a2) * 11, s.y + Math.sin(a2) * 11);
          }
          ctx.closePath();
          ctx.fill();
        });
        const idx = Math.min(Math.floor(walk), stars.length - 1);
        const a = stars[idx];
        const b = stars[Math.min(idx + 1, stars.length - 1)];
        const f = walk - idx;
        A.drawHelper(ctx, "penguin", A.lerp(a.x, b.x, f), A.lerp(a.y, b.y, f) - 36, 0.9, t, true);
        A.drawHouse(ctx, A.HOLIDAYS.find((h) => h.id === "posadas"), t, next >= goal, false);
        A.drawBits(ctx, bits);
      },
      pointer(x, y) {
        if (done || next >= goal) return;
        const s = stars[next];
        if (A.dist(x, y, s.x, s.y) < 44) {
          next += 1;
          global.AudioSys.sparkle();
          A.burst(bits, s.x, s.y, "#ffd56a", 12);
          if (next >= goal) {
            done = true;
            global.AudioSys.success();
          }
          return;
        }
        decoys.forEach((d) => {
          if (A.dist(x, y, d.x, d.y) < 36) {
            missed += 1;
            global.AudioSys.miss();
          }
        });
      },
      hint() {
        return tier === "cozy" ? "Click the glowing stars to follow the path!" : "Follow the gold stars and skip the pale decoys!";
      },
      misses() {
        return missed;
      },
      get done() {
        return done;
      },
      stars() {
        return starsFor(tier, missed, true);
      },
    };
  }

  function solsticeStars(opts) {
    const bits = [];
    const stars = [];
    const tier = tierOf(opts);
    const count = tier === "challenge" ? 14 : 12;
    for (let i = 0; i < count; i++) {
      stars.push({
        hx: 140 + (i % 4) * 280 + (Math.floor(i / 4) % 2) * 50,
        hy: 200 + Math.floor(i / 4) * 140,
        x: 140 + (i % 4) * 280 + (Math.floor(i / 4) % 2) * 50,
        y: 200 + Math.floor(i / 4) * 140,
        lit: false,
        order: i,
      });
    }
    if (count === 14) {
      stars[12].hx = stars[12].x = 420;
      stars[12].hy = stars[12].y = 560;
      stars[13].hx = stars[13].x = 860;
      stars[13].hy = stars[13].y = 560;
    }
    const order = stars.map((_, i) => i);
    if (tier === "mastery") {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = order[i];
        order[i] = order[j];
        order[j] = tmp;
      }
    }
    let next = 0;
    let preview = tier === "mastery" ? 2.8 : 0;
    let done = false;
    let missed = 0;
    const drift = tier === "cozy" ? 1 : 1.7;
    return {
      update(dt, input, t) {
        if (preview > 0) preview -= dt;
        stars.forEach((s, i) => {
          if (s.lit) return;
          s.x = s.hx + Math.sin(t * 1.4 * drift + i) * (tier === "cozy" ? 22 : 30);
          s.y = s.hy + Math.cos(t * 1.1 * drift + i * 0.7) * (tier === "cozy" ? 16 : 24);
        });
        A.stepBits(bits, dt);
      },
      draw(ctx, t) {
        const lit = stars.filter((s) => s.lit).length;
        const tip =
          preview > 0
            ? "Remember the star order!  "
            : tier === "mastery"
              ? "Click the stars in the order you saw!  "
              : "Click the drifting stars to welcome the returning light!  ";
        A.drawSky(ctx, t, lit / 16);
        panel(ctx, "Winter Solstice  ·  Star Hill", tip + lit + " / " + stars.length, tier);
        stars.forEach((s, i) => {
          const tw = 0.55 + 0.45 * Math.abs(Math.sin(t * 3 + i));
          if (!s.lit) A.glow(ctx, s.x, s.y, 34, "#c3b6ff", 0.35 * tw);
          ctx.fillStyle = s.lit ? "#ffe08a" : "rgba(255,255,255," + tw + ")";
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
            const a2 = a + Math.PI / 5;
            const r1 = s.lit ? 20 : 16;
            ctx.lineTo(s.x + Math.cos(a) * r1, s.y + Math.sin(a) * r1);
            ctx.lineTo(s.x + Math.cos(a2) * (r1 * 0.45), s.y + Math.sin(a2) * (r1 * 0.45));
          }
          ctx.closePath();
          ctx.fill();
          if (preview > 0) {
            ctx.fillStyle = "#ffd56a";
            ctx.font = "700 18px Trebuchet MS, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(String(order.indexOf(i) + 1), s.x, s.y - 26);
          }
        });
        A.drawBits(ctx, bits);
      },
      pointer(x, y) {
        if (done || preview > 0) return;
        stars.forEach((s, i) => {
          if (!s.lit && A.dist(x, y, s.x, s.y) < 40) {
            if (tier === "mastery" && i !== order[next]) {
              missed += 1;
              global.AudioSys.miss();
              return;
            }
            s.lit = true;
            next += 1;
            global.AudioSys.sparkle();
            A.burst(bits, s.x, s.y, "#ffe08a", 8);
          }
        });
        if (stars.every((s) => s.lit)) {
          done = true;
          global.AudioSys.success();
        }
      },
      hint() {
        return tier === "mastery" ? "Watch the numbers, then click the stars in that order!" : "Click the drifting stars to bring back the dawn!";
      },
      misses() {
        return missed;
      },
      get done() {
        return done;
      },
      stars() {
        return starsFor(tier, missed, true);
      },
    };
  }

  function eidShare(opts) {
    const bits = [];
    const tier = tierOf(opts);
    const friends = [
      { x: 280, y: 470, got: 0, kind: "penguin", want: ["#ff8fab", "#ffd56a"] },
      { x: 640, y: 500, got: 0, kind: "fox", want: ["#c3b6ff", "#2ec4b6"] },
      { x: 1000, y: 470, got: 0, kind: "owl", want: ["#ff9f1c", "#e23d4a"] },
    ];
    const sweets = [];
    const colors = ["#ff8fab", "#ffd56a", "#c3b6ff", "#2ec4b6", "#ff9f1c", "#e23d4a"];
    for (let i = 0; i < 6; i++) {
      sweets.push({
        x: 340 + i * 110,
        y: 250,
        color: colors[i],
        taken: false,
      });
    }
    let selected = -1;
    let done = false;
    let missed = 0;
    return {
      update(dt) {
        A.stepBits(bits, dt);
      },
      draw(ctx, t) {
        A.drawSky(ctx, t, 0.15);
        ctx.fillStyle = "#2ec4b6";
        ctx.fillRect(0, 540, 1280, 180);
        const given = friends.reduce((n, f) => n + f.got, 0);
        const tip =
          tier === "cozy"
            ? "Click a sweet, then click a friend. Each friend wants 2!  "
            : "Give each friend the sweets they asked for!  ";
        panel(ctx, "Eid  ·  Sweet Table", tip + given + " / 6", tier);
        A.fillRound(ctx, 280, 210, 720, 90, 20, "rgba(255,246,228,0.18)");
        sweets.forEach((s, i) => {
          if (s.taken) return;
          if (selected === i) A.glow(ctx, s.x, s.y, 38, "#fff", 0.7);
          ctx.fillStyle = s.color;
          A.roundRect(ctx, s.x - 28, s.y - 20, 56, 40, 12);
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.35)";
          ctx.fillRect(s.x - 16, s.y - 8, 18, 6);
        });
        friends.forEach((f) => {
          A.drawHelper(ctx, f.kind, f.x, f.y, 1.3, t, f.got >= 2);
          ctx.fillStyle = "#fff6e4";
          ctx.font = "700 20px Trebuchet MS, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(f.got + " / 2", f.x, f.y + 58);
          for (let i = 0; i < 2; i++) {
            ctx.fillStyle = i < f.got ? "#ffd56a" : "rgba(255,255,255,0.35)";
            ctx.beginPath();
            ctx.arc(f.x - 12 + i * 24, f.y + 74, 8, 0, Math.PI * 2);
            ctx.fill();
          }
          if (tier !== "cozy") {
            f.want.forEach((c, i) => {
              ctx.fillStyle = f.got > i ? "rgba(255,255,255,0.25)" : c;
              ctx.beginPath();
              ctx.arc(f.x - 16 + i * 32, f.y - 78, 10, 0, Math.PI * 2);
              ctx.fill();
            });
          }
        });
        A.drawBits(ctx, bits);
      },
      pointer(x, y) {
        if (done) return;
        let hitSweet = -1;
        sweets.forEach((s, i) => {
          if (!s.taken && A.hit(x, y, s.x - 36, s.y - 26, 72, 52)) hitSweet = i;
        });
        if (hitSweet >= 0) {
          selected = hitSweet;
          global.AudioSys.click();
          return;
        }
        if (selected >= 0) {
          friends.forEach((f) => {
            if (f.got < 2 && A.dist(x, y, f.x, f.y) < 68) {
              const sweet = sweets[selected];
              if (tier !== "cozy" && sweet.color !== f.want[f.got]) {
                missed += 1;
                selected = -1;
                global.AudioSys.miss();
                return;
              }
              sweet.taken = true;
              f.got += 1;
              selected = -1;
              global.AudioSys.pop();
              A.burst(bits, f.x, f.y, "#ffd56a", 10);
            }
          });
        }
        if (friends.every((f) => f.got >= 2)) {
          done = true;
          global.AudioSys.success();
        }
      },
      hint() {
        return tier === "cozy" ? "Click a sweet, then click a friend to share!" : "Give each friend the two sweet colors they asked for!";
      },
      misses() {
        return missed;
      },
      get done() {
        return done;
      },
      stars() {
        return starsFor(tier, missed, true);
      },
    };
  }

  const makers = {
    christmas: christmasCatch,
    hanukkah: hanukkahLights,
    kwanzaa: kwanzaaHarvest,
    diwali: diwaliDiyas,
    lunar: lunarLanterns,
    posadas: posadasStars,
    solstice: solsticeStars,
    eid: eidShare,
  };

  global.MiniGames = {
    create(id, opts) {
      return makers[id](opts || { tier: "cozy" });
    },
  };
})(window);
