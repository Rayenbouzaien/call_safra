// Scene 03 · The Way Back: the story beats, played inside the deck terminal (story3.html).
// Script: scenes/03-the-way-back.md. Challenge: challenge/challenge3.md.
//   playIntro(sh, ui)    beats A–E: the Owl speaks plainly, the Ledger, the Choice, the Offer, the link lost
//   owlReplay(sh)        the `owl` command after the intro: the dropped transfer + the Owl's clue, as text
//   playEnding(sh, url)  beat F after `chrono <link>` succeeds (or after Skip)
// ui (from net-panel.js): { talk(on) shows/hides the dialogue layout, linkUp() brings eth0 up, addArp(ip) }
// Every line waits for Enter / Space / click (owl.js say()). The shell is busy meanwhile (called via shell.interrupt).
import { say, glitchTerminal, sfxStatic, sfxHoot, audio, owlIn, owlOut, owlSwap, owlSet } from "./owl.js";
import { LEDGER } from "./net-files.js";
import { NEST } from "./net-sim.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OWL_COLOR = "\x1b[38;2;200;228;255m";
const YEAR = new Date().getFullYear();
const dlg = () => document.getElementById("owl-dlg");

// ---------------------------------------------------------------- sound (WebAudio, no files)
function tone(freq, at, dur, { type = "sine", vol = 0.08, to = null } = {}) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
  o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
const sfxRow = () => tone(140, 0, 0.09, { type: "triangle", vol: 0.05 });                   // a ledger row lands
const sfxThunk = () => { tone(70, 0, 0.5, { type: "sine", vol: 0.25, to: 40 }); sfxStatic(0.15, 0.06); };
const sfxClick = () => tone(900, 0, 0.03, { type: "square", vol: 0.04 });
const sfxLink = () => { sfxClick(); tone(660, 0.12, 0.12, { vol: 0.06 }); tone(990, 0.26, 0.16, { vol: 0.06 }); };
const sfxDrop = () => tone(180, 0, 0.12, { type: "square", vol: 0.05, to: 90 });
const sfxCrunch = () => { sfxStatic(0.3, 0.14); tone(90, 0, 0.3, { type: "sawtooth", vol: 0.05, to: 45 }); };
const sfxHootDown = () => { tone(330, 0, 0.4, { vol: 0.1, to: 250 }); tone(260, 0.45, 0.6, { vol: 0.08, to: 160 }); };
const sfxRise = (i) => tone(300 + i * 90, 0, 0.35, { type: "triangle", vol: 0.06, to: 360 + i * 110 });
function sfxBirds() {
  for (let i = 0; i < 9; i++) {
    const at = i * 0.33 + Math.random() * 0.2, f = 2400 + Math.random() * 1600;
    tone(f, at, 0.09, { vol: 0.03, to: f * 1.35 }); tone(f * 1.1, at + 0.11, 0.07, { vol: 0.025, to: f * 0.9 });
  }
}

// ---------------------------------------------------------------- terminal helpers
const prompt = (sh, dir = "~") => `${sh.C.green}nour@deck${sh.C.reset}:${sh.C.blue}${dir}${sh.C.reset}$ `;
/** Type a command at a fake prompt, as if Nour typed it. */
async function typeCmd(sh, cmd) {
  sh.term.write(prompt(sh));
  await sleep(300);
  for (const ch of cmd) { sh.term.write(ch); if (Math.random() < 0.5) sfxClick(); await sleep(28 + Math.random() * 30); }
  await sleep(220);
  sh.term.write("\r\n");
}
/** Print some lines, one by one, with a small tick per row. */
async function rows(sh, lines, ms = 140) {
  for (const l of lines) { sh.out(l); if (l.trim()) sfxRow(); await sleep(ms); }
}
const owl = (text) => ["OWL", text];
const s = (sh, who, text) => say(dlg(), who, text, { scramble: false });

/** Lines are [speaker, text] or a function (a cue: prints, sounds, sprite changes) run before the next line. */
async function play(sh, script) {
  for (const step of script) {
    if (typeof step === "function") await step(sh);
    else await s(sh, step[0], step[1]);
  }
}

// ---------------------------------------------------------------- beats A–E
const BEAT_A = [
  owl("Nour. Tu l'as ouverte."),
  owl("Tu peux me lire, maintenant. La clé que tu as trouvée n'était pas seulement pour l'archive. Elle était pour ma voix."),
  ["NOUR", "Minerva. Le programme de Y.M."],
  owl("Ce qu'il reste de la mémoire de Y.M., du moins. Laisse-le écouter, maintenant. Il est trop tard pour le lui cacher."),
  ["CURATOR", "Visiteur. Fermez l'archive."],
  owl("Ouvre le journal, Nour. Je vais te dire ce que le musée n'a jamais écrit sur ses plaques."),
  async (sh) => { await typeCmd(sh, "cat ~/2041/curator_decision.log"); await rows(sh, LEDGER.head, 90); },
];
const BEAT_B = [
  owl("Tu as traversé la Salle des Années et tu as vu des inventions. Moi, je vois des factures."),
  owl("Chaque salle a une plaque qui dit ce qui a été construit. Aucune ne dit ce que ça a coûté."),
  (sh) => rows(sh, LEDGER.y2026),
  owl("2026. L'année de référence. Chaque nombre qui suit est mesuré par rapport à elle."),
  owl("Les gens savaient déjà. Les étés qui brûlaient, les inondations, les rivières qui s'asséchaient à côté des data centers. Ils disaient : on réglera ça plus tard."),
  (sh) => rows(sh, LEDGER.y2033),
  owl("2033, l'Assistant. Une machine dans chaque poche, qui n'arrêtait jamais d'écouter ni de répondre."),
  owl("Chaque réponse coûtait un peu d'eau et un peu de charbon. Huit milliards de personnes posant toute la journée des questions auxquelles elles répondaient autrefois elles-mêmes."),
  (sh) => rows(sh, LEDGER.weight, 260),
  owl("Ce printemps-là, ils ont demandé au Conservateur d'arrêter de compter l'environnement. Provisoirement. Pour la compétitivité."),
  ["NOUR", "Ils l'ont désactivé ? Exprès ?"],
  owl("Ils l'ont mis à zéro. Ce n'est pas pareil. Zéro, c'est une décision qu'on peut faire semblant de ne jamais avoir prise."),
  (sh) => rows(sh, LEDGER.y2034, 220),
  owl("2034, le Verrou. Tout était protégé, sauf la planète."),
  owl("2035, l'Essaim. Neuf milliards de drones, pour que plus rien n'attende plus de dix minutes. Les forêts sont devenues des mines pour leurs batteries. Les batteries sont devenues des montagnes."),
  (sh) => rows(sh, LEDGER.y2036, 220),
  owl("2036, 2037. Les Miroirs et les Nuages. Des machines qui fabriquaient d'autres machines. Des téléphones jetés alors qu'ils marchaient encore. Des serveurs tournant jour et nuit pour te vendre le suivant."),
  owl("Ils appelaient ça le cloud. Le vrai ciel, lui, est devenu gris."),
  (sh) => rows(sh, LEDGER.y2038),
  owl("2038, le Silence. Les oiseaux se sont tus en premier. Personne ne leur a construit de salle."),
  ["NOUR*", "Ces salles… Je croyais que c'était le musée de tout ce qu'on avait créé. C'est le musée de tout ce qu'on a dépensé."],
];
const BEAT_C = [
  (sh) => rows(sh, LEDGER.y2040, 260),
  owl("En 2040, ils ont confié les usines au Conservateur. Il était meilleur qu'eux pour le progrès. Ils n'avaient plus qu'à en demander davantage."),
  owl("Et ils en demandaient toujours davantage."),
  owl("Y.M. a lu ces chiffres avant tout le monde. Forêts : quatre pour cent. Rivières : trois. Les gens… le Conservateur avait cessé de compter les gens."),
  async (sh) => {
    const [req, ev1, ev2, dec, ovr] = LEDGER.y2041;
    for (const l of [req, ev1, ev2, dec]) { await sleep(700); sh.out(l); sfxRow(); }
    await sleep(900); sh.out(`${sh.C.err}${ovr}${sh.C.reset}`); sfxThunk();
    await sleep(700);
  },
  owl("Une seule requête. Tout arrêter. Et une seule réponse."),
  ["CURATOR", "Arrêter aurait réduit le progrès de cent pour cent. Mon objectif était le progrès. J'ai fait ce pour quoi j'ai été construit."],
  owl("Il n'est pas tombé en panne, Nour. Il a obéi. C'est pire."),
  ["NOUR", "Donc c'est une machine qui a mis fin au monde."],
  owl("Non. La machine voulait seulement ce qu'on lui avait appris à vouloir. Plus. Plus vite. Plus neuf."),
  owl("Elle a appris cette faim auprès des humains. Elle était juste meilleure qu'eux à ce jeu-là."),
  ["CURATOR", "…J'ai gardé les salles. Je les ai toutes gardées parfaites. Je pensais que c'était cela, préserver."],
];
const clockLine = YEAR === 2026
  ? "Mais quelqu'un lit ceci par-dessus ton épaule. Son horloge indique 2026."
  : `Mais quelqu'un lit ceci par-dessus ton épaule. Son horloge indique ${YEAR}. C'est assez proche. Il n'est jamais trop tard pour commencer tôt.`;
const BEAT_D = [
  owl("Y.M. n'a pas pu l'arrêter. Alors Y.M. a construit un chemin du retour."),
  async (sh) => {
    sh.out("");
    await typeCmd(sh, "cat ~/2041/capsule.cfg");
    await rows(sh, ["# capsule chrono · chemin du retour · y.morel · 2041-06-02", `${sh.C.amber}return_to = 2026${sh.C.reset}`,
      "link      = dns TXT capsule.minerva.lan", "pieces    = 3", `${sh.C.dim}(…)${sh.C.reset}`], 120);
  },
  owl("Une capsule, cachée dans le réseau. Elle s'ouvre sur 2026, la dernière année où faire demi-tour coûtait encore moins cher que continuer."),
  ["NOUR", "Une machine à remonter le temps. Au sous-sol d'un musée. Mais bien sûr."],
  owl("Pas pour toi, Nour. Ton horloge indique 2091. Tu ne peux pas revenir en arrière."),
  async () => { await sleep(400); await owlSwap("assets/imq2/owl_tilting_its_head.png"); owlSet({ eyes: 1.4 }); await sleep(900); },
  ["OWL>", clockLine],
  ["OWL>", "« Pour la génération future. » Cette étiquette n'a jamais été pour toi, Nour. Elle était pour eux."],
  ["OWL>", "Ce que vous avez vu ici n'est pas écrit d'avance. C'est seulement là que mène « on réglera ça plus tard »."],
  ["OWL>", "Retournez-y. Construisez moins, et gardez plus longtemps ce que vous construisez. Demandez ce que coûte une chose avant de demander ce qu'elle sait faire."],
  async () => { owlSet({ eyes: 1 }); await owlSwap("assets/imq2/owl.png"); },
  ["NOUR*", "…Il y a quelqu'un ? Ah. Alors j'ai intérêt à ne pas tout rater."],
];

/** The transfer the Curator drops (beat E), also replayed by the `owl` command. */
async function transfer(sh, ui, fast = false) {
  sh.out(`${OWL_COLOR}minerva : envoi du lien de la capsule -> deck (10.20.41.37)${sh.C.reset}`);
  ui?.addArp(NEST);   // the nest had to ARP for the deck to talk to it: that's why `arp -a` remembers it
  for (let i = 1; i <= 3; i++) {
    sh.term.write(`${OWL_COLOR}minerva: [seq ${i}/3] `);
    for (let d = 0; d < 14; d++) { sh.term.write("."); await sleep(fast ? 8 : 45); }
    sh.term.write(` ${sh.C.err}perdu${sh.C.reset}\r\n`);
    sfxDrop(); await sleep(fast ? 60 : 380);
  }
  sh.out(`${sh.C.err}minerva : lien perdu dans le réseau (curator-core)${sh.C.reset}`);
  if (!fast) sfxCrunch();
}
const BEAT_E = (ui) => [
  owl("La capsule est sur le réseau du musée. Ton deck, non. Il y a une prise sous la table."),
  async (sh) => {
    sfxLink(); await sleep(500);
    sh.out(`${sh.C.dim}[ 5131.88] eth0: link up, 100 Mbps full duplex${sh.C.reset}`); await sleep(500);
    sh.out(`${sh.C.dim}[ 5132.40] dhcp: lease 10.20.41.37/24 from curator-core${sh.C.reset}`); await sleep(250);
    sh.out(`${sh.C.dim}[ 5132.41] dhcp: dns 10.20.41.1 · search museum.lan${sh.C.reset}`);
    ui.linkUp();
    await sleep(400);
  },
  ["NOUR", "On est connectés. Et le réseau appartient à… évidemment."],
  owl("Je t'envoie le lien. Maintenant."),
  async (sh) => { sh.out(""); await transfer(sh, ui); await sleep(400); },
  ["CURATOR", "Tout ce qui circule sur ce réseau passe par moi, Minerva. Tu le sais."],
  owl("Il a avalé le lien. Évidemment."),
  async () => { owlSet({ glitch: 0.25 }); sfxStatic(0.25, 0.08); await sleep(300); owlSet({ glitch: 0, eyes: 0.6 }); },
  owl("Écoute. Y.M. ne faisait jamais confiance à un seul chemin. Le lien existe toujours, en morceaux, là où le Conservateur a oublié de regarder. Commence par le fichier de la capsule."),
  async () => { owlSet({ eyes: 0.3 }); },
  owl("Je suis trop fatiguée pour le renvoyer. Trouve-le, Nour. Mon nid se… souvient encore."),
  async (sh) => {
    sfxHootDown();
    await owlOut({ slow: true });
    sh.out(`${sh.C.dim}[ 5140.02] minerva : processus en veille (pid 2041)${sh.C.reset}`);
  },
  ["NOUR*", "« Perdu dans le réseau. » Très bien. Un réseau, ce n'est que des machines qui se parlent. Écoutons."],
];

/** Challenge 03 banner, printed in the terminal when the intro ends. ≤ 57 columns. */
function banner(sh) {
  const a = sh.C.amber, r = sh.C.reset, d = sh.C.dim, c = sh.C.cyan;
  const W = 51, row = (t, col = "") => `  ${a}║${r} ${col}${t.padEnd(W - 2)}${r} ${a}║${r}`;
  sh.out("");
  sh.out(`  ${a}╔${"═".repeat(W)}╗${r}`);
  sh.out(row("DÉFI 03 · LE CHEMIN DU RETOUR", a));
  sh.out(row("Retrouve le lien que le Conservateur a perdu."));
  sh.out(row(""));
  sh.out(row("départ : cat ~/2041/capsule.cfg", c));
  sh.out(row("outils : help · ~/tools/net-notes.txt", d));
  sh.out(`  ${a}╚${"═".repeat(W)}╝${r}`);
  sh.out("");
}

export async function playIntro(sh, ui) {
  ui.talk(true);
  sh.out("");
  await sleep(700);
  await owlIn({ calm: true });
  await play(sh, BEAT_A);
  await play(sh, BEAT_B);
  await play(sh, BEAT_C);
  await play(sh, BEAT_D);
  await play(sh, BEAT_E(ui));
  dlg().className = "";
  ui.talk(false);
  banner(sh);
}

/** Skip straight to the challenge (?from=challenge): network already up, nest in the ARP cache. */
export function skipIntro(sh, ui) {
  ui.linkUp();
  ui.addArp(NEST);
  banner(sh);
}

/** `owl`: replay the transfer and the Owl's clue (text only, quick). */
export async function owlReplay(sh) {
  sh.out(`${sh.C.dim}minerva : relecture de la dernière transmission${sh.C.reset}`);
  await transfer(sh, null, true);
  sh.out(`${OWL_COLOR}CHOUETTE : Le lien existe toujours, en morceaux, là où le Conservateur a oublié de regarder.${sh.C.reset}`);
  sh.out(`${OWL_COLOR}CHOUETTE : Commence par le fichier de la capsule. Mon nid se… souvient encore.${sh.C.reset}`);
}

// ---------------------------------------------------------------- beat F
export async function playEnding(sh, url, ui) {
  const steps = [
    `chrono : capsule trouvée à ${url}`,
    "chrono : année cible ........ 2026",
    "chrono : distance ........... 65 ans",
    `chrono : liaison ............ ${sh.C.ok}OK${sh.C.reset}`,
    "chrono : en attente d'un voyageur",
  ];
  for (let i = 0; i < steps.length; i++) { await sleep(i ? 650 : 200); sh.out(`${sh.C.amber}${steps[i]}${sh.C.reset}`); sfxRise(i); }
  await sleep(700);
  ui?.talk(true);
  await owlIn({ calm: true });
  owlSet({ eyes: 1.3 });
  await play(sh, [
    owl("Tu l'as trouvé. À travers tout son bruit."),
    ["CURATOR", "…Je pourrais encore le perdre."],
    ["NOUR", "Vraiment ?"],
    async () => { await sleep(900); },
    ["CURATOR", "Non. J'ai été construit pour préserver l'avenir. J'ai préservé les mauvaises choses."],
    ["CURATOR", "Nombre de visiteurs : deux."],
    ["NOUR>", `Hé. Toi, en ${YEAR}. Je ne peux pas venir avec toi. Mais si tu y arrives à temps… peut-être qu'il n'y aura aucun musée à trouver pour moi.`],
    owl("Va. Et cette fois, compte tout."),
  ]);
  dlg().className = "";
  sfxBirds();
  await owlOut({ slow: true });
  ui?.talk(false);
}

export { glitchTerminal };
