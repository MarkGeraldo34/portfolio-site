// Coverflow carousel of the published products: the active card sits in the middle,
// its neighbours tilt back on either side. Product details live in the
// #products-data JSON block in index.html.
(() => {
  const carousel = document.querySelector("[data-carousel]");
  const stage = document.querySelector("[data-cylinder]");
  const prevButton = document.querySelector("[data-carousel-prev]");
  const nextButton = document.querySelector("[data-carousel-next]");
  const status = document.querySelector("[data-carousel-status]");
  const modal = document.querySelector("[data-modal]");
  const dataElement = document.getElementById("products-data");
  if (!carousel || !stage || !modal || !dataElement) return;

  let products = [];
  try {
    products = JSON.parse(dataElement.textContent);
  } catch (error) {
    return;
  }
  if (!products.length) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const smallScreen = window.matchMedia("(max-width: 640px)");

  const count = products.length;
  const DEPTH = 180; // how far each step sinks away from the viewer
  const ROTATION = 45; // tilt per step, in degrees
  const MAX_TILT = 55;
  const SCALE_STEP = 0.15;
  const MIN_SCALE = 0.4;
  const MAX_VISIBLE = 3;
  const AUTOPLAY_DELAY = 4000;
  const SWIPE_DISTANCE = 80;
  const SWIPE_VELOCITY = 0.5; // px per ms

  function makeCover(product) {
    const cover = document.createElement("div");
    cover.className = "cover";
    cover.style.setProperty("--g1", product.g[0]);
    cover.style.setProperty("--g2", product.g[1]);
    cover.style.setProperty("--g3", product.g[2]);
    if (product.logo) {
      const logo = document.createElement("img");
      logo.className = "cover-logo";
      logo.src = product.logo;
      logo.alt = "";
      logo.width = 64;
      logo.height = 64;
      logo.decoding = "async";
      cover.append(logo);
    }
    [
      ["preview-kind", product.kind],
      ["preview-name", product.name],
      ["preview-url", product.url],
    ].forEach(([className, text]) => {
      const line = document.createElement("span");
      line.className = className;
      line.textContent = text;
      cover.append(line);
    });
    return cover;
  }

  /* Build the cards */

  const faces = products.map((product, index) => {
    const face = document.createElement("button");
    face.type = "button";
    face.className = "carousel-face";
    face.setAttribute("aria-label", `${product.name}: view details (${index + 1} of ${count})`);
    face.append(makeCover(product));
    stage.append(face);
    return face;
  });

  /* Position of every card, relative to the active one */

  let active = 0;
  let spacing = 230;
  let previousOffsets = faces.map(() => null);

  function circularOffset(index) {
    const half = count / 2;
    return ((((index - active + half) % count) + count) % count) - half;
  }

  function render() {
    faces.forEach((face, index) => {
      const offset = circularOffset(index);
      const isActive = offset === 0;
      const visible = Math.abs(offset) <= MAX_VISIBLE;
      const x = offset * spacing;

      let transform;
      if (reduceMotion.matches) {
        transform = `translate3d(${x}px, 0, 0)`;
      } else {
        const tilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, -offset * ROTATION));
        const z = -Math.abs(offset) * DEPTH;
        const scale = Math.max(1 - Math.abs(offset) * SCALE_STEP, MIN_SCALE);
        transform = `translate3d(${x}px, 0, ${z}px) rotateY(${tilt}deg) scale(${scale})`;
      }

      // A card that wraps from one end to the other jumps instead of flying across.
      const previous = previousOffsets[index];
      const jump = previous === null || Math.abs(offset - previous) > count / 2;
      if (jump) face.style.transition = "none";

      face.style.transform = transform;
      face.style.opacity = reduceMotion.matches ? (isActive ? "1" : "0") : visible ? "1" : "0";
      face.style.zIndex = String(count - Math.abs(Math.round(offset)));
      face.style.pointerEvents = visible ? "" : "none";
      face.classList.toggle("is-active", isActive);
      face.tabIndex = isActive ? 0 : -1;

      if (jump) {
        face.getBoundingClientRect(); // commit the jump, then animate again
        face.style.transition = "";
      }
      previousOffsets[index] = offset;
    });

    if (status) status.textContent = `${products[active].name}, ${active + 1} of ${count}`;
  }

  function layout() {
    const card = smallScreen.matches ? 230 : 300;
    spacing = smallScreen.matches ? 160 : 230;
    carousel.style.setProperty("--card", `${card}px`);
    previousOffsets = faces.map(() => null);
    render();
  }

  layout();
  smallScreen.addEventListener("change", layout);
  reduceMotion.addEventListener("change", layout);

  /* Moving between cards, autoplay */

  let hovering = false;
  let focusInside = false;
  let inView = false;
  let modalOpen = false;
  let timer = 0;

  function syncAutoplay() {
    window.clearInterval(timer);
    timer = 0;
    if (reduceMotion.matches || document.hidden || hovering || focusInside || !inView || modalOpen || count < 2) return;
    timer = window.setInterval(() => goTo(active + 1, false), AUTOPLAY_DELAY);
  }

  function goTo(next, fromPerson = true) {
    active = ((next % count) + count) % count;
    render();
    if (fromPerson) syncAutoplay();
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      syncAutoplay();
    }).observe(carousel);
  } else {
    inView = true;
  }

  document.addEventListener("visibilitychange", syncAutoplay);
  carousel.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") {
      hovering = true;
      syncAutoplay();
    }
  });
  carousel.addEventListener("pointerleave", () => {
    hovering = false;
    syncAutoplay();
  });
  carousel.addEventListener("focusin", (event) => {
    // Only keyboard focus pauses the slideshow; a mouse click on a button should not stop it.
    focusInside = event.target.matches(":focus-visible");
    syncAutoplay();
  });
  carousel.addEventListener("focusout", () => {
    focusInside = false;
    syncAutoplay();
  });

  prevButton?.addEventListener("click", () => goTo(active - 1));
  nextButton?.addEventListener("click", () => goTo(active + 1));

  /* Drag or swipe to move */

  let dragging = false;
  let startX = 0;
  let lastX = 0;
  let lastTime = 0;
  let speed = 0;
  let travelled = 0;

  carousel.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    dragging = true;
    travelled = 0;
    speed = 0;
    startX = lastX = event.clientX;
    lastTime = performance.now();
    stage.style.transition = "none";
    carousel.classList.add("is-dragging");
  });

  window.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const now = performance.now();
    const dx = event.clientX - startX;
    travelled = Math.max(travelled, Math.abs(dx));
    speed = (event.clientX - lastX) / Math.max(1, now - lastTime);
    lastX = event.clientX;
    lastTime = now;
    stage.style.transform = `translateX(${dx * 0.12}px)`; // a little give while dragging
  });

  function endDrag(event) {
    if (!dragging) return;
    dragging = false;
    carousel.classList.remove("is-dragging");
    stage.style.transition = "";
    stage.style.transform = "";

    const dx = (event.clientX ?? lastX) - startX;
    if (dx < -SWIPE_DISTANCE || speed < -SWIPE_VELOCITY) goTo(active + 1);
    else if (dx > SWIPE_DISTANCE || speed > SWIPE_VELOCITY) goTo(active - 1);
  }

  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  /* Keyboard: arrows move between cards */

  carousel.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    goTo(active + (event.key === "ArrowRight" ? 1 : -1));
    faces[active].focus({ preventScroll: true });
  });

  faces.forEach((face, index) => {
    face.addEventListener("click", () => {
      if (travelled > 6) return; // that was a drag, not a click
      if (index === active) openModal(index);
      else goTo(index);
    });
  });

  /* Product modal */

  const modalCover = modal.querySelector("[data-modal-cover]");
  const modalName = modal.querySelector("[data-modal-name]");
  const modalDesc = modal.querySelector("[data-modal-desc]");
  const modalTags = modal.querySelector("[data-modal-tags]");
  const modalLink = modal.querySelector("[data-modal-link]");
  const modalLinkName = modal.querySelector("[data-modal-link-name]");
  const modalPanel = modal.querySelector(".modal-panel");
  const flyEase = "cubic-bezier(0.32, 0.72, 0, 1)";
  let sourceFace = null;
  let closeTimer = 0;

  function flyFrom(sourceRect) {
    const target = modalCover.getBoundingClientRect();
    const dx = sourceRect.left - target.left;
    const dy = sourceRect.top - target.top;
    const sx = sourceRect.width / target.width;
    const sy = sourceRect.height / target.height;
    return `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
  }

  function openModal(index) {
    const product = products[index];
    sourceFace = faces[index];
    clearTimeout(closeTimer);

    modalCover.replaceChildren(makeCover(product));
    modalName.textContent = product.name;
    modalDesc.textContent = product.description;
    modalTags.textContent = product.tags;
    modalLink.href = product.href;
    modalLinkName.textContent = product.name;

    modalOpen = true;
    syncAutoplay();
    modal.hidden = false;
    document.body.classList.add("modal-open");

    const sourceRect = sourceFace.querySelector(".cover").getBoundingClientRect();
    modalCover.style.transition = "none";
    modalCover.style.transformOrigin = "0 0";
    modalCover.style.transform = reduceMotion.matches ? "none" : flyFrom(sourceRect);
    modalCover.getBoundingClientRect(); // commit the starting position

    modal.classList.add("is-open");
    modalCover.style.transition = reduceMotion.matches ? "none" : `transform 650ms ${flyEase}`;
    modalCover.style.transform = "none";

    modal.querySelector("[data-modal-close-button]").focus({ preventScroll: true });
  }

  function closeModal() {
    if (!modalOpen) return;
    const sourceRect = sourceFace.querySelector(".cover").getBoundingClientRect();

    modal.classList.remove("is-open");
    modalCover.style.transition = reduceMotion.matches ? "none" : `transform 480ms ${flyEase}`;
    modalCover.style.transform = reduceMotion.matches ? "none" : flyFrom(sourceRect);

    closeTimer = window.setTimeout(
      () => {
        modal.hidden = true;
        modalCover.style.transition = "none";
        modalCover.style.transform = "none";
        document.body.classList.remove("modal-open");
        modalOpen = false;
        sourceFace.focus({ preventScroll: true });
        syncAutoplay();
      },
      reduceMotion.matches ? 0 : 500,
    );
  }

  modal.querySelectorAll("[data-modal-close]").forEach((element) => {
    element.addEventListener("click", closeModal);
  });

  document.addEventListener("keydown", (event) => {
    if (!modalOpen) return;
    if (event.key === "Escape") {
      closeModal();
      return;
    }
    if (event.key === "Tab") {
      const focusable = [...modalPanel.querySelectorAll("a[href], button")];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
})();
