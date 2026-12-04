// Chapter 01 · 2006 · La Bibliothèque oubliée.
// Arrival → free exploration of five objects → the locked drawer (the mystery)
// → the revelation → time travel to 2016.
import { $, h, fmt, wait, joinFr, reducedMotion } from "./util.js";
import { Sound, startDust, puff, lightning } from "./ambience.js";
import { runTutorial, seen as tutorialSeen } from "./tutorial.js";
import { Portrait } from "./portrait.js";
import { Dialogue } from "./dialogue.js";
import { createVerifier } from "./verify.js";
import { createThought } from "./thought.js";
import { BOOKS, WEB, MANUSCRIT, RANKS } from "./content.js";

const stage = $("#stage");
// Minerve lives twice: in the background video of the room, and in her animated portrait.
const portrait = new Portrait($("#portrait"));
const owl = {
  talk(on) { $("#who").classList.toggle("speaking", on); portrait.talk(on); },
  react(kind = "surprised") { if (kind === "surprised") portrait.react("surprise"); },
  think(on) { stage.classList.toggle("thinking", on); portrait.think(on); },
};
const sound = new Sound();
const dialogue = new Dialogue({
  line: $("#line"), lineSr: $("#line-sr"), choices: $("#choices"), next: $("#next"),
  who: $("#who"), box: $("#dialogue"), owl,
});
const verifier = createVerifier({ dialogue, owl, sound });
const thought = createThought({ stage, dialogue, sound });

const ui = {
  view: $("#view"), viewTitle: $("#view-title"), viewBody: $("#view-body"), viewClose: $("#view-close"),
  screenText: $("#screen-text"), computer: $("#obj-ordinateur"), drawer: $("#obj-tiroir"),
  purse: $("#purse"), travel: $("#travel"), objective: $("#objective-text"),
};

const state = {
  found: new Set(),
  read: new Set(),
  hasKey: false,
  drawerDone: false,
  travelReady: false,
  dossiers: [],
  results: {},
  visions: new Set(),
  loupeIntro: false,
  clippings: [],
  lastActivity: Date.now(),
};

const OBJECTS = {
  livres: { el: () => document.querySelector(".book:not(.read)") || document.querySelector(".book"), hint: "Ces livres qui dépassent des étagères… Je me souviens de chacun. Tire-en un." },
  ordinateur: { el: () => ui.computer, hint: "Le vieil ordinateur ronronne dans son coin. En 2006, tout le monde commence à chercher ses réponses là-dedans." },
  journaux: { el: () => $("#obj-journaux"), hint: "Des coupures de journaux traînent sur le bureau. Certaines viennent d'années qui n'existent pas encore…" },
  loupe: { el: () => $("#obj-loupe"), hint: "Ma loupe, dans le coin des recherches. C'est là que je compare les sources entre elles." },
  tiroir: { el: () => ui.drawer, hint: "Ce tiroir est fermé à clé depuis des années. La clé doit dormir quelque part, entre deux pages." },
};

// ---------------------------------------------------------------- visions of the future
// Each place of the library wakes a « souvenir du futur » in Minerve: the chapters to come.
const VISIONS = {
  livres: {
    year: "2016", title: "Le monde connecté",
    lines: [
      "Je vois… des milliards de petites fenêtres lumineuses, au creux des mains. Tout le monde lit. Tout le monde partage.",
      "Une rumeur fait le tour de la Terre avant que la vérité ait fini de lacer ses chaussures. Il faudra apprendre à lire vite… sans lire mal.",
    ],
  },
  ordinateur: {
    year: "2026", title: "Les machines qui parlent",
    lines: [
      "Une voix sans visage répond à toutes les questions. Elle parle comme un livre savant… et parfois, elle invente ses sources.",
      "Il faudra des perroquets savants, et quelqu'un pour les surveiller. Je sens comme un rouage, là, sous mes plumes…",
    ],
  },
  journaux: {
    year: "2036", title: "Le temps des conséquences",
    lines: [
      "Des visages qui disent ce qu'ils n'ont jamais dit. Des voix copiées. Des preuves fabriquées en un clin d'œil.",
      "Dans ce monde-là, « je l'ai vu de mes yeux » ne suffira plus. Il faudra des méthodes, pas des impressions.",
    ],
  },
  loupe: {
    year: "2046", title: "L'avenir du savoir",
    lines: [
      "Un musée immense, sans murs, qui garde les réussites des humains… et un voyageur qui revient, la valise pleine de souvenirs qui s'effacent.",
      "Le voyageur… c'est toi, n'est-ce pas ? Si tes souvenirs s'effacent, il faudra trier vite ce qui mérite d'être gardé. Le temps presse.",
    ],
  },
};

async function vision(name, token) {
  const v = VISIONS[name];
  if (!v || state.visions.has(name)) return;
  state.visions.add(name);
  updateObjective();
  const layer = $("#vision");
  $("#vision-year").textContent = v.year;
  $("#vision-title").textContent = v.title;
  sound.static(0.7);
  await lightning($("#flash"), 1);
  layer.classList.remove("out");
  layer.hidden = false;
  owl.react("surprised");
  try {
    await dialogue.say("Oh… Encore une de ces visions…", { token });
    for (const line of v.lines) await dialogue.say(line, { token, who: `Souvenir du futur · ${v.year}` });
  } finally {
    layer.classList.add("out");
    setTimeout(() => { layer.hidden = true; layer.classList.remove("out"); }, 900);
  }
}

