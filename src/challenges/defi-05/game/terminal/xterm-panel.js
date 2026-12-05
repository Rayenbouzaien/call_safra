// Challenge 01 terminal: the keypad's maintenance port (guest@keypad-2041), shown in #term in story.html.
// The shell itself (typing, history, ls/cd/cat/exif/find/grep…) is shared: terminal/shell.js.
// This file adds the challenge: its file system, doorctl, the Curator hints and the answer check.
// Spec: challenge/challenge1.md.
// Events on document: challenge:attempts { failedAttempts }, challenge:solved { id, failedAttempts, hintsUsed, ms }.
import { createShell, C, sha256Upper, sleep } from "./shell.js";
import FILES from "./challenge-files.js";
import { mountHelpPanel, decodeSolution } from "./help-panel.js";
import SOLUTIONS from "./solutions.js";
import * as sfx from "../sfx.js";

export { C };
export const PROMPT = `${C.amber}guest@keypad-2041${C.reset}:${C.blue}~${C.reset}$ `;

const BOOT = [
  `${C.dim}[    0.000] port de maintenance détecté sur keypad-2041${C.reset}`,
  `${C.ok}[ OK ]${C.reset} liaison avec le contrôleur (MuseOS 4.1)`,
  `${C.ok}[ OK ]${C.reset} montage de /home, /var, /etc`,
  `${C.warn}[WARN]${C.reset} service de journalisation hors ligne depuis le 2041-06-02`,
  `${C.ok}[ OK ]${C.reset} session invité ouverte`,
  "",
  `${C.cyan}  __  __                  ___  ____`,
  ` |  \\/  |_   _ ___  ___ / _ \\/ ___|`,
  ` | |\\/| | | | / __|/ _ \\ | | \\___ \\`,
  ` | |  | | |_| \\__ \\  __/ |_| |___) |`,
  ` |_|  |_|\\__,_|___/\\___|\\___/|____/   4.1${C.reset}`,
  "",
  `  keypad-2041 · EXPOSITION RESTREINTE 2041 · ${C.warn}MODE MAINTENANCE${C.reset}`,
  `  ${C.dim}Tout accès non autorisé est journalisé. (Journalisation : HORS LIGNE)${C.reset}`,
  `  Tape ${C.cyan}'help'${C.reset} pour voir les commandes disponibles.`,
  "",
];

// ---------------------------------------------------------------------------
// Challenge 01 state, shared for the whole page (closing the panel keeps it).
// ---------------------------------------------------------------------------
const ANSWER_SHA256 = "a2f8901ef8162ecd087bc6c77f9af53509ea2471e0d1b0094dcff243801ef060";
const BRUTE_MAX = 10000;
const BRUTE_DELAY = 100; // RATE_LIMIT = 10/s

const state = { failedAttempts: 48213, hintsUsed: 0, solved: false, skipped: false, solutionViewed: false, startedAt: Date.now() };

const HINTS = [
  "Le personnel cachait toujours ce qu'il voulait garder. Même à moi. Surtout à moi.",
  "Les vôtres tapent tout deux fois. Une fois pour se souvenir… et une fois pour oublier. L'oubli se trouve dans l'historique.",
  "Ils ont caché le chat là où seuls les yeux attentifs regardent. Les photographies se souviennent mieux que les gens.",
  "Cette porte n'a jamais appris à dire « stop ». Trente et une portes, c'est moins que quarante-huit mille.",
];
// HINT button (help panel): plain-language, from a nudge to nearly the answer. `code` is shown as a command.
const HELP_HINTS = [
  "Commence par lire la machine elle-même. Le journal de la porte est dans `/var/log` et ses réglages dans `/etc` : qui a défini le code, et à quoi ressemble un code valide ? Essaie `cat /var/log/door2041.log` et `cat /etc/doorctl.conf`.",
  "Le responsable de la sécurité, y.morel, a un dossier personnel : `cd /home/y.morel`. Les fichiers dont le nom commence par un point sont cachés à un simple `ls`. Utilise `ls -a` pour les voir.",
  "`.bash_history` enregistre les commandes tapées par y.morel. On y voit qu'une photo a été cachée dans `.private/` et que ses métadonnées ont été modifiées. Les photos contiennent du texte caché : lis-le avec `exif` sur ce fichier (`ls -a .private` pour trouver son nom).",
  "Les métadonnées donnent la règle (le nom du chat en MAJUSCULES + le jour de son arrivée au format JJMM), mais le jour est corrompu. Inutile de taper 31 essais : `doorctl brute` teste tout un motif pour toi, par ex. `doorctl brute \"NOM{01..31}MM\"` avec le nom et le mois remplis.",
];
const QUIPS = ["Encore un. Quelle originalité.", "Quarante-huit mille et ça continue. J'admire l'endurance.", "La porte n'est pas impressionnée. Moi non plus."];

