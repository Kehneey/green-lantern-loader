// The landing page that the ring builds once it is fully charged.
//
// Each part marked data-build="n" is assembled like a construct, in order:
// its outline is traced in green light, then the part flies in and locks
// solid, then the outline fades. The hero builds as soon as the page opens;
// the spectrum builds the first time it scrolls into view.

import { CAPTIONS } from "./oath-captions.js";

const TRACE = 520;   // ms to trace one outline
const STEP = 230;    // ms between parts starting

export function createSite({ loaderEl, audio, startAudio, reducedMotion, onReadout, onBuilt, onSceneVisible, onPart }) {
  const root = document.documentElement;
  const site = document.getElementById("site");
  const hero = document.getElementById("top");
  const spectrumSection = document.getElementById("spectrum");


  let open = false;
  let timers = [];
  let frame = 0;
  let heroVisible = true;

  // Give every part an outline to trace. Bare text is wrapped so it can be
  // hidden and revealed separately from its outline.
  site.querySelectorAll("[data-build]").forEach(part => {
    const bare = [...part.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (bare) {
      const body = document.createElement("span");
      body.className = "part-body";
      body.append(...part.childNodes);
      part.append(body);
    }
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "trace");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = '<rect x="0.5" y="0.5" pathLength="1" />';
    part.prepend(svg);
  });

  function sizeTraces(scope) {
    scope.querySelectorAll(".trace").forEach(svg => {
      const box = svg.parentElement.getBoundingClientRect();
      const rect = svg.firstChild;
      rect.setAttribute("width", Math.max(1, box.width - 1));
      rect.setAttribute("height", Math.max(1, box.height - 1));
    });
  }

  function later(fn, ms) {
    timers.push(window.setTimeout(fn, ms));
  }

  // Build every part inside a scope, in data-build order.
  function build(scope, { label, done } = {}) {
    if (scope.classList.contains("is-building") || scope.classList.contains("is-built")) return;
    scope.classList.add("is-building");
    sizeTraces(scope);

    const parts = [...scope.querySelectorAll("[data-build]")].sort(
      (a, b) => Number(a.dataset.build) - Number(b.dataset.build)
    );

    if (reducedMotion) {
      parts.forEach(part => part.classList.add("is-traced", "is-solid", "is-done"));
      scope.classList.replace("is-building", "is-built");
      done?.();
      return;
    }

    parts.forEach((part, i) => {
      const start = 260 + i * STEP;
      later(() => {
        part.classList.add("is-traced");
        if (label) onReadout(`${label} ${i + 1} / ${parts.length}`);
      }, start);
      later(() => {
        part.classList.add("is-solid");
        onPart?.(i, parts.length);
      }, start + TRACE);
      later(() => part.classList.add("is-done"), start + TRACE + 700);
    });

    later(() => {
      scope.classList.replace("is-building", "is-built");
      done?.();
    }, 260 + parts.length * STEP + TRACE + 200);
  }

  function reset(scope) {
    scope.classList.remove("is-building", "is-built");
    scope.querySelectorAll("[data-build]").forEach(part => part.classList.remove("is-traced", "is-solid", "is-done"));
  }

  /* ----------------------------------- */
  /* Open / close                        */
  /* ----------------------------------- */

  function openSite() {
    if (open) return;
    open = true;
    selectRing(3);
    site.hidden = false;
    window.scrollTo(0, 0);
    root.classList.add("is-site");
    loaderEl.classList.add("is-site");

    build(site.querySelector(".site-nav"));
    build(hero, {
      label: "Constructing",
      done: () => {
        hero.classList.add("is-live");
        onBuilt();
      }
    });
    onScroll();
  }

  function closeSite() {
    if (!open) return;
    open = false;
    stopOath();
    timers.forEach(window.clearTimeout);
    timers = [];
    window.scrollTo(0, 0);
    root.classList.remove("is-site", "is-scrolled");
    loaderEl.classList.remove("is-site");
    loaderEl.style.setProperty("--away", "0");
    hero.classList.remove("is-live");
    [site.querySelector(".site-nav"), hero, spectrumSection].forEach(reset);
    site.hidden = true;
    setScene(true);
  }

  function setScene(visible) {
    if (visible === heroVisible) return;
    heroVisible = visible;
    onSceneVisible(visible);
  }

  /* ----------------------------------- */
  /* Scroll                              */
  /* ----------------------------------- */

  function onScroll() {
    if (!open || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const h = window.innerHeight;
      const away = Math.min(1, Math.max(0, window.scrollY / Math.max(h, hero.offsetHeight)));
      loaderEl.style.setProperty("--away", away.toFixed(3));
      root.classList.toggle("is-scrolled", window.scrollY > 24);
      // The 3D lantern stops drawing once the hero has scrolled away.
      setScene(away < 0.98);
      hero.style.setProperty("--scroll", away.toFixed(3));
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    if (!open) return;
    sizeTraces(site);
    onScroll();
  });

  new IntersectionObserver(
    entries => {
      if (open && entries[0].isIntersecting) build(spectrumSection);
    },
    { rootMargin: "0px 0px -25% 0px" }
  ).observe(spectrumSection);

  site.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener("click", event => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    });
  });

  /* ----------------------------------- */
  /* Spectrum                            */
  /* ----------------------------------- */

  const tabs = [...spectrumSection.querySelectorAll('[role="tab"]')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute("aria-controls")));
  let playing = null;
  // The user may reach the gallery while a slow connection is still loading the oath.
  function refreshTracks() {
    for (const panel of panels) {
      const button = panel.querySelector(".oath-play");
      if (button.disabled && audio.hasOath(button.dataset.track)) {
        button.disabled = false;
        button.nextElementSibling.textContent = "";
      }
    }
  }
  window.addEventListener("ring-audio-ready", refreshTracks);

  /* ----------------------------------- */
  /* Oath captions                       */
  /* ----------------------------------- */

  // While an oath plays, its lines take over the ring portrait like a
  // trailer title card, each word lighting as it is spoken. The status note
  // under the button carries each whole line for screen readers.
  const plain = word => word.toLowerCase().replace(/[^a-z']/g, "");
  let captionFrame = 0;
  let caption = null;

  function buildCaptions(panel, track) {
    const data = CAPTIONS[track];
    const portrait = panel.querySelector(".portrait");
    if (!data || !portrait) return null;
    let box = portrait.querySelector(".oath-captions");
    if (!box) {
      box = document.createElement("div");
      box.className = "oath-captions";
      box.setAttribute("aria-hidden", "true");
      data.lines.forEach((line, i) => {
        const p = document.createElement("p");
        p.className = "cap-line" + (i === data.lines.length - 1 ? " is-final" : "");
        line.forEach(([word], w) => {
          const span = document.createElement("span");
          span.className = "cap-word" + (data.key.includes(plain(word)) ? " is-key" : "");
          span.textContent = word;
          p.appendChild(span);
          if (w < line.length - 1) p.appendChild(document.createTextNode(" "));
        });
        box.appendChild(p);
      });
      portrait.appendChild(box);
    }
    return {
      data,
      panel,
      lines: [...box.children].map(p => [...p.querySelectorAll(".cap-word")]),
      els: [...box.children],
      current: -1,
      lit: -1
    };
  }

  function stepCaptions(note) {
    captionFrame = 0;
    if (!caption) return;
    const t = audio.clipTime();
    if (t >= 0) {
      const { data, lines, els } = caption;
      let index = -1;
      data.lines.forEach((line, i) => {
        if (t >= line[0][1] - 0.15) index = i;
      });
      if (index !== caption.current) {
        els.forEach((el, i) => {
          el.classList.toggle("is-current", i === index);
          el.classList.toggle("is-past", i < index);
        });
        caption.current = index;
        caption.lit = -1;
        if (index >= 0) note.textContent = data.lines[index].map(([word]) => word).join(" ");
      }
      if (index >= 0) {
        const words = data.lines[index];
        let lit = -1;
        words.forEach(([, at], w) => {
          if (t >= at - 0.04) lit = w;
        });
        if (lit !== caption.lit) {
          lines[index].forEach((span, w) => span.classList.toggle("is-on", w <= lit));
          caption.lit = lit;
        }
      }
      // Hold the last line a moment after the final word, then let it go.
      if (t > data.end + 1.2) caption.els[caption.els.length - 1].classList.add("is-past");
    }
    captionFrame = requestAnimationFrame(() => stepCaptions(note));
  }

  function startCaptions(panel, track, note) {
    stopCaptions();
    caption = buildCaptions(panel, track);
    if (!caption) return;
    panel.classList.add("is-reciting");
    captionFrame = requestAnimationFrame(() => stepCaptions(note));
  }

  function stopCaptions() {
    cancelAnimationFrame(captionFrame);
    captionFrame = 0;
    if (!caption) return;
    caption.panel.classList.remove("is-reciting");
    caption.els.forEach(el => el.classList.remove("is-current", "is-past"));
    caption.lines.flat().forEach(span => span.classList.remove("is-on"));
    caption = null;
  }

  function stopOath() {
    if (!playing) return;
    const { button, note } = playing;
    playing = null;
    stopCaptions();
    audio.stopVoiceClip();
    button.classList.remove("playing");
    button.firstElementChild.textContent = "Play oath";
    note.textContent = "";
  }

  function selectRing(index) {
    stopOath();
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    spectrumSection.style.setProperty("--hue", tabs[index].style.getPropertyValue("--light"));
    document.dispatchEvent(new CustomEvent("ring-selected", { detail: index }));
    const button = panels[index].querySelector(".oath-play");
    button.disabled = !audio.hasOath(button.dataset.track);
    button.nextElementSibling.textContent = button.disabled ? "Recording coming soon" : "";
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectRing(index));
    tab.addEventListener("keydown", event => {
      const n = tabs.length;
      const columns = matchMedia("(max-width:899px)").matches ? 3 : 1;
      const next = { ArrowDown:(index+columns)%n, ArrowUp:(index+n-columns)%n, ArrowRight: (index + 1) % n, ArrowLeft: (index + n - 1) % n,
        Home: 0, End: n - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      selectRing(next);
      tabs[next].focus({ preventScroll: true });
    });

    const button = panels[index].querySelector(".oath-play");
    const note = button.nextElementSibling;
    button.addEventListener("click", async () => {
      if (playing) return stopOath();
      startAudio();
      const current = { button, note };
      playing = current;
      button.classList.add("playing");
      button.firstElementChild.textContent = "Stop oath";
      note.textContent = "Loading recording…";
      try {
        await audio.prepareOath(button.dataset.track);
        if (playing !== current) return;
        const duration = audio.voiceClip(button.dataset.track, () => {
          if (playing === current) stopOath();
        });
        if (!duration) throw new Error("Audio unavailable");
        note.textContent = "Playing " + tab.textContent + " oath";
        startCaptions(panels[index], button.dataset.track, note);
      } catch {
        if (playing !== current) return;
        stopOath();
        note.textContent = "Couldn’t play the oath. Try again.";
      }
    });
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopOath();
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) stopOath();
  }).observe(spectrumSection);

  return {
    stopOath,
    selectRing,
    open: openSite,
    close: closeSite,
    get isOpen() {
      return open;
    }
  };
}
