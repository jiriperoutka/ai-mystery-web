"use strict";
(() => {
  const menu = document.getElementById("menu");
  const toggle = document.querySelector(".toggle");
  function nav(open) {
    menu.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }
  toggle.addEventListener("click", () => nav(!menu.classList.contains("open")));
  document.addEventListener("click", e => {
    if (!toggle.contains(e.target)) nav(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && menu.classList.contains("open")) {
      nav(false);
      toggle.focus();
    }
  });
  function privacy() {
    const details = document.getElementById("soukromi");
    if (details && location.hash === "#soukromi") details.open = true;
  }
  privacy();
  window.addEventListener("hashchange", privacy);
  document.querySelector('a[href="#soukromi"]')?.addEventListener("click", () => {
    document.getElementById("soukromi").open = true;
  });

  const forest = document.getElementById("forest");
  if (forest) {
    document.querySelector(".atmos").hidden = false;
    const motion = document.getElementById("motion");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let requested = !reduced.matches && !navigator.connection?.saveData;
    function updatePlay() {
      motion.classList.toggle("playing", !forest.paused);
      motion.title = forest.paused ? "Přehrát video" : "Pozastavit video";
      motion.setAttribute("aria-label", motion.title);
    }
    function playScene() {
      if (!requested || document.hidden) forest.pause();
      else forest.play().catch(updatePlay);
    }
    forest.addEventListener("play", updatePlay);
    forest.addEventListener("pause", updatePlay);
    forest.querySelector("source").addEventListener("error", () => {motion.hidden = true});
    motion.addEventListener("click", () => {
      requested = forest.paused;
      playScene();
    });
    document.addEventListener("visibilitychange", playScene);
    reduced.addEventListener("change", () => { if (reduced.matches) {requested = false; playScene()} });
    playScene();
  }

  document.querySelectorAll("button[data-audio]").forEach(button => {
    const media = document.getElementById(button.dataset.audio);
    const ambient = media.id === "fog";
    const wave = button.querySelector(".wave");
    if (ambient) media.volume = .35;
    function updateSound() {
      button.setAttribute("aria-pressed", String(!media.paused));
      button.title = ambient
        ? (media.paused ? "Zapnout zvuk prostředí" : "Vypnout zvuk prostředí")
        : (media.paused ? "Přehrát ukázku tísňového volání" : "Pozastavit ukázku");
      if (!ambient) button.setAttribute("aria-label", button.title);
    }
    function unavailable() {
      button.hidden = true;
      if (!ambient) button.nextElementSibling.open = true;
    }
    button.addEventListener("click", () => {
      if (media.paused) media.play().catch(unavailable);
      else media.pause();
    });
    media.addEventListener("play", updateSound);
    media.addEventListener("pause", updateSound);
    window.addEventListener("pagehide", () => media.pause());
    if (wave) {
      media.addEventListener("timeupdate", () => {
        if (media.duration) wave.style.setProperty("--progress", (media.ended ? 0 : media.currentTime / media.duration * 100) + "%");
      });
    }
  });
})();
