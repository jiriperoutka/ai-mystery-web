"use strict";
(() => {
  const $ = (s, scope=document) => scope.querySelector(s);
  const $$ = (s, scope=document) => [...scope.querySelectorAll(s)];
  const menu = $("#menu"), cases = $(".cases"), toggle = $(".toggle");
  function nav(open) {
    menu.classList.toggle("expanded",open);
    toggle.setAttribute("aria-expanded",String(open));
    if (!open) cases.open = false;
  }
  toggle.addEventListener("click", () => nav(!menu.classList.contains("expanded")));
  document.addEventListener("click", e => {
    if (!cases.contains(e.target)) cases.open = false;
    if (!toggle.contains(e.target) && (!menu.contains(e.target) || e.target.closest("a"))) nav(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (cases.open) { cases.open = false; $("summary", cases).focus(); }
    else if (menu.classList.contains("expanded")) {nav(false);toggle.focus();}
  });
  document.addEventListener("focusin", e => {
    if (!cases.contains(e.target)) cases.open = false;
    if (!toggle.contains(e.target) && !menu.contains(e.target)) nav(false);
  });
  function privacy() {
    if (location.hash === "#soukromi" && $("#soukromi")) $("#soukromi").open = true;
  }
  window.addEventListener("hashchange",privacy);
  privacy();
  for (const dialog of $$("dialog")) {
    $("[data-close]",dialog)?.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", e => {
      if (e.target !== dialog) return;
      const b = dialog.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
    });
  }
  const audio = $("#clip");
  if (audio) {
    const player = $(".radio"), play = $(".listen"), range = $(".wave input"), caption = $(".captions");
    const lines = [[0,"Mayday! Mayday!"],[1.82,"Tady Prospector."],[2.92,"Voláme o pomoc!"],
      [4.15,"[Výpadek]"],[5.13,"Ta izolace…"],[6.58,"Tohle je proti předpisům!"],
      [8.36,"[Šum]"],[8.78,"Na třetí palubě už nemají vodu!"],[11.16,"[Šum]"],
      [12,"Slyší nás někdo?"],[13.46,"[Konec spojení]"]];
    const format = t => "0:" + String(t).padStart(2,"0");
    let pending = null;
    function sync() {
      const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 14;
      const time = pending ?? (audio.ended ? 0 : audio.currentTime);
      const active = !audio.paused && !audio.ended;
      player.classList.toggle("playing",active);
      play.setAttribute("aria-label",(active ? "Pozastavit" : "Přehrát") + " ukázku tísňového volání");
      range.max = duration;
      range.value = time;
      range.setAttribute("aria-valuetext",Math.round(time) + " z 14 sekund");
      range.parentNode.style.setProperty("--progress",100 * time / duration + "%");
      $("time",player).textContent = format(Math.min(14,Math.ceil(duration - time)));
      caption.hidden = !active;
      if (active) $("span",caption).textContent = lines.filter(([start]) => start <= time).pop()[1];
    }
    function error() {
      caption.hidden = false;
      $("span",caption).textContent = "Zvuk se nepodařilo přehrát. Zkuste přepis vedle stopy.";
    }
    play.addEventListener("click", () => {
      if (audio.paused) audio.play().catch(e => { if (e.name !== "AbortError") error(); });
      else audio.pause();
    });
    range.addEventListener("input", () => {
      const next = Number(range.value);
      if (audio.readyState) audio.currentTime = next;
      else {
        if (pending === null) audio.load();
        pending = next;
      }
      sync();
    });
    audio.addEventListener("loadedmetadata", () => {
      if (pending !== null) { audio.currentTime = pending; pending = null; }
      sync();
    });
    for (const event of ["playing","timeupdate","pause","ended","seeked"]) audio.addEventListener(event,sync);
    audio.addEventListener("error",error);
    $(".transcript").addEventListener("click", () => $("#transcript").showModal());
    sync();
  }
  const gallery = $("#gallery");
  if (gallery) {
    const reel = $(".reel"), cards = $$(".card"), slides = $$("article",gallery);
    let current = 0;
    function step() { return cards[1].offsetLeft - cards[0].offsetLeft; }
    const prev = $(".peek .heading .prev"), next = $(".peek .heading .next");
    function bounds() {
      prev.disabled = reel.scrollLeft < 3;
      next.disabled = reel.scrollLeft + reel.clientWidth >= reel.scrollWidth - 3;
    }
    prev.onclick = () => reel.scrollBy({left:-step()});
    next.onclick = () => reel.scrollBy({left:step()});
    reel.addEventListener("scroll", bounds,{passive:true});
    new ResizeObserver(bounds).observe(reel);
    bounds();
    function zoom(btn, on) {
      btn.setAttribute("aria-pressed",String(on));
      btn.setAttribute("aria-label",on ? "Zmenšit snímek" : "Zvětšit snímek");
      btn.parentNode.classList.toggle("large",on);
      if (!on) {btn.parentNode.scrollLeft = 0;btn.parentNode.scrollTop = 0;}
    }
    function show(i) {
      current = (i + slides.length) % slides.length;
      for (const btn of $$(".zoom",gallery)) zoom(btn,false);
      slides.forEach((el,j) => { el.hidden = current !== j; });
      $(".shelf span",gallery).textContent = "0" + (current+1) + " / 0" + slides.length;
      gallery.setAttribute("aria-label",$("h2",slides[current]).textContent);
      gallery.scrollTop = 0;
    }
    cards.forEach((card,i) => card.addEventListener("click", () => {
      show(i);
      gallery.showModal();
    }));
    $$(".zoom",gallery).forEach(btn => btn.addEventListener("click", e => {
      const box = btn.getBoundingClientRect();
      const x = e.detail ? (e.clientX - box.left) / box.width : 0.5;
      const y = e.detail ? (e.clientY - box.top) / box.height : 0.5;
      const turnOn = btn.getAttribute("aria-pressed") !== "true";
      zoom(btn, turnOn);
      if (turnOn) {
        const frame = btn.parentNode;
        frame.scrollLeft = x * frame.scrollWidth - frame.clientWidth / 2;
        frame.scrollTop = y * frame.scrollHeight - frame.clientHeight / 2;
      }
    }));
    $(".prev",gallery).onclick = () => show(current-1);
    $(".next",gallery).onclick = () => show(current+1);
    gallery.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        if ($(".large",gallery)) return;
        e.preventDefault();
        show(current + (e.key === "ArrowRight" ? 1 : -1));
        if (document.activeElement.closest("[hidden]")) $(".next",gallery).focus();
      }
    });
  }
  const trial = $(".trial");
  if (trial) trial.addEventListener("change", e => {
    const hint = $("#hint");
    hint.textContent = [
      "Podívejte se na druhý úryvek. I za karantény platí podmínka, která musí být splněna před odpojením.",
      "Přesně tak. Hlas hlásí problém. V záznamech teď hledejte žádost o pomoc a odpověď na ni.",
      "Kdo o vodě rozhodl? Ani v jednom úryvku jméno nenajdete. Zatím neznáme ani důvod výpadku."
    ][e.target.value];
    hint.classList.toggle("good",e.target.value === "1");
  });
})();
