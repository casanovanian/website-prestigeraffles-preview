(() => {
  const hero = document.querySelector(".scroll-story");
  const controls = hero.querySelector(".pr-controls");
  const toggle = controls.querySelector(".pr-toggle");
  const buttons = [...controls.querySelectorAll("[data-scene]")];
  const scenes = [...hero.querySelectorAll(".pr-scenes > div")];
  const paragraphs = [...hero.querySelectorAll(".hero-scroll-text")];
  const video = hero.querySelector(".pr-talk video");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let index = 0;
  let paused = motion.matches;
  let inView = false;
  let timer, fadeTimer;

  function update() {
    clearTimeout(timer);
    toggle.toggleAttribute("data-paused", paused);
    toggle.setAttribute(
      "aria-label",
      paused ? "Play background carousel" : "Pause background carousel",
    );
    const playing = inView && !document.hidden && !paused;
    const isVideo = scenes[index].contains(video);
    if (!playing || !isVideo) video.pause();
    if (!playing) return;
    if (isVideo) {
      // If playback is blocked or stalls, keep the poster and continue the sequence.
      if (video.ended) video.currentTime = 0;
      video.play().catch(() => {});
    }
    timer = setTimeout(
      () => show(index + 1),
      Number(scenes[index].dataset.duration),
    );
  }

  function show(next) {
    const previous = scenes[index];
    index = (next + scenes.length) % scenes.length;
    // Keep the outgoing photo opaque until the next shot covers it.
    clearTimeout(fadeTimer);
    scenes.forEach((scene) => scene.classList.remove("is-outgoing"));
    if (!motion.matches && previous !== scenes[index]) {
      previous.classList.add("is-outgoing");
      fadeTimer = setTimeout(
        () => previous.classList.remove("is-outgoing"),
        720,
      );
    }
    scenes.forEach((scene, i) =>
      scene.classList.toggle("is-current", i === index),
    );
    // Give each paragraph two scenes of reading time.
    const activeParagraph = Math.floor(
      (index * paragraphs.length) / scenes.length,
    );
    paragraphs.forEach((paragraph, i) => {
      paragraph.classList.toggle("active", i === activeParagraph);
    });
    buttons.forEach((button, i) => {
      if (i === index) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
    if (scenes[index].contains(video)) video.currentTime = 0;
    update();
  }

  buttons.forEach((button, i) =>
    button.addEventListener("click", () => show(i)),
  );
  toggle.addEventListener("click", () => {
    paused = !paused;
    update();
  });
  controls.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    show(index + (event.key === "ArrowRight" ? 1 : -1));
    buttons[index].focus({ preventScroll: true });
  });

  // Finish a short first scroll at the next section. Leave native scrolling
  // alone once the visitor has passed the banner or reverses direction.
  const nextSection = hero.nextElementSibling;
  let scrollTimer;
  function finishScroll() {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      scrollTimer = null;
      if (nextSection.getBoundingClientRect().top > 0)
        nextSection.scrollIntoView({
          behavior: motion.matches ? "instant" : "smooth",
          block: "start",
        });
    }, 110);
  }
  hero.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY))
        return;
      if (event.deltaY <= 0) {
        clearTimeout(scrollTimer);
        scrollTimer = null;
        return;
      }
      if (nextSection.getBoundingClientRect().top > 0) finishScroll();
    },
    { passive: true },
  );

  let start;
  hero.addEventListener(
    "touchstart",
    (event) => {
      clearTimeout(scrollTimer);
      start = event.touches.length === 1 ? event.touches[0] : null;
    },
    { passive: true },
  );
  hero.addEventListener(
    "touchend",
    (event) => {
      if (!start) return;
      const dx = start.clientX - event.changedTouches[0].clientX;
      const dy = start.clientY - event.changedTouches[0].clientY;
      start = null;
      if (dy > 35 && dy > Math.abs(dx)) finishScroll();
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5)
        show(index + Math.sign(dx));
    },
    { passive: true },
  );

  document.addEventListener("visibilitychange", update);
  motion.addEventListener("change", () => {
    if (motion.matches) {
      paused = true;
      update();
    }
  });
  new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      update();
    },
    { threshold: 0 },
  ).observe(hero);
  controls.hidden = false;
  show(0);
})();
