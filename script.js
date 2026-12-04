const header = document.querySelector("[data-header]");
const navToggle = document.querySelector(".nav-toggle");
const navLinks = [...document.querySelectorAll(".site-nav a")];
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

document.querySelector("[data-year]").textContent = new Date().getFullYear();

function setHeaderState() {
  header.classList.toggle("is-light", window.scrollY > 24);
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

// Hero photo slideshow: crossfades on its own, pauses on hover or focus.
const slideshow = document.querySelector("[data-slideshow]");

if (slideshow) {
  const slides = [...slideshow.querySelectorAll(".slide")];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0;
  let timer = 0;

  function showSlide(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle("is-active", i === current);
      slide.setAttribute("aria-hidden", String(i !== current));
    });
  }

  function stopSlides() {
    window.clearInterval(timer);
  }

  function startSlides() {
    stopSlides();
    if (reduceMotion.matches || document.hidden) return;
    timer = window.setInterval(() => showSlide(current + 1), 5000);
  }

  slideshow.addEventListener("mouseenter", stopSlides);
  slideshow.addEventListener("mouseleave", startSlides);
  slideshow.addEventListener("focusin", stopSlides);
  slideshow.addEventListener("focusout", startSlides);
  document.addEventListener("visibilitychange", () => (document.hidden ? stopSlides() : startSlides()));
  startSlides();
}

// Discord has no profile link without a numeric ID, so the icon copies the username.
document.querySelectorAll("[data-copy]").forEach((button) => {
  const tip = button.querySelector(".copy-tip");
  let timer = 0;

  button.addEventListener("click", async () => {
    const value = button.dataset.copy;
    let ok = false;
    try {
      await navigator.clipboard.writeText(value);
      ok = true;
    } catch (error) {
      ok = false;
    }
    tip.textContent = ok ? "Copied: " + value : "Discord: " + value;
    tip.classList.add("is-visible");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => tip.classList.remove("is-visible"), 2200);
  });
});
