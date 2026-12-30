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
    const lines = [[0, "…"], [0.2, "Mayday! Mayday!"], [1.745, ""], [1.82, "Tady Prospector. Voláme o pomoc!"], [3.99, ""], [4.98, "Ta izolace…"], [6.17, ""], [6.36, "Tohle je proti předpisům!"], [8.375, ""], [8.86, "Na třetí palubě už nemají vodu!"], [11.28, ""], [11.91, "Slyší nás někdo?"], [13.595, ""], [14.4, "[kovové rány v trupu lodi]"], [17.23, ""], [18.3, "Kamilo, otevři BH-3-07."], [22.36, ""], [22.72, "Slyšíš mě?"], [24.0, ""], [24.19, "Nejsme nakažení tak, jak říkáš."], [27.22, ""], [27.57, "Otevři—"], [28.79, ""], [30.51, "Nechoďte do uzavřených sekcí."], [33.86, ""], [34.14, "Opakuji všem, kdo tohle ještě…"], [37.89, ""], [39.42, "Signál padá."], [41.01, ""], [41.355, "Jestli nás někdo slyší, loď není—"], [44.88, ""], [45.095, "[praskání a šum]"], [48.836, ""], [51.64, "[šeptem] Maják nechte běžet."], [55.43, ""], [55.76, "Ať ví, že jsme…"], [58.39, ""]];
    const format = t => Math.floor(t/60) + ":" + String(t%60).padStart(2,"0");
    let pending = null;
    function sync() {
      const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 60;
      const time = pending ?? (audio.ended ? 0 : audio.currentTime);
      const active = !audio.paused && !audio.ended;
      player.classList.toggle("playing",active);
      play.setAttribute("aria-label",(active ? "Pozastavit" : "Přehrát") + " tísňové volání");
      range.max = duration;
      range.value = time;
      range.setAttribute("aria-valuetext",Math.round(time) + " z 60 sekund");
      range.parentNode.style.setProperty("--progress",100 * time / duration + "%");
      $("time",player).textContent = format(Math.max(0,Math.ceil(60 - time)));
      caption.hidden = !active;
      if (active) {const line=lines.filter(([start])=>start<=time).pop()[1]; $("span",caption).textContent=line;caption.hidden=!line;}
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
  const cinema = $('#cinema');
  if (cinema) {
    document.addEventListener('click', event => {
      if (!event.target.closest('[data-film]')) return;
      audio?.pause();
      const clip = $('template',cinema).content.querySelector('video').cloneNode(true);
      $('.film-status',cinema).before(clip);
      cinema.showModal();
      clip.play().catch(()=>{ /* Native controls remain available. */ });
    });
    cinema.addEventListener('close',()=>{
      const clip=$('video',cinema);
      if(clip){clip.pause();clip.removeAttribute('src');clip.load();clip.remove()}
    });
    window.addEventListener('pagehide',()=>{if(cinema.open)cinema.close()});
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
      gallery.setAttribute("aria-label",($("h2",slides[current]) || $(".eyebrow",slides[current])).textContent);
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
