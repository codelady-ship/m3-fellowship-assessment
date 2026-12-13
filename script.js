(() => {
  const slides = Array.from(document.querySelectorAll(".slide"));
  const stage = document.getElementById("stage");
  const previous = document.getElementById("prev");
  const next = document.getElementById("next");
  const counter = document.getElementById("counter");
  const progress = document.getElementById("progress");
  const dots = document.getElementById("dots");
  const fullscreen = document.getElementById("fullscreen");
  let current = 0;
  let touchStartX = null;
  let firstRender = true;

  slides.forEach((slide, index) => {
    const dot = document.createElement("button");
    dot.className = "dot";
    dot.type = "button";
    dot.setAttribute("aria-label", `Go to slide ${index + 1}`);
    dot.addEventListener("click", () => showSlide(index));
    dots.appendChild(dot);
  });

  function showSlide(index) {
    const oldIndex = current;
    current = Math.max(0, Math.min(index, slides.length - 1));
    const direction = current >= oldIndex ? "forward" : "backward";
    const changed = current !== oldIndex;

    if (changed && !firstRender) {
      const leaving = slides[oldIndex];
      leaving.classList.remove("leave");
      void leaving.offsetWidth;
      leaving.classList.add("leave");
      setTimeout(() => leaving.classList.remove("leave"), 320);
    }
    firstRender = false;

    slides.forEach((slide, i) => {
      const active = i === current;
      slide.classList.toggle("active", active);
      slide.classList.toggle("enter-forward", active && direction === "forward");
      slide.classList.toggle("enter-backward", active && direction === "backward");
      slide.classList.remove("replay");
      if (active) {
        void slide.offsetWidth;
        slide.classList.add("replay");
      }
      slide.setAttribute("aria-hidden", String(!active));
      slide.setAttribute("tabindex", active ? "0" : "-1");
      dots.children[i].classList.toggle("active", active);
      dots.children[i].setAttribute("aria-current", active ? "step" : "false");
    });

    previous.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    counter.innerHTML = `${String(current + 1).padStart(2, "0")} <b>/</b> ${String(slides.length).padStart(2, "0")}`;
    progress.style.width = `${((current + 1) / slides.length) * 100}%`;
    history.replaceState(null, "", `#slide-${current + 1}`);
  }

  previous.addEventListener("click", () => showSlide(current - 1));
  next.addEventListener("click", () => showSlide(current + 1));

  stage.addEventListener("touchstart", event => {
    touchStartX = event.changedTouches[0].screenX;
  }, { passive: true });
  stage.addEventListener("touchend", event => {
    if (touchStartX === null) return;
    const delta = event.changedTouches[0].screenX - touchStartX;
    if (Math.abs(delta) > 55) showSlide(current + (delta < 0 ? 1 : -1));
    touchStartX = null;
  }, { passive: true });

  document.addEventListener("keydown", event => {
    if (["ArrowRight", "PageDown", " "].includes(event.key)) {
      event.preventDefault();
      showSlide(current + 1);
    } else if (["ArrowLeft", "PageUp"].includes(event.key)) {
      event.preventDefault();
      showSlide(current - 1);
    } else if (event.key === "Home") {
      showSlide(0);
    } else if (event.key === "End") {
      showSlide(slides.length - 1);
    }
  });

  fullscreen.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (error) {
      console.warn("Fullscreen is unavailable in this browser.", error);
    }
  });

  function fitStage() {
    if (innerWidth <= 620) { stage.style.removeProperty("--k"); return; }
    const k = Math.min((innerWidth - 32) / 1280, (innerHeight - 120 - 24) / 720);
    stage.style.setProperty("--k", k.toFixed(4));
  }
  fitStage();
  addEventListener("resize", fitStage);
  document.addEventListener("fullscreenchange", fitStage);

  const initial = Number(location.hash.replace("#slide-", ""));
  showSlide(Number.isInteger(initial) && initial > 0 ? initial - 1 : 0);
  const resetScroll = () => window.scrollTo(0, 0);
  resetScroll();
  addEventListener("load", resetScroll);
})();