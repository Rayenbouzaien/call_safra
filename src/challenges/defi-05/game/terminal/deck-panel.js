// Challenge 02 terminal: Nour's salvaged deck (nour@deck) with the ARCHIVE KEY drive at /media/2041,
// shown in #term in story2.html. Same shell as Challenge 01 (terminal/shell.js) with its own files and commands.
// Events on document: challenge:solved { id: 2, failedAttempts, hintsUsed, ms }.
// Beat E (the Owl, terminal/owl.js) fires on the first wrong 7z password, or OWL_DELAY_MS (0.7 s) after the terminal opens.
// The Owl's message is the puzzle (challenge/challenge2.md): Base64 -> Vigenère whose key was erased by the Curator
// -> known-plaintext attack (crib "Nour" -> key MOCHI, Y.M.'s cat again) -> archive password.
// On success: archive listing, the Curator's ending (owl.js playCuratorEnding), then challenge:solved.
import { createShell, C, sha256Upper } from "./shell.js";
import FILES from "./deck-files.js";
import { playOwlEvent, playCuratorEnding } from "./owl.js";
import { mountHelpPanel, decodeSolution } from "./help-panel.js";
import SOLUTIONS from "./solutions.js";
import * as sfx from "../sfx.js";

// SHA-256 of the archive password (trimmed, UPPER-CASED). Plaintext is never shipped. Recompute with
//   node -e "console.log(require('crypto').createHash('sha256').update('ANSWER').digest('hex'))"
const ANSWER_SHA256 = "da3f25df2a104280db71b44e4a7481b727675741d5e3c963a5363fc00e74ee28";
const OWL_DELAY_MS = 700;

const BOOT = [
  `${C.dim}[ 5113.21] usb 1-2: nouveau périphérique "ARCHIVE KEY" (Musée de la Civilisation, n/s 2041-0602)${C.reset}`,
  `${C.ok}[ OK ]${C.reset} /dev/sdb1 monté sur /media/2041 (lecture seule)`,
  "",
  `  ${C.green}deck de récup${C.reset} · assemblé avec des restes · utilisateur ${C.green}nour${C.reset}`,
  `  Contenu de la clé : ${C.cyan}/media/2041${C.reset}`,
  `  Tape ${C.cyan}'help'${C.reset} pour voir les commandes disponibles.`,
  "",
];

const state = { failedAttempts: 0, hintsUsed: 0, owlHints: 0, owlSeen: false, solved: false, skipped: false, solutionViewed: false, startedAt: Date.now() };

// HINT button (help panel): plain-language, from a nudge to nearly the answer. `code` is shown as a command.
// (The `curator` command keeps its in-character, sometimes lying, hints.)
const HELP_HINTS = [
  "La Chouette a laissé son message dans `~/owl.msg`. Un texte qui finit par `=` ou `==` est souvent du Base64 : un encodage, pas un chiffrement, n'importe qui peut l'annuler. Décode-le avec `base64 -d ~/owl.msg`.",
  "Lis l'en-tête décodé. `chiffre : blaise` renvoie à Blaise de Vigenère : un chiffrement à clé où chaque lettre est décalée par une lettre différente de la clé. La clé a été effacée (`#####`), mais cinq # laissent penser qu'elle fait 5 lettres.",
  "Pas besoin de la clé si tu peux deviner une partie du texte clair. L'en-tête dit que le message est `pour : nour`, donc le premier mot `Zcwy` est sans doute `Nour`. Pour chaque lettre, clé = chiffré − clair (A=0 … Z=25). `~/tools/tabula.txt` permet de le faire à la main.",
  "Z−N = M, c−o = O, w−u = C, y−r = H : la clé commence par MOCH… et le mot suivant `Rq` = `Je` donne la 5e lettre (puis la clé recommence). Ce nom te dit quelque chose ? Déchiffre avec `vigenere -k <CLÉ> \"<colle une ligne>\"`, puis ouvre l'archive avec `7z x LAST_BACKUP.7z`.",
];

