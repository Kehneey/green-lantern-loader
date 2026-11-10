// The landing page that the ring builds once it is fully charged.
//
// Each part marked data-build="n" is assembled like a construct, in order:
// its outline is traced in green light, then the part flies in and locks
// solid, then the outline fades. The hero builds as soon as the page opens;
// the spectrum builds the first time it scrolls into view.

const TRACE = 520;   // ms to trace one outline
const STEP = 230;    // ms between parts starting

export function createSite({ loaderEl, reducedMotion, onReadout, onBuilt, onSceneVisible, onPart }) {
  const root = document.documentElement;
  const site = document.getElementById("site");
  const hero = document.getElementById("top");
  const spectrumSection = document.getElementById("spectrum");
  const bands = [...site.querySelectorAll(".band")];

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
      const away = Math.min(1, Math.max(0, window.scrollY / h));
      loaderEl.style.setProperty("--away", away.toFixed(3));
      root.classList.toggle("is-scrolled", window.scrollY > 24);
      // The 3D lantern stops drawing once the hero has scrolled away.
      setScene(away < 0.98);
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

  function selectBand(band) {
    bands.forEach(b => b.setAttribute("aria-pressed", String(b === band)));
    spectrumSection.style.setProperty("--hue", band.style.getPropertyValue("--c"));
  }

  bands.forEach(band => {
    band.addEventListener("click", () => selectBand(band));
    band.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse") selectBand(band);
    });
    band.addEventListener("focus", () => selectBand(band));
  });

  return {
    open: openSite,
    close: closeSite,
    get isOpen() {
      return open;
    }
  };
}
