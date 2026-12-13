(() => {
  const slides = Array.from(document.querySelectorAll(".slide"));
  const stage = document.getElementById("stage");
  const previous = document.getElementById("prev");
  const next = document.getElementById("next");
  const counter = document.getElementById("counter");
  const progress = document.getElementById("progress");
  const dots = document.getElementById("dots");
  const fullscreen = document.getElementById("fullscreen");
  const scan = document.getElementById("scan");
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
      leaving.classList.remove("leave-forward", "leave-backward");
      void leaving.offsetWidth;
      leaving.classList.add(`leave-${direction}`);
      setTimeout(() => leaving.classList.remove("leave-forward", "leave-backward"), 720);
      scan.classList.remove("run-forward", "run-backward");
      void scan.offsetWidth;
      scan.classList.add(`run-${direction}`);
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

  // Animated neural-network background
  const canvas = document.getElementById("bg-net");
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let points = [];
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(90, (innerWidth * innerHeight) / 16000));
    points = Array.from({ length: count }, () => ({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.6 + 0.6,
      amber: Math.random() < 0.08
    }));
  }
  function draw() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      a.x += a.vx; a.y += a.vy;
      if (a.x < 0 || a.x > innerWidth) a.vx *= -1;
      if (a.y < 0 || a.y > innerHeight) a.vy *= -1;
      for (let j = i + 1; j < points.length; j++) {
        const b = points[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 140) {
          ctx.strokeStyle = `rgba(56,225,255,${(1 - d / 140) * 0.22})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      ctx.fillStyle = a.amber ? "rgba(255,181,71,.9)" : "rgba(124,240,255,.85)";
      ctx.shadowColor = a.amber ? "#ffb547" : "#38e1ff";
      ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    if (!reduceMotion) requestAnimationFrame(draw);
  }
  resize();
  addEventListener("resize", resize);
  draw();

  const initial = Number(location.hash.replace("#slide-", ""));
  showSlide(Number.isInteger(initial) && initial > 0 ? initial - 1 : 0);
  const resetScroll = () => window.scrollTo(0, 0);
  resetScroll();
  addEventListener("load", resetScroll);
})();