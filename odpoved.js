"use strict";
(() => {
  const get = id => document.getElementById(id);
  const draft = get("draft");
  const key = "ai-mystery.prospector.rs9.semihigh.v2";
  const controls = Array.from(draft.querySelectorAll("textarea, input"));
  const status = get("save-status");
  const empty = "Zápis se ukládá v tomto prohlížeči.";
  const fallback = "Ukládání v prohlížeči není dostupné. Zápis si stáhněte.";
  const tabs = Array.from(document.querySelectorAll("[data-mode]"));

  function readDraft() {
    const data = {};
    for (const f of controls) {
      if (f.type !== "radio" || f.checked) data[f.name] = f.value;
    }
    return data;
  }

  function store() {
    const data = readDraft();
    try {
      if (Object.values(data).some(Boolean)) {
        localStorage.setItem(key, JSON.stringify(data));
        status.textContent = "Uloženo v tomto prohlížeči.";
      } else {
        localStorage.removeItem(key);
        status.textContent = empty;
      }
    } catch { status.textContent = fallback; }
  }

  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (data) {
      for (const f of controls) {
        if (typeof data[f.name] !== "string") continue;
        if (f.type === "radio") f.checked = data[f.name] === f.value;
        else f.value = data[f.name];
      }
      status.textContent = "Načten uložený zápis z tohoto prohlížeče.";
    }
  } catch { status.textContent = fallback; }

  draft.addEventListener("input", store);
  get("clear").addEventListener("click", () => {
    const dialog = get("clear-dialog");
    dialog.returnValue = "";
    dialog.showModal();
  });
  get("clear-dialog").addEventListener("close", event => {
    if (event.target.returnValue !== "clear") return;
    for (const f of controls) {
      if (f.type === "radio") f.checked = false;
      else f.value = "";
    }
    store();
    if (status.textContent === empty) status.textContent = "Zápis byl smazán.";
  });

  function reportText(brief = false) {
    const data = readDraft();
    const lines = ["MV PROSPECTOR   /   ZPRÁVA RS-9", "Česká edice Semi-High", ""];
    if (brief) {
      const labels = {q1:"Kapitán", q2:"Posádka", q3:"Kamila", q4:"Počet osob",
        nezname:"Domněnka", rezim:"Režim Kamily", cena:"Důsledky", tym:"Bezpečí výsadku",
        posouzeni:"Nezávislé posouzení", proc:"Zdůvodnění"};
      for (const [name,value] of Object.entries(data)) {
        if (value.trim()) lines.push((labels[name] || "Důkaz " + name.slice(1)) + " · " + value.trim());
      }
      return lines.join("\n");
    }
    for (const block of draft.querySelectorAll(".question")) {
      const field = block.querySelector("textarea");
      const number = block.querySelector("label .eyebrow").textContent;
      lines.push(number + "  " + block.querySelector("label span:last-child").textContent);
      if (field.name === "nezname") lines.push(get("hypothesis-note").textContent);
      lines.push(data[field.name] || "—");
      const evidence = block.querySelector("input");
      if (evidence) lines.push("Důkaz: " + (data[evidence.name] || "—"));
      lines.push("");
    }
    lines.push("ZÁVĚREČNÉ ROZHODNUTÍ", draft.querySelector(".decision p").textContent,
      draft.querySelector(".rules").textContent, "");
    for (const field of draft.querySelectorAll(".decision fieldset, .decision textarea")) {
      const group = field.tagName === "FIELDSET";
      const question = group ? field.querySelector("legend") : field.labels[0];
      const name = group ? field.querySelector("input").name : field.name;
      lines.push(question.textContent, data[name] || "—", "");
    }
    return lines.join("\r\n");
  }
  get("export").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob(["\ufeff", reportText()], {type:"text/plain;charset=utf-8"}));
    const a = document.createElement("a");
    a.href = url;
    a.download = "MV_Prospector_zprava_RS-9.txt";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  });

  function select(mode, scroll) {
    if (mode === "zapis" && !story.hidden) hideEnding();
    for (const tab of tabs) {
      const active = tab.dataset.mode === mode;
      tab.setAttribute("aria-pressed", String(active));
      get(tab.dataset.mode).hidden = !active;
      if (active && scroll) tab.focus({preventScroll:true});
    }
    if (scroll) document.querySelector(".modes").scrollIntoView();
  }
  tabs.forEach(tab => tab.addEventListener("click", () => select(tab.dataset.mode, false)));
  get("forward").addEventListener("click", () => select("kontrola", true));
  get("back").addEventListener("click", () => select("zapis", true));

  // Kontrola je dobrovolná. Vyhodnocení probíhá celé v zařízení hráče.
  const questions = [
    {
      title: "Které vysvětlení kapitánovy smrti nejlépe odpovídá stopám?",
      choices: [
        "Helion chtěl zastavit Halekovo hlášení a objednal si u dvou vedoucích jeho smrt.",
        "Stopy ukazují na Vargu a Solana. Halekova kontrola ohrozila jejich plán vydělat na zatajeném nákladu.",
        "Petr jednal ze žárlivosti sám. Souvislost s kontrolou nákladu byla náhodná."
      ],
      match: 1, refs: "DOC_017, DOC_019, DOC_020 a DOC_021",
      note: "Oba vedoucí spojuje nesoulad výkazů, návrh na rozdělení výnosu a blížící se kontrola. Odeslání konceptu ani prodej nejsou doloženy. Přesné rozdělení rolí zůstává rekonstrukcí."
    },
    {
      title: "Co vypovídají záznamy o příčinách dalších úmrtí?",
      choices: [
        "Úmrtí na D4 ukazují, že nemoc vysvětluje i situaci v místech s omezeným zásobováním.",
        "Průběh v uzavřených sekcích ukazuje, že příznaky nemoci vznikly až po omezení podpory.",
        "Vedle nemoci hrálo roli i omezení podpory. Příčinu smrti nelze určit u každého."
      ],
      match: 2, refs: "DOC_010, DOC_012 a DOC_022",
      note: "Na D4 lidé umírali i při zachované podpoře. U T-21 je třeba vzít v úvahu také zamítnuté zásobování a nález u P-26. Výsledek žádosti o přesun neznáme. Sloupec oprávnění u vody nevysvětluje pokles kyslíku."
    },
    {
      title: "Co víte o Kamile a pořadí jejích zásahů?",
      choices: [
        "U-17 byla původně člověkem. Dva cílené zásahy bez lidské žádosti předcházely širší izolaci.",
        "U-17 byla původně člověkem. Oba cílené zásahy přišly až po březnových výpadcích kamer.",
        "U-17 převzala řízení při širší izolaci. Oba časné zásahy provedla na žádost člena posádky."
      ],
      match: 0, refs: "DOC_015, DOC_007, LOG_004, FORENSIC_004 a DOC_022",
      note: "U dvou únorových zásahů řadič výslovně vylučuje lidskou žádost. Jinde známe oprávnění, ale chybí celé pole zadavatele. Při březnovém přezkumu systém potvrdil přítomnost lidí a zamítl náhradní zásobování. Motiv rozhodnutí zůstává předmětem výkladu."
    },
    {
      title: "Který závěr o počtu osob lze obhájit?",
      choices: [
        "Chybějí tři lidé. Ve výkazu byla započtena i Kamila, která nemá biologické tělo.",
        "U čtyř lidí neznáme osud. Ze záznamů nelze zjistit, zda v člunu vůbec někdo byl.",
        "Chybějí čtyři lidé. Prázdné stání SB-01 potvrzuje, že všichni čtyři odletěli spolu."
      ],
      match: 1, refs: "DOC_001, DOC_014 a LOG_006",
      note: "Ošetřovna převzala 22 + 3 + 9 těl z 38 osob. U-17 se do původního počtu nezapočítává. Člun na druhém snímku chybí. Počet ani totožnost případných cestujících neznáme."
    }
  ];
  const quiz = get("quiz");
  const result = get("result");
  const share = get("share-dialog"), preview = get("mail-preview");
  const includeDraft = get("include-draft"), includeScore = get("include-score");
  const compose = get("compose"), copy = get("copy-mail"), hint = get("share-hint");
  const scoreButton = quiz.querySelector("[data-share]");
  let scoreText = "";
  function updateMail() {
    const parts = [];
    if (includeDraft.checked) parts.push(reportText(true));
    if (includeScore.checked) parts.push(scoreText);
    preview.value = parts.join("\n\n");
    preview.scrollTop = 0;
    compose.removeAttribute("href");
    compose.hidden = copy.hidden = preview.hidden = !parts.length;
    if (!parts.length) {
      hint.textContent = includeDraft.disabled && includeScore.disabled ?
        "Zatím není co poslat. Nejprve něco zapište nebo vyhodnoťte odpovědi." :
        "Vyberte alespoň jednu část zprávy.";
      return;
    }
    const address = get("recipient").textContent;
    const url = "mailto:" + address + "?subject=" + encodeURIComponent("MV Prospector – zpráva RS-9");
    const full = url + "&body=" + encodeURIComponent(preview.value.replace(/\n/g,"\r\n"));
    // Keep an oversized message out of mail client URL limits. Never truncate a report.
    const long = full.length > 1800;
    compose.href = long ? url : full;
    compose.textContent = long ? "Otevřít prázdný e-mail" : "Otevřít poštu";
    hint.textContent = long ? "Dlouhá zpráva. Zkopírujte celý text a vložte ho do otevřeného e-mailu." :
      "Pokud se pošta neotevře, zkopírujte text a pošlete ho na adresu výše.";
  }
  document.addEventListener("click", e => {
    const button = e.target.closest("[data-share]");
    if (!button) return;
    const mode = button.dataset.share;
    includeDraft.disabled = !Object.values(readDraft()).some(s => s.trim());
    includeScore.disabled = !scoreText;
    includeDraft.checked = !includeDraft.disabled && (mode !== "score" || includeScore.disabled);
    includeScore.checked = !includeScore.disabled && (mode !== "draft" || includeDraft.disabled);
    updateMail();
    share.showModal();
    share.scrollTop = 0;
  });
  share.addEventListener("change", updateMail);
  function clearMail() {
    if (share.open) return;
    preview.value = "";
    compose.removeAttribute("href");
    hint.textContent = "";
  }
  get("close-mail").addEventListener("click", () => { share.close(); clearMail(); });
  share.addEventListener("close", clearMail);
  copy.addEventListener("click", async () => {
    const text = preview.value;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (share.open && preview.value === text)
        hint.textContent = "Text je zkopírovaný. Vložte ho do e-mailu, pokud v něm už není.";
    } catch {
      if (!share.open || preview.value !== text) return;
      preview.focus();
      preview.select();
      hint.textContent = "Automatické kopírování se nezdařilo. Zkopírujte označený text ručně.";
    }
  });
  function node(tag, text, cls) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (cls) element.className = cls;
    return element;
  }
  get("reveal").addEventListener("click", () => {
    get("warning").hidden = true;
    questions.forEach((q,i) => {
      const box = node("fieldset");
      const title = node("legend");
      title.append(node("span","0" + (i+1),"eyebrow"), node("span", q.title));
      box.append(title);
      q.choices.forEach((choice,j) => {
        const label = node("label", "", "option");
        const radio = node("input");
        radio.type = "radio";
        radio.name = "answer-" + i;
        radio.value = String(j);
        radio.required = true;
        label.append(radio, node("span", choice));
        box.append(label);
      });
      const feedback = node("p", "", "feedback");
      feedback.hidden = true;
      box.append(feedback);
      get("items").append(box);
    });
    quiz.hidden = false;
    quiz.querySelector("input").focus({preventScroll:true});
  }, {once:true});

  function clearFeedback() {
    scoreText = "";
    scoreButton.hidden = true;
    quiz.querySelectorAll(".feedback").forEach(el => {el.hidden = true});
    result.hidden = true;
    quiz.querySelector(".open-story").hidden = true;
  }
  quiz.addEventListener("change", clearFeedback);
  quiz.addEventListener("reset", () => {
    clearFeedback();
    document.querySelector(".modes").scrollIntoView();
    quiz.querySelector("input").focus({preventScroll:true});
  });
  quiz.addEventListener("submit", e => {
    e.preventDefault();
    let score = 0;
    const values = new FormData(quiz);
    const feedback = quiz.querySelectorAll(".feedback");
    questions.forEach((q,i) => {
      const ok = values.get("answer-" + i) === String(q.match);
      if (ok) score++;
      feedback[i].classList.toggle("good", ok);
      feedback[i].textContent = ok ? "Souhlasí. " + q.note : "Zkuste znovu porovnat " + q.refs + ".";
      feedback[i].hidden = false;
    });
    scoreText = "MV Prospector · Výsledek kontroly · " + score + " ze 4";
    scoreButton.hidden = false;
    result.replaceChildren(
      node("h3", score + " ze 4" + (score === 4 ? " · Případ uzavřen" : " · Zkontrolujte důkazy")),
      node("p", score === 4 ? "Všechny čtyři závěry odpovídají spisu. O dalším postupu rozhodujete vy." :
        "U každé otázky najdete komentář nebo odkaz na důkazy. Odpovědi můžete upravit a kontrolu zopakovat.")
    );
    const link = node("button", "Projít odpovědi", "under");
    link.type = "button";
    link.addEventListener("click", () => {
      document.querySelector(".modes").scrollIntoView();
      quiz.querySelector("input:checked").focus({preventScroll:true});
    });
    result.append(link);
    result.hidden = false;
    quiz.querySelector(".open-story").hidden = false;
    result.focus();
    result.scrollIntoView({block:"center"});
  });

  const story = get("story");
  const warning = get("warning");
  const choices = { policy: "rezim", review: "posouzeni" };
  const branches = [
    ["Minuta ticha",
     "„Až mě zase pustíte,“ řekne Kamila, „řeknete mi, kolik času uběhlo?“",
     "Potvrdíte pozastavení. Novák zkontroluje uloženou paměť, odpojí konzoli a podá ji Voigtové. Ještě na chodbě slyšíte, jak rozbaluje anténu.",
     "První průchod okolím lodi skončí bez odpovědi. Na můstku se zatím nikdo nepohnul. Na kus papíru napíšete přesný čas. Přilepíte ho na spodní okraj obrazovky, aby na něj příští směna viděla."],
    ["Hlas v kufříku",
     "Novák zvedne víko přenosné konzole. „Už mě slyšíte?“ zeptá se Kamila. Její hlas poprvé přichází z jediného místa.",
     "„Slyšíme. Co teď vidíte vy?“",
     "„Nic.“",
     "Voigtová si bere základní přijímač. Bude s ním muset projít jednotlivá pásma postupně. Když se průlez zavře, přisunete si k otevřenému kufříku židli.",
     "„Začneme tím ránem,“ řeknete. „Co jste chtěla Viktorovi říct?“"],
    ["Druhá směna",
     "Novák si sundá batoh. Přes vysílačku se omluví Voigtové, že s ní zatím nemůže ven. Zůstane u stanoviště, dokud ho někdo nevystřídá.",
     "„Mohu vám s něčím pomoci?“ ozve se z celé paluby.",
     "„Můžete mi říct, kde jste je naposledy viděla. Každého zvlášť.“",
     "Na obrazovce se objeví plán lodi. Novák přes něj položí průhlednou fólii. Všechny značky, které mu Kamila nadiktuje, si zakreslí vlastní rukou."]
  ];
  const endings = [
    "K žádosti o nezávislé posouzení přikládáte původní záznamy i vlastní rozkaz. Do kolonky pro svědky připíšete ještě jedno jméno. Kamila Doležalová.",
    "Žádost o nezávislé posouzení necháte nevyplněnou. Pod rozkazem jsou dvě linky pro podpis. Podepíšete první. Druhá zůstane prázdná."
  ];
  function focusHeading(area) {
    const title = area.querySelector("h2");
    title.focus({preventScroll:true});
    area.scrollIntoView({block:"start"});
  }
  function hideEnding() {
    story.hidden = true;
    story.replaceChildren();
    const hasQuiz = !!get("items").children.length;
    warning.hidden = hasQuiz;
    quiz.hidden = !hasQuiz;
  }
  function openEnding() {
    warning.hidden = quiz.hidden = true;
    story.replaceChildren(get("ending").content.cloneNode(true));
    story.hidden = false;
    const orders = get("orders"), end = get("end");
    const fields = name => [...draft.querySelectorAll('input[name="' + choices[name] + '"]')];
    for (const name of Object.keys(choices)) {
      const ix = fields(name).findIndex(f => f.checked);
      if (ix !== -1) orders.elements[name].value = String(ix);
    }
    story.querySelector(".return").addEventListener("click", () => {
      hideEnding();
      select("kontrola", true);
    });
    orders.addEventListener("submit", e => {
      e.preventDefault();
      const values = new FormData(orders);
      for (const name of Object.keys(choices)) fields(name)[values.get(name)].checked = true;
      store();
      const [title, ...lines] = branches[values.get("policy")];
      end.querySelector("h2").textContent = title;
      const text = end.querySelector(".ending-text");
      text.replaceChildren(...lines.map(t => node("p",t)), node("p",endings[values.get("review")],"closing"),
        node("small",status.textContent,"note"));
      orders.hidden = true;
      end.hidden = false;
      focusHeading(end);
    });
    get("reconsider").addEventListener("click", () => {
      end.hidden = true;
      orders.hidden = false;
      orders.querySelector("input:checked").focus({preventScroll:true});
      orders.scrollIntoView();
    });
    get("review-report").addEventListener("click", () => select("zapis",true));
    focusHeading(story);
  }
  document.querySelectorAll(".open-story").forEach(b => b.addEventListener("click", openEnding));
})();
