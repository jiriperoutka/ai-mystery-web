"use strict";
(() => {
  const get = id => document.getElementById(id);
  const search = get("find-rule");
  if (search) {
    const sections = [...get("sections").querySelectorAll("article")];
    const toc = get("contents"), phone = matchMedia("(max-width: 860px)");
    const normalized = value => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
    const records = sections.map(el => ({
      el, name: normalized(el.querySelector("h2").innerText),
      parts: [...el.querySelectorAll("p,dl>div")].map(p => [p,normalized(p.innerText)])
    }));
    function filter() {
      const phrase = normalized(search.value);
      let count = 0;
      for (const {el,name,parts} of records) {
        const heading = name.includes(phrase);
        let visible = false;
        for (const [part,text] of parts) {
          part.hidden = !(heading || text.includes(phrase));
          if (!part.hidden) visible = true;
        }
        el.hidden = !visible;
        if (visible) count++;
      }
      get("matches").hidden = !phrase;
      get("matches").textContent = "Počet nalezených oddílů včetně příloh · " + count;
      get("cancel-filter").hidden = !phrase;
      document.querySelector(".no-match").hidden = count !== 0;
    }
    function clear() {search.value="";filter();}
    function locate() {
      const dest = get(location.hash.slice(1));
      if (!dest) return;
      clear();
      if (phone.matches) toc.open = false;
      dest.scrollIntoView({block:"start",behavior:"instant"});
    }
    function fit() { toc.open = !phone.matches; }
    fit();
    phone.addEventListener("change", fit);
    document.querySelector(".document").addEventListener("click", e => {
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;
      clear();
      if (phone.matches) toc.open = false;
      if (location.hash === link.hash) locate();
    });
    search.addEventListener("input", () => {
      filter();
      const tools = search.closest(".manual-tools");
      if (tools.getBoundingClientRect().top <= 1) document.querySelector(".document").scrollIntoView({behavior:"instant"});
    });
    get("cancel-filter").addEventListener("click", () => {
      clear(); search.focus({preventScroll:true}); document.querySelector(".document").scrollIntoView();
    });
    window.addEventListener("hashchange",locate);
    window.addEventListener("beforeprint",clear);
    get("print-guide").addEventListener("click",()=>window.print());
    if (location.hash) document.fonts.ready.then(locate);
    return;
  }
  const form = get("unlock"), field = get("key"), pane = get("journal");
  const button = form.querySelector("button"), lock = get("lock"), status = get("key-status");
  const original = get("lock-state").cloneNode(true);
  const box = JSON.parse(get("sealed").textContent);
  const decode = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  let request = 0;
  function reset() {
    request++;
    pane.hidden = lock.hidden = true;
    form.hidden = button.disabled = false;
    field.value = status.textContent = "";
    get("lock-state").replaceWith(original.cloneNode(true));
    pane.replaceChildren();
  }
  async function unlock(e) {
    e.preventDefault();
    if (!window.crypto?.subtle) {
      status.textContent = "V tomto prohlížeči použijte soubor Soukromy_oddil.pdf ze stažené hry.";
      return;
    }
    const token = ++request;
    button.disabled = true;
    status.textContent = "Ověřuji klíč…";
    try {
      const answer = field.value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase();
      const base = await crypto.subtle.importKey("raw",new TextEncoder().encode(answer),"PBKDF2",false,["deriveKey"]);
      const key = await crypto.subtle.deriveKey({name:"PBKDF2",salt:decode(box.salt),iterations:box.iterations,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["decrypt"]);
      const content = await crypto.subtle.decrypt({name:"AES-GCM",iv:decode(box.iv)},key,decode(box.data));
      if (token !== request) return;
      pane.textContent = new TextDecoder().decode(content);
      field.value = status.textContent = "";
      form.hidden = true;
      lock.hidden = pane.hidden = false;
      get("lock-state").textContent = "Odemčeno · U-17";
      pane.focus({preventScroll:true});
      document.querySelector(".vault").scrollIntoView();
    } catch {
      if (token !== request) return;
      status.textContent = "Klíč nesouhlasí. Zkuste samotné křestní jméno v prvním pádě.";
      field.select();
    } finally { if (token === request) button.disabled = false; }
  }
  form.addEventListener("submit",unlock);
  lock.addEventListener("click", () => {reset();field.focus()});
  window.addEventListener("pagehide",reset);
  window.addEventListener("pageshow",reset);
})();
