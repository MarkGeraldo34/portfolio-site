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

  let leaveTimer = 0;

  function showSlide(index) {
    const next = (index + slides.length) % slides.length;
    if (next === current) return;

    // the photo on its way out stays underneath while the new one wipes in
    const leaving = slides[current];
    slides.forEach((slide) => slide !== leaving && slide.classList.remove("is-leaving"));
    leaving.classList.remove("is-active");
    leaving.classList.add("is-leaving");
    window.clearTimeout(leaveTimer);
    leaveTimer = window.setTimeout(() => leaving.classList.remove("is-leaving"), 1300);

    current = next;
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

// Review deck: drag, swipe or tap the top card to send it to the back.
const stack = document.querySelector("[data-stack]");

if (stack) {
  const items = [...stack.querySelectorAll(".stack-item")];
  const nextButton = document.querySelector("[data-stack-next]");
  const reduceStack = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Resting offset and scale per position (0 is the front), and the wash over the cards behind.
  const POSITIONS = [
    { scale: 1, x: 0, y: 0, wash: 0 },
    { scale: 0.95, x: 22, y: 18, wash: 0.2 },
    { scale: 0.9, x: 44, y: 36, wash: 0.36 },
  ];
  const tight = window.matchMedia("(max-width: 560px)"); // smaller offsets on phones
  const DRAG_THRESHOLD = 3; // px of travel before a press counts as a drag

  // order[0] is the front card.
  let order = items.map((_, i) => i);

  function render() {
    order.forEach((cardIndex, position) => {
      const item = items[cardIndex];
      const rest = POSITIONS[Math.min(position, POSITIONS.length - 1)];
      const isFront = position === 0;
      const k = tight.matches ? 0.64 : 1;
      item.style.zIndex = String(items.length - position);
      item.style.transform = `translate(${rest.x * k}px, ${rest.y * k}px) scale(${rest.scale})`;
      item.style.setProperty("--wash", String(rest.wash));
      item.classList.toggle("is-top", isFront);
      item.tabIndex = isFront ? 0 : -1;
      if (isFront) item.setAttribute("role", "group");
      item.querySelectorAll("a").forEach((link) => {
        link.tabIndex = isFront ? 0 : -1; // only the front card's link is reachable
      });
    });
    railButtons.forEach((button, cardIndex) => {
      if (!button) return;
      const isFront = order[0] === cardIndex;
      button.classList.toggle("is-active", isFront);
      button.setAttribute("aria-pressed", String(isFront));
    });
    if (count) count.textContent = `Review ${order[0] + 1} of ${items.length}`;
  }

  // A rail of reviewers: pick one to bring their card to the front.
  const rail = document.querySelector("[data-stack-rail]");
  const count = document.querySelector("[data-stack-count]");
  const railButtons = items.map((item, cardIndex) => {
    if (!rail) return null;
    const card = item.querySelector(".quote");
    const name = item.querySelector(".quote-name")?.textContent.trim() ?? "";
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "rail-button";
    button.style.setProperty("--accent", card.style.getPropertyValue("--accent"));
    const avatar = document.createElement("span");
    avatar.className = "rail-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = item.querySelector(".quote-avatar")?.textContent.trim() ?? "";
    const label = document.createElement("span");
    label.className = "rail-name";
    label.textContent = name;
    button.append(avatar, label);
    button.addEventListener("click", () => bringToFront(cardIndex));
    li.append(button);
    rail.append(li);
    return button;
  });

  function bringToFront(cardIndex) {
    while (order[0] !== cardIndex) order = [...order.slice(1), order[0]];
    render();
  }

  function cycle() {
    order = [...order.slice(1), order[0]];
    render();
  }

  tight.addEventListener("change", render);
  render();
  nextButton?.addEventListener("click", cycle);

  items.forEach((item, cardIndex) => {
    let startX = 0;
    let pointerId = null;
    let dragged = false;

    item.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      if (event.target.closest("a")) return;
      if (order[0] !== cardIndex) return;
      pointerId = event.pointerId;
      startX = event.clientX;
      dragged = false;
    });

    window.addEventListener("pointermove", (event) => {
      if (pointerId !== event.pointerId || reduceStack.matches) return;
      const dx = event.clientX - startX;
      if (!dragged && Math.abs(dx) < DRAG_THRESHOLD) return;
      dragged = true;
      item.classList.add("is-dragging");
      item.style.transform = `translate(${dx}px, 0) scale(1)`; // horizontal only
    });

    function release(event) {
      if (pointerId !== event.pointerId) return;
      pointerId = null;
      item.classList.remove("is-dragging");
      if (dragged) {
        // Any drag release sends the card to the back; it springs home first.
        cycle();
        item.dataset.justDragged = "1";
      }
    }

    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);

    item.addEventListener("click", (event) => {
      if (event.target.closest("a")) return;
      if (item.dataset.justDragged) {
        delete item.dataset.justDragged; // the click that trails a drag is not a tap
        return;
      }
      if (order[0] === cardIndex) cycle();
    });

    item.addEventListener("keydown", (event) => {
      if (order[0] === cardIndex && event.target === item && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        cycle();
      }
    });
  });

  stack.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      cycle();
    }
  });
}