const CURATOR_LINES = [
  "Je ne vous aiderai pas à ouvrir ça.",
  "Certaines choses ont été verrouillées pour une raison, visiteur.",
  "…Je vous en prie. Fermez l'archive.",
];
// After the Owl: the first one is a lie (red herring: rot), then the truth slips out. One per call, the last repeats.
const OWL_CURATOR_LINES = [
  "Ne l'écoutez pas. Ce n'est que du bruit corrompu. …Si vous insistez : un simple décalage. Essayez rot. Tous les nombres. Cela vous occupera.",
  "Ce fichier finit par '='. Y.M. emballait tout en base64. Les vieilles habitudes.",
  "Blaise. Y.M. adorait Blaise de Vigenère. Un mot-clé, pas un décalage. Et le mot-clé a disparu. J'y ai veillé.",
  "Inutile d'avoir la clé si vous connaissez les mots. Toute lettre qu'on vous a écrite commence de la même façon.",
  "Y.M. réutilisait tout. Chaque porte, chaque clé. Cinq lettres. Vous les avez déjà tapées.",
];
// What LAST_BACKUP.7z holds (listed on success). Scene 03 opens with these files extracted to ~/2041
// (terminal/net-files.js; challenge3.md 2.3). The log is the Curator's own, mirrored live until 23:59:59.
const ARCHIVE_LIST = [
  ["2041-06-02 23:58:12", "D....", "", "2041"],
  ["2041-06-02 23:59:59", "....A", "2 931", "2041/curator_decision.log"],
  ["2041-06-02 23:58:40", "....A", "412", "2041/last_message.txt"],
  ["2041-06-02 23:58:51", "....A", "221", "2041/capsule.cfg"],
  ["2041-06-02 23:58:55", "....A", "881 664", "2041/chrono"],
];
const QUIPS = ["Faux. Tant mieux.", "Laissez ça, visiteur.", "Ce n'était pas pour vous."];

// ---- crypto toolkit on the deck (see /home/nour/tools/README) ----
const textArg = (args, sh, cmd) => {
  // a file if it exists, otherwise the words themselves
  if (!args.length) { sh.err(`${cmd} : fichier ou texte manquant`); return null; }
  const [, n] = sh.resolve(args[0]);
  if (args.length === 1 && n && n.type === "file") {
    if (n.binary) { sh.err(`${cmd} : ${args[0]} : fichier binaire`); return null; }
    return n.text;
  }
  if (args.length === 1 && /[\/]/.test(args[0])) { sh.err(`${cmd} : ${args[0]} : Aucun fichier ou dossier de ce nom`); return null; }
  return args.join(" ");
};
const printBlock = (sh, text) => sh.term.write(text.endsWith("\n") ? text : text + "\n");
const shift = (text, by) => text.replace(/[a-z]/gi, (ch) => {
  const b = ch <= "Z" ? 65 : 97;
  return String.fromCharCode((((ch.charCodeAt(0) - b + by) % 26) + 26) % 26 + b);
});
function vigenere(text, key, dir) {
  const k = key.toUpperCase().replace(/[^A-Z]/g, "");
  let i = 0;
  return text.replace(/[a-z]/gi, (ch) => shift(ch, dir * (k.charCodeAt(i++ % k.length) - 65)));
}

export async function verify(candidate) {
  if (!ANSWER_SHA256) return false;
  // accents don't matter: ENVOL-AU-CRÉPUSCULE is accepted like ENVOL-AU-CREPUSCULE
  const plain = String(candidate).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return (await sha256Upper(plain)) === ANSWER_SHA256;
}

function markSolved() {
  if (state.solved) return;
  state.solved = true;
  help?.disable();
  const detail = { id: 2, failedAttempts: state.failedAttempts, hintsUsed: state.hintsUsed, ms: Date.now() - state.startedAt,
    skipped: state.skipped, solutionViewed: state.solutionViewed };
  document.dispatchEvent(new CustomEvent("challenge:solved", { detail }));
  if (window.parent !== window) window.parent.postMessage({ type: "cyber-escape:solved", id: 2 }, "*");
}

