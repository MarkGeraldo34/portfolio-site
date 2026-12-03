// 3D cylinder carousel of the published products.
// The product details live in the #products-data JSON block in index.html.
(() => {
  const carousel = document.querySelector("[data-carousel]");
  const cylinder = document.querySelector("[data-cylinder]");
  const modal = document.querySelector("[data-modal]");
  const dataElement = document.getElementById("products-data");
  if (!carousel || !cylinder || !modal || !dataElement) return;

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
  const step = 360 / count;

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
    } else {
      const monogram = document.createElement("span");
      monogram.className = "cover-logo is-monogram";
      monogram.textContent = (product.name.match(/[A-Z]/g) || [product.name[0]]).slice(0, 2).join("");
      cover.append(monogram);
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

  /* Build the faces */

  const faces = products.map((product, index) => {
    const face = document.createElement("button");
    face.type = "button";
    face.className = "carousel-face";
    face.setAttribute("aria-label", `${product.name}: view details`);
    face.append(makeCover(product));
    face.dataset.index = String(index);
    cylinder.append(face);
    return face;
  });

  function layoutFaces() {
    const cylinderWidth = smallScreen.matches ? 1100 : 1800;
    const faceWidth = cylinderWidth / count;
    const radius = cylinderWidth / (2 * Math.PI);
    faces.forEach((face, index) => {
      face.style.width = `${faceWidth}px`;
      face.style.marginLeft = `${-faceWidth / 2}px`;
      face.style.transform = `rotateY(${index * step}deg) translateZ(${radius}px)`;
    });
  }

  layoutFaces();
  smallScreen.addEventListener("change", layoutFaces);

  /* Rotation state and animation loop */

  let rotation = 0;
  let velocity = 0; // degrees per 60fps frame
  let tween = null;
  let dragging = false;
  let hovering = false;
  let idleUntil = 0;
  let inView = false;
  let modalOpen = false;
  let running = false;
  let lastTime = 0;

  const easeOutCubic = (k) => 1 - Math.pow(1 - k, 3);

  function apply() {
    cylinder.style.transform = `rotate3d(0, 1, 0, ${rotation}deg)`;
  }

  function tweenTo(target, duration = 600) {
    if (reduceMotion.matches) {
      rotation = target;
      tween = null;
      apply();
      return;
    }
    tween = { from: rotation, to: target, start: performance.now(), duration };
    kick();
  }

  function snapToNearest() {
    tweenTo(-Math.round(-rotation / step) * step, 500);
  }

  function bringToFront(index) {
    const base = -index * step;
    const delta = ((((base - rotation) % 360) + 540) % 360) - 180;
    velocity = 0;
    tweenTo(rotation + delta, 600);
  }

  function frontIndex() {
    return ((Math.round(-rotation / step) % count) + count) % count;
  }

  function autoplayAllowed(now) {
    return !reduceMotion.matches && !hovering && !carousel.matches(":focus-within") && now > idleUntil;
  }

  function frame(now) {
    const dt = Math.min(3, (now - lastTime) / 16.67 || 1);
    lastTime = now;

    if (tween) {
      const k = (now - tween.start) / tween.duration;
      if (k >= 1) {
        rotation = tween.to;
        tween = null;
      } else {
        rotation = tween.from + (tween.to - tween.from) * easeOutCubic(k);
      }
    } else if (!dragging) {
      if (Math.abs(velocity) > 0.03) {
        rotation += velocity * dt;
        velocity *= Math.pow(0.94, dt);
        if (Math.abs(velocity) <= 0.03) {
          velocity = 0;
          snapToNearest();
        }
      } else if (autoplayAllowed(now)) {
        rotation += 0.06 * dt;
      }
    }

    apply();

    if (inView && !modalOpen) {
      requestAnimationFrame(frame);
    } else {
      running = false;
    }
  }

  function kick() {
    if (running || !inView || modalOpen) return;
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(frame);
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      if (inView) kick();
    }).observe(carousel);
  } else {
    inView = true;
    kick();
  }

  /* Drag to rotate */

  let startX = 0;
  let lastX = 0;
  let lastMoveTime = 0;
  let travelled = 0;

  carousel.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    dragging = true;
    tween = null;
    velocity = 0;
    travelled = 0;
    startX = lastX = event.clientX;
    lastMoveTime = performance.now();
    carousel.classList.add("is-dragging");
  });

  window.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const now = performance.now();
    const dx = event.clientX - lastX;
    const dRotation = dx * 0.3;
    rotation += dRotation;
    travelled += Math.abs(dx);
    const elapsed = Math.max(8, now - lastMoveTime);
    velocity = velocity * 0.7 + ((dRotation / elapsed) * 16.67) * 0.3;
    lastX = event.clientX;
    lastMoveTime = now;
    apply();
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    carousel.classList.remove("is-dragging");
    idleUntil = performance.now() + 2500;
    if (performance.now() - lastMoveTime > 80) velocity = 0;
    velocity = Math.max(-3, Math.min(3, velocity));
    if (Math.abs(velocity) <= 0.03) snapToNearest();
    kick();
  }

  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  carousel.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") hovering = true;
  });
  carousel.addEventListener("pointerleave", () => {
    hovering = false;
    idleUntil = performance.now() + 1500;
  });

  /* Keyboard: arrows rotate, focusing a card brings it to the front */

  carousel.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = frontIndex() + (event.key === "ArrowRight" ? 1 : -1);
    const index = ((next % count) + count) % count;
    faces[index].focus({ preventScroll: true });
  });

  faces.forEach((face, index) => {
    face.addEventListener("focus", () => bringToFront(index));
    face.addEventListener("click", () => {
      if (travelled > 6) return; // that was a drag, not a click
      openModal(index);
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
        idleUntil = performance.now() + 2500;
        sourceFace.focus({ preventScroll: true });
        kick();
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

  apply();
})();