/** SHA-256 check, so the plain answer never appears in the code. Same check for the card and the terminal. */
export async function verify(candidate) {
  return (await sha256Upper(candidate)) === ANSWER_SHA256;
}

/** Next Curator hint (also for the card's "Ask the Curator" button). */
export function nextHint() {
  const i = Math.min(state.hintsUsed, HINTS.length - 1);
  state.hintsUsed = Math.min(state.hintsUsed + 1, HINTS.length);
  return { n: i + 1, total: HINTS.length, text: HINTS[i] };
}

export function getState() { return { ...state, cwd: shell.sh.state.cwd }; }

function emit(name, detail) { document.dispatchEvent(new CustomEvent(name, { detail })); }

function addFailure() {
  state.failedAttempts++;
  emit("challenge:attempts", { failedAttempts: state.failedAttempts });
}

function markSolved() {
  if (state.solved) return;
  state.solved = true;
  help?.disable();
  const detail = { id: 1, failedAttempts: state.failedAttempts, hintsUsed: state.hintsUsed, ms: Date.now() - state.startedAt,
    skipped: state.skipped, solutionViewed: state.solutionViewed };
  emit("challenge:solved", detail);
  if (window.parent !== window) window.parent.postMessage({ type: "cyber-escape:solved", id: 1 }, "*");
}

// "MOCHI{01..31}03" -> MOCHI0103 … MOCHI3103 ; "{RED,BLUE}7" -> RED7, BLUE7
// A group is a number range {01..31}, a letter range {A..Z}, or a list {RED,BLUE}.
function groupOptions(body) {
  const num = body.match(/^(\d+)\.\.(\d+)$/);
  if (num) {
    const w = num[1].length, a = +num[1], b = +num[2];
    return Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => String(a <= b ? a + i : a - i).padStart(w, "0"));
  }
  const let_ = body.match(/^([A-Za-z])\.\.([A-Za-z])$/);
  if (let_) {
    const a = let_[1].charCodeAt(0), b = let_[2].charCodeAt(0);
    return Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => String.fromCharCode(a <= b ? a + i : a - i));
  }
  return body.split(",");
}
function groupSize(body) {
  const r = body.match(/^(\d+|[A-Za-z])\.\.(\d+|[A-Za-z])$/);
  if (!r) return body.split(",").length;
  const v = (s) => (/^\d+$/.test(s) ? +s : s.charCodeAt(0));
  return Math.abs(v(r[2]) - v(r[1])) + 1;
}
// Counted before expanding, so a huge pattern is refused without building the list.
function countCandidates(p) {
  let n = 1;
  for (const m of p.matchAll(/\{([^{}]+)\}/g)) n *= groupSize(m[1]);
  return n;
}
function expand(p) {
  const m = p.match(/\{([^{}]+)\}/);
  if (!m) return [p];
  return groupOptions(m[1]).flatMap((o) => expand(p.slice(0, m.index) + o + p.slice(m.index + m[0].length)));
}

function unlocked({ out, curator }) {
  out("");
  out(`${C.ok}>> PORTE 2041 DÉVERROUILLÉE${C.reset}`);
  sfx.unlock();
  curator("Accès… autorisé. Vous êtes le premier en cinquante ans.");
  markSolved();
}

