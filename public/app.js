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
    btn.classList.add("opening");
    markOpened(day);
    const delay = alreadyOpen || reduceMotion ? 50 : 650;
    if (day === 25) burstConfetti();
    setTimeout(() => {
      btn.classList.remove("opening");
      refreshDoors();
      openModal(day);
    }, day === 25 && !reduceMotion ? 1200 : delay);
  }

  // ── Modal ─────────────────────────────────────────────────────────
  const modal = document.getElementById("modal");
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
    if (!modal.open) {
      modal.showModal();
      modal.querySelector(".close").focus();
    }
  }
  function closeModal() {
    video.pause();
    modal.close();
  }
  modal.addEventListener("close", () => {
    video.pause();
    if (musicWasOn) { musicWasOn = false; Music.start(); }
  });
  modal.querySelector(".close").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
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

  // ── Confetti (Christmas Day) ──────────────────────────────────────
  function burstConfetti() {
    if (reduceMotion) return;
    const c = document.getElementById("confetti");
    const ctx = c.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr;
    const colors = ["#f4c542", "#ffe78c", "#c8102e", "#1f7a3a", "#ffffff"];
    const ox = c.width / 2, oy = c.height * 0.45;
    const bits = Array.from({ length: 220 }, () => {
      const a = Math.random() * Math.PI * 2, sp = (Math.random() * 9 + 4) * dpr;
      return {
        x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 6 * dpr,
        w: (Math.random() * 8 + 4) * dpr, h: (Math.random() * 5 + 3) * dpr,
        rot: Math.random() * 6, vr: Math.random() * 0.3 - 0.15,
        color: colors[(Math.random() * colors.length) | 0], star: Math.random() < 0.25,
      };
    });
    const start = performance.now();
    (function frame(t) {
      const el = t - start;
      ctx.clearRect(0, 0, c.width, c.height);
      for (const b of bits) {
        b.vy += 0.22 * dpr; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.rot += b.vr;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - el / 4000);
        ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        ctx.fillStyle = b.color;
        if (b.star) { ctx.font = `${b.w * 2}px serif`; ctx.fillText("★", -b.w, b.w); }
        else ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        ctx.restore();
      }
      if (el < 4000) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, c.width, c.height);
    })(start);
  }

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
      start() {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        if (!master) { master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination); }
        ctx.resume();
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
