(function () {
  const root = document.documentElement;
  const gamePage = !!document.getElementById("game");
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.navigator.standalone === true;
  let autoFullTried = false;
  let rotateDismissed = false;

  if (gamePage) document.body.classList.add("game-page");
  else document.body.classList.add("hub-page");
  root.classList.add(gamePage ? "game-root" : "hub-page");

  function viewportBox() {
    const vv = window.visualViewport;
    return {
      width: Math.round(vv ? vv.width : window.innerWidth),
      height: Math.round(vv ? vv.height : window.innerHeight),
      top: Math.round(vv ? vv.offsetTop : 0),
      left: Math.round(vv ? vv.offsetLeft : 0),
    };
  }

  function isTouch() {
    return window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
  }

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function canFullscreen() {
    const el = document.documentElement;
    return !!(el.requestFullscreen || el.webkitRequestFullscreen);
  }

  function touchify(text) {
    if (!text || !root.classList.contains("is-touch")) return text;
    return String(text)
      .replace(/\bClick\b/g, "Tap")
      .replace(/\bclick\b/g, "tap")
      .replace(/Move the mouse/g, "Tap the screen")
      .replace(/the mouse/g, "your finger");
  }

  function applyViewport() {
    const box = viewportBox();
    root.style.setProperty("--app-width", box.width + "px");
    root.style.setProperty("--app-height", box.height + "px");
    root.style.setProperty("--app-top", box.top + "px");
    root.style.setProperty("--app-left", box.left + "px");
    const short = box.height < 500;
    const compact = short || box.width < 900;
    const portraitPhone = box.height > box.width && Math.min(box.width, box.height) < 700;
    root.classList.toggle("is-short", short);
    root.classList.toggle("is-very-short", box.height < 360);
    root.classList.toggle("is-compact", compact);
    root.classList.toggle("is-landscape", box.width > box.height);
    root.classList.toggle("is-touch", isTouch());
    root.classList.toggle("is-standalone", standalone || isFullscreen());
    root.classList.toggle("show-rotate", gamePage && portraitPhone && !rotateDismissed);
    compactHud();
    updateFullButton();
    refreshHint();
  }

  function refreshHint() {
    const hint = document.getElementById("hint");
    if (!hint) return;
    const current = hint.textContent;
    const shownTouch = hint.dataset.fullHint ? touchify(hint.dataset.fullHint) : null;
    if (!hint.dataset.fullHint || (current !== hint.dataset.fullHint && current !== shownTouch)) {
      hint.dataset.fullHint = current;
    }
    const next = root.classList.contains("is-touch") ? touchify(hint.dataset.fullHint) : hint.dataset.fullHint;
    if (hint.textContent !== next) hint.textContent = next;
  }

  function compactLabel(text) {
    const value = String(text || "").trim();
    if (/^Sound Off$/i.test(value)) return "Muted";
    if (/^Sound/i.test(value)) return "Sound";
    if (/^Voice Off$/i.test(value)) return "Quiet";
    if (/^Voice:/i.test(value)) return "Pick";
    if (/^Voice/i.test(value)) return "Voice";
    if (value === "Village" || value === "Camp") return "Home";
    if (value === "Holiday games") return "Hub";
    if (value === "Full screen" || value === "More room") return canFullscreen() ? "Full" : "Room";
    return value;
  }

  function rememberLabel(el) {
    if (!el.dataset.fullLabel || el.dataset.compacted !== "1") {
      if (el.dataset.compacted !== "1") el.dataset.fullLabel = el.textContent;
    }
  }

  function compactHud() {
    const nodes = document.querySelectorAll("#hud button, #hub-link, #btn-full");
    const compact = root.classList.contains("is-compact");
    nodes.forEach((el) => {
      rememberLabel(el);
      if (compact) {
        el.dataset.compacted = "1";
        const next = compactLabel(el.dataset.fullLabel || el.textContent);
        if (el.textContent !== next) el.textContent = next;
      } else if (el.dataset.fullLabel) {
        el.dataset.compacted = "0";
        if (el.textContent !== el.dataset.fullLabel) el.textContent = el.dataset.fullLabel;
      }
    });
  }

  function watchHud() {
    const hud = document.getElementById("hud");
    const link = document.getElementById("hub-link");
    const observer = new MutationObserver(() => {
      document.querySelectorAll("#hud button, #hub-link, #btn-full").forEach((el) => {
        if (el.dataset.compacted === "1") {
          const shown = compactLabel(el.textContent);
          if (el.textContent !== shown && el.textContent !== compactLabel(el.dataset.fullLabel)) {
            el.dataset.fullLabel = el.textContent;
            el.textContent = compactLabel(el.textContent);
          }
        } else {
          el.dataset.fullLabel = el.textContent;
        }
      });
    });
    if (hud) observer.observe(hud, { subtree: true, characterData: true, childList: true });
    if (link) observer.observe(link, { characterData: true, childList: true, subtree: true });
  }

  function watchHint() {
    const hint = document.getElementById("hint");
    if (!hint) return;
    refreshHint();
    new MutationObserver(refreshHint).observe(hint, { characterData: true, childList: true, subtree: true });
  }

  function patchVoice() {
    if (!window.VoiceSys || window.VoiceSys.__touchPatched) return;
    const original = window.VoiceSys.speak.bind(window.VoiceSys);
    window.VoiceSys.speak = function (text) {
      return original(touchify(text));
    };
    window.VoiceSys.__touchPatched = true;
  }

  function ensureGameChrome() {
    if (!gamePage) return;
    const hud = document.getElementById("hud");
    if (hud && !document.getElementById("btn-full")) {
      const btn = document.createElement("button");
      btn.id = "btn-full";
      btn.type = "button";
      btn.title = "Use the whole screen";
      btn.textContent = "Full screen";
      hud.appendChild(btn);
    }

    if (!document.getElementById("rotate-hint")) {
      const rotate = document.createElement("div");
      rotate.id = "rotate-hint";
      rotate.innerHTML =
        "<h2>Turn your phone sideways</h2><p>These games play best in landscape, with the long side across.</p><button type='button' id='rotate-play'>Play this way</button>";
      document.body.appendChild(rotate);
    }

    if (!document.getElementById("room-sheet")) {
      const sheet = document.createElement("div");
      sheet.id = "room-sheet";
      sheet.innerHTML =
        "<h2>Need more room?</h2><p id='room-copy'>Add this page to your Home Screen. It opens like an app, without the browser bars.</p><button type='button' id='room-close'>Got it</button>";
      document.body.appendChild(sheet);
    }
  }

  function updateFullButton() {
    const btn = document.getElementById("btn-full");
    if (!btn) return;
    if (standalone || isFullscreen()) {
      btn.hidden = true;
      return;
    }
    btn.hidden = false;
    const label = canFullscreen() ? "Full screen" : "More room";
    btn.dataset.fullLabel = label;
    btn.textContent = root.classList.contains("is-compact") ? compactLabel(label) : label;
    btn.title = canFullscreen() ? "Hide the browser bars" : "How to hide the browser bars";
  }

  function showRoomSheet() {
    const copy = document.getElementById("room-copy");
    const iPhone = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (copy) {
      copy.textContent = iPhone
        ? "Tap the Share button, then Add to Home Screen. Open the game from that icon to hide the browser bars."
        : "Open the browser menu and choose Install app or Add to Home screen. That hides the browser bars.";
    }
    root.classList.add("show-room");
  }

  function enterFullscreen() {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) {
      showRoomSheet();
      return Promise.resolve();
    }
    return Promise.resolve(req.call(el))
      .then(() => {
        if (screen.orientation && screen.orientation.lock) {
          return screen.orientation.lock("landscape").catch(function () {});
        }
      })
      .catch(function () {
        showRoomSheet();
      })
      .then(applyViewport);
  }

  function exitFullscreen() {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (exit && isFullscreen()) return Promise.resolve(exit.call(document)).then(applyViewport);
    return Promise.resolve();
  }

  function bindChrome() {
    const full = document.getElementById("btn-full");
    if (full) {
      full.addEventListener("click", function () {
        if (isFullscreen()) exitFullscreen();
        else enterFullscreen();
      });
    }
    const rotatePlay = document.getElementById("rotate-play");
    if (rotatePlay) {
      rotatePlay.addEventListener("click", function () {
        rotateDismissed = true;
        applyViewport();
      });
    }
    const roomClose = document.getElementById("room-close");
    if (roomClose) {
      roomClose.addEventListener("click", function () {
        root.classList.remove("show-room");
      });
    }

    const canvas = document.getElementById("game");
    if (canvas) {
      canvas.addEventListener(
        "pointerdown",
        function () {
          if (!root.classList.contains("is-compact") || autoFullTried || standalone || isFullscreen() || !canFullscreen()) return;
          autoFullTried = true;
          enterFullscreen();
        },
        { passive: true }
      );
    }
  }

  ensureGameChrome();
  applyViewport();
  watchHud();
  watchHint();
  patchVoice();
  bindChrome();
  applyViewport();

  window.addEventListener("resize", applyViewport);
  window.addEventListener("orientationchange", applyViewport);
  document.addEventListener("fullscreenchange", applyViewport);
  document.addEventListener("webkitfullscreenchange", applyViewport);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", applyViewport);
    window.visualViewport.addEventListener("scroll", applyViewport);
  }
  window.addEventListener("load", function () {
    patchVoice();
    applyViewport();
  });
})();
