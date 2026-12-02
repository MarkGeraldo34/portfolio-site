const header = document.querySelector("[data-header]");
const hero = document.querySelector(".hero");
const navToggle = document.querySelector(".nav-toggle");
const navLinks = [...document.querySelectorAll(".site-nav a")];
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);
const work = document.querySelector("[data-work]");

document.querySelector("[data-year]").textContent = new Date().getFullYear();

function setHeaderState() {
  const pastHero = window.scrollY > hero.offsetHeight - header.offsetHeight;
  header.classList.toggle("is-light", pastHero);
}

function setActiveNav() {
  const currentY = window.scrollY + header.offsetHeight + 96;
  let activeId = "";

  sections.forEach((section) => {
    if (section.offsetTop <= currentY) {
      activeId = section.id;
    }
  });

  navLinks.forEach((link) => {
    link.classList.toggle("is-active", link.getAttribute("href") === `#${activeId}`);
  });
}

function setNav(open) {
  document.body.classList.toggle("nav-open", open);
  header.classList.toggle("nav-active", open);
  navToggle.setAttribute("aria-expanded", String(open));
}

navToggle.addEventListener("click", () => {
  setNav(navToggle.getAttribute("aria-expanded") !== "true");
});

navLinks.forEach((link) => link.addEventListener("click", () => setNav(false)));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
    setNav(false);
    navToggle.focus();
  }
});

window.addEventListener(
  "scroll",
  () => {
    setHeaderState();
    setActiveNav();
  },
  { passive: true },
);
window.addEventListener("resize", setHeaderState);
setHeaderState();
setActiveNav();

// Work index: the preview tile follows the row you hover or focus.
if (work) {
  const list = work.querySelector(".work-list");
  const rows = [...work.querySelectorAll(".work-row")];
  const tiles = [...work.querySelectorAll(".work-preview .preview-tile")];

  // Small screens hide the side panel, so each row carries its own copy of its tile.
  rows.forEach((row) => {
    const source = tiles.find((tile) => tile.dataset.preview === row.dataset.project);
    if (!source) return;
    const copy = source.cloneNode(true);
    copy.classList.remove("is-active");
    copy.classList.add("row-tile");
    copy.removeAttribute("data-preview");
    row.prepend(copy);
  });

  const rowTiles = [...work.querySelectorAll(".row-tile")];
  if ("IntersectionObserver" in window) {
    const reveal = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle("is-visible", entry.isIntersecting);
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.15 },
    );
    rowTiles.forEach((tile) => reveal.observe(tile));
  } else {
    rowTiles.forEach((tile) => tile.classList.add("is-visible"));
  }

  function activate(row) {
    rows.forEach((item) => item.classList.toggle("is-active", item === row));
    tiles.forEach((tile) => {
      tile.classList.toggle("is-active", tile.dataset.preview === row.dataset.project);
    });
  }

  rows.forEach((row) => {
    row.addEventListener("mouseenter", () => {
      list.classList.add("has-hover");
      activate(row);
    });
    row.addEventListener("focus", () => activate(row));
  });

  list.addEventListener("mouseleave", () => list.classList.remove("has-hover"));
}