// ---------------------------------------------------------------- helpers
function discover(name) {
  if (state.found.has(name)) return;
  state.found.add(name);
  document.querySelector(`.carnet li[data-d="${name}"]`)?.classList.add("done");
  document.querySelector(`#obj-${name}`)?.classList.add("seen");
  updateObjective();
}

function updateObjective() {
  let text;
  const n = ["livres", "ordinateur", "journaux", "loupe"].filter((k) => state.found.has(k)).length;
  if (travelling) text = "Voyage vers 2016…";
  else if (state.travelReady) text = "Touche l'écran de l'ordinateur pour voyager";
  else if (state.hasKey && !state.drawerDone) text = "Ouvre le tiroir avec la clé trouvée";
  else if (!state.found.has("loupe")) text = `Vérifie un texte à la loupe · explore (${n}/4)`;
  else if (!state.hasKey) text = `Trouve la clé du tiroir dans un livre · explore (${n}/4)`;
  else text = "Résous le mystère du tiroir";
  ui.objective.textContent = travelling || state.travelReady ? text : `${text} · visions ${state.visions.size}/4`;
}

function stagePoint(el) {
  const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
  return [r.left - s.left + r.width / 2, r.top - s.top + r.height / 3];
}

let lastFocus = null;
function openView(title, nodes, { dark = false } = {}) {
  lastFocus = document.activeElement;
  thought.clear();
  ui.viewTitle.textContent = title;
  ui.viewBody.replaceChildren(...[].concat(nodes));
  ui.view.classList.toggle("dark", dark);
  ui.view.hidden = false;
  ui.viewBody.scrollTop = 0;
  ui.viewClose.focus({ preventScroll: true });
}

function closeView() {
  if (ui.view.hidden) return;
  ui.view.hidden = true;
  ui.viewBody.replaceChildren();
  document.querySelectorAll(".book.pulled").forEach((b) => b.classList.remove("pulled"));
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
}

