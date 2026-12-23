(() => {
  "use strict";

  const CFG = window.ADVENT_CONFIG;
  const YEAR = CFG.year;
  const TZ = CFG.timeZone;
  const STORAGE_KEY = `bartholomew-advent-${YEAR}-opened`;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Scrambled door order, like a real advent calendar. Day 25 is the big door.
  const ORDER = [7, 19, 2, 13, 22, 10, 4, 16, 1, 24, 25, 11, 21, 5, 14, 8, 23, 18, 3, 12, 20, 9, 15, 6, 17];
  const WRAPS = 6;
  const svg = (id, cls = "ico") => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;

  // ── Dates (always judged in Eastern time) ─────────────────────────
  const partsFmt = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23",
  });

  // Hidden preview override for testing: ?date=2026-12-03
  const override = (() => {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(new URLSearchParams(location.search).get("date") || "");
    return m ? { y: +m[1], m: +m[2], d: +m[3], h: 12, min: 0, s: 0 } : null;
  })();

  function nowEastern() {
    if (override) return override;
    const p = {};
    for (const { type, value } of partsFmt.formatToParts(new Date())) p[type] = +value;
    return { y: p.year, m: p.month, d: p.day, h: p.hour, min: p.minute, s: p.second };
  }
  const key = (y, m, d) => y * 10000 + m * 100 + d;
  const todayKey = () => { const t = nowEastern(); return key(t.y, t.m, t.d); };
  const isUnlocked = (day) => todayKey() >= key(YEAR, 12, day);

  /** Whole days from today (Eastern) until the given December day. */
  function daysUntil(day) {
    const t = nowEastern();
    const a = Date.UTC(t.y, t.m - 1, t.d);
    const b = Date.UTC(YEAR, 11, day);
    return Math.round((b - a) / 86400000);
  }
  function msUntilMidnight() {
    const t = nowEastern();
    return 86400000 - ((t.h * 60 + t.min) * 60 + t.s) * 1000 - new Date().getMilliseconds();
  }

  // ── Opened-door memory ────────────────────────────────────────────
  const opened = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"));
  const markOpened = (day) => {
    opened.add(day);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...opened])); } catch (_) {}
  };

  // ── Build the grid ────────────────────────────────────────────────
  const grid = document.getElementById("grid");
  const byDay = new Map(CFG.days.map((d) => [d.day, d]));
  const doors = new Map();

  ORDER.forEach((day, i) => {
    const big = day === 25;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "door" + (big ? " big" : "");
    btn.dataset.day = day;
    const sparkles = big
      ? [[14, 16, 0], [80, 12, .7], [86, 58, 1.3], [10, 64, 1.9], [48, 4, 2.4]]
          .map(([x, y, d]) => `<svg class="sparkle" style="left:${x}%;top:${y}%;--sz:${8 + (x % 5) * 2}%;--d:${d}s" aria-hidden="true"><use href="#i-star"/></svg>`).join("")
      : "";
    btn.innerHTML = `
      <span class="door-inside"></span>
      <span class="panel ${big ? "wrap-big" : "wrap-" + (i % WRAPS)}">
        <span class="ribbon-v"></span>
        <span class="ribbon-h"></span>
        <span class="sheen"></span>
        ${svg("i-bow", "bow")}
        <span class="num">${day}</span>
        ${big ? '<span class="big-label">Christmas Day!</span>' + sparkles : ""}
        <span class="today-flag">Today</span>
        <span class="frost"></span>
        <span class="lock">${svg("i-lock")}</span>
      </span>
      <span class="badge">${svg("i-star")}</span>`;
    btn.addEventListener("click", () => onDoorClick(day, btn));
    grid.appendChild(btn);
    doors.set(day, btn);
  });

  function fillInside(day, btn) {
    const inside = btn.querySelector(".door-inside");
    if (inside.dataset.filled) return;
    inside.dataset.filled = "1";
    const entry = byDay.get(day);
    if (entry && entry.video) {
      const img = new Image();
      img.alt = "";
      img.loading = "lazy";
      img.src = `posters/${entry.video}.jpg`;
      img.onerror = () => img.remove();
      inside.appendChild(img);
    }
    const play = document.createElement("span");
    play.className = "play";
    if (entry && entry.video) play.innerHTML = svg("i-play");
    else play.textContent = "🎬";
    inside.appendChild(play);
  }

  function refreshDoors() {
    const tk = todayKey();
    for (const [day, btn] of doors) {
      const unlocked = isUnlocked(day);
      const entry = byDay.get(day);
      btn.classList.toggle("locked", !unlocked);
      btn.classList.toggle("unlocked", unlocked && !opened.has(day));
      btn.classList.toggle("watched", unlocked && opened.has(day));
      btn.classList.toggle("today", tk === key(YEAR, 12, day));
      btn.querySelector(".lock").hidden = unlocked;
      if (unlocked) fillInside(day, btn);
      const label = unlocked
        ? `Day ${day}: ${entry ? entry.title : ""}${opened.has(day) ? " (opened)" : ""}`
        : `Day ${day}, locked`;
      btn.setAttribute("aria-label", label);
      btn.title = unlocked && entry ? entry.title : "";
    }
    const available = Math.min(25, CFG.days.filter((d) => isUnlocked(d.day)).length);
    const seen = [...opened].filter((d) => isUnlocked(d)).length;
    document.getElementById("progress-text").textContent = `${seen} of ${available} opened`;
    document.getElementById("progress-bar").style.width = `${available ? (seen / available) * 100 : 0}%`;
  }

  // ── Countdown ─────────────────────────────────────────────────────
  const countdownEl = document.getElementById("countdown");
  function nextLockedDay() {
    for (let d = 1; d <= 25; d++) if (!isUnlocked(d)) return d;
    return null;
  }
  function fmt(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return `${h}h ${String(m).padStart(2, "0")}m ${String(sec).padStart(2, "0")}s`;
  }
  let lastKey = todayKey();
  function tick() {
    const tk = todayKey();
    if (tk !== lastKey) { lastKey = tk; refreshDoors(); }
    const bigLabel = doors.get(25).querySelector(".big-label");
    const d25 = daysUntil(25);
    bigLabel.textContent = isUnlocked(25) ? "Merry Christmas!" : d25 === 1 ? "Christmas Eve!" : `Christmas in ${d25} days!`;
    const next = nextLockedDay();
    if (next === null) {
      countdownEl.textContent = `🎄 Merry Christmas, ${CFG.recipient}! Every door is open 🎄`;
      return;
    }
    const days = daysUntil(next);
    if (override) {
      countdownEl.textContent = `Preview mode: pretending it's Dec ${override.d}`;
    } else if (days === 1) {
      countdownEl.textContent = `🎁 Door ${next} opens in ${fmt(msUntilMidnight())}`;
    } else {
      countdownEl.textContent = `🎁 Door ${next} opens in ${days} days`;
    }
  }

  // ── Toast ─────────────────────────────────────────────────────────
  const toast = document.getElementById("toast");
  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
  }
  const NOT_YET = [
    "Not yet! Bartholomew is still wrapping this one",
    "No peeking! Bartholomew is guarding this door",
    "Patience! Bartholomew hasn't finished tying the bow",
    "Not so fast! This present is still under the tree",
  ];

  // ── Door click ────────────────────────────────────────────────────
  function onDoorClick(day, btn) {
    if (!isUnlocked(day)) {
      btn.classList.remove("wiggle");
      void btn.offsetWidth; // restart animation
      btn.classList.add("wiggle");
      const n = daysUntil(day);
      const when = n === 1 ? "Opens tomorrow" : `Opens in ${n} days`;
      showToast(`${NOT_YET[day % NOT_YET.length]}. ${when} 🎁`);
      return;
    }
    const alreadyOpen = opened.has(day);
    if (day === 25) { markOpened(25); grandFinale(btn, !alreadyOpen); return; }
    btn.classList.add("opening");
    markOpened(day);
    const delay = alreadyOpen || reduceMotion ? 50 : 650;
    setTimeout(() => {
      btn.classList.remove("opening");
      refreshDoors();
      openModal(day);
    }, delay);
  }

  // ── Day 25: the grand finale ──────────────────────────────────────
  const finaleEl = document.getElementById("finale");
  document.getElementById("finale-title").textContent = `Merry Christmas, ${CFG.recipient}!`;
  let finaleTimers = [], finaleRunning = false;

  function grandFinale(btn, full) {
    const r = btn.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (reduceMotion) { refreshDoors(); openModal(25); return; }
    if (!full) {
      btn.classList.add("opening");
      Music.chime();
      fxPage.burst(cx, cy, 140);
      setTimeout(() => { btn.classList.remove("opening"); refreshDoors(); openModal(25); }, 900);
      return;
    }
    finaleRunning = true;
    btn.classList.add("rumble");
    const at = (ms, fn) => finaleTimers.push(setTimeout(fn, ms));
    at(650, () => {
      btn.classList.remove("rumble");
      btn.classList.add("opening");
      finaleEl.hidden = false;
      requestAnimationFrame(() => finaleEl.classList.add("show"));
      Music.chime();
      fxPage.burst(cx, cy, Math.round(220 * Math.min(1, Math.max(.45, innerWidth / 1000))));
      fxPage.show(9, 2800);
    });
    at(950, () => finaleEl.classList.add("banner-in"));
    at(2200, () => fxPage.burst(innerWidth / 2, innerHeight * 0.42, 120));
    at(4000, () => endFinale(btn));
  }
  function endFinale(btn) {
    if (!finaleRunning) return;
    finaleRunning = false;
    finaleTimers.forEach(clearTimeout);
    finaleTimers = [];
    finaleEl.classList.remove("show", "banner-in");
    setTimeout(() => { finaleEl.hidden = true; }, 500);
    btn.classList.remove("rumble", "opening");
    refreshDoors();
    openModal(25);
  }
  finaleEl.addEventListener("click", () => endFinale(doors.get(25)));

  // ── Modal ─────────────────────────────────────────────────────────
  const modal = document.getElementById("modal");
  const fxCanvas = document.getElementById("confetti-modal");
  const video = document.getElementById("video");
  const filming = document.getElementById("filming");
  let musicWasOn = false;

  const prevBtn = document.getElementById("prev");
  const nextBtn = document.getElementById("next");
  let currentDay = null;

  function setNav(btn, day) {
    const ok = day >= 1 && day <= 25 && isUnlocked(day);
    btn.hidden = !(day >= 1 && day <= 25);
    btn.disabled = !ok;
    btn.querySelector("span").textContent = `Day ${day}`;
    btn.setAttribute("aria-label", ok ? `Go to day ${day}` : `Day ${day} is still locked`);
  }
  function goTo(day) {
    if (day < 1 || day > 25 || !isUnlocked(day)) return;
    video.pause();
    markOpened(day);
    refreshDoors();
    if (day === 25) Music.chime();
    openModal(day);
  }
  prevBtn.addEventListener("click", () => goTo(currentDay - 1));
  nextBtn.addEventListener("click", () => goTo(currentDay + 1));
  modal.addEventListener("keydown", (e) => {
    if (e.target === video) return;
    if (e.key === "ArrowLeft") goTo(currentDay - 1);
    if (e.key === "ArrowRight") goTo(currentDay + 1);
  });

  function openModal(day) {
    currentDay = day;
    setNav(prevBtn, day - 1);
    setNav(nextBtn, day + 1);
    const entry = byDay.get(day) || { title: `Day ${day}`, description: "", video: null };
    document.getElementById("modal-day").textContent = `December ${day}`;
    document.getElementById("modal-title").textContent = entry.title;
    document.getElementById("modal-desc").textContent = entry.description || "";
    if (entry.video) {
      filming.hidden = true;
      video.hidden = false;
      video.poster = `posters/${entry.video}.jpg`;
      video.src = `videos/${entry.video}.mp4`;
    } else {
      video.removeAttribute("src");
      video.removeAttribute("poster");
      video.load();
      video.hidden = true;
      filming.hidden = false;
    }
    const finale = day === 25;
    modal.classList.toggle("is-finale", finale);
    fxModal.clear();
    fxCanvas.classList.remove("front");
    if (!modal.open) {
      modal.showModal();
      modal.querySelector(".close").focus();
    }
    if (finale && !reduceMotion) fxModal.rain(4500);
  }
  function closeModal() {
    video.pause();
    modal.close();
  }
  modal.addEventListener("close", () => {
    video.pause();
    fxModal.clear();
    if (musicWasOn) { musicWasOn = false; Music.start(); }
  });
  modal.querySelector(".close").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  // When the Christmas video finishes: one more round of fireworks.
  video.addEventListener("ended", () => {
    if (currentDay !== 25 || reduceMotion) return;
    fxCanvas.classList.add("front");
    Music.chime();
    fxModal.show(10, 3200);
    setTimeout(() => fxModal.burst(innerWidth / 2, innerHeight * 0.35, 200), 400);
    setTimeout(() => fxModal.rain(3500), 900);
  });
  video.addEventListener("play", () => {
    if (Music.on) { musicWasOn = true; Music.stop(); }
  });

  // ── Snow ──────────────────────────────────────────────────────────
  function startSnow() {
    if (reduceMotion) return;
    const c = document.getElementById("snow");
    const ctx = c.getContext("2d");
    let w, h, flakes;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    function resize() {
      w = c.width = innerWidth * dpr;
      h = c.height = innerHeight * dpr;
      const count = Math.round(Math.min(160, (innerWidth * innerHeight) / 9000));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: (Math.random() * 2.4 + 0.8) * dpr,
        vy: (Math.random() * 0.6 + 0.35) * dpr,
        sway: Math.random() * Math.PI * 2,
        o: Math.random() * 0.5 + 0.45,
      }));
    }
    resize();
    addEventListener("resize", resize);
    (function frame() {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy * (f.r / dpr / 2);
        f.sway += 0.01;
        f.x += Math.sin(f.sway) * 0.4 * dpr;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
        ctx.globalAlpha = f.o;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
      }
      requestAnimationFrame(frame);
    })();
  }

  // ── Fireworks + confetti engine (Christmas Day) ───────────────────
  function makeFx(canvas) {
    const ctx = canvas.getContext("2d");
    let parts = [], rockets = [], rainUntil = 0, running = false, dpr = 1;
    const PALETTES = [
      ["#ffd65c", "#fff0b8", "#f2c14e"], ["#ff4d5e", "#ffb3bd", "#ff8a95"],
      ["#4fe08f", "#b9f5d0", "#2fbf71"], ["#ffffff", "#dfe9ff", "#fff6d6"], ["#7cc8ff", "#d4ecff", "#ffd65c"],
    ];
    const CONFETTI = ["#f2c14e", "#ffe27e", "#c21f35", "#2f7a4f", "#ffffff", "#ff92dc"];
    const rnd = (a, b) => a + Math.random() * (b - a);
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
    function start() { size(); if (!running) { running = true; requestAnimationFrame(frame); } }
    function explode(x, y) {
      const pal = PALETTES[(Math.random() * PALETTES.length) | 0];
      const n = 80;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + rnd(-.05, .05), sp = rnd(1.5, 5.5) * dpr;
        parts.push({ kind: "spark", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: .045 * dpr, drag: .985,
          life: 1, decay: rnd(.009, .016), r: rnd(1.4, 2.6) * dpr, color: pal[k % pal.length] });
      }
      parts.push({ kind: "flash", x, y, life: 1, decay: .08, r: 60 * dpr, color: pal[0] });
    }
    function frame() {
      const w = canvas.width, h = canvas.height;
      // fade the previous frame a little: gives sparks glowing trails
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,.28)";
      ctx.fillRect(0, 0, w, h);
      if (performance.now() < rainUntil) {
        for (let k = 0; k < 3; k++) parts.push(confettiPiece(rnd(0, w), -10 * dpr, rnd(-1, 1) * dpr, rnd(1, 3) * dpr, .03));
      }
      rockets = rockets.filter((r) => {
        r.t++;
        r.x += r.vx; r.y += r.vy;
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = "#fff3c4";
        ctx.beginPath(); ctx.arc(r.x, r.y, 2.2 * dpr, 0, Math.PI * 2); ctx.fill();
        parts.push({ kind: "spark", x: r.x, y: r.y, vx: rnd(-.3, .3) * dpr, vy: rnd(.5, 1.2) * dpr, g: 0, drag: .96,
          life: .7, decay: .05, r: 1.3 * dpr, color: "#ffd65c" });
        if (r.t >= r.steps) { explode(r.x, r.y); return false; }
        return true;
      });
      parts = parts.filter((p) => {
        p.life -= p.decay;
        if (p.life <= 0 || p.y > h + 40) return false;
        if (p.kind === "flash") {
          ctx.globalCompositeOperation = "lighter";
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, `rgba(255,248,220,${(p.life * .55).toFixed(3)})`); g.addColorStop(1, "rgba(255,248,220,0)");
          ctx.fillStyle = g; ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
          return true;
        }
        p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx; p.y += p.vy;
        if (p.kind === "spark") {
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        } else {
          p.rot += p.vr;
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = Math.min(1, p.life * 2);
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
          if (p.star) { ctx.font = `${p.w * 2.2}px serif`; ctx.fillText("★", -p.w, p.w); }
          else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)) + 1);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
        return true;
      });
      if (parts.length || rockets.length || performance.now() < rainUntil) requestAnimationFrame(frame);
      else { running = false; ctx.clearRect(0, 0, w, h); }
    }
    function confettiPiece(x, y, vx, vy, g) {
      return { kind: "confetti", x, y, vx, vy, g: g * dpr * 4, drag: .99, life: 1, decay: rnd(.003, .006),
        w: rnd(5, 10) * dpr, h: rnd(4, 7) * dpr, rot: rnd(0, 6), vr: rnd(-.15, .15),
        color: CONFETTI[(Math.random() * CONFETTI.length) | 0], star: Math.random() < .22 };
    }
    return {
      /** Rocket from the bottom that bursts at (x, y), in CSS pixels. */
      firework(x, y) {
        start();
        const sx = (x + rnd(-80, 80)) * dpr, sy = canvas.height, steps = Math.round(rnd(38, 52));
        rockets.push({ x: sx, y: sy, vx: (x * dpr - sx) / steps, vy: (y * dpr - sy) / steps, t: 0, steps });
      },
      /** Confetti and stars exploding out of a point, in CSS pixels. */
      burst(x, y, n = 180) {
        start();
        for (let k = 0; k < n; k++) {
          const a = rnd(0, Math.PI * 2), sp = rnd(3, 12) * dpr;
          parts.push(confettiPiece(x * dpr, y * dpr, Math.cos(a) * sp, Math.sin(a) * sp - 5 * dpr, .05));
        }
      },
      /** Gentle confetti falling from the top for `ms` milliseconds. */
      rain(ms) { start(); rainUntil = performance.now() + ms; },
      /** A volley of fireworks over `ms` milliseconds. */
      show(count, ms) {
        for (let k = 0; k < count; k++) {
          setTimeout(() => this.firework(rnd(.12, .88) * innerWidth, rnd(.12, .42) * innerHeight), (k / count) * ms + rnd(0, 150));
        }
      },
      clear() { parts = []; rockets = []; rainUntil = 0; },
    };
  }
  const fxPage = makeFx(document.getElementById("confetti"));
  const fxModal = makeFx(document.getElementById("confetti-modal"));

  // ── Music: soft Jingle Bells (public domain) on Web Audio bells ──
  const Music = (() => {
    // [semitones from C5, beats]; null = rest
    const C = 0, D = 2, E = 4, F = 5, G = 7;
    const tune = [
      [E,1],[E,1],[E,2], [E,1],[E,1],[E,2], [E,1],[G,1],[C,1.5],[D,.5], [E,4],
      [F,1],[F,1],[F,1.5],[F,.5], [F,1],[E,1],[E,1],[E,.5],[E,.5], [E,1],[D,1],[D,1],[E,1], [D,2],[G,2],
      [E,1],[E,1],[E,2], [E,1],[E,1],[E,2], [E,1],[G,1],[C,1.5],[D,.5], [E,4],
      [F,1],[F,1],[F,1.5],[F,.5], [F,1],[E,1],[E,1],[E,.5],[E,.5], [G,1],[G,1],[F,1],[D,1], [C,4],
      [null,2],
    ];
    const bass = { [C]: -12, [E]: -12, [F]: -7, [G]: -5, [D]: -5 };
    const BEAT = 0.3;
    let ctx, master, timer, on = false, nextTime = 0, idx = 0;
    function ensure() {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (!master) { master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination); }
      ctx.resume();
    }

    function bell(semi, t, dur, vol) {
      const f = 523.25 * Math.pow(2, semi / 12);
      [[1, 1], [2.01, 0.35], [3.98, 0.12]].forEach(([mult, g]) => {
        const o = ctx.createOscillator();
        const gn = ctx.createGain();
        o.type = "sine";
        o.frequency.value = f * mult;
        gn.gain.setValueAtTime(0.0001, t);
        gn.gain.exponentialRampToValueAtTime(vol * g, t + 0.01);
        gn.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.5, dur * 1.6));
        o.connect(gn).connect(master);
        o.start(t);
        o.stop(t + Math.max(0.6, dur * 1.7));
      });
    }
    function schedule() {
      while (nextTime < ctx.currentTime + 0.4) {
        const [semi, beats] = tune[idx];
        if (semi !== null) {
          bell(semi, nextTime, beats * BEAT, 0.22);
          if (beats >= 2 && bass[semi] !== undefined) bell(bass[semi], nextTime, beats * BEAT, 0.1);
        }
        nextTime += beats * BEAT;
        idx = (idx + 1) % tune.length;
      }
    }
    return {
      get on() { return on; },
      /** A bright bell "ta-da": rising C–E–G–C, then a shimmering chord. */
      chime() {
        try {
          ensure();
          const t = ctx.currentTime + 0.05;
          [12, 16, 19, 24].forEach((semi, k) => bell(semi, t + k * 0.11, 0.5, 0.26));
          [24, 28, 31, 36].forEach((semi) => bell(semi, t + 0.5, 1.4, 0.12));
          bell(0, t + 0.5, 1.6, 0.14);
        } catch (_) { /* sound is a bonus */ }
      },
      start() {
        ensure();
        on = true;
        nextTime = ctx.currentTime + 0.1;
        clearInterval(timer);
        timer = setInterval(schedule, 100);
        schedule();
        updateBtn();
      },
      stop() {
        on = false;
        clearInterval(timer);
        if (ctx) ctx.suspend();
        updateBtn();
      },
    };
  })();
  const musicBtn = document.getElementById("music");
  function updateBtn() {
    musicBtn.setAttribute("aria-pressed", String(Music.on));
    musicBtn.setAttribute("aria-label", Music.on ? "Stop Christmas music" : "Play Christmas music");

  }
  musicBtn.addEventListener("click", () => {
    musicWasOn = false;
    Music.on ? Music.stop() : Music.start();
  });

  // ── String of lights (SVG wire that sags between hooks) ──────────
  const lightsSvg = document.querySelector(".lights");
  const BULB_COLORS = ["#ff4d5e", "#ffd447", "#4fe08f", "#5cbcff", "#ff92dc"];
  function drawLights() {
    const w = document.documentElement.clientWidth;
    const span = w < 600 ? 80 : 110;
    const hooks = Math.max(3, Math.round(w / span));
    const step = w / hooks;
    const sag = 26, top = 4;
    let d = `M0 ${top}`;
    for (let k = 0; k < hooks; k++) d += ` Q${(k + .5) * step} ${top + sag * 2} ${(k + 1) * step} ${top}`;
    let bulbs = "";
    let n = 0;
    for (let k = 0; k < hooks; k++) {
      for (const t of [0.25, 0.5, 0.75]) {
        // point on the quadratic curve
        const x0 = k * step, x1 = (k + .5) * step, x2 = (k + 1) * step;
        const y0 = top, y1 = top + sag * 2, y2 = top;
        const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * x1 + t ** 2 * x2;
        const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * y1 + t ** 2 * y2;
        const c = BULB_COLORS[n % BULB_COLORS.length];
        const rot = (t - 0.5) * -40;
        bulbs += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot})">
          <rect class="cap" x="-3.5" y="-1" width="7" height="7" rx="1.5"/>
          <ellipse class="bulb" style="--d:${(n % 4) * 0.6}s" cx="0" cy="14" rx="6" ry="9" fill="${c}" filter="url(#bulb-glow)"/>
          <ellipse cx="-2" cy="11" rx="1.6" ry="3" fill="#fff" opacity=".55"/>
        </g>`;
        n++;
      }
    }
    lightsSvg.setAttribute("viewBox", `0 0 ${w} 64`);
    lightsSvg.innerHTML = `<defs><filter id="bulb-glow" x="-200%" y="-200%" width="500%" height="500%">
        <feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter></defs><path class="wire" d="${d}"/>${bulbs}`;
  }
  drawLights();
  let lightsW = innerWidth;
  addEventListener("resize", () => { if (Math.abs(innerWidth - lightsW) > 40) { lightsW = innerWidth; drawLights(); } });

  // ── Stars ─────────────────────────────────────────────────────────
  const starsEl = document.querySelector(".stars");
  for (let k = 0; k < 70; k++) {
    const s = document.createElement("span");
    s.style.left = `${Math.random() * 100}%`;
    s.style.top = `${Math.random() * 85}%`;
    s.style.setProperty("--s", `${(Math.random() * 2 + 1).toFixed(1)}px`);
    s.style.setProperty("--d", `${(Math.random() * 3).toFixed(2)}s`);
    starsEl.appendChild(s);
  }

  // ── Wreath around Bartholomew ─────────────────────────────────────
  (function drawWreath() {
    const greens = ["#1f5c3b", "#2b7a4c", "#3a9160", "#17492e"];
    let out = "";
    const N = 46;
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI * 2;
      for (const [r, off] of [[84, 0], [74, .5], [92, .25]]) {
        const aa = a + (off * Math.PI * 2) / N;
        const x = 100 + Math.cos(aa) * r, y = 100 + Math.sin(aa) * r;
        const deg = (aa * 180) / Math.PI + 90 + (k % 2 ? 25 : -25);
        out += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="12" fill="${greens[(k + r) % 4]}" transform="rotate(${deg.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      }
    }
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2 + 0.2;
      const r = k % 2 ? 80 : 90;
      const x = 100 + Math.cos(a) * r, y = 100 + Math.sin(a) * r;
      out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#d42a3f"/><circle cx="${(x - 1.5).toFixed(1)}" cy="${(y - 1.5).toFixed(1)}" r="1.5" fill="#fff" opacity=".7"/>`;
    }
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + 0.55;
      const x = 100 + Math.cos(a) * 86, y = 100 + Math.sin(a) * 86;
      out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="#f2c14e"/>`;
    }
    document.querySelector(".wreath").innerHTML = out;
  })();

  // ── Words ─────────────────────────────────────────────────────────
  document.getElementById("subtitle").textContent =
    `A new Bartholomew adventure behind every door, December 1–25, just for ${CFG.recipient}\u00a0💝`;

  refreshDoors();
  tick();
  setInterval(tick, 1000);
  startSnow();
})();