const HEADER = [
  "7-Zip (scrap) 23.01 : Copyright (c) 1999-2023 Igor Pavlov",
  "",
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function listArchive(out) {
  out("");
  out("   Date      Time    Attr         Size   Name");
  out("------------------- ----- ------------ ------------------------");
  for (const [d, a, size, name] of ARCHIVE_LIST) out(`${d} ${a} ${size.padStart(12)}  ${name}`);
  out("------------------- ----- ------------ ------------------------");
  out("");
}

const commands = {
  whoami: (_, { out }) => out("nour"),

  curator: (_, { curator }) => {
    if (state.owlSeen) curator(OWL_CURATOR_LINES[Math.min(state.owlHints++, OWL_CURATOR_LINES.length - 1)]);
    else curator(CURATOR_LINES[Math.min(state.hintsUsed, CURATOR_LINES.length - 1)]);
    state.hintsUsed++;
  },

  base64: (args, sh) => {
    const { flags, rest } = sh.splitFlags(args);
    const text = textArg(rest, sh, "base64");
    if (text === null) return;
    if (flags.includes("d")) {
      try {
        const bin = atob(text.replace(/\s+/g, ""));
        printBlock(sh, new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
      } catch { sh.err("base64 : entrée invalide"); }
    } else {
      const bytes = new TextEncoder().encode(text);
      printBlock(sh, btoa(String.fromCharCode(...bytes)).match(/.{1,48}/g).join("\n"));
    }
  },

  rot: (args, sh) => {
    const [n, ...rest] = args;
    if (!/^-?\d+$/.test(n ?? "")) return sh.err("usage : rot <n> <fichier|texte>   (rot 13 fichier.txt)");
    const text = textArg(rest, sh, "rot");
    if (text !== null) printBlock(sh, shift(text, +n));
  },

  vigenere: (args, sh) => {
    let key = null, dir = -1;
    const rest = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] === "-k") key = args[++i];
      else if (args[i] === "-e") dir = 1;
      else if (args[i] === "-d") dir = -1;
      else rest.push(args[i]);
    }
    if (!key || !/[a-z]/i.test(key)) return sh.err("usage : vigenere -k <clé> [-e|-d] <fichier|texte>   (par défaut : -d, déchiffrer)");
    const text = textArg(rest, sh, "vigenere");
    if (text !== null) printBlock(sh, vigenere(text, key, dir));
  },

  "7z": async (args, sh) => {
    const { out, err, needFile, ask, curator } = sh;
    const pw = args.find((a) => a.startsWith("-p"));
    const [sub, file] = args.filter((a) => !a.startsWith("-"));
    if (!sub || !["l", "t", "x", "e"].includes(sub)) {
      HEADER.forEach((l) => out(l));
      out("Usage : 7z <commande> [-p<motdepasse>] <archive>");
      out("  l : lister le contenu");
      out("  t : tester l'intégrité");
      out("  x : extraire avec les chemins complets");
      return;
    }
    const f = needFile("7z", file);
    if (!f) return;
    HEADER.forEach((l) => out(l));
    out(`Scanning the drive for archives:\n1 file, ${f.n.size.toLocaleString("en-US")} bytes`);
    out("");
    if (!f.n.archive) return err(`ERROR: ${file}\nCan not open the file as archive`);
    out(`Opening archive: ${file}`);

    const password = pw ? pw.slice(2) : await ask("Mot de passe (non affiché) :", { hidden: true });
    if (password === null) return out(`${C.warn}Break signaled${C.reset}`);
    if (await verify(password)) {
      out("--");
      out(`Path = ${file}\nType = 7z\nHeaders Encrypted = +\nMethod = LZMA2:24 7zAES`);
      out("");
      if (sub === "l") listArchive(out);
      else {
        out(`Extracting archive: ${file}`);
        for (const [, attr, , name] of ARCHIVE_LIST) { out(`${C.dim}- ${name}${attr.startsWith("D") ? "/" : ""}${C.reset}`); sfx.tick(); await sleep(120); }
        out("");
      }
      out(`${C.ok}Everything is Ok${C.reset}`);
      sfx.chime();
      if (sub === "x" || sub === "e") {
        if (!state.solved) await playCuratorEnding(sh);
        markSolved();
      }
      return;
    }
    state.failedAttempts++;
    sfx.buzz();
    err(`ERROR: ${file}`);
    err(sub === "l" ? "Impossible d'ouvrir l'archive chiffrée. Mauvais mot de passe ?" : "Erreur de données dans le fichier chiffré. Mauvais mot de passe ?");
    if (!state.owlSeen) { await owl(sh); return; }   // beat E: the first wrong password wakes the Owl
    if (state.failedAttempts % 3 === 0) curator(QUIPS[Math.floor(Math.random() * QUIPS.length)]);
  },
};

