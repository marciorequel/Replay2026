(() => {
  "use strict";

  const STORIES = window.ROTEIRO;
  const LOGO_SOURCES = ["assets/logo/caars.svg", "assets/logo/caars.png"].reverse(); // PNG atual primeiro; SVG oficial, se adicionado, como alternativa
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const SVGNS = "http://www.w3.org/2000/svg";

  const $ = (s) => document.querySelector(s);
  const stage = $("#stage");
  const storiesEl = $("#stories");
  const progressEl = $("#progress");
  const gate = $("#gate");
  const endActions = $("#end-actions");
  const live = $("#live");
  const audio = $("#trilha");
  const btn = {
    prev: $("#btn-prev"), next: $("#btn-next"), pause: $("#btn-pause"),
    mute: $("#btn-mute"), start: $("#btn-start"), replay: $("#btn-replay"), save: $("#btn-save"),
  };

  /* ------------------------------------------------------------------ */
  /* Logo: usa o arquivo oficial em assets/logo/; sem ele, só o nome.    */
  /* ------------------------------------------------------------------ */
  let logoImage = null; // HTMLImageElement carregado, para o cartão PNG
  const logoReady = new Promise((resolve) => {
    let i = 0;
    const tryNext = () => {
      if (i >= LOGO_SOURCES.length) return resolve(null);
      const img = new Image();
      img.onload = () => { logoImage = img; resolve(img); };
      img.onerror = () => { i++; tryNext(); };
      img.src = LOGO_SOURCES[i];
    };
    tryNext();
  });

  function makeLogo() {
    const chip = document.createElement("span");
    chip.className = "logo-chip";
    const fill = () => {
      chip.textContent = "";
      if (logoImage) {
        const img = document.createElement("img");
        img.className = "logo";
        img.src = logoImage.src;
        img.alt = "CAARS";
        chip.appendChild(img);
      } else {
        const w = document.createElement("span");
        w.className = "wordmark";
        w.textContent = "CAARS";
        chip.appendChild(w);
      }
    };
    fill();
    logoReady.then(fill);
    return chip;
  }

  /* ------------------------------------------------------------------ */
  /* Arte abstrata original                                              */
  /* ------------------------------------------------------------------ */
  function rng(seedStr) {
    let h = 2166136261;
    for (const c of seedStr) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => {
      h += 0x6d2b79f5;
      let t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const W = 900, H = 1600;

  function el(name, attrs, parent) {
    const n = document.createElementNS(SVGNS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function drawPath(g, d, o) {
    return el("path", {
      d, pathLength: 1, class: "draw",
      stroke: o.stroke, "stroke-width": o.w || 2, "stroke-linecap": "round", "stroke-linejoin": "round",
      opacity: o.op ?? 1,
      style: `--d:${o.d || 0}s;--dur:${o.dur || 1.8}s`,
    }, g);
  }
  const f = (n) => n.toFixed(1);

  const ART = {
    terrain(g, r) {
      const cx = 560 + r() * 160, cy = 430 + r() * 140;
      const p1 = r() * 6, p2 = r() * 6, p3 = r() * 6;
      for (let i = 0; i < 13; i++) {
        const rad = 60 + i * 52;
        let d = "";
        for (let k = 0; k <= 120; k++) {
          const t = (k / 120) * Math.PI * 2;
          const rr = rad * (1 + 0.14 * Math.sin(3 * t + p1 + i * 0.18) + 0.07 * Math.sin(5 * t + p2) + 0.04 * Math.sin(8 * t + p3 + i * 0.3));
          d += (k ? "L" : "M") + f(cx + rr * Math.cos(t) * 1.15) + "," + f(cy + rr * Math.sin(t));
        }
        drawPath(g, d + "Z", { stroke: i % 4 === 0 ? "var(--art1)" : "var(--art2)", w: i % 4 === 0 ? 3 : 1.6, d: 0.05 * i, dur: 2.2 });
      }
      el("circle", { cx: f(cx), cy: f(cy), r: 9, fill: "var(--art1)", class: "fade", style: "--d:1.4s;fill:var(--art1)" }, g);
    },
    waves(g, r) {
      const slide = el("g", { class: "slide" }, g);
      const n = 11;
      for (let i = 0; i < n; i++) {
        const y = 160 + i * 62;
        const amp = 26 + r() * 46;
        const len = 300;
        const ph = r() * len;
        let d = `M${-100 - ph},${y}`;
        for (let x = -100 - ph; x < W + 500; x += len / 2) {
          const up = Math.round((x + ph) / (len / 2)) % 2 === 0 ? -1 : 1;
          d += ` q${len / 4},${up * amp} ${len / 2},0`;
        }
        drawPath(slide, d, { stroke: i % 3 === 0 ? "var(--art1)" : "var(--art2)", w: i % 3 === 0 ? 4 : 2, d: 0.07 * i, dur: 2 });
      }
    },
    route(g, r) {
      const pts = [];
      let x = 120 + r() * 80, y = 1080;
      pts.push([x, y]);
      for (let i = 0; i < 5; i++) {
        x = i % 2 ? 140 + r() * 200 : 560 + r() * 220;
        y -= 150 + r() * 40;
        pts.push([x, y]);
      }
      let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        const my = (y0 + y1) / 2;
        d += ` C${f(x0)},${f(my)} ${f(x1)},${f(my)} ${f(x1)},${f(y1)}`;
      }
      drawPath(g, d, { stroke: "var(--art2)", w: 34, op: 0.55, dur: 2.4 });
      drawPath(g, d, { stroke: "var(--art1)", w: 5, dur: 2.4, d: 0.15 });
      pts.forEach(([px, py], i) => {
        el("circle", { cx: f(px), cy: f(py), r: i === pts.length - 1 ? 22 : 13, class: "fade", style: `--d:${0.3 + i * 0.38}s;fill:var(--bg);stroke:var(--art1);stroke-width:6` }, g);
      });
    },
    steps(g, r) {
      for (let s = 0; s < 6; s++) {
        const x0 = -60 + s * 70, y0 = 1120 - s * 40;
        const stepW = 120 + r() * 20, stepH = 120 + s * 6;
        let d = `M${x0},${y0}`;
        let x = x0, y = y0;
        for (let k = 0; k < 8; k++) { x += stepW; d += ` H${f(x)}`; y -= stepH; d += ` V${f(y)}`; }
        drawPath(g, d, { stroke: s === 2 ? "var(--art1)" : "var(--art2)", w: s === 2 ? 5 : 2, d: 0.12 * s, dur: 2.2 });
      }
    },
    rings(g, r) {
      const cx = 600, cy = 470;
      for (let i = 0; i < 10; i++) {
        const rad = 50 + i * 46;
        const a0 = r() * Math.PI * 2, sweep = Math.PI * (1.1 + r() * 0.85);
        const full = i % 3 === 0;
        let d;
        if (full) {
          d = `M${cx + rad},${cy} a${rad},${rad} 0 1,0 ${-2 * rad},0 a${rad},${rad} 0 1,0 ${2 * rad},0`;
        } else {
          const x1 = cx + rad * Math.cos(a0), y1 = cy + rad * Math.sin(a0);
          const x2 = cx + rad * Math.cos(a0 + sweep), y2 = cy + rad * Math.sin(a0 + sweep);
          d = `M${f(x1)},${f(y1)} A${rad},${rad} 0 ${sweep > Math.PI ? 1 : 0},1 ${f(x2)},${f(y2)}`;
        }
        drawPath(g, d, { stroke: full ? "var(--art1)" : "var(--art2)", w: full ? 3.5 : 10, op: full ? 1 : 0.8, d: 0.08 * i, dur: 2 });
      }
    },
    ribbons(g, r) {
      for (let i = 0; i < 5; i++) {
        const y = 200 + i * 150 + r() * 40;
        const d = `M-120,${f(y + 220)} C${f(220 + r() * 120)},${f(y - 260)} ${f(560 + r() * 120)},${f(y + 360)} ${W + 140},${f(y - 140)}`;
        drawPath(g, d, { stroke: i % 2 ? "var(--art2)" : "var(--art1)", w: i % 2 ? 46 : 22, op: i % 2 ? 0.7 : 1, d: 0.14 * i, dur: 2.1 });
      }
    },
    mobile(g, r) {
      const phones = [[150, 260, -12], [440, 200, 6], [610, 460, 16]];
      phones.forEach(([x, y, rot], i) => {
        const pg = el("g", { transform: `rotate(${rot} ${x + 120} ${y + 240})` }, g);
        const d0 = 0.25 * i;
        drawPath(pg, `M${x + 34},${y} H${x + 206} Q${x + 240},${y} ${x + 240},${y + 34} V${y + 446} Q${x + 240},${y + 480} ${x + 206},${y + 480} H${x + 34} Q${x},${y + 480} ${x},${y + 446} V${y + 34} Q${x},${y} ${x + 34},${y} Z`,
          { stroke: "var(--art1)", w: 4, d: d0, dur: 1.6 });
        for (let k = 0; k < 4; k++) {
          const tx = x + 30 + (k % 2) * 96, ty = y + 70 + Math.floor(k / 2) * 96;
          el("rect", { x: tx, y: ty, width: 84, height: 84, rx: 18, class: "fade", style: `--d:${d0 + 0.6 + k * 0.1}s;fill:var(--art2);opacity:0` }, pg);
        }
        for (let k = 0; k < 3; k++) {
          drawPath(pg, `M${x + 30},${y + 290 + k * 40} H${x + 130 + r() * 80}`, { stroke: "var(--art2)", w: 10, d: d0 + 0.9 + k * 0.1, dur: 0.8 });
        }
      });
    },
  };

  function buildArt(story) {
    const svg = el("svg", { class: "art", viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true", focusable: "false" });
    const g = el("g", { class: "drift" }, svg);
    ART[story.arte](g, rng(story.id));
    return svg;
  }

  /* ------------------------------------------------------------------ */
  /* Números                                                             */
  /* ------------------------------------------------------------------ */
  function parseNumber(s) {
    if (s.includes("·")) return { kind: "seq", parts: s.split("·").map((p) => p.trim()) };
    const m = s.match(/^([\d.]+)(.*)$/);
    if (!m) return { kind: "static", text: s };
    return { kind: "count", value: parseInt(m[1].replace(/\./g, ""), 10), suffix: m[2] };
  }
  const fmt = (n) => n.toLocaleString("pt-BR");
  const COUNT_START = 450, COUNT_DUR = 1500;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  /* ------------------------------------------------------------------ */
  /* Montagem                                                            */
  /* ------------------------------------------------------------------ */
  const nodes = STORIES.map((s, i) => {
    const sec = document.createElement("section");
    sec.className = `story story--${s.id}` + (s.number ? " has-number" : "");
    sec.dataset.theme = s.tema;
    sec.setAttribute("aria-hidden", "true");
    sec.setAttribute("aria-label", `${i + 1} de ${STORIES.length}`);
    sec.appendChild(buildArt(s));
    const scrim = document.createElement("div"); scrim.className = "scrim"; sec.appendChild(scrim);

    const c = document.createElement("div");
    c.className = "content";
    if (s.id === "cover" || s.id === "final") {
      const hl = document.createElement("div");
      hl.className = "hero-logo";
      hl.appendChild(makeLogo());
      c.appendChild(hl);
    }
    const k = document.createElement("p"); k.className = "kicker"; k.textContent = s.kicker; c.appendChild(k);

    let counter = null;
    if (s.number) {
      const n = document.createElement("p");
      n.className = "number";
      const spec = parseNumber(s.number);
      if (spec.kind === "seq") {
        n.classList.add("is-long");
        spec.parts.forEach((p, j) => {
          if (j) { const sep = document.createElement("span"); sep.className = "seq-sep"; sep.textContent = "·"; sep.style.animationDelay = `${0.55 + j * 0.3 - 0.15}s`; n.appendChild(sep); }
          const sp = document.createElement("span"); sp.className = "seq-part"; sp.textContent = p; sp.style.animationDelay = `${0.55 + j * 0.3}s`; n.appendChild(sp);
        });
      } else if (spec.kind === "count") {
        n.classList.add("len-" + s.number.length);
        n.textContent = fmt(spec.value) + spec.suffix;
        n.setAttribute("aria-label", s.number);
        counter = { node: n, ...spec };
      } else {
        n.textContent = s.number;
      }
      c.appendChild(n);
    }
    const t = document.createElement("h2"); t.className = "title"; t.textContent = s.title; c.appendChild(t);
    const p = document.createElement("p"); p.className = "copy"; p.textContent = s.copy; c.appendChild(p);
    sec.appendChild(c);
    storiesEl.appendChild(sec);

    const seg = document.createElement("div");
    seg.className = "seg";
    seg.appendChild(document.createElement("i"));
    progressEl.appendChild(seg);

    return { sec, seg, fill: seg.firstChild, counter, story: s };
  });
  const barLogo = $("#bar-logo");
  barLogo.appendChild(makeLogo());

  /* ------------------------------------------------------------------ */
  /* Linha do tempo                                                      */
  /* ------------------------------------------------------------------ */
  const state = {
    idx: 0, elapsed: 0,
    started: false, paused: false, held: false, finished: false, hiddenPause: false,
    muted: false, audioOk: true,
  };

  function setCounter(node, elapsed) {
    const c = node.counter;
    if (!c) return;
    if (reduceMotion.matches) { c.node.textContent = fmt(c.value) + c.suffix; return; }
    const t = Math.min(1, Math.max(0, (elapsed - COUNT_START) / COUNT_DUR));
    c.node.textContent = fmt(Math.round(c.value * easeOut(t))) + c.suffix;
  }

  function activate(i) {
    state.idx = i;
    state.elapsed = 0;
    nodes.forEach((n, j) => {
      const on = j === i;
      if (on) {
        n.sec.classList.remove("is-active");
        void n.sec.offsetWidth; // reinicia animações ao rever
        n.sec.classList.add("is-active");
      } else {
        n.sec.classList.remove("is-active");
      }
      n.sec.setAttribute("aria-hidden", on ? "false" : "true");
      n.seg.classList.toggle("done", j < i);
      n.fill.style.transform = j < i ? "scaleX(1)" : "scaleX(0)";
    });
    stage.dataset.theme = STORIES[i].tema;
    stage.classList.toggle("hide-bar-logo", STORIES[i].id === "cover" || STORIES[i].id === "final");
    setCounter(nodes[i], 0);
    const s = STORIES[i];
    live.textContent = [s.kicker, s.number, s.title, s.copy].filter(Boolean).join(". ");
  }

  function finish() {
    state.finished = true;
    const n = nodes[state.idx];
    n.fill.style.transform = "scaleX(1)";
    n.seg.classList.add("done");
    setCounter(n, Infinity);
    btn.pause.hidden = true;
    btn.next.setAttribute("aria-disabled", "true");
    endActions.hidden = false;
    // A trilha segue tocando: não para nem reinicia aqui.
  }

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(100, now - last);
    last = now;
    if (state.started && !state.finished && !state.paused && !state.held && !state.hiddenPause) {
      const cur = nodes[state.idx];
      const dur = cur.story.duracao_ms;
      state.elapsed += dt;
      cur.fill.style.transform = `scaleX(${Math.min(1, state.elapsed / dur)})`;
      setCounter(cur, state.elapsed);
      if (state.elapsed >= dur) {
        if (state.idx < nodes.length - 1) activate(state.idx + 1);
        else finish();
      }
    }
    requestAnimationFrame(tick);
  }

  function frozen() { return state.paused || state.held || state.hiddenPause; }
  function syncFrozen() {
    stage.classList.toggle("is-paused", frozen() && !state.finished);
  }

  /* ------------------------------------------------------------------ */
  /* Áudio                                                               */
  /* ------------------------------------------------------------------ */
  function playAudio() {
    if (!state.audioOk) return Promise.resolve();
    return audio.play().catch(() => {});
  }
  function setMuted(m) {
    state.muted = m;
    audio.muted = m;
    btn.mute.setAttribute("aria-pressed", String(m));
    btn.mute.setAttribute("aria-label", m ? "Ativar som" : "Silenciar");
    btn.mute.querySelector(".i-on").style.display = m ? "none" : "";
    btn.mute.querySelector(".i-off").style.display = m ? "" : "none";
    if (!m && !state.paused && audio.paused && state.started) playAudio();
  }
  function setPaused(p) {
    if (state.finished) return;
    state.paused = p;
    btn.pause.setAttribute("aria-label", p ? "Retomar" : "Pausar");
    btn.pause.querySelector(".i-pause").style.display = p ? "none" : "";
    btn.pause.querySelector(".i-play").style.display = p ? "" : "none";
    if (p) audio.pause(); else playAudio();
    syncFrozen();
  }

  /* ------------------------------------------------------------------ */
  /* Navegação                                                           */
  /* ------------------------------------------------------------------ */
  function next() {
    if (!state.started || state.finished) return;
    if (state.idx < nodes.length - 1) activate(state.idx + 1);
    else finish();
  }
  function prev() {
    if (!state.started) return;
    if (state.finished) {
      state.finished = false;
      endActions.hidden = true;
      btn.pause.hidden = false;
      btn.next.removeAttribute("aria-disabled");
      if (audio.paused && !state.paused) playAudio();
      activate(state.idx);
      return;
    }
    activate(state.elapsed < 900 && state.idx > 0 ? state.idx - 1 : state.idx);
  }
  function replay() {
    state.finished = false;
    endActions.hidden = true;
    btn.pause.hidden = false;
    btn.next.removeAttribute("aria-disabled");
    setPaused(false);
    audio.currentTime = 0;
    playAudio();
    activate(0);
  }

  function start() {
    if (state.started) return;
    state.started = true;
    gate.hidden = true;
    last = performance.now();
    activate(0);
  }

  /* Início: tenta com som; se o navegador bloquear, segura a capa. */
  function boot() {
    activate(0);
    stage.classList.add("is-paused"); // capa parada enquanto decide
    let decided = false;
    const showGate = () => {
      if (decided) return;
      decided = true;
      stage.classList.remove("is-paused");
      gate.hidden = false;
      btn.start.focus();
    };
    const go = () => {
      if (decided) return;
      decided = true;
      stage.classList.remove("is-paused");
      start();
    };
    audio.addEventListener("error", () => {
      state.audioOk = false;
      btn.mute.setAttribute("aria-disabled", "true");
    }, { once: true });

    setTimeout(showGate, 3500); // nada respondeu: pede o toque
    audio.muted = false;
    const p = audio.play();
    if (p && p.then) {
      p.then(go).catch((err) => {
        if (err && err.name === "NotAllowedError") showGate();
        else {
          state.audioOk = false;
          btn.mute.setAttribute("aria-disabled", "true");
          btn.start.lastChild.textContent = " Assistir"; // sem trilha, não promete som
          showGate();
        }
      });
    } else showGate();
  }

  btn.start.addEventListener("click", () => {
    if (state.started) return;
    audio.muted = state.muted;
    playAudio();
    start();
  });

  /* ------------------------------------------------------------------ */
  /* Controles, teclado e gestos                                         */
  /* ------------------------------------------------------------------ */
  btn.prev.addEventListener("click", prev);
  btn.next.addEventListener("click", next);
  btn.pause.addEventListener("click", () => setPaused(!state.paused));
  btn.mute.addEventListener("click", () => { if (state.audioOk) setMuted(!state.muted); });
  btn.replay.addEventListener("click", replay);
  btn.save.addEventListener("click", saveCard);

  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target.tagName || "").toLowerCase();
    const onButton = tag === "button";
    switch (e.key) {
      case "ArrowRight": next(); e.preventDefault(); break;
      case "ArrowLeft": prev(); e.preventDefault(); break;
      case " ": case "k": case "K":
        if (onButton && e.key === " ") return; // espaço ativa o botão focado
        if (!state.started) { btn.start.click(); } else setPaused(!state.paused);
        e.preventDefault(); break;
      case "m": case "M": if (state.audioOk) setMuted(!state.muted); break;
      case "r": case "R": if (state.started) replay(); break;
    }
  });

  let press = null, holdTimer = null;
  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button") || !state.started || state.finished) return;
    press = { x: e.clientX, y: e.clientY, t: performance.now() };
    holdTimer = setTimeout(() => {
      state.held = true;
      audio.pause();
      syncFrozen();
    }, 260);
  });
  const release = (e) => {
    if (!press) return;
    clearTimeout(holdTimer);
    const wasHeld = state.held;
    if (wasHeld) {
      state.held = false;
      if (!state.paused) playAudio();
      syncFrozen();
    }
    const dx = e.clientX - press.x, dy = e.clientY - press.y;
    press = null;
    if (e.type === "pointercancel") return;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); return; }
    if (wasHeld) return;
    const r = stage.getBoundingClientRect();
    (e.clientX - r.left) < r.width / 3 ? prev() : next();
  };
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);
  stage.addEventListener("contextmenu", (e) => e.preventDefault());

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (state.started) { state.hiddenPause = true; audio.pause(); syncFrozen(); }
    } else if (state.hiddenPause) {
      state.hiddenPause = false;
      if (!state.paused || state.finished) playAudio();
      syncFrozen();
    }
  });

  /* ------------------------------------------------------------------ */
  /* Cartão PNG (1080 × 1920)                                            */
  /* Só: 80 anos · 37 mil inscritos · 500+ atletas · 20 mil+ doses       */
  /* ------------------------------------------------------------------ */
  const CARD_DATA = [
    { n: "80", l: "anos" },
    { n: "37 mil", l: "inscritos na Cidade da Advocacia" },
    { n: "500+", l: "atletas nos JARGS" },
    { n: "20 mil+", l: "doses contra a gripe" },
  ];

  function renderCard(withLogo) {
    const cw = 1080, ch = 1920;
    const cv = document.createElement("canvas");
    cv.width = cw; cv.height = ch;
    const x = cv.getContext("2d");
    x.fillStyle = "#08143a"; x.fillRect(0, 0, cw, ch);

    // curvas topográficas
    const r = rng("card");
    x.lineCap = "round";
    for (let i = 0; i < 12; i++) {
      x.beginPath();
      const rad = 60 + i * 56, cx = 940, cy = 250;
      for (let k = 0; k <= 140; k++) {
        const t = (k / 140) * Math.PI * 2;
        const rr = rad * (1 + 0.13 * Math.sin(3 * t + 1.2 + i * 0.2) + 0.06 * Math.sin(5 * t + 2.4));
        const px = cx + rr * Math.cos(t) * 1.15, py = cy + rr * Math.sin(t);
        k ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.closePath();
      x.strokeStyle = i % 4 === 0 ? "#c8f53a" : "rgba(80,110,220,.75)";
      x.lineWidth = i % 4 === 0 ? 4 : 2;
      x.stroke();
    }
    void r;

    // logo
    const M = 88;
    let y = 120;
    if (withLogo && logoImage) {
      const lh = 96;
      const ratio = (logoImage.naturalWidth || 300) / (logoImage.naturalHeight || 100);
      const lw = Math.min(520, lh * ratio);
      const lhh = lw / ratio;
      x.fillStyle = "#ffffff";
      roundRect(x, M, y, lw + 60, lhh + 40, (lhh + 40) / 2); x.fill();
      x.drawImage(logoImage, M + 30, y + 20, lw, lhh);
    } else {
      x.font = "800 72px 'Barlow Condensed'";
      const tw = x.measureText("CAARS").width;
      x.fillStyle = "#ffffff";
      roundRect(x, M, y, tw + 88, 110, 55); x.fill();
      x.fillStyle = "#0b1a3a";
      x.textBaseline = "middle";
      x.fillText("CAARS", M + 44, y + 58);
    }

    x.textBaseline = "alphabetic";
    x.fillStyle = "#c8f53a";
    x.font = "600 44px 'Barlow Condensed'";
    x.fillText("CAARS EM 2026", M, 560);

    // dados
    y = 720;
    CARD_DATA.forEach((d, i) => {
      x.fillStyle = i === 0 ? "#c8f53a" : "#ffffff";
      x.font = `800 ${i === 0 ? 250 : 190}px 'Barlow Condensed'`;
      x.fillText(d.n, M - 6, y + (i === 0 ? 150 : 130));
      x.fillStyle = "rgba(255,255,255,.88)";
      x.font = "500 44px 'Barlow'";
      x.fillText(d.l, M, y + (i === 0 ? 215 : 190));
      y += i === 0 ? 300 : 270;
    });
    return cv;
  }
  function roundRect(x, l, t, w, h, rad) {
    x.beginPath();
    x.moveTo(l + rad, t);
    x.arcTo(l + w, t, l + w, t + h, rad);
    x.arcTo(l + w, t + h, l, t + h, rad);
    x.arcTo(l, t + h, l, t, rad);
    x.arcTo(l, t, l + w, t, rad);
    x.closePath();
  }

  async function saveCard() {
    await document.fonts.ready;
    await logoReady;
    const toBlob = (cv) => new Promise((res, rej) => {
      try { cv.toBlob((b) => (b ? res(b) : rej(new Error("vazio"))), "image/png"); } catch (e) { rej(e); }
    });
    let blob;
    try { blob = await toBlob(renderCard(true)); }
    catch (e) { blob = await toBlob(renderCard(false)); } // arquivo aberto sem servidor: logo bloqueia o canvas
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "caars-em-2026.png";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /* ------------------------------------------------------------------ */
  requestAnimationFrame(tick);
  document.fonts.ready.then(boot);
})();
