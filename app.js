(() => {
  "use strict";
  const CFG = window.LEGEND_CONFIG;
  const root = document.getElementById("app");
  const SVG_NS = "http://www.w3.org/2000/svg";
  const BASE = new URL(".", document.currentScript ? document.currentScript.src : location.href).href;
  const pageUrl = (page) => new URL(page + "/", BASE).href;
  const Mail = window.LegendMail || { enabled: false, send: async () => false };
  const PAGE = document.body.dataset.puzzle || "";

  function h(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "html") node.innerHTML = v;
      else if (k === "style" && typeof v === "object") { for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith("--")) node.style.setProperty(sk, sv); else node.style[sk] = sv; } }
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? "" : v);
    }
    append(node, children);
    return node;
  }
  function s(tag, attrs, ...children) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v);
    }
    append(node, children);
    return node;
  }
  function append(node, children) {
    for (const c of children.flat(Infinity)) {
      if (c === null || c === undefined || c === false) continue;
      node.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
    }
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const normalize = (v) => (v || "").toString().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");

  function defaultState() {
    const temples = {};
    for (const t of CFG.temples) {
      temples[t.id] = { puzzle: false, puzzleHint: false, cipherSolved: false, arrived: false, attempts: {}, hints: {}, answered: {}, done: false };
    }
    return {
      schemaVersion: CFG.schemaVersion,
      introDone: false,
      heroName: "",
      horseName: "",
      rupees: 0,
      spent: 0,
      musicVolume: 0.7,
      temples,
      forestDone: false,
      side: { quests: {}, oracle: {} },
      mail: {},
      geoEnabled: false,
      purchases: [],
      log: [],
      mapReveal: null,
      finalDone: false
    };
  }
  function deepMerge(base, saved) {
    if (Array.isArray(base)) return Array.isArray(saved) ? saved : base;
    if (base && typeof base === "object") {
      const out = { ...base };
      if (saved && typeof saved === "object" && !Array.isArray(saved)) {
        for (const k of Object.keys(saved)) out[k] = k in base ? deepMerge(base[k], saved[k]) : saved[k];
      }
      return out;
    }
    return saved === undefined ? base : saved;
  }
  function load() {
    try {
      const raw = localStorage.getItem(CFG.storageKey);
      return raw ? deepMerge(defaultState(), JSON.parse(raw)) : defaultState();
    } catch (e) {
      return defaultState();
    }
  }
  let state = load();
  function save() {
    try {
      state.schemaVersion = CFG.schemaVersion;
      localStorage.setItem(CFG.storageKey, JSON.stringify(state));
    } catch (e) {}
  }
  const photoKey = (id) => `${CFG.storageKey}:photo:${id}`;
  function savePhoto(id, data) {
    try { localStorage.setItem(photoKey(id), data); return true; } catch (e) { return false; }
  }
  function getPhoto(id) {
    try { return localStorage.getItem(photoKey(id)); } catch (e) { return null; }
  }
  function resetAll() {
    try {
      Object.keys(localStorage).filter((k) => k.startsWith(CFG.storageKey)).forEach((k) => localStorage.removeItem(k));
    } catch (e) {}
    location.reload();
  }
  function addLog(text) {
    state.log.unshift({ t: Date.now(), text });
    state.log = state.log.slice(0, 100);
    save();
  }
  const balance = () => state.rupees - state.spent;
  const heroName = () => state.heroName || CFG.heroName;
  const horseName = () => state.horseName || CFG.horseName;
  const titleText = () => `La Leyenda de ${heroName()}`;
  const tx = (str) => String(str || "").replace(/\{hero\}/g, heroName()).replace(/\{horse\}/g, horseName());

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }
  function enterFullscreen() {
    const el = document.documentElement;
    const fn = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!fn) return false;
    try {
      const r = fn.call(el, { navigationUI: "hide" });
      if (r && r.catch) r.catch(() => {});
      return true;
    } catch (e) {
      return false;
    }
  }
  function toggleFullscreen() {
    if (isFullscreen()) {
      const fn = document.exitFullscreen || document.webkitExitFullscreen;
      if (fn) fn.call(document);
      return;
    }
    if (!enterFullscreen()) toast("En iPhone: toca Compartir y luego \"Agregar a inicio\" para abrirla en pantalla completa.");
  }
  function addRupees(n, reason) {
    if (n <= 0) return;
    state.rupees += n;
    addLog(`+${n} rupias · ${reason}`);
    save();
    updateHud();
    rupeeBurst(n);
  }

  const Sound = {
    ctx: null, musicBus: null, sfxBus: null, tracks: {}, current: null, primed: false,
    unlock() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.ctx) {
        if (navigator.audioSession) try { navigator.audioSession.type = "playback"; } catch (e) {}
        this.ctx = new AC();
        const wake = () => { if (this.ctx.state !== "running" && !document.hidden) this.ctx.resume().catch(() => {}); };
        document.addEventListener("visibilitychange", wake);
        document.addEventListener("pointerdown", wake, true);
        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = state.musicVolume;
        this.musicBus.connect(this.ctx.destination);
        this.sfxBus = this.ctx.createGain();
        this.sfxBus.gain.value = 0.7;
        this.sfxBus.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
      if (!this.primed) {
        this.primed = true;
        for (const name of Object.keys(CFG.audio)) {
          if (name === "forest") continue;
          const t = this.getTrack(name);
          if (!t || t.broken) continue;
          const p = t.el.play();
          if (p && p.then) p.then(() => { if (this.current !== t) t.el.pause(); }).catch(() => {});
        }
      }
    },
    setVolume(v) {
      state.musicVolume = v;
      save();
      if (this.musicBus) this.musicBus.gain.value = v;
    },
    getTrack(name) {
      if (this.tracks[name]) return this.tracks[name];
      const def = CFG.audio[name];
      if (!def || !this.ctx) return null;
      const el = new Audio();
      el.src = new URL(def.src, BASE).href;
      el.preload = "auto";
      el.setAttribute("playsinline", "");
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      try {
        this.ctx.createMediaElementSource(el).connect(gain);
        gain.connect(this.musicBus);
      } catch (e) {
        return null;
      }
      const t = { name, def, el, gain, broken: false };
      el.addEventListener("error", () => { t.broken = true; });
      el.addEventListener("timeupdate", () => {
        if (def.end && el.currentTime >= def.end) {
          if (def.loop !== false) el.currentTime = def.start || 0;
          else el.pause();
        }
      });
      el.addEventListener("ended", () => {
        if (def.loop !== false) {
          el.currentTime = def.start || 0;
          el.play().catch(() => {});
        }
      });
      this.tracks[name] = t;
      return t;
    },
    play(name, fade = 1.6) {
      if (!this.ctx) return;
      if (this.current && this.current.name === name) return;
      const now = this.ctx.currentTime;
      const prev = this.current;
      if (prev) {
        prev.gain.gain.cancelScheduledValues(now);
        prev.gain.gain.setValueAtTime(prev.gain.gain.value, now);
        prev.gain.gain.linearRampToValueAtTime(0, now + fade);
        setTimeout(() => { if (this.current !== prev) prev.el.pause(); }, fade * 1000 + 150);
      }
      const t = name ? this.getTrack(name) : null;
      this.current = t;
      if (!t || t.broken) return;
      try { t.el.currentTime = t.def.start || 0; } catch (e) {}
      t.el.play().catch(() => {});
      t.gain.gain.cancelScheduledValues(now);
      t.gain.gain.setValueAtTime(0, now);
      t.gain.gain.linearRampToValueAtTime(t.def.volume ?? 1, now + fade);
    },
    time(name) {
      const t = this.current;
      if (!t || t.name !== name || t.broken || t.el.paused || t.el.readyState < 2) return null;
      return t.el.currentTime - (t.def.start || 0);
    },
    tone(freq, dur, opts = {}) {
      if (!this.ctx) return;
      const { type = "sine", when = 0, gain = 0.2, attack = 0.01, vibrato = 0 } = opts;
      const t0 = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (vibrato) {
        const lfo = this.ctx.createOscillator();
        const lg = this.ctx.createGain();
        lfo.frequency.value = 5.5;
        lg.gain.value = vibrato;
        lfo.connect(lg);
        lg.connect(osc.frequency);
        lfo.start(t0);
        lfo.stop(t0 + dur + 0.1);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gain, t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    },
    note(key) {
      const n = CFG.notes[key];
      if (!n) return;
      this.tone(n.freq, 0.6, { type: "sine", gain: 0.3, attack: 0.03, vibrato: 3 });
      this.tone(n.freq * 2, 0.45, { type: "triangle", gain: 0.05, attack: 0.03 });
    },
    synth(kind) {
      if (!this.ctx) return;
      switch (kind) {
        case "tap":
          this.tone(880, 0.07, { type: "triangle", gain: 0.06 });
          break;
        case "secret":
          [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => this.tone(f, 0.55, { type: "triangle", gain: 0.14, when: i * 0.1 }));
          this.tone(2349.3, 1.2, { type: "sine", gain: 0.05, when: 0.42 });
          break;
        case "item":
          [523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, 0.3, { type: "square", gain: 0.06, when: i * 0.15 }));
          this.tone(1046.5, 1.4, { type: "square", gain: 0.07, when: 0.45 });
          this.tone(1046.5, 1.4, { type: "sine", gain: 0.15, when: 0.45 });
          break;
        case "rupee":
          this.tone(1318.5, 0.12, { type: "triangle", gain: 0.12 });
          this.tone(1760, 0.3, { type: "triangle", gain: 0.12, when: 0.08 });
          break;
        case "error":
          this.tone(146.8, 0.3, { type: "sawtooth", gain: 0.08 });
          this.tone(110, 0.35, { type: "sawtooth", gain: 0.07, when: 0.08 });
          break;
        case "whoosh":
          [196, 261.6, 329.6, 392].forEach((f, i) => this.tone(f, 0.9, { type: "sine", gain: 0.08, when: i * 0.05 }));
          break;
      }
    }
  };

  const Geo = {
    watchId: null, pos: null, error: null, listeners: new Set(),
    start() {
      if (!navigator.geolocation) { this.error = "unsupported"; this.emit(); return; }
      if (this.watchId !== null) return;
      this.error = null;
      if (!state.geoEnabled) { state.geoEnabled = true; save(); }
      this.watchId = navigator.geolocation.watchPosition(
        (p) => { this.pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy || 0, at: Date.now() }; this.error = null; this.emit(); },
        (e) => {
          this.error = e.code === 1 ? "denied" : e.code === 3 ? "timeout" : "unavailable";
          if (e.code === 1) this.stop();
          this.emit();
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 }
      );
    },
    stop() {
      if (this.watchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    },
    restart() {
      if (this.watchId === null) return;
      this.stop();
      this.start();
    },
    async autoStart() {
      if (!navigator.geolocation || this.watchId !== null) return;
      let granted = false;
      try { granted = (await navigator.permissions.query({ name: "geolocation" })).state === "granted"; } catch (e) {}
      if (granted || state.geoEnabled) this.start();
    },
    emit() { this.listeners.forEach((f) => f()); }
  };
  const nearDistance = (pos, coords) => Math.max(0, distance(pos, coords) - Math.min(pos.acc || 0, 60));
  function checkArrival() {
    const st = currentStage();
    if (st.kind !== "travel" || !st.t.coords || !Geo.pos || !document.getElementById("view")) return;
    if (nearDistance(Geo.pos, st.t.coords) <= CFG.arrivalRadiusMeters) arrive(st);
  }
  function distance(a, b) {
    const R = 6371000, rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }

  function overlay(cls) {
    const o = h("div", { class: "overlay " + (cls || "") });
    document.body.append(o);
    requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add("open")));
    o.close = () => { o.classList.remove("open"); setTimeout(() => o.remove(), 450); };
    return o;
  }
  function modal(title, body, actions) {
    const o = overlay("modal-overlay");
    const buttons = (actions || [{ label: "Cerrar", kind: "primary" }]).map((a) =>
      h("button", {
        class: "btn " + (a.kind || ""),
        onclick: () => {
          Sound.synth("tap");
          const r = a.onClick ? a.onClick() : undefined;
          if (r !== false) o.close();
        }
      }, a.label)
    );
    o.append(h("div", { class: "modal" }, title ? h("h3", {}, title) : null, body, h("div", { class: "modal-actions" }, buttons)));
    return o;
  }
  function toast(text) {
    const t = h("div", { class: "toast" }, text);
    document.body.append(t);
    requestAnimationFrame(() => t.classList.add("show"));
    setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 400); }, 2400);
  }
  function banner(eyebrow, title, ms = 3000) {
    return new Promise((resolve) => {
      const o = overlay("banner-overlay");
      o.append(h("div", { class: "banner" }, h("div", { class: "banner-eyebrow" }, eyebrow), h("div", { class: "banner-line" }), h("div", { class: "banner-title" }, title), h("div", { class: "banner-line" })));
      setTimeout(() => { o.close(); setTimeout(resolve, 450); }, ms);
    });
  }
  function shake(el) {
    el.classList.remove("shake");
    void el.offsetWidth;
    el.classList.add("shake");
  }
  function askSeal() {
    return new Promise((resolve) => {
      const input = h("input", { class: "field", type: "password", placeholder: "Sello", autocomplete: "off" });
      modal("Sello del compañero", h("div", {}, h("p", { class: "muted" }, "Solo tu compañero conoce este sello."), input), [
        { label: "Cancelar", kind: "ghost", onClick: () => resolve(false) },
        {
          label: "Usar sello", kind: "primary",
          onClick: () => {
            if (normalize(input.value) !== normalize(CFG.companionCode)) { Sound.synth("error"); shake(input); return false; }
            resolve(true);
          }
        }
      ]);
      setTimeout(() => input.focus(), 350);
    });
  }

  function rupeeIcon(cls) {
    return s("svg", { viewBox: "0 0 24 24", class: "rupee-icon " + (cls || "") },
      s("polygon", { points: "12,1 20,7 20,17 12,23 4,17 4,7", fill: "#2fd06b", stroke: "#b9ffd2", "stroke-width": "1.2" }),
      s("polygon", { points: "12,5 16,8.5 16,15.5 12,19 8,15.5 8,8.5", fill: "#62f293", opacity: "0.8" }),
      s("polygon", { points: "12,1 20,7 12,5", fill: "#ffffff", opacity: "0.45" })
    );
  }
  const TRI = {
    poder: "50,3 26.5,43.6 73.5,43.6",
    sabiduria: "24.5,47 1,87.6 48,87.6",
    valor: "75.5,47 52,87.6 99,87.6"
  };
  function triforceSvg(lit, cls) {
    return s("svg", { viewBox: "0 0 100 90", class: "triforce " + (cls || "") },
      ["poder", "sabiduria", "valor"].map((f) => s("polygon", { points: TRI[f], class: "tri tri-" + f + (lit.has(f) ? " lit" : "") }))
    );
  }
  const litFragments = () => new Set(CFG.temples.filter((t) => state.temples[t.id].done).map((t) => t.fragment));

  function updateHud() {
    const el = document.getElementById("rupee-count");
    if (el) el.textContent = balance();
  }
  function rupeeBurst(n) {
    const b = h("div", { class: "rupee-burst" }, rupeeIcon(), `+${n}`);
    document.body.append(b);
    setTimeout(() => b.remove(), 1800);
  }

  let tab = "quest";
  let viewCleanup = [];
  let arriving = false;

  function currentStage() {
    for (let i = 0; i < CFG.temples.length; i++) {
      const t = CFG.temples[i], st = state.temples[t.id];
      if (!st.arrived) return { kind: "travel", i, t, s: st };
      if (!st.puzzle) return { kind: "puzzle", i, t, s: st };
      if (!st.done) return { kind: "proof", i, t, s: st };
    }
    return state.finalDone ? { kind: "complete" } : { kind: "final" };
  }
  function ambient() {
    const st = currentStage();
    if (st.kind === "proof" || st.kind === "puzzle") Sound.play(CFG.audio.shrine ? "shrine" : "slate");
    else if (st.kind === "final" || st.kind === "complete") Sound.play("final");
    else Sound.play("slate");
  }

  async function runIntro(full) {
    root.innerHTML = "";
    const stage = h("div", { class: "intro" });
    const tapper = h("button", { class: "intro-tap" }, h("span", {}, full ? "Toca para comenzar" : "Toca para despertar la tableta"));
    stage.append(tapper);
    root.append(stage);
    await new Promise((r) => tapper.addEventListener("click", r, { once: true }));
    Sound.unlock();
    enterFullscreen();
    tapper.remove();
    if (!full) {
      ambient();
      return renderSlate();
    }
    if (!state.heroName || !state.horseName) {
      await askNames(stage);
    }
    document.title = titleText();
    Sound.play("intro", 3);
    let video = null;
    if (CFG.introVideo && CFG.introVideo.src) {
      video = h("video", { class: "intro-video", src: CFG.introVideo.src, muted: true, playsinline: true, preload: "auto", "aria-hidden": "true" });
      video.muted = true;
      video.loop = !!CFG.introVideo.loop;
      video.addEventListener("error", () => { video.remove(); video = null; });
      stage.prepend(video);
    }
    let skip = false;
    const skipBtn = h("button", { class: "intro-skip", onclick: () => { skip = true; } }, "Saltar ›");
    const line = h("div", { class: "intro-line" });
    stage.append(line, skipBtn);
    const t0 = Date.now();
    const now = () => { const t = Sound.time("intro"); return t === null ? (Date.now() - t0) / 1000 : t; };
    const until = async (sec) => { while (!skip && now() < sec) await sleep(60); };
    const lead = 2.4, logoAt = CFG.introLogoAt || 58;
    const slot = (logoAt - lead) / CFG.intro.length;
    for (const [i, text] of CFG.intro.entries()) {
      await until(lead + i * slot);
      if (skip) break;
      line.textContent = tx(text);
      line.classList.add("show");
      await until(lead + (i + 1) * slot - 2.2);
      line.classList.remove("show");
    }
    await until(logoAt - 0.3);
    skipBtn.remove();
    line.remove();
    const logo = await logoNode();
    const titleWrap = h("div", { class: "intro-title" }, logo);
    stage.append(titleWrap);
    Sound.synth("whoosh");
    await sleep(60);
    titleWrap.classList.add("show");
    if (video) {
      const V = CFG.introVideo;
      setTimeout(() => {
        video.play().catch(() => {});
        video.style.opacity = String(V.opacity ?? 0.35);
      }, (V.fadeIn ?? 1.5) * 1000);
    }
    await sleep((CFG.awakenDelay ?? 9) * 1000);
    const awaken = h("button", { class: "intro-awaken" }, tx(CFG.awakenLine));
    stage.append(awaken);
    await sleep(60);
    awaken.classList.add("show");
    await new Promise((r) => awaken.addEventListener("click", r, { once: true }));
    Sound.synth("secret");
    stage.classList.add("fade-out");
    await sleep(1200);
    await bootSequence();
  }
  function logoNode() {
    const name = heroName();
    const size = `clamp(48px, ${Math.min(22, 110 / Math.max(name.length, 1)).toFixed(1)}vw, 120px)`;
    const text = () => h("div", { class: "logo-text" },
      h("div", { class: "logo-name", style: { fontSize: size } }, swordSvg(), h("small", {}, "La Leyenda de"), h("span", {}, name)),
      h("em", {}, CFG.mainQuest.title));
    if (!CFG.logoSrc) return Promise.resolve(text());
    return new Promise((resolve) => {
      const img = new Image();
      img.className = "logo-img";
      img.alt = titleText();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(text());
      img.src = CFG.logoSrc;
    });
  }
  function swordSvg() {
    return s("svg", { viewBox: "0 0 40 220", class: "logo-sword", "aria-hidden": "true" },
      s("defs", {},
        s("linearGradient", { id: "blade", x1: 0, x2: 1 }, s("stop", { offset: 0, "stop-color": "#7f8c99" }), s("stop", { offset: 0.5, "stop-color": "#f4f8fb" }), s("stop", { offset: 1, "stop-color": "#8996a3" })),
        s("linearGradient", { id: "hilt", x1: 0, x2: 0, y1: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#6d5bd0" }), s("stop", { offset: 1, "stop-color": "#2c2470" }))),
      s("polygon", { points: "15,62 25,62 25,196 20,214 15,196", fill: "url(#blade)", stroke: "#2b3138", "stroke-width": 1 }),
      s("line", { x1: 20, y1: 66, x2: 20, y2: 200, stroke: "#9aa6b2", "stroke-width": 0.8 }),
      s("path", { d: "M2 52 Q8 60 15 56 L25 56 Q32 60 38 52 L36 62 Q30 66 25 63 L15 63 Q10 66 4 62 Z", fill: "url(#hilt)", stroke: "#e8c467", "stroke-width": 1.2 }),
      s("polygon", { points: "17,57 20,52 23,57 20,62", fill: "#f2cf6b" }),
      s("rect", { x: 17, y: 20, width: 6, height: 32, rx: 2, fill: "url(#hilt)", stroke: "#e8c467", "stroke-width": 1 }),
      s("circle", { cx: 20, cy: 14, r: 6, fill: "#f2cf6b", stroke: "#6e4b0c", "stroke-width": 1 })
    );
  }
  function askNames(stage) {
    return new Promise((resolve) => {
      const box = h("div", { class: "name-entry" });
      stage.append(box);
      const step = (question, placeholder, initial, onDone) => {
        box.innerHTML = "";
        box.classList.remove("show");
        const input = h("input", { class: "name-input", maxlength: "14", placeholder, autocomplete: "off", autocapitalize: "words", spellcheck: "false", value: initial || "" });
        const ok = h("button", { class: "name-ok", type: "submit" }, "Aceptar");
        box.append(
          h("div", { class: "name-question" }, question),
          h("form", {
            class: "name-form",
            onsubmit: (e) => {
              e.preventDefault();
              const v = input.value.trim().replace(/\s+/g, " ");
              if (!v) { Sound.synth("error"); shake(input); return; }
              Sound.synth("secret");
              input.blur();
              box.classList.remove("show");
              setTimeout(() => onDone(v), 900);
            }
          }, input, ok)
        );
        requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add("show")));
        setTimeout(() => input.focus(), 700);
      };
      step("Escribe tu nombre", "Tu nombre", state.heroName || CFG.heroName, (name) => {
        state.heroName = name;
        save();
        step(`Y tu fiel yegua, ${name}, ¿cómo se llama?`, "Nombre de la yegua", state.horseName || CFG.horseName, (horse) => {
          state.horseName = horse;
          save();
          box.remove();
          setTimeout(resolve, 600);
        });
      });
    });
  }
  async function bootSequence() {
    root.innerHTML = "";
    const lines = h("div", { class: "boot-lines" });
    const bar = h("div", { class: "boot-bar" }, h("i"));
    const boot = h("div", { class: "boot" }, h("div", { class: "boot-eye" }, runeCircle()), lines, bar);
    root.append(boot);
    Sound.play("slate", 3);
    await sleep(400);
    boot.classList.add("on");
    for (const [i, text] of CFG.bootLines.entries()) {
      const l = h("div", { class: "boot-line" }, text);
      lines.append(l);
      await sleep(50);
      l.classList.add("show");
      bar.firstChild.style.width = `${((i + 1) / CFG.bootLines.length) * 100}%`;
      Sound.synth("tap");
      await sleep(900);
    }
    await sleep(600);
    boot.classList.add("done");
    await sleep(700);
    renderSlate();
    if (!state.introDone) showBriefing();
  }
  function runeCircle() {
    const ticks = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ticks.push(s("line", { x1: 50 + Math.cos(a) * 40, y1: 50 + Math.sin(a) * 40, x2: 50 + Math.cos(a) * (i % 3 ? 44 : 47), y2: 50 + Math.sin(a) * (i % 3 ? 44 : 47) }));
    }
    const tri = "translate(22.5 17.3) scale(0.55)";
    return s("svg", { viewBox: "0 0 100 100", class: "rune" },
      s("g", { class: "rune-spin" },
        s("circle", { cx: 50, cy: 50, r: 46, class: "rune-outer" }),
        s("circle", { cx: 50, cy: 50, r: 34, class: "rune-inner" }),
        s("g", { class: "rune-ticks" }, ticks)),
      s("polygon", { points: TRI.poder, transform: tri, class: "rune-tri" }),
      s("polygon", { points: TRI.sabiduria, transform: tri, class: "rune-tri" }),
      s("polygon", { points: TRI.valor, transform: tri, class: "rune-tri" })
    );
  }
  function showBriefing() {
    const body = h("div", { class: "briefing" }, CFG.briefing.map((p, i) => h("p", { style: { animationDelay: `${i * 0.35}s` } }, tx(p))));
    modal("Misión principal: " + CFG.mainQuest.title, body, [{
      label: "Acepto la misión", kind: "primary",
      onClick: () => { state.introDone = true; addLog("Comenzó la leyenda"); save(); }
    }]);
  }

  function renderSlate() {
    root.innerHTML = "";
    const tabs = [["quest", "Misión"], ["map", "Mapa"], ["shop", "Mercader"], ["journal", "Diario"]];
    const nav = h("nav", { class: "tabs" }, tabs.map(([id, label]) =>
      h("button", { class: "tab" + (tab === id ? " active" : ""), "data-tab": id, onclick: () => { Sound.synth("tap"); tab = id; renderView(); } }, h("span", { class: "tab-dot" }), label)
    ));
    const hud = h("header", { class: "hud" },
      h("div", { class: "hud-title" }, h("span", { class: "hud-eye" }, runeCircle()), h("span", { class: "hud-name" }, titleText())),
      h("div", { class: "hud-right" },
        h("div", { class: "hud-rupees" }, rupeeIcon(), h("span", { id: "rupee-count" }, balance())),
        h("button", { class: "icon-btn", "aria-label": "Configuración", onclick: openSettings }, "⚙")
      )
    );
    root.append(h("div", { class: "slate" }, hud, h("main", { class: "view", id: "view" }), nav));
    renderView();
    setTimeout(checkArrival, 800);
  }
  function renderView() {
    viewCleanup.forEach((f) => f());
    viewCleanup = [];
    const v = document.getElementById("view");
    if (!v) return;
    v.innerHTML = "";
    v.classList.remove("enter");
    void v.offsetWidth;
    v.classList.add("enter");
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    if (tab === "quest") viewQuest(v);
    else if (tab === "map") viewMap(v);
    else if (tab === "shop") viewShop(v);
    else viewJournal(v);
    v.scrollTop = 0;
  }

  function viewQuest(v) {
    const st = currentStage();
    v.append(h("section", { class: "card main-quest" },
      h("div", { class: "eyebrow" }, "Misión principal"),
      h("div", { class: "main-quest-row" },
        triforceSvg(litFragments(), "mini"),
        h("div", {}, h("h2", {}, CFG.mainQuest.title), h("p", { class: "muted" }, CFG.mainQuest.summary), h("div", { class: "pill" }, `Fragmentos: ${litFragments().size} de 3`))
      )
    ));
    v.append(stagePanel(st));
    v.append(sideQuestsPanel());
  }

  function stagePanel(st) {
    const box = h("section", { class: "card stage" });
    if (st.kind === "puzzle") {
      scrollPanel(st, box);
    } else if (st.kind === "travel") {
      box.append(
        h("div", { class: "eyebrow" }, `Santuario ${st.i + 1} de 3 · Destino oculto`),
        h("h3", {}, "El acertijo"),
        h("blockquote", { class: "riddle" }, tx(st.t.riddle)),
        h("p", { class: "muted" }, tx(CFG.texts.travelHelp)),
        sensorWidget(st),
        h("button", { class: "link", onclick: async () => { if (await askSeal()) arrive(st); } }, "¿La piedra no reconoce el santuario?")
      );
    } else if (st.kind === "proof") {
      box.append(h("div", { class: "eyebrow" }, `Santuario ${st.i + 1} de 3 · Prueba del guardián`), h("h3", {}, st.t.name), h("p", {}, tx(st.t.proofIntro)));
      for (const q of st.t.proof) {
        const ans = st.s.answered[q.id];
        if (ans !== undefined) {
          box.append(h("div", { class: "answered" }, h("span", { class: "check" }, "✓"),
            h("div", {}, h("div", { class: "q" }, q.prompt), q.type === "photo" ? photoThumb(`${st.t.id}-${q.id}`) : h("div", { class: "a" }, ans))));
          continue;
        }
        box.append(questionForm(st, q));
        break;
      }
    } else if (st.kind === "final") {
      box.classList.add("final-ready");
      box.append(h("div", { class: "eyebrow" }, "La Trifuerza"), triforceSvg(litFragments(), "pulse"), h("p", {}, CFG.texts.finalReady),
        h("button", { class: "btn primary big", onclick: finalCeremony }, "Reunir la Trifuerza"));
    } else {
      box.append(h("div", { class: "eyebrow" }, "Leyenda completa"), h("h3", {}, CFG.texts.completeTitle), triforceSvg(litFragments(), "complete"),
        h("div", { class: "row" },
          h("button", { class: "btn primary", onclick: () => replayBooks() }, "Ver el regalo"),
          h("button", { class: "btn", onclick: openLetter }, "Leer la carta")));
    }
    return box;
  }

  const fill = (str, vars) => tx(String(str || "").replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)));
  const sending = new Set();
  async function sendOnce(key, build) {
    if (state.mail[key]) return "sent";
    if (!Mail.enabled) return "off";
    if (sending.has(key)) return "pending";
    sending.add(key);
    const msg = await build();
    const ok = msg && (await Mail.send(msg));
    sending.delete(key);
    if (ok) { state.mail[key] = Date.now(); save(); return "sent"; }
    return "failed";
  }
  function alertMail(key, subject, paragraphs, photoId) {
    if (!Mail.alert) return;
    sendOnce(key, async () => ({
      to: Mail.alert,
      subject,
      html: Mail.layout({ eyebrow: "Tableta Sheikah", title: subject, paragraphs: [...paragraphs, new Date().toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })] }),
      photo: photoId ? await mailPhoto(getPhoto(photoId)) : undefined
    }));
  }
  function mailPhoto(src, max = 420) {
    if (!src) return Promise.resolve(undefined);
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.6));
      };
      img.onerror = () => resolve(undefined);
      img.src = src;
    });
  }

  function scrollPanel(st, box) {
    const p = CFG.puzzles[st.t.puzzle];
    const key = `scroll-${st.t.id}`;
    const M = CFG.mail.scroll;
    const vars = { temple: st.t.name, puzzle: p.title };
    const text = h("p", {}, Mail.enabled ? CFG.texts.scrollWait : CFG.texts.scrollNoMail);
    const fallback = h("div", { class: "scroll-fallback" });
    const showFallback = (withHelp) => {
      if (fallback.childElementCount) return;
      if (withHelp) fallback.append(h("p", { class: "muted" }, CFG.texts.scrollMissing));
      fallback.append(h("a", { class: "btn" + (withHelp ? " ghost" : " primary big"), href: pageUrl(p.page) }, withHelp ? "Abrir el pergamino aquí" : "Abrir el pergamino"));
    };
    box.append(h("div", { class: "eyebrow" }, `Santuario ${st.i + 1} de 3 · Pergamino sellado`), h("h3", {}, p.title), text, fallback,
      st.t.puzzle === "cipher" ? forestCodeForm(st) : codeForm(st));
    sendOnce(key, () => ({
      to: Mail.player,
      subject: fill(M.subject, vars),
      html: Mail.layout({ eyebrow: M.eyebrow, title: p.title, paragraphs: M.lines.map((l) => fill(l, vars)), button: { label: M.button, url: pageUrl(p.page) }, footer: M.footer })
    })).then((res) => {
      if (res === "off") { text.textContent = CFG.texts.scrollNoMail; showFallback(false); return; }
      if (res === "failed") { showFallback(true); return; }
      if (res === "pending") return;
      const wait = Math.max(0, 60000 - (Date.now() - (state.mail[key] || Date.now())));
      const timer = setTimeout(() => showFallback(true), wait);
      viewCleanup.push(() => clearTimeout(timer));
    });
  }
  function codeForm(st) {
    const p = CFG.puzzles[st.t.puzzle];
    const input = h("input", { class: "field", placeholder: "Palabra del sello", autocomplete: "off", autocapitalize: "characters", spellcheck: "false" });
    return h("div", { class: "question" },
      h("p", {}, CFG.texts.codePrompt),
      h("form", {
        class: "answer-row",
        onsubmit: (e) => {
          e.preventDefault();
          if (normalize(input.value) !== normalize(p.code)) { Sound.synth("error"); shake(input); toast("El sello no responde a esa palabra."); return; }
          input.blur();
          completePuzzle(st);
        }
      }, input, h("button", { class: "btn primary", type: "submit" }, "Pronunciar")));
  }
  const signalKey = (name) => `${CFG.storageKey}:puzzle:${name}`;
  function readSignal(name) {
    try { return JSON.parse(localStorage.getItem(signalKey(name)) || "null"); } catch (e) { return null; }
  }
  let completing = false;
  async function completePuzzle(st) {
    const ts = state.temples[st.t.id];
    if (ts.puzzle || completing) return;
    completing = true;
    const p = CFG.puzzles[st.t.puzzle];
    const hint = !!(readSignal(st.t.puzzle) || {}).hint;
    ts.puzzle = true;
    ts.puzzleHint = hint;
    if (st.t.puzzle === "cipher") ts.cipherSolved = true;
    save();
    Sound.unlock();
    Sound.synth("secret");
    addRupees(hint ? CFG.puzzleReward - CFG.hintPenalty : CFG.puzzleReward, p.title);
    addLog(`Superaste ${p.title}`);
    if (st.t.puzzle === "cipher") {
      addLog("El gran guardián despertó");
      if (!state.forestDone) { state.forestDone = true; save(); addRupees(CFG.forestReward, "El Bosque Perdido"); addLog("Saliste del Bosque Perdido"); }
    }
    await banner("Sello roto", st.t.puzzle === "cipher" ? "El gran guardián despierta" : "El guardián te espera");
    completing = false;
    ambient();
    if (document.getElementById("view")) renderView();
  }

  function sensorWidget(st) {
    const ring = h("div", { class: "sensor-ring" }, h("div", { class: "sensor-wave" }), h("div", { class: "sensor-wave w2" }), h("div", { class: "sensor-core" }));
    const label = h("div", { class: "sensor-label" }, "La piedra duerme.");
    const note = h("p", { class: "sensor-note muted" });
    const actions = h("div", { class: "sensor-actions" });
    const wrap = h("div", { class: "sensor" }, ring, label, note, actions);
    const button = (text, fn) => h("button", { class: "btn", onclick: () => { Sound.synth("tap"); fn(); update(); } }, text);
    const update = () => {
      note.textContent = "";
      actions.innerHTML = "";
      ring.dataset.level = "0";
      if (Geo.error === "unsupported") { label.textContent = "Esta tableta no puede sentir la ubicación. Pide el sello de tu compañero al llegar."; return; }
      if (Geo.error === "denied") {
        label.textContent = "La piedra no tiene permiso para sentir tu ubicación.";
        note.textContent = "En iPhone: Ajustes > Privacidad y seguridad > Localización > Sitios web de Safari > Al usar la app, con Ubicación precisa activada. Luego vuelve aquí.";
        actions.append(button("Intentar de nuevo", () => { Geo.error = null; Geo.start(); }));
        return;
      }
      if (Geo.watchId === null) {
        label.textContent = "La piedra duerme.";
        actions.append(button("Activar la Piedra Sheikah", () => Geo.start()));
        return;
      }
      if (!Geo.pos) {
        label.textContent = Geo.error ? "La señal se perdió. Buscando de nuevo..." : "Buscando señal...";
        if (Geo.error) actions.append(button("Reiniciar la piedra", () => { Geo.stop(); Geo.start(); }));
        return;
      }
      const d = nearDistance(Geo.pos, st.t.coords);
      if (d <= CFG.arrivalRadiusMeters) { label.textContent = "¡Llegaste!"; ring.dataset.level = "3"; checkArrival(); return; }
      let text, speed, level;
      if (d > 3000) [text, speed, level] = ["La piedra está en silencio. El santuario aún está lejos.", 3.4, 0];
      else if (d > 1000) [text, speed, level] = ["Un murmullo lejano... la piedra empieza a despertar.", 2.2, 1];
      else if (d > 300) [text, speed, level] = ["La piedra vibra. Vas por buen camino.", 1.2, 2];
      else [text, speed, level] = ["¡La piedra arde! El santuario está muy cerca.", 0.55, 3];
      label.textContent = text;
      ring.style.setProperty("--pulse", speed + "s");
      ring.dataset.level = String(level);
      if (Geo.pos.acc > 300) note.textContent = `La señal es débil (±${Math.round(Geo.pos.acc)} m). Sal a cielo abierto o, en iPhone, activa la Ubicación precisa para Safari.`;
    };
    Geo.listeners.add(update);
    viewCleanup.push(() => Geo.listeners.delete(update));
    update();
    return wrap;
  }

  async function arrive(st) {
    const ts = state.temples[st.t.id];
    if (arriving || ts.arrived) return;
    arriving = true;
    ts.arrived = true;
    state.mapReveal = st.t.id;
    addLog(`Descubriste el ${st.t.name}`);
    save();
    alertMail(`arrive-${st.t.id}`, fill(CFG.mail.alerts.arrive, { temple: st.t.name }), [`Llegó al ${st.t.name}. El pergamino con ${CFG.puzzles[st.t.puzzle].title} va en camino a su correo.`]);
    Sound.synth("secret");
    await banner("Santuario descubierto", st.t.name, 3200);
    tab = "map";
    renderView();
    await sleep(4200);
    tab = "quest";
    renderView();
    ambient();
    arriving = false;
  }

  function questionForm(st, q) {
    const ts = st.s;
    const att = ts.attempts[q.id] || 0;
    const hinted = !!ts.hints[q.id];
    const wrap = h("div", { class: "question" }, h("div", { class: "q" }, q.prompt));
    if (q.type === "photo") {
      wrap.append(photoInput(`${st.t.id}-${q.id}`, "Capturar imagen", () => answer(st, q, "imagen", q.reward)));
      return wrap;
    }
    const input = h("input", { class: "field", placeholder: "Tu respuesta", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
    const submit = () => {
      const val = input.value.trim();
      if (!val) return;
      const n = normalize(val);
      const ok = q.any || q.accept.some((a) => n.includes(normalize(a)));
      if (ok) {
        const reward = q.any ? q.reward : hinted ? Math.round(q.reward * 0.2) : att === 0 ? q.reward : Math.round(q.reward / 2);
        answer(st, q, val, reward);
      } else {
        ts.attempts[q.id] = att + 1;
        save();
        Sound.synth("error");
        shake(input);
        toast(CFG.texts.wrong);
        if (att === 0) setTimeout(renderView, 700);
      }
    };
    wrap.append(h("form", { class: "answer-row", onsubmit: (e) => { e.preventDefault(); submit(); } }, input, h("button", { class: "btn primary", type: "submit" }, "Responder")));
    if (att > 0 && q.hint) {
      wrap.append(hinted ? h("p", { class: "hint" }, q.hint) :
        h("button", { class: "link", onclick: () => { ts.hints[q.id] = true; save(); renderView(); } }, "Pedir una pista al guardián"));
    }
    return wrap;
  }
  function answer(st, q, val, reward) {
    st.s.answered[q.id] = val;
    save();
    Sound.synth("rupee");
    addRupees(reward, st.t.name);
    if (st.t.proof.every((p) => st.s.answered[p.id] !== undefined)) {
      st.s.done = true;
      addLog(`Obtuviste el ${st.t.fragmentName}`);
      save();
      const photoQ = st.t.proof.find((p) => p.type === "photo");
      alertMail(`fragment-${st.t.id}`, fill(CFG.mail.alerts.fragment, { fragment: st.t.fragmentName }),
        st.t.proof.map((p) => `${p.prompt} ${st.s.answered[p.id]}`), photoQ ? `${st.t.id}-${photoQ.id}` : null);
      fragmentCeremony(st.t).then(() => { ambient(); renderView(); });
    } else {
      renderView();
    }
  }
  function fragmentCeremony(t) {
    return new Promise((resolve) => {
      const o = overlay("fragment-overlay");
      const count = litFragments().size;
      const tri = s("svg", { viewBox: "0 0 100 90", class: "fragment-tri" }, s("polygon", { points: "50,4 4,86 96,86", style: `--c:${t.color}` }));
      const btn = h("button", { class: "btn primary", style: { opacity: 0 } }, "Continuar");
      o.append(h("div", { class: "fragment" }, h("div", { class: "fragment-rays" }), tri,
        h("div", { class: "fragment-eyebrow" }, "¡Has obtenido el"),
        h("div", { class: "fragment-title", style: { color: t.color } }, t.fragmentName + "!"),
        h("p", { class: "muted" }, count === 3 ? "Los tres fragmentos están contigo. La Trifuerza espera ser reunida." : `Fragmentos reunidos: ${count} de 3`),
        btn));
      Sound.synth("item");
      setTimeout(() => { btn.style.opacity = 1; }, 1600);
      btn.addEventListener("click", () => { o.close(); setTimeout(resolve, 450); });
    });
  }

  function readPhoto(file, max = 900) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = reject;
      img.src = url;
    });
  }
  function photoInput(id, label, onDone) {
    const camera = h("input", { type: "file", accept: "image/*", capture: "environment", class: "hidden-input" });
    const file = h("input", { type: "file", accept: "image/*", class: "hidden-input" });
    const btn = h("button", { class: "btn primary", type: "button", onclick: () => camera.click() }, "📷 " + label);
    const upload = h("button", { class: "btn ghost small", type: "button", onclick: () => file.click() }, "🖼 Subir archivo");
    const handle = async (input) => {
      const f = input.files && input.files[0];
      input.value = "";
      if (!f) return;
      btn.disabled = upload.disabled = true;
      btn.textContent = "Guardando...";
      try {
        const data = await readPhoto(f);
        if (!savePhoto(id, data)) savePhoto(id, await readPhoto(f, 500));
        onDone();
      } catch (e) {
        btn.disabled = upload.disabled = false;
        btn.textContent = "📷 " + label;
        toast("No se pudo leer la imagen. Intenta de nuevo.");
      }
    };
    camera.addEventListener("change", () => handle(camera));
    file.addEventListener("change", () => handle(file));
    return h("div", { class: "photo-input" }, btn, upload, camera, file);
  }
  function photoThumb(id) {
    const src = getPhoto(id);
    return src ? h("img", { class: "thumb", src, alt: "", onclick: () => openPhoto(src) }) : h("div", { class: "a" }, "Imagen guardada");
  }
  function openPhoto(src) {
    const o = overlay("photo-overlay");
    o.append(h("img", { src, alt: "" }));
    o.addEventListener("click", () => o.close());
  }

  function sideQuestsPanel() {
    const sec = h("section", { class: "card" }, h("div", { class: "eyebrow" }, "Misiones secundarias"));
    for (const q of CFG.sideQuests) {
      let done, action;
      if (q.type === "oracle") {
        const answered = Object.keys(state.side.oracle).length;
        done = answered >= CFG.oracle.length;
        action = done ? h("div", { class: "pill" }, `Respuestas correctas: ${Object.values(state.side.oracle).filter((x) => x.correct).length} de ${CFG.oracle.length}`) :
          h("button", { class: "btn", onclick: openOracle }, answered ? "Continuar con el Oráculo" : "Consultar al Oráculo");
      } else {
        done = !!state.side.quests[q.id];
        action = done ? photoThumb(`side-${q.id}`) : photoInput(`side-${q.id}`, "Capturar prueba", () => {
          state.side.quests[q.id] = true;
          save();
          alertMail(`side-${q.id}`, fill(CFG.mail.alerts.side, { quest: q.title }), [q.text], `side-${q.id}`);
          Sound.synth("secret");
          addRupees(q.reward, q.title);
          renderView();
        });
      }
      sec.append(h("div", { class: "side-quest" + (done ? " done" : "") },
        h("div", { class: "side-head" }, h("strong", {}, q.title), h("span", { class: "reward" }, rupeeIcon(), q.reward)),
        h("p", { class: "muted" }, q.text), action));
    }
    return sec;
  }
  function openOracle() {
    const o = overlay("modal-overlay");
    const box = h("div", { class: "modal oracle" });
    o.append(box);
    const next = () => {
      box.innerHTML = "";
      const idx = CFG.oracle.findIndex((_, i) => !state.side.oracle[i]);
      if (idx === -1) {
        box.append(h("h3", {}, "El Oráculo guarda silencio"), h("p", {}, "Has respondido todas sus preguntas."), h("div", { class: "modal-actions" }, h("button", { class: "btn primary", onclick: () => { o.close(); renderView(); } }, "Cerrar")));
        return;
      }
      const item = CFG.oracle[idx];
      box.append(h("div", { class: "eyebrow" }, `Pregunta ${idx + 1} de ${CFG.oracle.length}`), h("h3", {}, item.q),
        h("div", { class: "options" }, item.options.map((opt, i) => h("button", {
          class: "btn option",
          onclick: (e) => {
            const correct = i === item.answer;
            state.side.oracle[idx] = { choice: i, correct };
            save();
            box.querySelectorAll(".option").forEach((b, j) => { b.disabled = true; if (j === item.answer) b.classList.add("right"); });
            if (correct) { Sound.synth("rupee"); addRupees(item.reward, "El Oráculo"); } else { Sound.synth("error"); e.currentTarget.classList.add("wrong"); }
            setTimeout(next, 1500);
          }
        }, opt))),
        h("div", { class: "modal-actions" }, h("button", { class: "btn ghost", onclick: () => { o.close(); renderView(); } }, "Después")));
    };
    next();
  }

  function runPuzzlePage(name) {
    const p = CFG.puzzles[name];
    const t = CFG.temples.find((x) => x.puzzle === name);
    if (!p || !t) { root.append(h("p", { class: "puzzle-intro" }, "Este pergamino no existe.")); return; }
    document.title = p.title;
    const body = h("div", { class: "puzzle-body" });
    const ctrl = { hintUsed: false, useHint: () => {} };
    const hintBtn = h("button", {
      class: "link hidden",
      onclick: () => {
        if (ctrl.hintUsed) return;
        modal("¿Pedir una pista?", h("p", {}, `La pista reduce la recompensa en ${CFG.hintPenalty} rupias.`), [
          { label: "Mejor no", kind: "ghost" },
          { label: "Sí, una pista", kind: "primary", onClick: () => { ctrl.hintUsed = true; hintBtn.remove(); ctrl.useHint(); } }
        ]);
      }
    }, "Pedir una pista");
    const back = h("a", { class: "btn ghost", href: BASE }, CFG.pages.back);
    const start = h("button", {
      class: "btn primary big",
      onclick: () => {
        Sound.unlock();
        Sound.play("puzzle");
        Sound.synth("whoosh");
        start.remove();
        hintBtn.classList.remove("hidden");
        if (name === "light") lightPuzzle(body, ctrl, done);
        else if (name === "song") songPuzzle(body, ctrl, done);
        else cipherPuzzle(body, ctrl, done);
      }
    }, "Romper el sello");
    const foot = h("div", { class: "puzzle-foot" }, hintBtn);
    root.append(h("div", { class: "puzzle-wrap page" },
      h("div", { class: "puzzle-head" }, h("div", {}, h("div", { class: "eyebrow" }, `Pergamino del ${t.name}`), h("h2", {}, p.title))),
      h("p", { class: "puzzle-intro" }, p.intro), start, body, foot));
    function done() {
      try { localStorage.setItem(signalKey(name), JSON.stringify({ hint: ctrl.hintUsed, t: Date.now() })); } catch (e) {}
      Sound.synth("secret");
      hintBtn.remove();
      setTimeout(() => {
        if (name === "cipher") {
          const link = h("a", { class: "link", href: pageUrl("bosque") }, CFG.pages.forestFallback);
          link.style.visibility = "hidden";
          setTimeout(() => { link.style.visibility = "visible"; }, 45000);
          foot.append(link);
          return;
        }
        const reveal = h("section", { class: "card seal-reveal" },
          h("div", { class: "eyebrow" }, CFG.pages.reveal),
          h("div", { class: "seal-code" }, p.code),
          h("p", { class: "muted" }, CFG.pages.revealHelp),
          p.saved ? h("p", { class: "muted" }, p.saved) : null,
          back);
        foot.append(reveal);
        Sound.synth("item");
        setTimeout(() => reveal.scrollIntoView({ behavior: "smooth", block: "center" }), 100);
      }, 1600);
    }
  }

  function lightPuzzle(body, ctrl, done) {
    const P = CFG.puzzles.light;
    const N = 5, C = 60, OFF = 60;
    const rot = (m) => ((m << 1) | (m >> 3)) & 15;
    const rotK = (m, k) => { for (let i = 0; i < k; i++) m = rot(m); return m; };
    const OPP = { 1: 4, 2: 8, 4: 1, 8: 2 };
    const DELTA = { 1: [-1, 0], 2: [0, 1], 4: [1, 0], 8: [0, -1] };
    const tiles = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) tiles.push({ r, c, base: P.grid[r][c], k: 0, deg: 0, locked: false });
    const at = (r, c) => (r < 0 || c < 0 || r >= N || c >= N ? null : tiles[r * N + c]);
    const mask = (t) => rotK(t.base, t.k % 4);
    const lit = () => {
      const set = new Set();
      const start = at(2, 0);
      if (!(mask(start) & 8)) return set;
      const q = [start];
      set.add(start);
      while (q.length) {
        const t = q.shift();
        const m = mask(t);
        for (const d of [1, 2, 4, 8]) {
          if (!(m & d)) continue;
          const n = at(t.r + DELTA[d][0], t.c + DELTA[d][1]);
          if (n && !set.has(n) && mask(n) & OPP[d]) { set.add(n); q.push(n); }
        }
      }
      return set;
    };
    const exits = (set) => {
      const a = at(0, 2), b = at(2, 4), c = at(4, 2);
      return [set.has(a) && !!(mask(a) & 1), set.has(b) && !!(mask(b) & 2), set.has(c) && !!(mask(c) & 4)];
    };
    const solved = () => exits(lit()).every(Boolean);
    do { tiles.forEach((t) => { t.k = Math.floor(Math.random() * 4); t.deg = t.k * 90; }); } while (solved() || lit().size > 6);

    const arms = { 1: [30, 30, 30, -2], 2: [30, 30, 62, 30], 4: [30, 30, 30, 62], 8: [-2, 30, 30, 30] };
    const svg = s("svg", { viewBox: "0 0 420 420", class: "light-grid" });
    const defs = s("defs", {}, s("filter", { id: "glow", x: "-50%", y: "-50%", width: "200%", height: "200%" },
      s("feGaussianBlur", { stdDeviation: "3", result: "b" }), s("feMerge", {}, s("feMergeNode", { in: "b" }), s("feMergeNode", { in: "SourceGraphic" }))));
    svg.append(defs, s("rect", { x: OFF - 6, y: OFF - 6, width: N * C + 12, height: N * C + 12, rx: 14, class: "lg-frame" }));
    const source = s("circle", { cx: 30, cy: OFF + 2 * C + 30, r: 13, class: "lg-source" });
    const sinkN = s("polygon", { points: `${OFF + 2 * C + 30},14 ${OFF + 2 * C + 14},44 ${OFF + 2 * C + 46},44`, class: "lg-sink" });
    const sinkE = s("polygon", { points: `${OFF + N * C + 30},${OFF + 2 * C + 14} ${OFF + N * C + 14},${OFF + 2 * C + 44} ${OFF + N * C + 46},${OFF + 2 * C + 44}`, class: "lg-sink" });
    const sinkS = s("polygon", { points: `${OFF + 2 * C + 30},${OFF + N * C + 14} ${OFF + 2 * C + 14},${OFF + N * C + 44} ${OFF + 2 * C + 46},${OFF + N * C + 44}`, class: "lg-sink" });
    svg.append(s("line", { x1: 43, y1: OFF + 2 * C + 30, x2: OFF, y2: OFF + 2 * C + 30, class: "lg-feed" }), source, sinkN, sinkE, sinkS);
    for (const t of tiles) {
      const g = s("g", { class: "lg-arms" });
      for (const d of [1, 2, 4, 8]) if (t.base & d) { const [x1, y1, x2, y2] = arms[d]; g.append(s("line", { x1, y1, x2, y2 })); }
      const bits = [1, 2, 4, 8].filter((d) => t.base & d).length;
      g.append(s("circle", { cx: 30, cy: 30, r: bits === 1 ? 10 : 6 }));
      g.setAttribute("transform", `rotate(${t.deg} 30 30)`);
      const bg = s("rect", { x: 3, y: 3, width: C - 6, height: C - 6, rx: 9, class: "lg-tile" });
      const cell = s("g", { transform: `translate(${OFF + t.c * C} ${OFF + t.r * C})`, class: "lg-cell" }, bg, g);
      cell.addEventListener("click", () => turn(t));
      t.g = g;
      t.cell = cell;
      svg.append(cell);
    }
    const status = h("div", { class: "puzzle-status" }, "Los triángulos esperan la luz.");
    body.append(svg, status);
    let finished = false;
    function animate(t, from, to) {
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / 170);
        const e = 1 - Math.pow(1 - k, 3);
        t.g.setAttribute("transform", `rotate(${from + (to - from) * e} 30 30)`);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    function turn(t) {
      if (finished || t.locked) return;
      const from = t.deg;
      t.k = (t.k + 1) % 4;
      t.deg += 90;
      animate(t, from, t.deg);
      Sound.synth("tap");
      refresh();
    }
    function refresh() {
      const set = lit();
      tiles.forEach((t) => t.cell.classList.toggle("lit", set.has(t)));
      const ex = exits(set);
      [sinkN, sinkE, sinkS].forEach((el, i) => el.classList.toggle("lit", ex[i]));
      const count = ex.filter(Boolean).length;
      status.textContent = count === 0 ? "Los triángulos esperan la luz." : count < 3 ? `${count} de 3 triángulos brillan.` : "¡La luz llegó a los tres triángulos!";
      if (count === 3 && !finished) {
        finished = true;
        svg.classList.add("solved");
        done();
      }
    }
    ctrl.useHint = () => {
      for (const [r, c] of P.hintCells) {
        const t = at(r, c);
        const from = t.deg;
        const need = (4 - (t.k % 4)) % 4;
        t.k = 0;
        t.deg = from + need * 90;
        t.locked = true;
        t.cell.classList.add("locked");
        animate(t, from, t.deg);
      }
      refresh();
    };
    refresh();
  }

  function songPuzzle(body, ctrl, done) {
    const melody = CFG.melody;
    const rounds = CFG.puzzles.song.rounds;
    let round = 0, input = [], busy = false, finished = false, showNotes = false;
    const status = h("div", { class: "puzzle-status" }, "Toca la piedra para escuchar su canción.");
    const dots = h("div", { class: "song-dots" });
    const notation = h("div", { class: "song-notation" });
    const glyph = h("b", { class: "stone-glyph" });
    const stone = h("button", { class: "howl-stone", onclick: () => playStone() }, glyph, h("span", {}, "Escuchar la piedra"));
    const keys = ["up", "left", "right", "down", "a"];
    const pad = h("div", { class: "ocarina" }, keys.map((k) => h("button", { class: `note note-${k}`, "data-key": k, onclick: () => press(k) }, CFG.notes[k].label)));
    body.append(stone, dots, status, pad, notation);
    const target = () => melody.slice(0, rounds[Math.min(round, rounds.length - 1)]);
    const flash = (k, ms = 380) => {
      const b = pad.querySelector(`[data-key="${k}"]`);
      b.classList.add("on");
      setTimeout(() => b.classList.remove("on"), ms);
    };
    function renderDots() {
      dots.innerHTML = "";
      target().forEach((_, i) => dots.append(h("span", { class: i < input.length ? "on" : "" })));
      notation.textContent = showNotes ? target().map((k) => CFG.notes[k].label).join("   ") : "";
    }
    async function playStone() {
      if (busy || finished) return;
      Sound.unlock();
      busy = true;
      input = [];
      renderDots();
      stone.classList.add("singing");
      status.textContent = "La piedra canta...";
      for (const k of target()) {
        Sound.note(k);
        flash(k, 480);
        glyph.textContent = CFG.notes[k].label;
        stone.classList.add("pulse");
        await sleep(480);
        stone.classList.remove("pulse");
        glyph.textContent = "";
        await sleep(300);
      }
      stone.classList.remove("singing");
      status.textContent = "Ahora tú. Repite la canción en la ocarina: escúchala o fíjate qué botones brillaron.";
      busy = false;
    }
    function press(k) {
      if (busy || finished) return;
      flash(k);
      Sound.note(k);
      input.push(k);
      const tg = target();
      const i = input.length - 1;
      if (input[i] !== tg[i]) {
        setTimeout(() => Sound.synth("error"), 250);
        status.textContent = "La piedra guarda silencio. Escúchala otra vez.";
        shake(pad);
        input = [];
        setTimeout(renderDots, 300);
        return;
      }
      renderDots();
      if (input.length === tg.length) {
        round++;
        input = [];
        if (round >= rounds.length) {
          finished = true;
          showNotes = true;
          notation.textContent = melody.map((x) => CFG.notes[x].label).join("   ");
          status.textContent = "La piedra aúlla contigo. La canción ahora es tuya.";
          stone.classList.add("awake");
          done();
        } else {
          status.textContent = "La piedra responde... y su canción continúa.";
          setTimeout(() => { renderDots(); playStone(); }, 1300);
        }
      }
    }
    ctrl.useHint = () => { showNotes = true; renderDots(); };
    renderDots();
  }

  function vigenere(text, key, dir) {
    const K = key.toUpperCase().replace(/[^A-Z]/g, "");
    let j = 0;
    return text.toUpperCase().replace(/[A-Z]/g, (ch) => {
      const k = K.charCodeAt(j++ % K.length) - 65;
      return String.fromCharCode(((ch.charCodeAt(0) - 65 + dir * k + 26) % 26) + 65);
    });
  }
  function cipherPuzzle(body, ctrl, done) {
    const p = CFG.puzzles.cipher;
    const cipher = vigenere(p.plain, CFG.cipherKey, 1);
    const text = h("div", { class: "cipher-text" }, cipher);
    const input = h("input", { class: "field", placeholder: "La llave", autocomplete: "off", autocapitalize: "characters", spellcheck: "false" });
    const hint = h("p", { class: "hint hidden" }, p.hint);
    const status = h("div", { class: "puzzle-status" }, "El mensaje espera su llave.");
    let finished = false;
    const form = h("form", {
      class: "answer-row",
      onsubmit: async (e) => {
        e.preventDefault();
        if (finished) return;
        if (normalize(input.value) !== normalize(CFG.cipherKey)) {
          Sound.synth("error");
          shake(input);
          status.textContent = "La llave no encaja en el sello.";
          const wrong = vigenere(cipher, input.value.replace(/[^a-zA-Z]/g, "") || "X", -1);
          text.textContent = wrong;
          setTimeout(() => { if (!finished) text.textContent = cipher; }, 1400);
          return;
        }
        finished = true;
        input.blur();
        status.textContent = "La llave encaja...";
        const target = p.plain;
        const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        for (let step = 0; step <= target.length; step += 2) {
          let out = "";
          for (let i = 0; i < target.length; i++) {
            if (i < step || !/[A-Z]/.test(target[i])) out += target[i];
            else out += letters[Math.floor(Math.random() * 26)];
          }
          text.textContent = out;
          await sleep(28);
        }
        text.textContent = target;
        text.classList.add("solved");
        status.textContent = "El mensaje ha sido descifrado.";
        done();
      }
    }, input, h("button", { class: "btn primary", type: "submit" }, "Descifrar"));
    body.append(text, h("blockquote", { class: "riddle small" }, p.clue), form, hint, status);
    ctrl.useHint = () => hint.classList.remove("hidden");
  }
  function forestCodeForm(st) {
    const input = h("input", { class: "field", placeholder: "Nombre del guardián", autocomplete: "off", autocapitalize: "characters" });
    return h("div", { class: "question" },
      h("p", {}, CFG.puzzles.cipher.codePrompt),
      h("form", {
        class: "answer-row",
        onsubmit: async (e) => {
          e.preventDefault();
          if (normalize(input.value) !== normalize(CFG.forestCode)) { Sound.synth("error"); shake(input); toast("Ese nombre no despierta al guardián."); return; }
          input.blur();
          completePuzzle(st);
        }
      }, input, h("button", { class: "btn primary", type: "submit" }, "Pronunciar")));
  }
  function checkForest() {
    try {
      if (localStorage.getItem(CFG.storageKey + ":forest") === "1" && !state.forestDone) {
        state.forestDone = true;
        save();
        addRupees(CFG.forestReward, "El Bosque Perdido");
        addLog("Saliste del Bosque Perdido");
      }
    } catch (e) {}
  }

  function mulberry(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function viewMap(v) {
    const W = 360, H = 480;
    const pts = CFG.temples.map((t) => ({ t, c: t.coords || t.mapFallback }));
    const lats = pts.map((p) => p.c.lat), lngs = pts.map((p) => p.c.lng);
    const padLat = (Math.max(...lats) - Math.min(...lats)) * 0.45 + 0.004;
    const padLng = (Math.max(...lngs) - Math.min(...lngs)) * 0.45 + 0.004;
    const minLat = Math.min(...lats) - padLat, maxLat = Math.max(...lats) + padLat;
    const minLng = Math.min(...lngs) - padLng, maxLng = Math.max(...lngs) + padLng;
    const proj = (c) => ({ x: ((c.lng - minLng) / (maxLng - minLng)) * W, y: ((maxLat - c.lat) / (maxLat - minLat)) * H });
    const rnd = mulberry(1210);
    const decor = s("g", { class: "map-decor" });
    for (let x = 0; x <= W; x += 24) decor.append(s("line", { x1: x, y1: 0, x2: x, y2: H, class: "map-grid" }));
    for (let y = 0; y <= H; y += 24) decor.append(s("line", { x1: 0, y1: y, x2: W, y2: y, class: "map-grid" }));
    for (let i = 0; i < 11; i++) {
      const cx = rnd() * W, cy = rnd() * H, base = 18 + rnd() * 40;
      for (let ring = 0; ring < 3; ring++) {
        const r0 = base + ring * 11;
        let d = "";
        const n = 14;
        for (let j = 0; j <= n; j++) {
          const a = (j / n) * Math.PI * 2;
          const rr = r0 * (0.8 + 0.35 * Math.sin(a * 3 + i) * 0.6 + rnd() * 0.12);
          d += `${j ? "L" : "M"}${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr * 0.8).toFixed(1)}`;
        }
        decor.append(s("path", { d: d + "Z", class: "map-contour" }));
      }
    }
    let river = `M-10,${H * 0.2}`;
    for (let i = 1; i <= 6; i++) river += ` Q${(W / 6) * (i - 0.5)},${H * 0.2 + (rnd() - 0.3) * 160 + i * 40} ${(W / 6) * i},${H * 0.2 + i * 45}`;
    decor.append(s("path", { d: river, class: "map-river" }));
    for (let i = 0; i < 7; i++) {
      let d = `M${rnd() * W},${rnd() * H}`;
      for (let j = 0; j < 4; j++) d += ` L${rnd() * W},${rnd() * H}`;
      decor.append(s("path", { d, class: "map-road" }));
    }
    const R = 92;
    const mask = s("mask", { id: "fogmask" }, s("rect", { x: 0, y: 0, width: W, height: H, fill: "white" }));
    const markers = s("g", {});
    let revealedCount = 0;
    for (const p of pts) {
      const ts = state.temples[p.t.id];
      if (!ts.arrived) continue;
      revealedCount++;
      const { x, y } = proj(p.c);
      const isNew = state.mapReveal === p.t.id;
      const hole = s("circle", { cx: x, cy: y, r: isNew ? 0 : R, fill: "black", filter: "url(#fogblur)" });
      if (isNew) hole.append(s("animate", { attributeName: "r", from: "0", to: String(R), dur: "2.8s", begin: "0.5s", fill: "freeze", calcMode: "spline", keySplines: "0.2 0.8 0.3 1", keyTimes: "0;1" }));
      mask.append(hole);
      const m = s("g", { class: "map-marker" + (isNew ? " new" : "") + (ts.done ? " done" : ""), transform: `translate(${x} ${y})` },
        s("circle", { r: 16, class: "mm-ring" }),
        ts.done ? s("polygon", { points: "0,-9 -8,6 8,6", class: "mm-tri", style: `fill:${p.t.color}` }) : s("circle", { r: 5, class: "mm-dot" }),
        s("text", { y: 32, class: "mm-label" }, p.t.name));
      markers.append(m);
    }
    if (state.mapReveal) { state.mapReveal = null; save(); }
    const fog = state.finalDone ? null : s("rect", { x: 0, y: 0, width: W, height: H, fill: "url(#fogpat)", mask: "url(#fogmask)", class: "map-fog" });
    const player = s("g", { class: "map-player hidden" }, s("circle", { r: 14, class: "mp-wave" }), s("circle", { r: 6, class: "mp-dot" }));
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "map-svg" },
      s("defs", {},
        s("filter", { id: "fogblur", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: "14" })),
        s("pattern", { id: "fogpat", width: 60, height: 60, patternUnits: "userSpaceOnUse" },
          s("rect", { width: 60, height: 60, fill: "#071118" }),
          s("circle", { cx: 12, cy: 18, r: 1, fill: "#1d3a48" }), s("circle", { cx: 44, cy: 40, r: 1.3, fill: "#1d3a48" }), s("circle", { cx: 30, cy: 6, r: 0.8, fill: "#16303c" })),
        mask),
      s("rect", { x: 0, y: 0, width: W, height: H, class: "map-bg" }), decor, fog, markers, player,
      s("text", { x: W / 2, y: 26, class: "map-title" }, "Tierra de León"));
    const updatePlayer = () => {
      if (!Geo.pos) return;
      const { x, y } = proj(Geo.pos);
      if (x < 0 || y < 0 || x > W || y > H) { player.classList.add("hidden"); return; }
      player.classList.remove("hidden");
      player.setAttribute("transform", `translate(${x} ${y})`);
    };
    Geo.listeners.add(updatePlayer);
    viewCleanup.push(() => Geo.listeners.delete(updatePlayer));
    updatePlayer();
    v.append(h("section", { class: "card map-card" }, svg,
      h("div", { class: "map-legend" }, h("span", {}, `Zonas descubiertas: ${revealedCount} de 3`), h("span", { class: "muted" }, state.finalDone ? "La niebla se ha disipado." : "La niebla se disipa al descubrir cada santuario."))));
  }

  function viewShop(v) {
    v.append(h("section", { class: "card shop-head" },
      h("div", { class: "eyebrow" }, "El Mercader"),
      h("p", { class: "muted" }, "\"¡Bienvenida, heroína! Aquí tus rupias valen oro. Bueno... valen un peso cada una.\""),
      h("div", { class: "balance" }, rupeeIcon("big"), h("span", {}, balance()), h("small", {}, "rupias"))));
    const list = h("section", { class: "card" }, h("div", { class: "eyebrow" }, "Mercancía"));
    for (const item of CFG.shop) {
      let action;
      if (item.custom) {
        const amount = h("input", { class: "field small", type: "number", min: "1", inputmode: "numeric", placeholder: "Rupias" });
        action = h("form", {
          class: "answer-row",
          onsubmit: (e) => {
            e.preventDefault();
            const n = Math.floor(Number(amount.value));
            if (!n || n <= 0) return;
            if (n > balance()) { Sound.synth("error"); shake(amount); toast("No tienes suficientes rupias."); return; }
            buy({ name: item.name, price: n });
          }
        }, amount, h("button", { class: "btn primary", type: "submit" }, "Canjear"));
      } else {
        action = h("button", {
          class: "btn primary", disabled: balance() < item.price ? true : null,
          onclick: () => buy({ name: item.name, price: item.price })
        }, h("span", { class: "price" }, rupeeIcon(), item.price), "Comprar");
      }
      list.append(h("div", { class: "shop-item" }, h("div", {}, h("strong", {}, item.name), h("p", { class: "muted" }, item.text)), action));
    }
    v.append(list);
    if (state.purchases.length) {
      v.append(h("section", { class: "card" }, h("div", { class: "eyebrow" }, "Tus vales"),
        state.purchases.map((p) => h("div", { class: "voucher-row" }, h("span", {}, p.name), h("span", { class: "price" }, rupeeIcon(), p.price)))));
    }
  }
  function buy(item) {
    modal("¿Confirmar compra?", h("p", {}, `${item.name} por ${item.price} rupias.`), [
      { label: "Cancelar", kind: "ghost" },
      {
        label: "Comprar", kind: "primary",
        onClick: () => {
          state.spent += item.price;
          state.purchases.unshift({ ...item, t: Date.now() });
          addLog(`Compraste ${item.name} (${item.price} rupias)`);
          save();
          updateHud();
          Sound.synth("item");
          setTimeout(() => {
            modal("¡Gracias por tu compra!", h("div", { class: "voucher" }, h("div", { class: "eyebrow" }, "Vale del Mercader"), h("strong", {}, item.name), h("div", { class: "price" }, rupeeIcon(), item.price), h("p", { class: "muted" }, "Muéstrale este vale a tu compañero.")));
            renderView();
          }, 300);
        }
      }
    ]);
  }

  function viewJournal(v) {
    const t2 = state.temples.t2, t3 = state.temples.t3;
    if (t2 && t2.puzzle) {
      v.append(h("section", { class: "card" }, h("div", { class: "eyebrow" }, "Canción de la Piedra Aullante"),
        h("div", { class: "song-notation big" }, CFG.melody.map((k) => CFG.notes[k].label).join("   ")),
        h("button", { class: "btn", onclick: async () => { Sound.unlock(); for (const k of CFG.melody) { Sound.note(k); await sleep(560); } } }, "Escuchar")));
    }
    if (t3 && t3.cipherSolved) v.append(h("section", { class: "card" }, h("div", { class: "eyebrow" }, "Mensaje descifrado"), h("div", { class: "cipher-text solved" }, CFG.puzzles.cipher.plain)));
    const photos = [];
    for (const t of CFG.temples) for (const q of t.proof) if (q.type === "photo") { const src = getPhoto(`${t.id}-${q.id}`); if (src) photos.push(src); }
    for (const q of CFG.sideQuests) { const src = getPhoto(`side-${q.id}`); if (src) photos.push(src); }
    if (photos.length) v.append(h("section", { class: "card" }, h("div", { class: "eyebrow" }, "Recuerdos"), h("div", { class: "gallery" }, photos.map((src) => h("img", { src, alt: "", onclick: () => openPhoto(src) })))));
    if (state.finalDone) v.append(h("section", { class: "card" }, h("div", { class: "eyebrow" }, "Carta"), h("button", { class: "btn primary", onclick: openLetter }, "Leer la carta de tu compañero")));
    v.append(h("section", { class: "card" }, h("div", { class: "eyebrow" }, "Bitácora"),
      state.log.length ? h("ul", { class: "log" }, state.log.map((e) => h("li", {}, h("time", {}, new Date(e.t).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })), e.text))) : h("p", { class: "muted" }, "Tu leyenda aún no tiene páginas.")));
  }

  async function finalCeremony() {
    Sound.play("final", 2);
    const o = overlay("ceremony");
    const stage = h("div", { class: "ceremony-stage" });
    const tri = triforceSvg(new Set(["poder", "sabiduria", "valor"]), "ceremony-tri assemble");
    const text = h("div", { class: "ceremony-text" });
    stage.append(tri, text);
    o.append(stage);
    Sound.synth("whoosh");
    await sleep(3800);
    o.classList.add("flash");
    Sound.synth("item");
    await sleep(900);
    for (const line of CFG.texts.finalLines) {
      text.textContent = line;
      text.classList.add("show");
      await sleep(3200);
      text.classList.remove("show");
      await sleep(900);
    }
    state.finalDone = true;
    addLog("Reuniste la Trifuerza");
    save();
    const L = CFG.letter;
    sendOnce("letter", () => ({ to: Mail.player, subject: tx(CFG.mail.letterSubject), html: Mail.letter({ title: tx(L.title), paragraphs: L.paragraphs.map(tx), signature: tx(L.signature) }) }));
    alertMail("final", fill(CFG.mail.alerts.final, {}), [`Rupias ganadas: ${state.rupees}. Gastadas: ${state.spent}.`]);
    stage.innerHTML = "";
    await showBooks(stage, o);
  }
  async function showBooks(stage, o) {
    const list = h("div", { class: "books" });
    stage.append(h("div", { class: "eyebrow center" }, CFG.collectionName), list);
    for (const b of CFG.books) {
      const card = h("div", { class: "book", style: { "--c": b.color } },
        b.cover ? h("img", { class: "book-cover", src: b.cover, alt: b.title }) : h("div", { class: "book-spine" }),
        h("div", { class: "book-body" }, h("div", { class: "book-frag" }, b.fragmentName), h("div", { class: "book-title" }, b.title), h("div", { class: "book-text" }, b.text)));
      list.append(card);
      await sleep(80);
      card.classList.add("show");
      Sound.synth("secret");
      await sleep(1900);
    }
    const actions = h("div", { class: "ceremony-actions" },
      h("p", { class: "delivery" }, CFG.texts.delivery),
      h("button", { class: "btn primary big", onclick: openLetter }, "Leer la carta de tu compañero"),
      h("button", { class: "btn ghost", onclick: () => { o.close(); renderView(); } }, "Volver a la tableta"));
    stage.append(actions);
    await sleep(60);
    actions.classList.add("show");
  }
  function replayBooks() {
    const o = overlay("ceremony flash");
    const stage = h("div", { class: "ceremony-stage" });
    o.append(stage);
    Sound.play("final");
    showBooks(stage, o);
  }
  function openLetter() {
    const L = CFG.letter;
    const o = overlay("letter-overlay");
    o.append(h("div", { class: "letter" },
      h("h3", {}, L.title),
      L.paragraphs.map((p) => h("p", {}, tx(p))),
      h("div", { class: "signature" }, tx(L.signature)),
      h("button", { class: "btn ghost", onclick: () => o.close() }, "Cerrar")));
  }

  function openSettings() {
    Sound.synth("tap");
    const vol = h("input", { type: "range", min: "0", max: "1", step: "0.05", value: String(state.musicVolume), class: "range" });
    vol.addEventListener("input", () => Sound.setVolume(Number(vol.value)));
    const companion = h("div", { class: "companion" });
    const unlockBtn = h("button", { class: "btn ghost", onclick: async () => { if (await askSeal()) { unlockBtn.remove(); companionTools(companion); } } }, "Herramientas del compañero");
    companion.append(unlockBtn);
    modal("Configuración", h("div", { class: "settings" },
      h("label", { class: "setting" }, h("span", {}, "Volumen de la música"), vol),
      h("button", { class: "btn", onclick: toggleFullscreen }, isFullscreen() ? "Salir de pantalla completa" : "Pantalla completa"),
      h("button", { class: "btn ghost", onclick: editNames }, "Cambiar nombres"),
      h("button", { class: "btn ghost", onclick: () => { document.querySelector(".modal-overlay")?.close?.(); runIntro(true); } }, "Ver la introducción otra vez"),
      companion,
      h("button", { class: "btn danger", onclick: confirmReset }, "Reiniciar la aventura desde cero")
    ), [{ label: "Cerrar", kind: "primary" }]);
  }
  function editNames() {
    const a = h("input", { class: "field", maxlength: "14", value: heroName() });
    const b = h("input", { class: "field", maxlength: "14", value: horseName() });
    setTimeout(() => modal("Nombres", h("div", { class: "settings" }, h("label", { class: "setting" }, h("span", {}, "Heroína"), a), h("label", { class: "setting" }, h("span", {}, "Yegua"), b)), [
      { label: "Cancelar", kind: "ghost" },
      {
        label: "Guardar", kind: "primary",
        onClick: () => {
          if (!a.value.trim() || !b.value.trim()) return false;
          state.heroName = a.value.trim();
          state.horseName = b.value.trim();
          save();
          document.title = titleText();
          renderSlate();
        }
      }
    ]), 450);
  }
  function companionTools(container) {
    const st = currentStage();
    const tools = [];
    if (st.kind === "puzzle") {
      tools.push(["Resolver la prueba actual", () => { closeAll(); completePuzzle(st); return true; }]);
      tools.push(["Reenviar el pergamino", () => { delete state.mail[`scroll-${st.t.id}`]; save(); }]);
      tools.push(["Abrir el pergamino en esta tableta", () => { location.href = pageUrl(CFG.puzzles[st.t.puzzle].page); return true; }]);
    }
    if (st.kind === "travel") tools.push(["Forzar llegada al santuario", () => { closeAll(); arrive(st); return true; }]);
    if (st.kind === "proof") tools.push(["Completar la pregunta actual", () => {
      const q = st.t.proof.find((p) => st.s.answered[p.id] === undefined);
      if (q) answer(st, q, "(sello del compañero)", 0);
      return true;
    }]);
    tools.push(["Dar 50 rupias", () => { addRupees(50, "Regalo del compañero"); }]);
    container.append(h("div", { class: "eyebrow" }, "Herramientas del compañero"),
      ...tools.map(([label, fn]) => h("button", { class: "btn", onclick: () => { const skipRender = fn(); closeAll(); if (!skipRender) renderView(); } }, label)));
  }
  function closeAll() {
    document.querySelectorAll(".overlay").forEach((o) => (o.close ? o.close() : o.remove()));
  }
  function confirmReset() {
    modal("¿Reiniciar la aventura?", h("p", {}, "Se borrará todo: fragmentos, rupias, fotos y progreso."), [
      { label: "Cancelar", kind: "ghost" },
      {
        label: "Sí, reiniciar", kind: "danger",
        onClick: () => {
          setTimeout(() => modal("¿Totalmente segura?", h("p", {}, "Esta acción no se puede deshacer."), [
            { label: "No", kind: "ghost" },
            { label: "Borrar todo", kind: "danger", onClick: resetAll }
          ]), 450);
        }
      }
    ]);
  }

  if (PAGE) {
    runPuzzlePage(PAGE);
    return;
  }
  Geo.listeners.add(checkArrival);
  Geo.autoStart();
  window.addEventListener("storage", (e) => {
    if (!e.key || !e.key.startsWith(CFG.storageKey + ":")) return;
    checkForest();
    if (document.getElementById("view")) renderView();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    Geo.restart();
    checkForest();
    if (document.getElementById("view")) renderView();
  });
  checkForest();
  document.title = titleText();
  runIntro(!state.introDone);
})();
