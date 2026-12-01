const header = document.querySelector("[data-header]");
const navToggle = document.querySelector(".nav-toggle");
const navLinks = [...document.querySelectorAll(".site-nav a")];
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);
const scrollStack = document.querySelector("[data-scroll-stack]");
const stackCards = scrollStack ? [...scrollStack.querySelectorAll("[data-stack-card]")] : [];

document.querySelector("[data-year]").textContent = new Date().getFullYear();

function setHeaderState() {
  header.classList.toggle("is-scrolled", window.scrollY > 16);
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

function closeNav() {
  document.body.classList.remove("nav-open");
  header.classList.remove("nav-active");
  navToggle.setAttribute("aria-expanded", "false");
}

function updateScrollStack() {
  if (!scrollStack || !stackCards.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const rect = scrollStack.getBoundingClientRect();
  const scrollDistance = scrollStack.offsetHeight - window.innerHeight;
  const progress = Math.min(1, Math.max(0, -rect.top / Math.max(scrollDistance, 1)));
  const transitionCount = Math.max(stackCards.length - 1, 1);
  const stage = progress * transitionCount;

  stackCards.forEach((card, index) => {
    let translateY;
    let scale = 1;

    if (index === 0 || stage >= index) {
      const stackDepth = Math.max(0, stage - index);
      translateY = -stackDepth * 48;
      scale = 1 - stackDepth * 0.038;
    } else if (stage <= index - 1) {
      translateY = window.innerHeight * 0.95;
    } else {
      const entryProgress = stage - (index - 1);
      translateY = (1 - entryProgress) * window.innerHeight * 0.95;
    }

    card.style.transform = `translate3d(0, ${translateY}px, 0) scale(${scale})`;
  });
}

navToggle.addEventListener("click", () => {
  const isOpen = navToggle.getAttribute("aria-expanded") === "true";
  document.body.classList.toggle("nav-open", !isOpen);
  header.classList.toggle("nav-active", !isOpen);
  navToggle.setAttribute("aria-expanded", String(!isOpen));
});

navLinks.forEach((link) => link.addEventListener("click", closeNav));

window.addEventListener(
  "scroll",
  () => {
    setHeaderState();
    setActiveNav();
    updateScrollStack();
  },
  { passive: true },
);
window.addEventListener("resize", updateScrollStack);
setHeaderState();
setActiveNav();
updateScrollStack();