ui.viewClose.addEventListener("click", () => { closeView(); sound.thud(); });
ui.view.addEventListener("click", (e) => { if (e.target === ui.view) closeView(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeView(); });
["pointerdown", "keydown"].forEach((ev) => document.addEventListener(ev, () => { state.lastActivity = Date.now(); }));

// ---------------------------------------------------------------- the room
// Where each glowing book sits on the shelves of the picture (percent of the stage).
const BOOK_SPOTS = {
  ciel: [6.0, 14.5, 1.0, 8.5], web: [2.0, 42, 0.9, 11], mondial: [27.6, 36.8, 0.9, 6.3],
  idees: [17.6, 19.8, 0.9, 5.6], atlas: [15.7, 43.8, 2.0, 8], orages: [0.9, 56.5, 1.0, 8.5],
};

function buildBooks() {
  const box = $("#books");
  for (const book of BOOKS) {
    const [x, y, w, hh] = BOOK_SPOTS[book.id] || [40, 40, 2, 9];
    const btn = h("button", {
      type: "button", class: "book", "data-book": book.id, "aria-label": `Livre : ${book.title}`,
      style: `--x:${x};--y:${y};--w:${w};--h:${hh};--c:${book.color}`,
    }, h("span", { class: "label" }, book.title));
    btn.addEventListener("click", () => openBook(book, btn));
    box.append(btn);
  }
}

let screenTimer = 0;
function screenType(text, { cursor = true } = {}) {
  clearInterval(screenTimer);
  let i = 0;
  ui.screenText.textContent = "";
  if (reducedMotion) { ui.screenText.textContent = text + (cursor ? "_" : ""); return; }
  screenTimer = setInterval(() => {
    i += 1;
    ui.screenText.textContent = text.slice(0, i) + (cursor ? "_" : "");
    if (i % 3 === 0) sound.key();
    if (i >= text.length) clearInterval(screenTimer);
  }, 70);
}

function updatePurse() {
  if (window.Sabliers) ui.purse.textContent = fmt(window.Sabliers.balance());
}

// ---------------------------------------------------------------- bookshelves
function openBook(book, btn) {
  discover("livres");
  sound.page();
  const [x, y] = stagePoint(btn);
  puff(stage, x, y);
  btn.classList.add("pulled");
  const first = !state.read.has(book.id);
  state.read.add(book.id);

  dialogue.run(async (token) => {
    owl.react(book.verite ? "idle" : "surprised");
    await wait(reducedMotion ? 0 : 480);
    dialogue.check(token);
    btn.classList.add("read");
    const comment = h("p", { class: "note", hidden: true }, `Minerve : ${book.owl}`);
    const actions = h("div", { class: "row" });
    const right = h("div", { class: "pg" }, h("h3", {}, "Note de Minerve"), comment, actions);
    if (book.source) right.append(h("p", { class: "muted" }, "Source pour vérifier : ", h("a", { href: book.source.url, target: "_blank", rel: "noopener" }, book.source.label)));
    actions.append(h("button", {
      type: "button", class: "btn secondary",
      onclick: () => sendToLoupe({ id: `livre-${book.id}`, title: book.title, kind: "Livre de la bibliothèque", text: book.page }),
    }, "Porter à la loupe"));
    openView(book.title, h("div", { class: "spread book-open" },
      h("div", { class: "pg" }, h("h3", {}, book.title), h("p", {}, book.page)), right));

    await dialogue.say(first ? "Ah, celui-là…" : "Tu reviens à ce livre ?", { token });
    comment.hidden = false;
    await dialogue.say(book.owl, { token });

    if (book.key && !state.hasKey) {
      state.hasKey = true;
      sound.thud();
      owl.react("surprised");
      right.append(h("div", { class: "key" }, "🗝 Une petite clé dorée est tombée d'entre les pages."));
      ui.drawer.classList.add("unlocked");
      ui.drawer.setAttribute("aria-label", "Le tiroir fermé : la clé est trouvée");
      updateObjective();
      await dialogue.say("Une clé ! Je cherchais celle du tiroir du bureau depuis des années. Il contient un vieux manuscrit que je n'ai jamais su juger seule.", { token });
    } else if (state.read.size === BOOKS.length) {
      await dialogue.say("Tu as lu tous mes livres choisis. Certains disaient vrai en 2006 et ne le disent plus, d'autres n'ont jamais dit vrai. Le papier ne fait pas la différence : c'est le lecteur qui la fait.", { token });
    }
    await vision("livres", token);
  });
}

// ---------------------------------------------------------------- old computer
function openComputer() {
  discover("ordinateur");
  if (state.travelReady) { timeTravel(); return; }
  sound.key();
  const body = h("div", { class: "browser-body" });
  const input = h("input", { type: "text", value: WEB.query, "aria-label": "Recherche", readonly: true });
  const search = h("button", { type: "button" }, "Rechercher");
  const desktop = h("div", { class: "desktop" },
    h("p", {}, "Navigateur Exploreur 6.0 · connexion 512 kbit/s"),
    h("div", { class: "browser" }, h("div", { class: "browser-bar" }, h("span", {}, "Cherche-Tout"), input, search), body));

  const showResults = () => {
    sound.key();
    body.replaceChildren(h("p", {}, `3 résultats pour « ${WEB.query} »`), ...WEB.pages.map((p) => h("button", {
      type: "button", class: "result", onclick: () => showPage(p),
    }, h("u", {}, p.title), h("small", {}, `${p.host} · ${p.kind}`))));
  };
  const showPage = (p) => {
    sound.key();
    body.replaceChildren(h("div", { class: "site" },
      h("span", { class: "host" }, `http://${p.host}/`),
      h("h3", {}, p.title),
      h("p", {}, p.text),
      h("div", { class: "row" },
        h("button", { type: "button", class: "btn-crt", onclick: showResults }, "◂ Précédent"),
        h("button", { type: "button", class: "btn-crt", onclick: () => sendToLoupe({ id: `web-${p.id}`, title: p.title, kind: `Page web · ${p.host}`, text: p.text }) }, "Porter à la loupe"))));
    dialogue.run(async (token) => { await dialogue.say(p.owl, { token }); });
  };
  search.addEventListener("click", showResults);
  body.append(h("p", {}, "Tape ta recherche et appuie sur « Rechercher »."));
  openView("L'ordinateur de 2006", desktop, { dark: true });
  search.focus({ preventScroll: true });

  dialogue.run(async (token) => {
    await dialogue.say("Mon ordinateur de 2006 ! Il met trois minutes à démarrer, mais il ouvre une fenêtre sur des milliards de pages.", { token });
    await dialogue.say("Cherchons ce qui est arrivé à Pluton cette année. Trois sites répondent, et ils ne disent pas la même chose. Ouvre-les.", { token });
    await vision("ordinateur", token);
  });
}

// ---------------------------------------------------------------- newspaper desk
function openPapers() {
  discover("journaux");
  sound.page();
  const [x, y] = stagePoint($("#obj-journaux"));
  puff(stage, x, y, 14);
  const list = h("div", { class: "clips" }, state.clippings.map((c, i) => h("button", {
    type: "button", class: "clip", style: `--tilt:${[-1.4, 1, -0.6][i % 3]}deg`, onclick: () => zoomClip(c),
  }, h("span", { class: "tag" }, c.etiquette), h("strong", {}, c.titre), h("p", {}, `${c.texte.slice(0, 110)}…`))));
  openView("Le bureau des journaux", list);

  dialogue.run(async (token) => {
    await dialogue.say("Des coupures de presse. Celle-ci date de 2019… et celle-là de 2041 ! Elles viennent de ta valise, voyageur. Des souvenirs du futur.", { token });
    await dialogue.say("Prends-en une, lis-la de près. Puis porte-la à ma loupe : on verra si elle mérite le musée.", { token });
    await vision("journaux", token);
  });
}

function zoomClip(c) {
  sound.page();
  openView(c.titre, h("div", {},
    h("article", { class: "clip zoom" }, h("span", { class: "tag" }, c.etiquette), h("strong", {}, c.titre), h("p", {}, c.texte)),
    h("div", { class: "row", style: "justify-content:center" },
      h("button", { type: "button", class: "btn", onclick: () => sendToLoupe({ id: c.id, title: c.titre, kind: c.etiquette, text: c.texte, cache: c.id, after: `Pour ta mémoire : ${c.apres}` }) }, "Porter à la loupe"),
      h("button", { type: "button", class: "btn secondary", onclick: openPapers }, "Les autres coupures"))));
  dialogue.run(async (token) => {
    await dialogue.say("Regarde bien : qui parle ? Quand ? Où ? Le texte cherche-t-il à te presser ? Ce sont les questions que je pose à chaque page.", { token });
  });
}

// ---------------------------------------------------------------- research corner
function sendToLoupe(item) {
  if (!state.dossiers.some((d) => d.id === item.id)) state.dossiers.push(item);
  verifyItem(item);
}

// The heart of the game: Minerve fetches the analysis, then thinks out loud over the room.
function verifyItem(item) {
  discover("loupe");
  closeView();
  dialogue.run(async (token) => {
    owl.think(true);
    dialogue.remark("Je prends ma loupe… Le greffier constitue le dossier.");
    let data;
    try {
      [data] = await Promise.all([verifier.analyseItem(item), wait(reducedMotion ? 0 : 900)]);
    } catch (err) {
      owl.think(false);
      await dialogue.say(`Mes registres ne répondent pas (${err.message}). Le serveur est peut-être endormi : réessaie dans un instant.`, { token });
      return;
    }
    owl.think(false);
    dialogue.check(token);
    state.results[item.id] = data;
    const { ui, stamp } = await thought.play(data, item, token);
    if (item.after) await dialogue.say(item.after, { token });
    if (verifier.file(item)) await dialogue.say("Texte classé. Tu gagnes 5 sabliers : le temps passé à vérifier n'est jamais perdu.", { token });
    const final = stamp.cloneNode(true);
    final.classList.add("final");
    ui.board.append(final, h("p", { class: "ink small" }, `Indice ${fmt(data.index, 1)} sur 100, intervalle à 90 % : [${fmt(data.lo, 1)} ; ${fmt(data.hi, 1)}]`));
    ui.board.append(h("div", { class: "th-actions" },
      h("button", { type: "button", class: "btn gold", onclick: () => openLoupe(item.id) }, "Ouvrir le dossier complet"),
      h("button", { type: "button", class: "btn secondary", onclick: () => { thought.clear(); dialogue.remark("Qu'allons-nous vérifier maintenant ?"); } }, "Retour à la bibliothèque")));
    await vision("loupe", token);
    if (!state.hasKey && state.found.size >= 3) {
      await dialogue.say("Tu as l'œil. Il reste un mystère dans cette pièce : le tiroir fermé du bureau. Sa clé est cachée dans un livre qui parle de foudre.", { token });
    } else {
      await dialogue.say("Le dossier complet garde chaque calcul par écrit. Ou retournons explorer.", { token });
    }
  });
}

function openLoupe(focusId, { own = false, lab = false } = {}) {
  discover("loupe");
  sound.page();
  const pane = h("div", { class: "loupe-pane" });
  const list = h("div", { class: "sources-list", role: "list" });
  const select = (btn) => list.querySelectorAll("button").forEach((b) => b.setAttribute("aria-current", String(b === btn)));

  const entry = (label, small, onclick) => {
    const btn = h("button", { type: "button" }, label, h("small", {}, small));
    btn.addEventListener("click", () => { select(btn); onclick(); });
    list.append(btn);
    return btn;
  };

  const judgeItem = (item) => {
    const data = state.results[item.id];
    if (!data) { verifyItem(item); return; }
    verifier.showResults(pane, item, data);
    dialogue.run(async (token) => { await dialogue.say("Voici le dossier complet : le verdict, chaque registre, et mon cahier de calculs.", { token }); });
  };

  let focusBtn = null;
  for (const d of state.dossiers) {
    const btn = entry(d.title, d.kind, () => judgeItem(d));
    if (d.id === focusId) focusBtn = btn;
  }
  const ownBtn = entry("Ton propre texte", "Colle un article ou un souvenir", () => dialogue.run(async (token) => {
    dialogue.remark("Montre-moi ce que tu as rapporté. Je vérifie tout, même ce qui vient du futur.");
    const text = await verifier.writeOwn(pane);
    dialogue.check(token);
    const item = { id: `own-${Date.now()}`, title: "Ton texte", kind: "Texte apporté", text };
    state.dossiers.push(item);
    verifyItem(item);
  }));
  const labBtn = entry("Le laboratoire des maths", "Beta, AHP, Monte-Carlo, logique : à toi de jouer", () => dialogue.run((token) => verifier.labScene(pane, token)));
  entry("Minerve contre le Perroquet", "Quand une IA juge le ton, pas les faits", () => dialogue.run((token) => verifier.perroquetScene(pane, token)));
  entry("Le Règlement", "Mes formules et mes limites", () => { verifier.reglement(pane); dialogue.run(async (token) => { await dialogue.say("Une bibliothèque juste publie ses règles. Tout y est : mes calculs, mes poids, et ce que je ne sais pas faire.", { token }); }); });

  pane.append(verifier.registersCard());
  openView("Le coin des recherches", h("div", { class: "loupe-grid" }, h("div", {}, h("p", { class: "muted" }, "Les dossiers sur ma table"), list), pane));

  if (own) { ownBtn.click(); return; }
  if (lab) { labBtn.click(); return; }
  if (focusBtn) {
    select(focusBtn);
    judgeItem(state.dossiers.find((d) => d.id === focusId));
    return;
  }
  dialogue.run(async (token) => {
    if (!state.loupeIntro) {
      state.loupeIntro = true;
      await dialogue.say("Mon coin des recherches. On croit que je devine. En vérité, je compare : chaque phrase nouvelle, je la confronte à tout ce que j'ai lu depuis des siècles.", { token });
      await dialogue.say("Pour ne rien oublier, je tiens six registres. Le plus lourd : les vérifications déjà publiées. Si des journalistes ont enquêté, leur travail compte pour beaucoup.", { token });
      await dialogue.say("Puis viennent les sources, la logique, les chiffres et le ton. Et enfin le Perroquet automate, une IA que j'écoute à peine. Je t'expliquerai pourquoi.", { token });
      await dialogue.say("Mes calculs délibèrent vingt mille fois. Si même le pire scénario reste au-dessus de 60, le texte rejoint les Rayons du Savoir. Si même le meilleur reste sous 40, il part en Enfer. Entre les deux : la Réserve.", { token });
    }
    await dialogue.say(state.dossiers.length
      ? "Choisis un dossier sur la table, ou confie-moi ton propre texte."
      : "Ma table est vide. Rapporte-moi une page d'un livre, de l'ordinateur ou des journaux avec « Porter à la loupe ». Ou écris ton propre texte.", { token });
  });
}

// ---------------------------------------------------------------- locked drawer
function openDrawer() {
  if (!state.hasKey) {
    sound.thud();
    owl.react("idle");
    dialogue.run(async (token) => {
      await dialogue.say("Fermé à clé. Je l'ai rangée dans un livre il y a longtemps… un livre qui parlait de foudre, je crois.", { token });
    });
    return;
  }
  discover("tiroir");
  sound.thud();
  ui.drawer.classList.add("opened");
  const [x, y] = stagePoint(ui.drawer);
  puff(stage, x, y, 30);

  const sliders = MANUSCRIT.map((c, i) => {
    const out = h("span", { class: "muted" }, "50 %");
    const input = h("input", { type: "range", min: "0", max: "100", step: "5", value: "50", id: `claim-${i}`, "aria-describedby": `claim-text-${i}` });
    input.addEventListener("input", () => { out.textContent = `${input.value} %`; });
    const result = h("p", { class: "result-line", hidden: true });
    const row = h("div", { class: "claim" },
      h("p", { id: `claim-text-${i}` }, `${i + 1}. ${c.text}`),
      h("label", { for: input.id, class: "sr-only" }, `Ta confiance que la phrase ${i + 1} est vraie`),
      input,
      h("div", { class: "ends" }, h("span", {}, "Sûrement faux"), out, h("span", {}, "Sûrement vrai")),
      result);
    return { c, input, result, row };
  });
  const scoreBox = h("div", { class: "card", hidden: true, "aria-live": "polite" });
  const submit = h("button", { type: "button", class: "btn" }, "Sceller mes réponses");
  submit.addEventListener("click", () => judgeManuscript(sliders, scoreBox, submit));

  openView("Le manuscrit du tiroir", h("div", {},
    h("p", { class: "muted" }, "Pour chaque phrase, place le curseur selon ta confiance qu'elle est vraie. 50 % veut dire « je ne sais pas » : c'est permis."),
    h("div", { class: "manuscrit" }, sliders.map((s) => s.row)),
    h("div", { class: "row" }, submit), scoreBox));

  dialogue.run(async (token) => {
    await dialogue.say("Le tiroir s'ouvre… Voici le manuscrit. Cinq phrases recopiées par des générations de lecteurs. Certaines sont vraies, d'autres non.", { token });
    await dialogue.say("Je ne te demande pas vrai ou faux. Je te demande à quel point tu en es sûr. Un bon lecteur sait aussi quand il doute.", { token });
  });
}

function judgeManuscript(sliders, scoreBox, submit) {
  const brier = sliders.reduce((s, { c, input }) => s + (input.value / 100 - (c.verite ? 1 : 0)) ** 2, 0) / sliders.length;
  const rank = RANKS.find(([t]) => brier < t)[1];
  for (const { c, input, result } of sliders) {
    const p = input.value / 100;
    const good = c.verite ? p > 0.5 : p < 0.5;
    result.hidden = false;
    result.className = `result-line ${good ? "ok" : "ko"}`;
    result.textContent = `${c.verite ? "Vrai" : "Faux"}${c.source ? ` (démenti : ${c.source})` : ""}. Tu disais ${input.value} %.`;
    input.disabled = true;
  }
  submit.disabled = true;
  const reward = brier < 0.1 ? 15 : 10;
  scoreBox.hidden = false;
  scoreBox.replaceChildren(
    h("h3", {}, `Score de Brier : ${fmt(brier, 3)} · ${rank}`),
    h("div", { class: "formula" }, "B = (1/N) · Σ (p − y)²"),
    h("table", { class: "num" },
      h("thead", {}, h("tr", {}, ["Phrase", "p (ta confiance)", "y (vérité)", "(p − y)²"].map((t) => h("th", {}, t)))),
      h("tbody", {}, sliders.map(({ c, input }, i) => {
        const p = input.value / 100, y = c.verite ? 1 : 0;
        return h("tr", {}, h("td", {}, String(i + 1)), h("td", {}, fmt(p, 2)), h("td", {}, String(y)), h("td", {}, fmt((p - y) ** 2, 3)));
      }),
      h("tr", { class: "total" }, h("td", {}, "Moyenne"), h("td", {}, ""), h("td", {}, ""), h("td", {}, fmt(brier, 3))))),
    h("p", {}, "0 est parfait. Répondre 50 % partout donne 0,25. Plus tu es sûr de toi quand tu te trompes, plus le score grimpe."),
    h("p", { class: "muted" }, `+${reward} sabliers`));
  window.Sabliers?.earn(reward, `Manuscrit jugé · ${rank}`, "passe");
  sound.chime();
  state.drawerDone = true;
  updateObjective();

  dialogue.run(async (token) => {
    owl.react("surprised");
    await dialogue.say(brier < 0.25
      ? `${rank} ! Tu as su douter juste. Score de Brier : ${fmt(brier, 3)}.`
      : `Score de Brier : ${fmt(brier, 3)}. Tu as été sûr de toi là où il fallait douter. C'est ainsi que j'ai commencé, moi aussi.`, { token });
    await dialogue.say("Toutes ces phrases, je les ai lues des centaines de fois. Celles qui étaient fausses se répétaient le plus. Répéter n'est pas prouver.", { token });
    await dialogue.say("Tu vois, la bibliothèque n'est pas l'endroit où je donne des réponses. C'est là que j'ai appris à poser des questions.", { token });
    closeView();
    await revelation(token);
  });
}

// ---------------------------------------------------------------- the revelation and time travel
async function revelation(token) {
  ui.computer.classList.add("calling");
  sound.static(0.6);
  screenType("Je me demande à quoi ressemble le futur...");
  await wait(reducedMotion ? 0 : 2600);
  dialogue.check(token);
  owl.react("surprised");
  if (state.visions.size) {
    const years = [...state.visions].map((k) => VISIONS[k].year).sort();
    await dialogue.say(`Mes visions… ${joinFr(years)}. Ce n'étaient pas des rêves : c'était le futur qui m'appelait.`, { token });
  }
  await dialogue.say("L'ordinateur s'est allumé tout seul… « Je me demande à quoi ressemble le futur. » C'est exactement ce que je pensais.", { token });
  state.travelReady = true;
  updateObjective();
  ui.computer.setAttribute("aria-label", "L'ordinateur appelle : toucher l'écran pour voyager");
  await dialogue.ask("L'écran nous appelle. Tu viens avec moi ?", [
    { label: "Toucher l'écran", value: "go" },
    { label: "Explorer encore un peu", value: "stay" },
  ], { token }).then((v) => (v === "go" ? timeTravel() : dialogue.remark("Prends ton temps. L'écran nous attendra : touche-le quand tu seras prêt.")));
}

let travelling = false;
function playClip(video, src) {
  return new Promise((resolve) => {
    video.src = src;
    video.muted = !sound.on;
    video.onended = () => resolve();
    video.onerror = () => resolve();
    video.play().catch(() => { video.muted = true; video.play().catch(() => resolve()); });
  });
}

async function timeTravel() {
  if (travelling) return;
  travelling = true;
  updateObjective();
  closeView();
  dialogue.begin();
  ui.computer.classList.remove("calling");
  owl.react("surprised");
  dialogue.remark("Accroche-toi à mes plumes, voyageur. Direction 2016 !");
  sound.static(1.2);
  screenType("▓▒░ 2006 → 2016 ░▒▓", { cursor: false });
  await lightning($("#flash"), 2);

  const video = $("#travel-video"), card = $("#travel-card"), skip = $("#skip-video");
  let skipped = false;
  const showCard = () => {
    skip.hidden = true;
    card.hidden = false;
    $("#next-chapter").focus({ preventScroll: true });
  };
  skip.onclick = () => {
    skipped = true;
    video.pause();
    video.removeAttribute("src");
    video.poster = "assets/future.jpg";
    video.load();
    showCard();
  };
  ui.travel.hidden = false;
  skip.hidden = false;
  skip.focus({ preventScroll: true });
  await playClip(video, "assets/travel-1.mp4");
  if (skipped) return;
  await playClip(video, "assets/travel-2.mp4");
  if (skipped) return;
  showCard();
}

// ---------------------------------------------------------------- small discoveries
const LORE = {
  lanterne: {
    lines: ["Avant l'électricité, on lisait à la flamme. Les moines copistes recopiaient les livres à la main, ligne après ligne.", "Une seule erreur de copie pouvait voyager pendant des siècles, de manuscrit en manuscrit. Les intox ne sont pas nées avec Internet."],
    act: () => { $("#warmth").classList.toggle("bright"); sound.thud(); },
  },
  echelle: { lines: ["Cette échelle mène aux étagères du haut, là où dorment les livres que personne n'ouvre plus.", "Un fait peut être vrai, puis oublié, puis redécouvert. Vérifier, c'est aussi aller chercher en haut de l'échelle."] },
  rouleaux: { lines: ["Des rouleaux comme à Alexandrie. Sa bibliothèque, fondée vers le IIIe siècle avant notre ère, voulait rassembler tout le savoir du monde.", "On raconte qu'elle a brûlé en une nuit. En réalité, les historiens pensent qu'elle a décliné lentement, pendant des siècles. Même l'histoire de la plus grande bibliothèque contient une légende."] },
  pile: { lines: ["La pile des nouvelles à trier. Chaque jour, il en arrive plus que je ne peux en lire.", "Si personne ne les vérifie, elles s'empilent… et les fausses finissent par ressembler aux vraies. Tu peux m'en apporter une avec le bouton « Vérifier une info »."] },
  galerie: { lines: ["La galerie du haut garde les livres des années futures : 2016, 2026, 2036, 2046. Leurs pages devraient être blanches…", "Mais depuis que tu es là, des mots y apparaissent la nuit, à l'encre bleue. Les mêmes mots que dans mes visions."] },
  cheminee: { lines: ["Le feu. Les humains l'ont dompté bien avant d'écrire, et ils se sont raconté des histoires autour de lui pendant des millénaires.", "Les premières nouvelles circulaient de bouche à oreille, au coin du feu. Elles changeaient un peu à chaque fois qu'on les racontait."], act: () => sound.noise(1.2, { filter: 900, q: 0.6, gain: 0.1, attack: 0.1 }) },
  bougies: { lines: ["Ces bougies ont éclairé bien des nuits de lecture. Une bougie montre ce qui est devant toi, pas ce qui est caché dans l'ombre.", "Une bonne source, c'est pareil : elle éclaire, mais il faut savoir ce qu'elle ne montre pas."] },
  reglement: { lines: [], act: () => openReglement() },
};

function openLore(name, el) {
  const lore = LORE[name];
  el.classList.add("seen");
  lore.act?.();
  const [x, y] = stagePoint(el);
  puff(stage, x, y, 10);
  if (!lore.lines.length) return;
  dialogue.run(async (token) => { for (const l of lore.lines) await dialogue.say(l, { token }); });
}

function openReglement() {
  closeView();
  const pane = h("div", {});
  verifier.reglement(pane);
  openView("Le règlement épinglé", pane);
  dialogue.run(async (token) => {
    await dialogue.say("Une bibliothèque juste publie ses règles. Tout y est : mes calculs, les poids de mes registres, et ce que je ne sais pas faire.", { token });
  });
}

function talkToOwl() {
  dialogue.run(async (token) => {
    const choice = await dialogue.ask("Oui ? Que veux-tu savoir ?", [
      { label: "Que dois-je faire ?", value: "quoi" },
      { label: "Comment vérifies-tu une info ?", value: "comment" },
      { label: "Raconte-moi l'histoire du savoir", value: "histoire" },
      { label: "Parle-moi de tes visions", value: "visions" },
      { label: "Rejouer le guide", value: "guide" },
    ], { token });
    if (choice === "quoi") {
      await dialogue.say(`Pour l'instant : ${ui.objective.textContent.charAt(0).toLowerCase()}${ui.objective.textContent.slice(1)}.`, { token });
      await dialogue.say("Le plus important : apporte-moi des textes à la loupe. Un livre, une page de l'ordinateur, une coupure de journal, ou ton propre texte avec « Vérifier une info ».", { token });
    } else if (choice === "comment") {
      await dialogue.say("Je ne crois personne sur parole. Six registres examinent le texte : vérifications déjà publiées, sources, logique, chiffres, ton, et le Perroquet automate, une IA.", { token });
      await dialogue.say("Chaque registre donne un score avec sa marge d'incertitude. Je les pèse selon une méthode de décision multicritère, puis je simule vingt mille scénarios.", { token });
      await dialogue.say("Si même le pire scénario dépasse 60 : le texte est fiable. Si même le meilleur reste sous 40 : c'est une intox. Entre les deux, je doute, et je le dis.", { token });
    } else if (choice === "histoire") {
      await dialogue.say("Il y a plus de 5 000 ans, à Sumer, on gravait déjà des signes dans l'argile. Puis vinrent les rouleaux, les manuscrits recopiés à la main, l'imprimerie de Gutenberg vers 1455.", { token });
      await dialogue.say("À chaque étape, le savoir a voyagé plus vite… et les erreurs aussi. En 2006, Internet accélère tout. Chacun peut écrire, et tout le monde peut se tromper.", { token });
      await dialogue.say("J'ai tout lu, alors je compare. C'est ma seule force : la mémoire, et l'habitude de poser des questions.", { token });
    } else if (choice === "visions") {
      if (!state.visions.size) {
        await dialogue.say("Pour l'instant, seulement un tic-tac et des lueurs bleues. J'ai l'impression que chaque coin de la bibliothèque réveille un souvenir du futur. Explore, et on verra.", { token });
      } else {
        for (const k of Object.keys(VISIONS).filter((x) => state.visions.has(x))) {
          await dialogue.say(`${VISIONS[k].year}, ${VISIONS[k].title.toLowerCase()} : ${VISIONS[k].lines[0]}`, { token });
        }
        const left = 4 - state.visions.size;
        await dialogue.say(left ? `Il me manque ${left} vision${left > 1 ? "s" : ""}. Elles dorment encore quelque part dans cette pièce.` : "Quatre visions, quatre époques. Le futur frappe à la porte… ou plutôt à l'écran de mon ordinateur.", { token });
      }
    } else if (choice === "guide") {
      await runTutorial();
    }
  });
}

// ---------------------------------------------------------------- idle hints
function startHints() {
  setInterval(() => {
    if (dialogue.busy || !ui.view.hidden || travelling) return;
    if (Date.now() - state.lastActivity < 25000) return;
    state.lastActivity = Date.now();
    const order = ["livres", "ordinateur", "journaux", "loupe"].filter((n) => !state.found.has(n));
    if (state.hasKey && !state.drawerDone) order.unshift("tiroir");
    if (travelling) return;
    if (state.travelReady) { dialogue.remark("L'écran de l'ordinateur nous appelle toujours…"); ui.computer.classList.add("hint"); setTimeout(() => ui.computer.classList.remove("hint"), 5000); return; }
    const name = order[0] || (!state.hasKey ? "livres" : null);
    if (!name) return;
    const el = OBJECTS[name].el();
    el?.classList.add("hint");
    setTimeout(() => el?.classList.remove("hint"), 5000);
    dialogue.remark(OBJECTS[name].hint);
  }, 4000);
}

// ---------------------------------------------------------------- arrival
async function arrival(token) {
  const say = (t) => dialogue.say(t, { token });
  await wait(reducedMotion ? 0 : 600);
  await say("Oh ! Un visiteur… Ça faisait longtemps que personne n'avait poussé cette porte.");
  await say("Bienvenue dans ma bibliothèque. Nous sommes en 2006. Internet grandit à toute vitesse, mais le savoir des humains dort encore surtout ici, dans les livres.");
  await say("Moi, c'est Minerve. J'ai lu chaque livre de ces étagères : les tablettes d'argile de Sumer, la Bible de Gutenberg, l'Encyclopédie de Diderot et d'Alembert…");
  await say("Et en lisant tout cela, j'ai appris une chose : tout ce qui est écrit n'est pas forcément vrai. Quand je lis une phrase, je la compare à tout ce que j'ai déjà lu.");
  owl.react("surprised");
  await say("Pourtant, depuis quelques nuits, je fais des rêves étranges. J'entends un tic-tac qui n'est pas celui de mon horloge. Je vois des écrans, des rouages… des années qui n'existent pas encore.");
  await say("Et ce soir, tu arrives avec une valise pleine de coupures datées du futur. Ce n'est peut-être pas un hasard.");
  if (!tutorialSeen()) {
    await say("Avant d'explorer, laisse-moi te montrer comment fonctionne la bibliothèque.");
    await runTutorial();
    dialogue.check(token);
  }
  await say("Je ne donne pas de réponses toutes faites. Je pose des questions. Explore… tout ce qui scintille peut se toucher.");
}

// ---------------------------------------------------------------- start
async function main() {
  buildBooks();
  startDust($("#dust"), stage);
  updatePurse();
  updateObjective();
  window.addEventListener("sabliers:change", updatePurse);

  $("#obj-journaux").addEventListener("click", openPapers);
  $("#obj-loupe").addEventListener("click", () => openLoupe());
  $("#obj-minerve").addEventListener("click", talkToOwl);
  ui.drawer.addEventListener("click", openDrawer);
  ui.computer.addEventListener("click", openComputer);
  document.querySelectorAll("[data-lore]").forEach((el) => el.addEventListener("click", () => openLore(el.dataset.lore, el)));
  $("#btn-verifier").addEventListener("click", () => openLoupe(null, { own: true }));
  $("#btn-maths").addEventListener("click", () => openLoupe(null, { lab: true }));
  // Inside the museum, « Entrer en 2016 » hands over to the museum's bridge instead of reloading.
  $("#next-chapter").addEventListener("click", (e) => {
    if (window.parent === window) return;
    e.preventDefault();
    window.parent.postMessage({ type: "future:next", from: 1 }, location.origin);
  });
  $("#btn-aide").addEventListener("click", () => { closeView(); dialogue.begin(); runTutorial(); });

  const backdrop = $("#backdrop");
  if (reducedMotion) backdrop.pause();
  else backdrop.play().catch(() => { /* the poster stays */ });

  const btnSon = $("#btn-son");
  btnSon.addEventListener("click", () => { btnSon.setAttribute("aria-pressed", String(sound.toggle())); });
  const btnInstant = $("#btn-instant");
  btnInstant.setAttribute("aria-pressed", String(dialogue.instant));
  btnInstant.addEventListener("click", () => {
    dialogue.instant = !dialogue.instant;
    btnInstant.setAttribute("aria-pressed", String(dialogue.instant));
    if (dialogue.instant && dialogue.typing) dialogue.typing.finish();
  });

  try {
    const r = await fetch("coupures.json");
    state.clippings = r.ok ? await r.json() : [];
  } catch (_) { state.clippings = []; }
  verifier.loadHealth();
  screenType("C:\\> _", { cursor: false });

  dialogue.run(arrival);
  startHints();
}

main();