const shell = createShell({
  files: FILES, user: "nour", host: "deck", home: "/home/nour", start: "/media/2041", boot: BOOT, commands,
  promptColor: C.green,
  help: [
    ["7z l|t|x <archive>", "lister, tester ou extraire une archive"],
    ["base64 [-d] <fichier|texte>", "encoder / décoder du base64"],
    ["rot <n> <fichier|texte>", "décaler les lettres de n (César)"],
    ["vigenere -k <clé> <fich.|texte>", "déchiffrer Vigenère (-e pour chiffrer)"],
    ["curator", "demander au Conservateur (il n'a peut-être pas envie d'aider)"],
  ],
});

// ---- beat E: the Owl ----
async function owl(sh) {
  if (state.owlSeen) return;
  state.owlSeen = true;
  await playOwlEvent(sh);
}
let owlTimer = 0;
function armOwl() {
  if (owlTimer || state.owlSeen) return;
  owlTimer = setTimeout(async function fire() {
    if (state.owlSeen) return;
    // only while the panel is actually on screen
    if (!document.getElementById("term-wrap")?.classList.contains("open")) { owlTimer = setTimeout(fire, 500); return; }
    await shell.interrupt(owl);
  }, OWL_DELAY_MS);
}

// ---- help panel (HINT / Skip / View solution) under the terminal ----
let help = null;
function skipChallenge() {
  if (state.solved || state.skipped) return;
  state.skipped = true;
  state.owlSeen = true;                    // if the Owl hasn't come yet, it won't now
  // waits for anything running (the Owl's scene, a command) to finish, then plays the ending
  shell.interrupt(async (sh) => {
    sh.out(`${C.warn}>> DÉFI PASSÉ${C.reset}`);
    sh.out(`${C.dim}7z : LAST_BACKUP.7z ouverte (forçage manuel)${C.reset}`);
    listArchive(sh.out);
    sh.out(`${C.ok}Everything is Ok${C.reset}`);
    sfx.chime();
    await playCuratorEnding(sh);
    markSolved();
  });
}

export const term = shell.term;
export function mountTerminal(el) {
  armOwl();
  const t = shell.mount(el);
  if (!help) {
    help = mountHelpPanel({
      wrap: el.closest("#term-wrap"),
      hints: HELP_HINTS,
      solution: decodeSolution(SOLUTIONS[2]),
      onHint: () => { state.hintsUsed++; },
      onSkip: skipChallenge,
      onSolution: () => { state.solutionViewed = true; },
    });
    if (state.solved) help.disable();
  }
  return t;
}
export const fitTerminal = () => shell.fit();
export function getState() { return { ...state, cwd: shell.sh.state.cwd }; }

// Scene 03 continues in this same deck (story2.js → net-panel.js adoptShell): it takes the shell, and Challenge 02's
// help bar makes way for Challenge 03's.
export const deckShell = shell;
export function retireHelp() { help?.remove(); help = null; }

window.term = term;
