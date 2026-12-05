/* Chaitanya Pathak · hybrid portfolio · interaction layer
   Content is complete without JS. This file adds motion, stickers,
   lazy video, sound and the song list. GSAP / ScrollTrigger / Lenis come
   from a CDN; if they fail, everything except motion still works. */

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------------- SONGS ----------------
     Each song plays in a YouTube player that loads only when clicked. */
  const songs = [
    { title: "One Dance", artist: "Drake", youtube: "ki0Ocze98U8", why: "My ringtone for seven years. Still not skipping it." },
    { title: "Admirin' You", artist: "Karan Aujla", youtube: "k85UB5b6pJU", why: "My engineering-days anthem. I played it for everyone until it became their favourite too." },
    { title: "Under The Influence", artist: "Chris Brown", youtube: "pfxyk1glEq4", why: "The one that never leaves the rotation." },
  ];

  /* ---------------- SOUND (Web Audio, off by default) ---------------- */
  const sound = (() => {
    const btn = $("#sound");
    const label = btn && $(".sound-label", btn);
    let ctx = null;
    let on = localStorage.getItem("cp-sound") === "on";
    let last = 0;

    const render = () => {
      if (!btn) return;
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute("aria-label", on ? "Turn interface sound off" : "Turn interface sound on");
      if (label) label.textContent = on ? "Sound on" : "Sound off";
    };
    const tone = (freq, dur = 0.08, type = "sine", gain = 0.05, slide = 0) => {
      if (!on) return;
      const now = performance.now();
      if (now - last < 35) return; // don't machine-gun
      last = now;
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    };
    const api = {
      hover: () => tone(880, 0.05, "sine", 0.025),
      click: () => tone(520, 0.09, "triangle", 0.06, 1.6),
      pick: () => tone(300, 0.08, "triangle", 0.05, 1.4),
      drop: () => tone(420, 0.14, "sine", 0.06, 0.5),
    };
    render();
    btn && btn.addEventListener("click", () => {
      on = !on;
      localStorage.setItem("cp-sound", on ? "on" : "off");
      render();
      api.click();
    });
    $$("a, button, .tile, .reel").forEach((el) => el.addEventListener("pointerenter", () => finePointer && api.hover()));
    $$("a, button").forEach((el) => el.addEventListener("click", () => el !== btn && api.click()));
    return api;
  })();

  /* ---------------- LAZY VIDEO: load on approach, play only in view ---------------- */
  const videos = $$("video.lazy-video");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(({ target: v, isIntersecting }) => {
        if (isIntersecting) {
          if (!v.dataset.loaded) {
            $$("source[data-src]", v).forEach((s) => (s.src = s.dataset.src));
            v.load();
            v.dataset.loaded = "1";
          }
          if (!reduce) v.play().catch(() => {});
        } else if (!v.paused) v.pause();
      });
    }, { rootMargin: "200px 0px" });
    videos.forEach((v) => io.observe(v));
  }

  /* ---------------- SONG LIST + SPOTIFY PLAYER ---------------- */
  const tracks = $("#tracks");
  const player = $("#player");
  const vinyl = $("#vinyl");
  if (tracks) {
    if (!songs.length) {
      tracks.innerHTML = `<li><button class="track" disabled><span class="n">··</span><span><span class="t">Playlist dropping soon</span><span class="why">Taste takes time to curate.</span></span><span class="play" aria-hidden="true">♪</span></button></li>`;
    } else {
      songs.forEach((s, i) => {
        const li = document.createElement("li");
        li.innerHTML = `<button class="track" aria-label="Play ${s.title} by ${s.artist}"><span class="n">${String(i + 1).padStart(2, "0")}</span><span><span class="t"></span><span class="why"></span></span><span class="play" aria-hidden="true">▶</span></button>`;
        $(".t", li).textContent = `${s.title} — ${s.artist}`;
        $(".why", li).textContent = s.why || "";
        $("button", li).addEventListener("click", (e) => {
          if (!/^[\w-]{11}$/.test(s.youtube || "")) return;
          $$(".track", tracks).forEach((t) => t.classList.remove("active"));
          e.currentTarget.classList.add("active");
          player.hidden = false;
          player.innerHTML = `<iframe title="${s.title} by ${s.artist} on YouTube" src="https://www.youtube-nocookie.com/embed/${s.youtube}?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
          vinyl && vinyl.classList.add("playing");
        });
        tracks.appendChild(li);
      });
    }
  }

  /* ---------------- DRAGGABLE STICKERS ---------------- */
  $$("[data-drag]").forEach((el) => {
    let sx = 0, sy = 0, x = 0, y = 0, dragging = false;
    el.setAttribute("draggable", "false");
    el.addEventListener("dragstart", (e) => e.preventDefault());
    el.addEventListener("pointerdown", (e) => {
      dragging = true;
      sx = e.clientX - x; sy = e.clientY - y;
      el.setPointerCapture(e.pointerId);
      el.style.zIndex = 20;
      el.style.scale = "1.08";
      sound.pick();
    });
    el.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      x = e.clientX - sx; y = e.clientY - sy;
      el.style.translate = `${x}px ${y}px`;
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      el.style.scale = "";
      sound.drop();
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    // keyboard nudge for accessibility
    el.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 40 : 12;
      const map = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (!map[e.key]) return;
      e.preventDefault();
      x += map[e.key][0]; y += map[e.key][1];
      el.style.translate = `${x}px ${y}px`;
    });
  });

  /* ---------------- CURSOR ---------------- */
  const cursor = $(".cursor");
  if (cursor && finePointer && !reduce) {
    let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
    addEventListener("pointermove", (e) => {
      if (!cursor.classList.contains("on")) { cx = e.clientX; cy = e.clientY; cursor.classList.add("on"); }
      tx = e.clientX; ty = e.clientY;
    }, { passive: true });
    document.addEventListener("pointerleave", () => cursor.classList.remove("on"));
    const loop = () => {
      cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();
    $$("a, button, [data-drag], .tile, .reel, .feat, .door").forEach((el) => {
      el.addEventListener("pointerenter", () => cursor.classList.add("big"));
      el.addEventListener("pointerleave", () => cursor.classList.remove("big"));
    });
  } else if (cursor) cursor.remove();

  /* ---------------- NAV: hide on scroll down, show on scroll up ---------------- */
  const nav = $(".nav");
  let lastY = scrollY;
  addEventListener("scroll", () => {
    const y = scrollY;
    nav.classList.toggle("hide", y > lastY && y > 400);
    lastY = y;
  }, { passive: true });

  $$(".case").forEach((el, i) => el.style.setProperty("--i", i));

  /* ================= MOTION (GSAP) ================= */
  if (reduce || !window.gsap || !window.ScrollTrigger) return;
  document.documentElement.classList.add("js");
  gsap.registerPlugin(ScrollTrigger);

  // Smooth scroll on the GSAP ticker so ScrollTrigger stays in sync.
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    const target = id.length > 1 && $(id);
    if (!target || !lenis) return;
    e.preventDefault();
    lenis.scrollTo(target, { offset: -20 });
  }));

  /* Hero: letters drop in, portrait rises, stickers pop. */
  const line = $("[data-letters]");
  if (line) {
    line.innerHTML = [...line.textContent.trim()].map((c) => `<span class="ch">${c}</span>`).join("");
    line.setAttribute("aria-hidden", "true");
  }
  if ($(".hero2")) {
    gsap.timeline({ defaults: { ease: "power3.out" } })
      .from(".h2-eyebrow, .hero2 h1 span", { y: 40, opacity: 0, duration: 1, stagger: 0.09 }, 0)
      .fromTo(".h2-frame", { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "power4.inOut" }, 0.1)
      .from(".h2-frame img", { scale: 1.15, duration: 1.8, ease: "power3.out" }, 0.1)
      .from(".h2-lead, .h2-cta, .h2-meta > div, .hero2-photo figcaption", { y: 18, opacity: 0, duration: 0.8, stagger: 0.07 }, 0.55);
    gsap.to(".h2-frame img", { yPercent: 8, ease: "none", scrollTrigger: { trigger: ".hero2", start: "top top", end: "bottom top", scrub: true } });
  }

  /* Intro: words light up as you read. */
  const scrub = $("[data-scrub]");
  if (scrub) {
    scrub.innerHTML = scrub.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
    const words = $$(".w", scrub);
    ScrollTrigger.create({
      trigger: scrub, start: "top 80%", end: "bottom 45%", scrub: true,
      onUpdate: (st) => {
        const n = Math.round(st.progress * words.length);
        words.forEach((w, i) => w.classList.toggle("on", i < n));
      },
    });
  }
  $$("[data-reveal]").forEach((el) => gsap.from(el, {
    y: 60, rotate: 10, opacity: 0, duration: 1.1, ease: "power3.out",
    scrollTrigger: { trigger: el, start: "top 85%" },
  }));

  /* Section headings and kickers. */
  $$(".sec-head, .wall-head, .contact h2, .bento-wrap > .kicker, .teaser, .c-hero-head, .next-page").forEach((el) => gsap.from(el, {
    y: 50, opacity: 0, duration: 1, ease: "power3.out",
    scrollTrigger: { trigger: el, start: "top 88%" },
  }));

  /* Bento tiles pop in. */
  if ($(".bento")) gsap.from(".bento .tile", {
    y: 50, scale: 0.94, opacity: 0, duration: 0.8, ease: "back.out(1.4)", stagger: 0.07,
    scrollTrigger: { trigger: ".bento", start: "top 80%" },
  });

  /* Count-ups. Final values stay in the HTML, so a missed trigger never shows 0. */
  $$("[data-count]").forEach((el) => {
    const end = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || "0", 10);
    const suffix = el.dataset.suffix || "";
    ScrollTrigger.create({
      trigger: el, start: "top 92%", once: true,
      onEnter: () => {
        const o = { v: 0 };
        gsap.to(o, { v: end, duration: 1.8, ease: "power2.out", onUpdate: () => (el.textContent = o.v.toFixed(dec) + suffix) });
      },
    });
  });

  const mm = gsap.matchMedia();

  mm.add("(min-width: 721px)", () => {
    /* Case cards stack: each one sinks a little as the next slides over it. */
    const cases = $$(".case");
    cases.forEach((c, i) => {
      const next = cases[i + 1];
      if (!next) return;
      gsap.fromTo(c, { scale: 1, filter: "brightness(1)" }, {
        scale: 0.93, filter: "brightness(0.85)", ease: "none",
        scrollTrigger: { trigger: next, start: "top 95%", end: "top 30%", scrub: true },
      });
    });

    /* Reel wall: pinned, scrolls sideways. */
    const track = $(".wall-track");
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    if (track) gsap.to(track, {
      x: () => -dist(), ease: "none",
      scrollTrigger: { trigger: ".wall-pin", start: "top top", end: () => "+=" + dist(), pin: true, scrub: 0.6, invalidateOnRefresh: true },
    });
  });

  mm.add("(max-width: 720px)", () => {
    $$(".case").forEach((c) => gsap.from(c, {
      y: 60, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: c, start: "top 88%" },
    }));
  });

  /* Wave in the flagship case draws itself. */
  const wave = $(".wave path");
  if (wave) {
    const len = wave.getTotalLength();
    gsap.fromTo(wave, { strokeDasharray: len, strokeDashoffset: len }, {
      strokeDashoffset: 0, duration: 2, ease: "power2.inOut", scrollTrigger: { trigger: wave, start: "top 90%" },
    });
  }

  /* What I bring: the giant words slide in from opposite sides, cards deal out. */
  const bw = $$(".bring-word span");
  bw.forEach((s, i) => gsap.from(s, {
    xPercent: i ? 30 : -30, ease: "none",
    scrollTrigger: { trigger: ".bring", start: "top bottom", end: "top 20%", scrub: true },
  }));
  if ($(".bring-cards")) gsap.from(".bcard", {
    y: 120, rotate: (i) => (i % 2 ? 14 : -14), opacity: 0, duration: 1, ease: "back.out(1.3)", stagger: 0.1,
    scrollTrigger: { trigger: ".bring-cards", start: "top 85%" },
  });

  /* Systems + timeline. */
  $$(".sys, .timeline li, .lesson, .brand-card, .praise-card, .pnote, .door, .s-card, .re-block").forEach((el) => gsap.from(el, {
    y: 40, opacity: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%" },
  }));
  if ($(".flow")) gsap.from(".flow li", {
    x: -20, opacity: 0, duration: 0.5, stagger: 0.1, ease: "power2.out", scrollTrigger: { trigger: ".flow", start: "top 85%" },
  });

  /* Page heroes on work + systems. */
  if ($(".w-hero, .s-hero")) gsap.timeline({ defaults: { ease: "power3.out" } })
    .from(".w-hero-head > *, .s-hero-in > *", { y: 40, opacity: 0, duration: 1, stagger: 0.09 })
    .from(".w-stats > div, .s-loop li", { y: 20, opacity: 0, duration: 0.7, stagger: 0.07 }, 0.4);

  /* Staggered groups: proof stats, featured cases, journey, scope, pipeline, OS row, tools. */
  [[".stat-row", ".stat-row > div"], [".feat-grid", ".feat"], [".journey", ".journey li"], [".scope", ".scope-step"],
   [".pipeline", ".pl-step"], [".os-row", ".os-row li"], [".toolbox", ".toolbox li"]].forEach(([wrap, items]) => {
    if (!$(wrap)) return;
    gsap.from(items, { y: 40, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: wrap, start: "top 85%" } });
  });
  const scope = $(".scope");
  if (scope) {
    const lineEl = document.createElement("span");
    lineEl.className = "scope-line"; lineEl.setAttribute("aria-hidden", "true");
    scope.prepend(lineEl);
    gsap.fromTo(lineEl, { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: scope, start: "top 80%", end: "bottom 50%", scrub: true } });
  }
  if ($(".s-principle")) gsap.from(".s-principle", { y: 60, opacity: 0, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: ".s-principle", start: "top 85%" } });

  /* Vinyl spins while its section is on screen. */
  if (vinyl) ScrollTrigger.create({
    trigger: ".repeat", start: "top 80%", end: "bottom 20%",
    onToggle: (st) => vinyl.classList.toggle("playing", st.isActive || !player.hidden),
  });

  /* Contact highlight sweeps in. */
  if ($(".hl")) gsap.from(".hl", { rotate: -8, scale: 0.6, duration: 0.9, ease: "back.out(2)", scrollTrigger: { trigger: ".contact h2", start: "top 80%" } });

  /* Re-measure once fonts and images have settled. */
  const refresh = () => ScrollTrigger.refresh();
  addEventListener("load", refresh);
  document.fonts && document.fonts.ready.then(refresh);
})();