const commands = {
  whoami: (_, { out }) => out(`guest ${C.dim}(en réalité : Nour)${C.reset}`),
  date: (_, { out }) => out(`sam. 30 nov. 2091 17:46:11 CET ${C.dim}(dérive RTC : +50 ans depuis la dernière synchro)${C.reset}`),
  rm: (_, { err }) => err("rm : système de fichiers en lecture seule (les pièces exposées doivent être préservées)"),

  curator: (_, { curator }) => {
    const h = nextHint();
    curator(`[indice ${h.n}/${h.total}] ${h.text}`);
  },

  doorctl: async ([sub, ...rest], sh) => {
    const { out, err, curator, isCancelled } = sh;
    if (!sub || sub === "--help" || sub === "-h" || sub === "help") {
      out("doorctl status            affiche l'état de la porte");
      out("doorctl try <motdepasse>  essaie un mot de passe");
      out("doorctl brute <motif>     essaie tous les mots de passe d'un motif (mode maintenance uniquement)");
      out(`                          le motif accepte des plages :  ${C.cyan}ABC{01..31}${C.reset}  et des listes :  ${C.cyan}{ROUGE,BLEU}7${C.reset}`);
      return;
    }
    if (sub === "status") {
      const s = state.solved ? `${C.ok}DÉVERROUILLÉE${C.reset}` : `${C.err}VERROUILLÉE${C.reset}`;
      return out(`porte 2041 : ${s} · verrouillage auto : ${C.warn}DÉSACTIVÉ${C.reset} · tentatives échouées : ${state.failedAttempts.toLocaleString("en-US")}`);
    }
    if (sub === "passwd") return err("doorctl passwd : permission refusée (admin : y.morel)");
    if (state.solved) return out(`${C.ok}la porte 2041 est déjà ouverte.${C.reset}`);

    if (sub === "try") {
      const pw = rest.join(" ");
      if (!pw) return err("usage : doorctl try <motdepasse>");
      if (await verify(pw)) return unlocked(sh);
      addFailure();
      sfx.buzz();
      out(`${pw.toUpperCase()} ... ${C.err}refusé${C.reset}  ${C.dim}(tentatives échouées : ${state.failedAttempts.toLocaleString("en-US")})${C.reset}`);
      if (state.failedAttempts % 3 === 0) curator(QUIPS[Math.floor(Math.random() * QUIPS.length)]);
      return;
    }

    if (sub === "brute") {
      const pattern = rest.join("");
      if (!pattern) return err('usage : doorctl brute "<motif>"   ex. doorctl brute "ABC{01..31}"');
      const total = countCandidates(pattern);
      if (total > BRUTE_MAX) {
        err(`motif trop large : ${total.toLocaleString("en-US")} candidats ; affine-le d'abord (max ${BRUTE_MAX.toLocaleString("en-US")})`);
        return;
      }
      const list = expand(pattern);
      const w = String(list.length).length;
      out(`${C.dim}essai de ${list.length} candidat(s) à 10/s · Ctrl+C pour arrêter${C.reset}`);
      for (let i = 0; i < list.length; i++) {
        if (isCancelled()) return out(`${C.warn}^C brute interrompu après ${i} essai(s)${C.reset}`);
        if (state.solved) return;   // skipped from the help panel meanwhile
        await sleep(BRUTE_DELAY);
        const tag = `[${String(i + 1).padStart(w)}/${list.length}] ${list[i].toUpperCase()} ... `;
        if (await verify(list[i])) { out(`${tag}${C.ok}ACCEPTÉ ✔${C.reset}`); return unlocked(sh); }
        addFailure();
        sfx.tick();
        out(`${tag}${C.err}refusé${C.reset}`);
      }
      out(`${C.dim}aucune correspondance. tentatives échouées : ${state.failedAttempts.toLocaleString("en-US")}${C.reset}`);
      return;
    }
    err(`doorctl : sous-commande inconnue '${sub}'. Essaie 'doorctl --help'.`);
  },
};

const shell = createShell({
  files: FILES, user: "guest", host: "keypad-2041", home: "/home/guest", boot: BOOT, commands,
  help: [["doorctl", "l'outil de maintenance de la porte (doorctl --help)"], ["curator", "demander un indice au Conservateur"]],
});

// ---- help panel (HINT / Skip / View solution) under the terminal ----
let help = null;
function skipChallenge() {
  if (state.solved) return;
  state.skipped = true;
  const t = shell.term;
  t.write("\r\n");
  t.writeln(`${C.warn}>> DÉFI PASSÉ${C.reset}`);
  t.writeln(`${C.ok}>> PORTE 2041 DÉVERROUILLÉE${C.reset} ${C.dim}(forçage manuel)${C.reset}`);
  sfx.unlock();
  t.writeln(`${C.cyan}CONSERVATEUR : …Un forçage ? D'où vient-il ? Très bien. Entrez, visiteur.${C.reset}`);
  markSolved();
}

export const term = shell.term;
export function mountTerminal(el) {
  const t = shell.mount(el);
  if (!help) {
    help = mountHelpPanel({
      wrap: el.closest("#term-wrap"),
      hints: HELP_HINTS,
      solution: decodeSolution(SOLUTIONS[1]),
      onHint: () => { state.hintsUsed++; },
      onSkip: skipChallenge,
      onSolution: () => { state.solutionViewed = true; },
      accent: "#46e1ff", glow: "rgba(70,225,255,.3)",
    });
    if (state.solved) help.disable();
  }
  return t;
}
export const fitTerminal = () => shell.fit();

window.term = term; // handy for experimenting from the browser console
