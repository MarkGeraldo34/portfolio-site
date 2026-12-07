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
  const cards = items.map((item) => item.querySelector(".quote"));
  const nextButton = document.querySelector("[data-stack-next]");
  const reduceStack = window.matchMedia("(prefers-reduced-motion: reduce)");
  const SENSITIVITY = 180; // how far to drag before the card goes to the back
  const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

  // The last card in `order` is on top. Start with the first review on top.
  let order = items.map((_, i) => i).reverse();

  // A fixed, slightly different tilt for every card.
  const tilts = cards.map((card) => {
    let hash = 0;
    for (const ch of card.textContent.trim()) hash = ((hash << 5) - hash + ch.charCodeAt(0)) | 0;
    return (Math.abs(hash) % 1000) / 100 - 5;
  });

  function render() {
    order.forEach((cardIndex, position) => {
      const item = items[cardIndex];
      const rotateZ = (order.length - position - 1) * 4 + tilts[cardIndex];
      const scale = 1 + position * 0.06 - order.length * 0.06;
      item.style.zIndex = String(position + 1);
      item.classList.toggle("is-top", position === order.length - 1);
      item.querySelectorAll("a").forEach((link) => {
        link.tabIndex = position === order.length - 1 ? 0 : -1; // only the top card's link is reachable
      });
      cards[cardIndex].style.transform = reduceStack.matches ? "none" : `rotateZ(${rotateZ}deg) scale(${scale})`;
    });
  }

  function sendToBack(cardIndex) {
    order = [cardIndex, ...order.filter((i) => i !== cardIndex)];
    render();
  }

  function sendTopToBack() {
    sendToBack(order[order.length - 1]);
  }

  render();
  reduceStack.addEventListener("change", render);
  nextButton?.addEventListener("click", sendTopToBack);

  items.forEach((item, cardIndex) => {
    let startX = 0;
    let startY = 0;
    let pointerId = null;
    let moved = 0;

    item.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      if (event.target.closest("a")) return;
      if (order[order.length - 1] !== cardIndex) return;
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      moved = 0;
      item.classList.add("is-dragging");
      item.style.transition = "none";
    });

    window.addEventListener("pointermove", (event) => {
      if (pointerId !== event.pointerId) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      moved = Math.max(moved, Math.abs(dx), Math.abs(dy));
      // The card follows the pointer a little and leans into the drag.
      const x = dx * 0.6;
      const y = dy * 0.6;
      item.style.transform = `translate(${x}px, ${y}px) rotateX(${clamp(-y * 0.6, 60)}deg) rotateY(${clamp(x * 0.6, 60)}deg)`;
    });

    function release(event) {
      if (pointerId !== event.pointerId) return;
      pointerId = null;
      item.classList.remove("is-dragging");
      item.style.transition = reduceStack.matches ? "none" : "transform 600ms cubic-bezier(0.34, 1.4, 0.64, 1)";
      item.style.transform = "";
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      const isTop = order[order.length - 1] === cardIndex;
      if (isTop && (Math.abs(dx) > SENSITIVITY || Math.abs(dy) > SENSITIVITY)) {
        sendToBack(cardIndex);
        moved = 999; // the click that follows a drag is not a tap
      }
    }

    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);

    item.addEventListener("click", (event) => {
      if (event.target.closest("a")) return;
      if (moved > 6) return;
      if (order[order.length - 1] === cardIndex) sendToBack(cardIndex);
    });
  });

  stack.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      sendTopToBack();
    }
  });
}
