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
  const ringName = i => tabs[i].textContent;
  let current = 3;
  let playing = null;
  const noteOf = button => button.closest(".entry").querySelector("small[role=status]");
  // Play and Next sit together in one row.
  panels.forEach(panel => {
    const button = panel.querySelector(".oath-play");
    const row = document.createElement("div");
    row.className = "oath-row";
    button.before(row);
    row.append(button);
  });
  // The user may reach the gallery while a slow connection is still loading the oath.
  function refreshTracks() {
    for (const panel of panels) {
      const button = panel.querySelector(".oath-play");
      if (button.disabled && audio.hasOath(button.dataset.track)) {
        button.disabled = false;
        if (!playing || playing.button !== button) noteOf(button).textContent = "";
      }
    }
  }
  window.addEventListener("ring-audio-ready", refreshTracks);

  /* ----------------------------------- */
  /* Oath captions                       */
  /* ----------------------------------- */

  // While an oath plays, its lines take over the ring artwork like a trailer
  // title card, each word lighting as it is spoken. The status note carries
  // each whole line for screen readers.
  const plain = word => word.toLowerCase().replace(/[^a-z']/g, "");
  let captionFrame = 0;
  let caption = null;

  function buildCaptions(host, track) {
    const data = CAPTIONS[track];
    if (!data || !host) return null;
    let box = host.querySelector(`.oath-captions[data-track="${track}"]`);
    if (!box) {
      host.querySelectorAll(".oath-captions").forEach(old => old.remove());
      box = document.createElement("div");
      box.className = "oath-captions";
      box.dataset.track = track;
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
      host.appendChild(box);
    }
    return {
      data,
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
        if (index >= 0 && note) note.textContent = data.lines[index].map(([word]) => word).join(" ");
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
      if (t > data.end + 1.2) els[els.length - 1].classList.add("is-past");
    }
    captionFrame = requestAnimationFrame(() => stepCaptions(note));
  }

  function stopCaptions() {
    cancelAnimationFrame(captionFrame);
    captionFrame = 0;
    if (!caption) return;
    caption.els.forEach(el => el.classList.remove("is-current", "is-past"));
    caption.lines.flat().forEach(span => span.classList.remove("is-on"));
    caption = null;
  }

  /* ----------------------------------- */
  /* Oath player (spectrum and quiz)     */
  /* ----------------------------------- */

  // One oath at a time, anywhere on the page. `host` receives the captions,
  // `stage` gets .is-reciting while it plays, `button` toggles play/stop and
  // `note` is the live status line.
  function setButton(button, on) {
    if (!button) return;
    button.classList.toggle("playing", on);
    button.firstElementChild.textContent = on ? "Stop oath" : button.dataset.idle || "Play oath";
  }

  function stopOath(finished = false) {
    if (!playing) return;
    const current = playing;
    playing = null;
    stopCaptions();
    audio.stopVoiceClip();
    current.stage?.classList.remove("is-reciting");
    setButton(current.button, false);
    if (current.note) current.note.textContent = "";
    document.dispatchEvent(new CustomEvent("oath-state", { detail: false }));
    if (finished) current.onDone?.();
  }

  async function playOath({ track, label, host, stage, button, note, section, onDone }) {
    stopOath();
    startAudio();
    const current = { track, host, stage, button, note, section, onDone };
    playing = current;
    setButton(button, true);
    if (note) note.textContent = "Loading recording…";
    try {
      await audio.prepareOath(track);
      if (playing !== current) return;
      const duration = audio.voiceClip(track, () => {
        if (playing === current) stopOath(true);
      });
      if (!duration) throw new Error("Audio unavailable");
      if (note) note.textContent = "Playing " + label + " oath";
      caption = buildCaptions(host, track);
      if (caption) {
        stage?.classList.add("is-reciting");
        captionFrame = requestAnimationFrame(() => stepCaptions(note));
      }
      document.dispatchEvent(new CustomEvent("oath-state", { detail: true }));
    } catch {
      if (playing !== current) return;
      stopOath();
      if (note) note.textContent = "Couldn’t play the oath. Try again.";
    }
  }

  // After an oath ends on its own, the next ring is one tap away, so the
  // nine oaths can be heard as a sequence.
  const nextButton = document.createElement("button");
  nextButton.type = "button";
  nextButton.className = "oath-next";
  nextButton.hidden = true;
  nextButton.addEventListener("click", () => {
    const next = (current + 1) % tabs.length;
    selectRing(next, { direction: 1 });
    tabs[next].focus({ preventScroll: true });
    playPanel(next);
  });

  function offerNext(index) {
    const next = (index + 1) % tabs.length;
    nextButton.innerHTML = "<span>Next</span> <b>" + ringName(next) + "</b> <i aria-hidden=\"true\">→</i>";
    nextButton.setAttribute("aria-label", "Next ring: " + ringName(next) + ", play its oath");
    nextButton.style.setProperty("--next", tabs[next].style.getPropertyValue("--light"));
    panels[index].querySelector(".oath-play").after(nextButton);
    nextButton.hidden = false;
  }

  function playPanel(index) {
    const panel = panels[index];
    const button = panel.querySelector(".oath-play");
    if (button.disabled) return;
    nextButton.hidden = true;
    playOath({
      track: button.dataset.track,
      label: ringName(index),
      host: panel.querySelector(".portrait"),
      stage: panel,
      button,
      note: noteOf(button),
      section: spectrumSection,
      onDone: () => offerNext(index)
    });
  }

  function selectRing(index, { direction = 0 } = {}) {
    if (playing?.section === spectrumSection) stopOath();
    nextButton.hidden = true;
    const from = current;
    current = index;
    const dir = direction || Math.sign(index - from);
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    panels[index].style.setProperty("--from", dir * 28 + "px");
    spectrumSection.style.setProperty("--hue", tabs[index].style.getPropertyValue("--light"));
    spectrumSection.style.setProperty("--tab", index);
    document.dispatchEvent(new CustomEvent("ring-selected", { detail: index }));
    const button = panels[index].querySelector(".oath-play");
    button.disabled = !audio.hasOath(button.dataset.track);
    noteOf(button).textContent = button.disabled ? "Loading…" : "";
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
    button.addEventListener("click", () => {
      if (playing?.button === button) return stopOath();
      playPanel(index);
    });
  });

  // Phones: swipe sideways across the ring to move through the spectrum.
  let swipe = null;
  const gallery = spectrumSection.querySelector(".archive-inner");
  gallery.addEventListener("touchstart", event => {
    if (event.touches.length !== 1 || event.target.closest(".ring-tabs, button, summary")) return (swipe = null);
    const t = event.touches[0];
    swipe = { x: t.clientX, y: t.clientY, at: performance.now() };
  }, { passive: true });
  gallery.addEventListener("touchend", event => {
    if (!swipe) return;
    const t = event.changedTouches[0];
    const dx = t.clientX - swipe.x;
    const dy = t.clientY - swipe.y;
    const quick = performance.now() - swipe.at < 1000;
    swipe = null;
    if (!quick || Math.abs(dx) < 56 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
    const step = dx < 0 ? 1 : -1;
    const next = (current + step + tabs.length) % tabs.length;
    selectRing(next, { direction: step });
    spectrumSection.classList.add("swiped");
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopOath();
  });
  // Leaving the section that is reciting stops the oath.
  const watch = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting && playing?.section === entry.target) stopOath();
    }
  });
  watch.observe(spectrumSection);
  const choose = document.getElementById("choose");
  if (choose) watch.observe(choose);

  return {
    stopOath: () => stopOath(),
    playOath,
    selectRing,
    ringName,
    open: openSite,
    close: closeSite,
    get isOpen() {
      return open;
    }
  };
}
