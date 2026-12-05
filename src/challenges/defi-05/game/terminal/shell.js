// Shared in-game terminal: xterm.js + a small Linux-like shell over a virtual file system.
// Each challenge builds one with createShell({...}) and adds its own files and commands:
//   Challenge 01 (keypad):  terminal/xterm-panel.js
//   Challenge 02 (deck):    terminal/deck-panel.js
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { createVFS } from "./vfs.js";
import * as sfx from "../sfx.js";

// ANSI colour helpers
export const C = {
  reset: "\x1b[0m",
  dim: "\x1b[90m",
  ok: "\x1b[32m",
  warn: "\x1b[33m",
  err: "\x1b[31m",
  cyan: "\x1b[36m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  amber: "\x1b[38;2;217;146;90m",
  green: "\x1b[38;2;127;240;166m",
};

const THEME = {
  background: "#070b09", foreground: "#cfe9dc", cursor: "#cfe9dc", cursorAccent: "#070b09",
  selectionBackground: "rgba(70,225,255,.3)",
  black: "#0b0f0d", red: "#ff5b4a", green: "#5ae68c", yellow: "#ffbd2e", blue: "#78aaff", magenta: "#d98ad9", cyan: "#46e1ff", white: "#cfe9dc",
  brightBlack: "#6f8a7e", brightRed: "#ff7a6b", brightGreen: "#7ff0a6", brightYellow: "#ffd166", brightBlue: "#9cc0ff",
  brightMagenta: "#e7a8e7", brightCyan: "#8beeff", brightWhite: "#ffffff",
};

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** SHA-256 hex of the trimmed, upper-cased answer (answers are compared as hashes, never as plain text). */
export async function sha256Upper(text) {
  if (!crypto?.subtle) throw new Error("crypto.subtle unavailable (needs https or localhost)");
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text).trim().toUpperCase()));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Split a command line on spaces, keeping "quoted strings" and 'quoted strings' together.
function tokenize(line) {
  const out = [];
  for (const m of line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

// Deterministic binary-looking garbage for `cat` on a binary file (never contains hidden metadata).
function noise(name, head, len = 420) {
  const chars = "ÿØàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþ#$%&*+/<=>@[]^_{|}~0123456789ABCDEFabcdef";
  let s = 0;
  for (const ch of name) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  let out = head;
  for (let i = 0; i < len; i++) { s = (s * 1103515245 + 12345) >>> 0; out += chars[(s >>> 16) % chars.length]; }
  return out;
}

/**
 * @param {object} o
 * @param {object} o.files     VFS spec (see vfs.js)
 * @param {string} o.user      e.g. "guest"
 * @param {string} o.host      e.g. "keypad-2041"
 * @param {string} o.home      home directory (~)
 * @param {string} [o.start]   starting folder (default: home)
 * @param {string[]} o.boot    lines printed when the terminal opens
 * @param {object} [o.commands]  extra commands: name -> (args, sh) => void | Promise; they override built-ins
 * @param {Array<[string,string]>} [o.help]  extra lines for `help`: [usage, description]
 * @param {string} [o.promptColor]  ANSI colour of user@host
 */
// Terminal font: fonts/FortenCrush-Demo-Regular (served at /fonts/ by serve.mjs).
const FONT_FAMILY = '"FortenCrush", Consolas, "Courier New", monospace';
const fontReady = typeof FontFace === "undefined" ? Promise.resolve() :
  new FontFace("FortenCrush", 'url("assets/fonts/FortenCrush-Demo-Regular.otf") format("opentype"), url("assets/fonts/FortenCrush-Demo-Regular.ttf") format("truetype")')
    .load().then((f) => document.fonts.add(f)).catch((e) => console.warn("terminal font failed to load", e));

export function createShell({ files, user, host, home, start = home, boot, commands: extra = {}, help: extraHelp = [], promptColor = C.amber }) {
  const term = new Terminal({
    fontFamily: FONT_FAMILY, fontSize: 16, lineHeight: 1.25,
    cursorBlink: true, cursorStyle: "block", convertEol: true, scrollback: 2000, theme: THEME,
  });
  // The terminal font is caps-only and has no accented glyphs: an "é" would fall back to a small lowercase letter.
  // Show accented letters as capitals (É, À, Ç…), which fall back to a matching cap height. Display only.
  const ACCENTED = /[à-þœ]/g;
  const capAccents = (d) => (typeof d === "string" ? d.replace(ACCENTED, (c) => c.toUpperCase()) : d);
  const rawWrite = term.write.bind(term), rawWriteln = term.writeln.bind(term);
  term.write = (d, cb) => rawWrite(capAccents(d), cb);
  term.writeln = (d, cb) => rawWriteln(capAccents(d), cb);
  const fitAddon = new FitAddon();
  term.loadAddon(fitAddon);
  // xterm measures glyphs when the font family is set: re-apply it once the font has loaded, then refit.
  fontReady.then(() => { term.options.fontFamily = "monospace"; term.options.fontFamily = FONT_FAMILY; if (mounted) fitAddon.fit(); });
  const fs = createVFS(files, { home });
  const state = { cwd: start };

  const shortPath = (p) => (p === home ? "~" : p.startsWith(home + "/") ? "~" + p.slice(home.length) : p);
  const prompt = () => `${promptColor}${user}@${host}${C.reset}:${C.blue}${shortPath(state.cwd)}${C.reset}$ `;
  const out = (s = "") => term.writeln(s);
  const err = (s) => term.writeln(`${C.err}${s}${C.reset}`);
  const curator = (s) => { sfx.glitch(0.4); sfx.speak("CURATOR", s.replace(/^\[indice [0-9/]+\] /, "")); term.writeln(`${C.cyan}CONSERVATEUR : ${s}${C.reset}`); };
  const resolve = (p) => { const abs = fs.normalize(state.cwd, p ?? "."); return [abs, fs.get(abs)]; };
  const needFile = (cmd, p) => {
    if (!p) { err(`${cmd} : opérande de fichier manquant`); return null; }
    const [abs, n] = resolve(p);
    if (!n) { err(`${cmd} : ${p} : Aucun fichier ou dossier de ce nom`); return null; }
    if (n.type === "dir") { err(`${cmd} : ${p} : Est un dossier`); return null; }
    return { abs, n };
  };
  const splitFlags = (args) => ({ flags: args.filter((a) => a.startsWith("-")).join(""), rest: args.filter((a) => !a.startsWith("-")) });
  const colorName = (name, n) => (n.type === "dir" ? `${C.blue}${name}${C.reset}` : n.binary ? `${C.magenta}${name}${C.reset}` : name);

  let input = "";
  const history = [];
  let historyIndex = -1;
  let busy = false;       // a command is still running
  let cancelled = false;  // Ctrl+C during a running command
  let asking = null;      // { resolve, hidden } while a command waits for a typed answer

  /** Ask the player for one line (e.g. a password). Resolves with the text, or null on Ctrl+C. */
  const ask = (question, { hidden = false } = {}) => new Promise((res) => { term.write(question); asking = { resolve: res, hidden }; });

  // handed to every command
  const sh = { term, fs, state, C, out, err, curator, resolve, needFile, splitFlags, ask, sleep, isCancelled: () => cancelled,
    helpList: extraHelp };   // the extra `help` rows: a later chapter (Scene 03 in the same deck) can replace them

  const builtins = {
    help: () => {
      out(`${C.cyan}Commandes disponibles :${C.reset}`);
      [
        ["help", "affiche cette liste"],
        ["ls [-a] [-l] [chemin]", "liste un dossier (-a : avec les fichiers cachés)"],
        ["cd <dossier>, pwd", "se déplacer / afficher où tu es"],
        ["cat <fichier>", "affiche un fichier"],
        ["file <fichier>", "devine le type d'un fichier"],
        ["exif <fichier>", "affiche les métadonnées d'une image (alias : exiftool)"],
        ["find [dossier] [-name motif]", "cherche des fichiers (jokers * et ?)"],
        ["grep [-r] [-i] <texte> <chemin>", "cherche dans des fichiers texte"],
        ["history", "tes commandes précédentes"],
        ...extraHelp,
        ["whoami, hostname, date, clear, exit", ""],
      ].forEach(([c, d]) => out(`  ${c.padEnd(32)}${C.dim}${d}${C.reset}`));
    },
    clear: () => term.clear(),
    whoami: () => out(user),
    hostname: () => out(host),
    date: () => out(`sam. 30 nov. 2091 17:46:11 CET`),
    pwd: () => out(state.cwd),
    cd: ([p = "~"]) => {
      const [abs, n] = resolve(p);
      if (!n) return err(`cd : ${p} : Aucun fichier ou dossier de ce nom`);
      if (n.type !== "dir") return err(`cd : ${p} : N'est pas un dossier`);
      state.cwd = abs;
    },
    ls: (args) => {
      const { flags, rest } = splitFlags(args);
      const all = flags.includes("a"), long = flags.includes("l");
      const targets = rest.length ? rest : ["."];
      targets.forEach((p, i) => {
        const [abs, n] = resolve(p);
        if (!n) return err(`ls : impossible d'accéder à '${p}' : Aucun fichier ou dossier de ce nom`);
        if (targets.length > 1) { if (i) out(); out(`${p}:`); }
        let entries = n.type === "dir" ? fs.sorted(n) : [[p, n]];
        if (n.type === "dir") {
          entries = entries.filter(([name]) => all || !name.startsWith("."));
          if (all) entries = [[".", n], ["..", fs.get(fs.normalize(abs, "..")) || n], ...entries];
        }
        if (long) {
          entries.forEach(([name, e]) =>
            out(`${e.meta.perms} 1 ${e.meta.owner.padEnd(8)} ${String(fs.size(e)).padStart(9)} ${e.meta.mtime}  ${colorName(name, e)}`));
        } else if (entries.length) {
          out(entries.map(([name, e]) => colorName(name, e)).join("  "));
        }
      });
    },
    cat: (args) => {
      if (!args.length) return err("cat : opérande de fichier manquant");
      for (const p of args) {
        const f = needFile("cat", p);
        if (!f) continue;
        if (f.n.binary) out(`${C.dim}${noise(f.n.name, f.n.magic ?? "")}${C.reset}`);
        else term.write(f.n.text.endsWith("\n") ? f.n.text : f.n.text + "\n");
      }
    },
    file: (args) => {
      if (!args.length) return err("file : opérande de fichier manquant");
      for (const p of args) {
        const [, n] = resolve(p);
        if (!n) out(`${p}: impossible d'ouvrir (Aucun fichier ou dossier de ce nom)`);
        else out(`${p}: ${n.type === "dir" ? "directory" : n.binary ? n.mime || "data" : "UTF-8 Unicode text"}`);
      }
    },
    exif: (args) => {
      const f = needFile("exif", args[0]);
      if (!f) return;
      if (!f.n.exif) return out(`${args[0]} : aucune donnée EXIF trouvée`);
      const w = Math.max(...Object.keys(f.n.exif).map((k) => k.length)) + 1;
      for (const [k, v] of Object.entries(f.n.exif)) {
        const hot = /CORRUPTED|CORROMPU/.test(v) ? C.warn : "";
        out(`${k.padEnd(w)}: ${hot}${v}${hot && C.reset}`);
      }
    },
    find: (args) => {
      let dir = ".", pat = null;
      for (let i = 0; i < args.length; i++) {
        if (args[i] === "-name" || args[i] === "-iname") pat = args[++i];
        else if (!args[i].startsWith("-")) dir = args[i];
      }
      const [abs, n] = resolve(dir);
      if (!n) return err(`find : '${dir}' : Aucun fichier ou dossier de ce nom`);
      const re = pat && new RegExp("^" + pat.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i");
      for (const [path, node] of fs.walk(abs)) {
        if (re && !re.test(node.name)) continue;
        out(abs === "/" ? path : dir.replace(/\/$/, "") + path.slice(abs.length));
      }
    },
    grep: (args) => {
      const { flags, rest } = splitFlags(args);
      const [needle, ...paths] = rest;
      if (!needle) return err("usage : grep [-r] [-i] <texte> <chemin>");
      if (!paths.length) return err("grep : la lecture depuis un pipe n'est pas gérée ici ; donne un fichier");
      const ci = flags.includes("i"), rec = flags.includes("r");
      const hit = (line) => (ci ? line.toLowerCase().includes(needle.toLowerCase()) : line.includes(needle));
      const found = [];
      for (const p of paths) {
        const [abs, n] = resolve(p);
        if (!n) { err(`grep : ${p} : Aucun fichier ou dossier de ce nom`); continue; }
        if (n.type === "dir") {
          if (!rec) { err(`grep : ${p} : Est un dossier`); continue; }
          for (const [fp, fn] of fs.walk(abs)) if (fn.type === "file") found.push([fp, fn]);
        } else found.push([p, n]);
      }
      const many = found.length > 1 || rec;
      for (const [label, n] of found) {
        if (n.binary) continue; // binary contents and metadata are not searchable
        n.text.split("\n").filter((l) => l && hit(l)).forEach((l) => out(many ? `${C.magenta}${label}${C.reset}:${l}` : l));
      }
    },
    history: () => history.forEach((h, i) => out(`${String(i + 1).padStart(4)}  ${h}`)),
    // in-character refusals and easter eggs (not listed in help)
    sudo: () => err(`sudo : ${user} n'est pas dans le fichier sudoers. Cet incident sera signalé… à personne.`),
    rm: () => err("rm : système de fichiers en lecture seule"),
    shutdown: () => curator("Je ne crois pas, visiteur."),
    reboot: () => curator("Je ne crois pas, visiteur."),
    cowsay: (args) => {
      const msg = args.join(" ") || "Merci de ne pas toucher aux pièces exposées.";
      out(" " + "_".repeat(msg.length + 2));
      out(`< ${msg} >`);
      out(" " + "-".repeat(msg.length + 2));
      out("        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\  2041 )\\/\\\n                ||----w |\n                ||     ||");
    },
    exit: () => document.getElementById("term-close")?.click(),
  };
  builtins.exiftool = builtins.exif;
  builtins.dir = builtins.ls;
  const commands = { ...builtins, ...extra };
  sh.commands = commands;   // so a story event can add a command later (e.g. `owl` in Challenge 02)

  async function run(line) {
    const [cmd, ...args] = tokenize(line);
    const fn = commands[cmd.toLowerCase()];
    if (!fn) return err(`commande introuvable : ${cmd}. Essaie '${C.cyan}help${C.err}'.`);
    try { await fn(args, sh); } catch (e) { err(`${cmd}: ${e.message}`); }
  }

  const redraw = () => term.write("\x1b[2K\r" + prompt() + input);

  // Tab completion: command names for the first word, paths after that.
  function complete() {
    const words = input.split(" ");
    const last = words[words.length - 1];
    let options;
    if (words.length === 1) {
      options = Object.keys(commands).filter((c) => c.startsWith(last)).map((c) => [c, c + " "]);
    } else {
      const cut = last.lastIndexOf("/") + 1;
      const dirPart = last.slice(0, cut), base = last.slice(cut);
      const dir = fs.get(fs.normalize(state.cwd, dirPart || "."));
      if (!dir || dir.type !== "dir") return;
      options = fs.sorted(dir)
        .filter(([name]) => name.startsWith(base) && (base.startsWith(".") || !name.startsWith(".")))
        .map(([name, n]) => [name, dirPart + name + (n.type === "dir" ? "/" : " ")]);
    }
    if (options.length === 1) {
      const add = options[0][1].slice(last.length);
      input += add;
      term.write(add);
    } else if (options.length > 1) {
      term.write("\r\n" + options.map((o) => o[0]).join("  ") + "\r\n" + prompt() + input);
    }
  }

  function onData(data) {
    // a command is waiting for a typed answer (password prompt)
    if (asking) {
      const { resolve: done, hidden } = asking;
      if (data === "\r") { sfx.enter(); term.write("\r\n"); asking = null; const a = input; input = ""; done(a); return; }
      if (data === "\x03") { term.write("^C\r\n"); asking = null; input = ""; done(null); return; }
      if (data === "\x7f" || data === "\b") { if (input) { input = input.slice(0, -1); if (!hidden) term.write("\b \b"); } return; }
      if (data.startsWith("\x1b") || data.charCodeAt(0) < 32) return;
      const text = data.split(/[\r\n]/)[0].replace(/[\x00-\x1f]/g, "");
      if (text) sfx.key();
      input += text;
      if (!hidden) term.write(text);
      return;
    }
    if (busy) { if (data === "\x03") cancelled = true; return; } // Ctrl+C stops a running command

    if (data === "\r") {
      sfx.enter();
      term.write("\r\n");
      const line = input.trim();
      input = "";
      if (!line) { term.write(prompt()); return; }
      history.push(line);
      historyIndex = history.length;
      busy = true; cancelled = false;
      run(line).finally(() => { busy = false; term.write(prompt()); });
      return;
    }
    if (data === "\x03") { term.write("^C\r\n" + prompt()); input = ""; return; }   // Ctrl+C: drop the line
    if (data === "\x0c") { term.clear(); redraw(); return; }                        // Ctrl+L
    if (data === "\t") { complete(); return; }
    if (data === "\x7f" || data === "\b") {
      if (input) { input = input.slice(0, -1); term.write("\b \b"); sfx.key(); }
      return;
    }
    if (data === "\x1b[A") { if (historyIndex > 0) { historyIndex--; input = history[historyIndex]; redraw(); } return; }
    if (data === "\x1b[B") {
      if (historyIndex < history.length - 1) { historyIndex++; input = history[historyIndex]; }
      else { historyIndex = history.length; input = ""; }
      redraw();
      return;
    }
    if (data.startsWith("\x1b") || data.charCodeAt(0) < 32) return;
    // normal typing, and paste: several lines become one (joined with spaces), control characters are dropped.
    // Only a multi-line paste loses its trailing spaces: a typed space arrives alone and must be kept.
    let text = data.replace(/\s*[\r\n]+\s*/g, " ").replace(/[\x00-\x1f]/g, "");
    if (/[\r\n]/.test(data)) text = text.replace(/ +$/, "");
    if (text) sfx.key();
    input += text;
    term.write(text);
  }

  // Copy / paste. Select text with the mouse, then:
  //   Ctrl+C (with a selection) or Ctrl+Shift+C: copy (Ctrl+C without a selection still cancels)
  //   Ctrl+V, Ctrl+Shift+V or Shift+Insert: paste
  //   right-click: copy the selection if there is one, otherwise paste
  const copySelection = () => {
    const text = term.getSelection();
    if (!text) return false;
    navigator.clipboard?.writeText(text).catch(() => {});
    term.clearSelection();
    return true;
  };
  const pasteClipboard = () => navigator.clipboard?.readText().then((t) => t && term.paste(t)).catch(() => {});
  function enableClipboard(el) {
    term.attachCustomKeyEventHandler((e) => {
      if (e.type !== "keydown") return true;
      const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && k === "c" && (e.shiftKey || term.hasSelection())) { e.preventDefault(); copySelection(); return false; }
      if ((ctrl && k === "v") || (e.shiftKey && k === "insert")) { e.preventDefault(); pasteClipboard(); return false; }
      return true;
    });
    el.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (!copySelection()) pasteClipboard();
      term.focus();
    });
  }

  let mounted = false;
  return {
    term, sh,
    /** Mount once into the given element, print the boot screen and the prompt. */
    mount(el) {
      if (mounted) return term;
      term.open(el);
      enableClipboard(el);
      fitAddon.fit();
      sfx.boot();
      term.write(boot.join("\n") + "\n" + prompt());
      term.onData(onData);
      mounted = true;
      return term;
    },
    /** Run a story event that takes over the terminal (input is ignored meanwhile), then give the prompt back
     *  with whatever the player had typed. Waits for a running command or password prompt to finish first. */
    async interrupt(fn) {
      while (busy || asking) await sleep(200);
      busy = true; cancelled = false;
      term.write("\x1b[2K\r");
      try { await fn(sh); } finally { busy = false; term.write(prompt() + input); }
    },
    /** Call after the panel becomes visible or changes size. */
    fit() { if (mounted) fitAddon.fit(); },
  };
}
