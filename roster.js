// Lanterns of Earth: a roll call of the people Sector 2814's rings chose.
// Each entry has a timeline position and a line-art "signature construct"
// that draws itself in green light when selected.

const LANTERNS = [
  {
    name: "Hal Jordan", year: 1959, before: "Test pilot",
    text: "The first human a ring chose. The dying Abin Sur's ring went looking for someone who could overcome great fear and found him at the airfield.",
    style: "Fighter-pilot bravado: big, fast, simple shapes.",
    glyph: "M50 10 L56 40 L88 58 L88 64 L56 56 L54 78 L64 86 L64 90 L50 86 L36 90 L36 86 L46 78 L44 56 L12 64 L12 58 L44 40 Z"
  },
  {
    name: "Guy Gardner", year: 1968, before: "Teacher",
    text: "The ring's other candidate on the day it chose Hal. He got a ring of his own later, and has worn it loudly ever since.",
    style: "Blunt force: gloves, bats and battering rams.",
    glyph: "M30 70 C18 58 20 34 36 24 C52 14 76 20 79 40 C81 55 73 66 62 70 L62 86 L32 86 Z M40 48 C48 43 57 46 61 53 M32 76 L62 76"
  },
  {
    name: "John Stewart", year: 1971, before: "Architect",
    text: "Picked by the Guardians as Earth's reserve Lantern. He builds constructs the way he would design a building, down to the last load-bearing beam.",
    style: "Engineered: bridges, girders, every rivet in place.",
    glyph: "M8 70 L92 70 M8 70 Q50 18 92 70 M20 70 L20 55 M35 70 L35 42 M50 70 L50 37 M65 70 L65 42 M80 70 L80 55 M8 80 L92 80"
  },
  {
    name: "Kyle Rayner", year: 1994, before: "Freelance artist",
    text: "Handed the last ring by Ganthet when the Corps had fallen. He kept the light alive alone, and later became a White Lantern.",
    style: "Imaginative: anything he can draw.",
    glyph: "M20 82 L30 60 L72 18 L84 30 L42 72 Z M30 60 L42 72 M65 25 L77 37 M20 82 L28 79"
  },
  {
    name: "Simon Baz", year: 2012, before: "Auto worker",
    text: "From Dearborn, Michigan. A ring found him at the worst moment of his life. He is one of the few Lanterns known to heal with the light.",
    style: "Restraint: barriers, rescues and repair.",
    glyph: "M50 84 C20 64 11 45 21 30 C31 17 46 21 50 34 C54 21 69 17 79 30 C89 45 80 64 50 84 Z M24 50 L39 50 L45 40 L54 61 L60 50 L76 50"
  },
  {
    name: "Jessica Cruz", year: 2014, before: "Survivor",
    text: "She lived with fear long after the danger had passed. A ring chose her because she kept facing it anyway.",
    style: "Protective: shields and walls first.",
    glyph: "M50 12 L84 24 C84 56 70 76 50 88 C30 76 16 56 16 24 Z M50 27 L50 74 M31 44 L69 44"
  },
  {
    name: "Jo Mullein", year: 2019, before: "Police officer",
    text: "Posted far beyond Earth to the Far Sector, she keeps the peace in a city of twenty billion that has outlawed emotion.",
    style: "Investigator: careful, minimal, precise.",
    glyph: "M42 18 A24 24 0 1 0 42.1 18 Z M59 59 L86 86 M30 42 L54 42 M42 30 L42 54"
  }
];

const FIRST = 1955;
const LAST = 2023;

export function initRoster({ audio, reduced }) {
  const list = document.getElementById("rosterList");
  const detail = document.getElementById("rosterDetail");
  if (!list || !detail) return;

  const items = LANTERNS.map((lantern, i) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.id = "lantern-" + i;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-controls", "rosterDetail");
    button.innerHTML = "<span>" + lantern.year + "</span>" + lantern.name;
    button.addEventListener("click", () => {
      select(i);
      keepInView(i);
      audio?.ui();
    });
    button.addEventListener("keydown", event => {
      const n = LANTERNS.length;
      const next = { ArrowDown: (i + 1) % n, ArrowRight: (i + 1) % n, ArrowUp: (i + n - 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      items[next].focus({ preventScroll: true });
      keepInView(next);
    });
    li.append(button);
    list.append(li);
    return button;
  });

  // Phones: the detail opens under the chosen name, like an accordion.
  const narrow = matchMedia("(max-width: 899px)");
  const body = detail.parentElement;
  let selected = 0;
  function place() {
    if (narrow.matches) items[selected].parentElement.append(detail);
    else if (detail.parentElement !== body) body.append(detail);
  }
  narrow.addEventListener("change", place);

  // When an earlier entry closes, the list shifts up: keep the chosen name on screen.
  function keepInView(i) {
    if (!narrow.matches) return;
    const top = items[i].getBoundingClientRect().top;
    if (top < 80 || top > innerHeight * 0.55) items[i].scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
  }

  function select(i) {
    selected = i;
    const lantern = LANTERNS[i];
    items.forEach((button, j) => {
      button.setAttribute("aria-selected", String(i === j));
      button.tabIndex = i === j ? 0 : -1;
    });
    detail.setAttribute("aria-labelledby", items[i].id);
    place();
    const at = ((lantern.year - FIRST) / (LAST - FIRST)) * 100;
    detail.innerHTML =
      '<svg class="roster-glyph" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="' + lantern.glyph + '"/></svg>' +
      '<p class="eyebrow">Recruited ' + lantern.year + " &nbsp;·&nbsp; " + lantern.before + "</p>" +
      "<h3>" + lantern.name + "</h3>" +
      "<p>" + lantern.text + "</p>" +
      '<p class="roster-style"><b>Constructs</b> ' + lantern.style + "</p>" +
      '<div class="roster-time" aria-hidden="true"><span>' + FIRST + '</span><i style="--at:' + at.toFixed(1) + '%"></i>' +
      LANTERNS.map(l => '<b style="--at:' + (((l.year - FIRST) / (LAST - FIRST)) * 100).toFixed(1) + '%"></b>').join("") +
      "<span>" + LAST + "</span></div>";
    if (!reduced) {
      detail.classList.remove("is-drawn");
      void detail.offsetWidth;
    }
    detail.classList.add("is-drawn");
  }

  select(0);
}
