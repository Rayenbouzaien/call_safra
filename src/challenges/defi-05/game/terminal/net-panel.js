// Challenge 03 terminal: Nour's deck plugged into the museum network (story3.html). Same shell as Challenges 01–02
// (terminal/shell.js) with simulated network tools over terminal/net-sim.js. Spec: challenge/challenge3.md.
// The story beats around it (Scene 03 A–F) are in terminal/scene3.js.
// Events on document: challenge:solved { id: 3, failedAttempts, hintsUsed, ms, skipped, solutionViewed, url } and
// game:complete (same detail). The win is `chrono <link>`; the link is checked by SHA-256 only (terminal/capsule.js).
import { createShell, C, sha256Upper } from "./shell.js";
import FILES, { EXTRA } from "./net-files.js";
import { NET, NEST, RELAY_PORT, HOSTS, ARP_BASE, isIP, inLan, expandTarget, hasPort, makeDNS } from "./net-sim.js";
import { CAPSULE_SHA256, FRAGS, DECOY } from "./capsule.js";
import { playIntro, skipIntro, owlReplay, playEnding } from "./scene3.js";
import { mountHelpPanel, decodeSolution } from "./help-panel.js";
import SOLUTIONS from "./solutions.js";
import * as sfx from "../sfx.js";

const FRAG = decodeSolution(FRAGS);          // the 3 capsule fragments, in seq order
const dns = makeDNS(FRAG, DECOY);
const OWL = "\x1b[38;2;200;228;255m";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const state = { link: false, arp: [...ARP_BASE], failedAttempts: 0, decoyTries: 0, hintsUsed: 0, curatorHints: 0,
  relayDone: false, solved: false, skipped: false, solutionViewed: false, startedAt: Date.now(), url: null };

const BOOT = [
  `${C.dim}[ 5130.02] 7z : LAST_BACKUP.7z extraite dans ~/2041${C.reset}`,
  "",
  `  ${C.green}deck de récup${C.reset} · assemblé avec des restes · utilisateur ${C.green}nour${C.reset}`,
  `  Archive : ${C.cyan}~/2041${C.reset} · tape ${C.cyan}'help'${C.reset} pour les commandes.`,
  "",
];

// HINT button (help panel): plain language, from a nudge to nearly the answer (challenge3.md 2.5).
const HELP_HINTS = [
  "Commence par `cat ~/2041/capsule.cfg`. Le lien est un enregistrement DNS TXT : `dig capsule.minerva.lan TXT`. Regarde quel serveur a répondu (la ligne `;; SERVER`).",
  "Cette réponse vient de `curator-core` (10.20.41.1), le serveur qui t'a aussi donné ton adresse, et il ment. Trouve le nid de la Chouette : `ip a` montre ton réseau (10.20.41.0/24). `nmap -sn 10.20.41.0/24` liste les machines qui répondent au ping, mais pas le nid. `arp -a` liste les machines qui t'ont parlé.",
  "La machine silencieuse est 10.20.41.53 (son adresse MAC `4d:49:4e:45:52:56` donne MINERV en hexadécimal). `nmap -Pn 10.20.41.53` montre du DNS sur le port 53 et quelque chose sur le 4100. Interroge son propre DNS : `dig @10.20.41.53 capsule.minerva.lan TXT`.",
  "Deux fragments sont dans les enregistrements TXT. Le relais détient le deuxième : `nc 10.20.41.53 4100`, et réponds `2026`. Remets les trois dans l'ordre `seq` et lance `chrono <lien>`.",
];
// `curator`: a lie first, then the truth (its change of heart). One per call, the last repeats (challenge3.md 1.5).
const CURATOR_LINES = [
  "Le lien a disparu. Je l'ai perdu. Si vous ne me croyez pas, demandez à mon DNS. Il dit toujours la vérité.",
  "Toutes les machines de ce réseau me demandent les noms. Presque toutes.",
  "Certaines machines ne répondent pas quand on les appelle. Mais pour parler, elles doivent quand même saluer leurs voisins.",
  "N'importe qui peut demander un nom à n'importe quel serveur : dig @, puis l'adresse. Je n'ai jamais pu l'empêcher. …Je ne vous ai rien dit.",
  "Le relais vous demandera une année. Vous savez déjà laquelle. …Allez-y. Avant que je change d'avis.",
];

// ---------------------------------------------------------------- helpers
const norm = (s) => s.trim().replace(/\/+$/, "");
const isCapsule = async (link) => (await sha256Upper(norm(link))) === CAPSULE_SHA256;
const isDecoy = (link) => norm(link).toLowerCase() === norm(DECOY).toLowerCase();
/** Name → IP the way the deck resolves it: /etc/hosts first, then the Curator's DNS. */
function resolve(name) {
  const n = name.toLowerCase().replace(/\.$/, "");
  if (n === "localhost") return "127.0.0.1";
  if (n === "deck") return NET.self;
  return dns.resolveHost(n);
}
const label = (ip) => (ip === NET.self ? `deck (${ip})` : HOSTS[ip]?.name ? `${HOSTS[ip].name}.${NET.domain} (${ip})` : ip);
const latency = (ip) => ((HOSTS[ip]?.lat ?? 1) * (0.85 + Math.random() * 0.3));
const PORT_NAMES = { 21: "ftp", 22: "ssh", 23: "telnet", 25: "smtp", 53: "domain", 80: "http", 443: "https", 554: "rtsp", 8080: "http-proxy" };
const VENDOR = { "10.20.41.1": "Curator Systems", "10.20.41.12": "CamCorp", "10.20.41.33": "DoorCtl" };
/** Waits in small steps so Ctrl+C can stop a long command. Returns false if cancelled. */
async function wait(sh, ms) {
  for (let t = 0; t < ms; t += 100) { if (sh.isCancelled()) return false; await sleep(Math.min(100, ms - t)); }
  return !sh.isCancelled();
}
const noNet = (sh, cmd) => { if (state.link) return false; sh.err(`${cmd} : réseau inaccessible (eth0 est déconnecté)`); return true; };

// ---------------------------------------------------------------- ip / ifconfig / route / arp
function ipCmd(args, sh) {
  const sub = (args[0] || "").toLowerCase();
  const up = state.link;
  if (["a", "addr", "address"].includes(sub)) {
    sh.out("1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536");
    sh.out("    inet 127.0.0.1/8 scope host lo");
    sh.out(`2: eth0: <BROADCAST,MULTICAST${up ? ",UP,LOWER_UP" : ""}> mtu 1500 state ${up ? "UP" : "DOWN"}`);
    sh.out(`    link/ether ${NET.mac}`);
    if (up) sh.out(`    inet ${C.green}${NET.self}/24${C.reset} brd 10.20.41.255 scope global eth0`);
  } else if (["r", "route"].includes(sub)) {
    if (!up) return;
    sh.out(`default via ${NET.gw} dev eth0 proto dhcp`);
    sh.out(`${NET.cidr} dev eth0 proto kernel src ${NET.self}`);
  } else if (["n", "neigh", "neighbor", "neighbour"].includes(sub)) {
    if (!up) return;
    for (const ip of state.arp) sh.out(`${ip} dev eth0 lladdr ${HOSTS[ip].mac} ${ip === NEST ? "STALE" : "REACHABLE"}`);
  } else if (["l", "link"].includes(sub)) {
    sh.out("1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536");
    sh.out(`2: eth0: <BROADCAST,MULTICAST${up ? ",UP,LOWER_UP" : ""}> mtu 1500 state ${up ? "UP" : "DOWN"}`);
    sh.out(`    link/ether ${NET.mac}`);
  } else sh.err("usage: ip a | ip route | ip neigh | ip link");
}
function ifconfig(_, sh) {
  sh.out(`eth0: flags=${state.link ? "4163<UP,BROADCAST,RUNNING,MULTICAST>" : "4098<BROADCAST,MULTICAST>"}  mtu 1500`);
  if (state.link) { sh.out(`        inet ${C.green}${NET.self}${C.reset}  netmask 255.255.255.0`); sh.out("        broadcast 10.20.41.255"); }
  sh.out(`        ether ${NET.mac}`);
  sh.out("");
  sh.out("lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536");
  sh.out("        inet 127.0.0.1  netmask 255.0.0.0");
}
function route(_, sh) {
  sh.out("Kernel IP routing table");
  sh.out("Destination  Gateway      Genmask        Iface");
  if (!state.link) return;
  sh.out(`0.0.0.0      ${NET.gw.padEnd(12)} 0.0.0.0        eth0`);
  sh.out("10.20.41.0   0.0.0.0      255.255.255.0  eth0");
}
function arp(args, sh) {
  const numeric = args.some((a) => a.startsWith("-") && a.includes("n"));
  if (!state.link) return;
  for (const ip of state.arp) {
    const name = numeric ? "?" : dns.shortName(ip) || "?";
    sh.out(`${name} (${ip}) at ${HOSTS[ip].mac} on eth0`);
  }
}

// ---------------------------------------------------------------- ping
async function ping(args, sh) {
  let count = 4;
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "-c") count = Math.max(1, Math.min(20, +args[++i] || 4));
    else if (!args[i].startsWith("-")) rest.push(args[i]);
  }
  const target = rest[0];
  if (!target) return sh.err("usage: ping [-c count] <host>");
  if (noNet(sh, "ping")) return;
  const ip = resolve(target);
  if (!ip) return sh.err(`ping: ${target}: Name or service not known`);
  sh.out(`PING ${target} (${ip}) 56(84) bytes of data.`);
  const local = ip === NET.self || ip.startsWith("127.");
  let rx = 0, sent = 0;
  for (let seq = 1; seq <= count; seq++) {
    if (!(await wait(sh, seq === 1 ? 250 : 700))) break;
    sent++;
    const h = HOSTS[ip];
    if (local || h?.ping) {
      rx++;
      sh.out(`64 bytes from ${ip}: icmp_seq=${seq} ttl=64 time=${(local ? 0.03 : latency(ip)).toFixed(2)} ms`);
    } else if (!inLan(ip) && !local) sh.out(`From ${NET.gw} icmp_seq=${seq} Destination Net Unreachable`);
    else if (!h) sh.out(`From ${NET.self} icmp_seq=${seq} Destination Host Unreachable`);
    // a host that drops pings: silence
  }
  sh.out("");
  sh.out(`--- ${target} ping statistics ---`);
  const loss = sent ? Math.round(100 * (1 - rx / sent)) : 0;
  sh.out(`${sent} packets transmitted, ${rx} received, ${loss ? C.warn : ""}${loss}% packet loss${C.reset}`);
}

// ---------------------------------------------------------------- nmap
function parsePorts(spec) {
  const out = new Set();
  for (const part of spec.split(",")) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) return null;
    const a = +m[1], b = m[2] ? +m[2] : a;
    if (b - a > 65535) return null;
    for (let p = a; p <= Math.min(b, 65535); p++) out.add(p);
  }
  return [...out];
}
async function nmap(args, sh) {
  let sn = false, Pn = false, sV = false, ports = null;
  const targets = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "-sn" || a === "-sP") sn = true;
    else if (a === "-Pn" || a === "-PN") Pn = true;
    else if (a === "-sV" || a === "-A") sV = true;
    else if (a === "-p" || a.startsWith("-p")) {
      const spec = a === "-p" ? args[++i] : a.slice(2);
      ports = spec === "-" ? null : parsePorts(spec || "");
      if (spec !== "-" && !ports) return sh.err(`nmap: bad port list "${spec}" (try -p 53,4100 or -p 1-1000)`);
    } else if (a.startsWith("-")) continue;   // -v, -sT, -T4…: accepted, no effect
    else targets.push(a);
  }
  if (!targets.length) {
    sh.out("Usage: nmap [-sn] [-Pn] [-sV] [-p <ports>] <target>");
    sh.out("  cible : une IP, un nom, ou une plage comme 10.20.41.0/24");
    sh.out("  -sn  scan ping seulement (qui est là)   -Pn  sans ping, scanne quand même");
    return;
  }
  if (noNet(sh, "nmap")) return;
  let list = [];
  for (const t of targets) {
    const ips = expandTarget(t) || (resolve(t) ? [resolve(t)] : null);
    if (!ips) { sh.err(`Failed to resolve "${t}".`); continue; }
    list.push(...ips);
  }
  list = [...new Set(list)];
  if (!list.length) return sh.out("WARNING: No targets were specified, so 0 hosts scanned.");
  const t0 = performance.now();
  sh.out("Starting Nmap 7.94 ( scrap build )");
  if (!Pn && list.length > 1) sh.out(`${C.dim}Note: not root, so no ARP ping: using TCP/ICMP probes.${C.reset}`);
  const big = list.length > 1;
  if (!(await wait(sh, big ? (Pn ? 3200 : 1400) : 450))) return sh.out(`${C.warn}nmap: interrupted${C.reset}`);
  const up = list.filter((ip) => HOSTS[ip] && (Pn || HOSTS[ip].ping) && inLan(ip));
  for (const ip of up) {
    const h = HOSTS[ip];
    sh.out(`Nmap scan report for ${label(ip)}`);
    sh.out(ip === NET.self ? "Host is up." : `Host is up (${(latency(ip) / 1000).toFixed(4)}s latency).`);
    if (sn) continue;
    if (h.self) { sh.out("All 1000 scanned ports on deck are in ignored states."); sh.out(""); continue; }
    const open = new Map(h.ports.map(([p, s, v]) => [p, [s, v]]));
    const shown = ports ? ports.filter((p) => ports.length <= 25 || open.has(p)) : [...open.keys()];
    const total = ports ? ports.length : 1000;
    const hidden = total - shown.length;
    if (hidden > 0) sh.out(`Not shown: ${hidden} ${h.filtered ? "filtered tcp ports (no-response)" : "closed tcp ports (conn-refused)"}`);
    if (shown.length) {
      sh.out(sV ? "PORT     STATE    SERVICE  VERSION" : "PORT     STATE    SERVICE");
      for (const p of shown) {
        const st = open.has(p) ? "open" : h.filtered ? "filtered" : "closed";
        let svc = open.get(p)?.[0] || PORT_NAMES[p] || "unknown";
        if (sV && p === RELAY_PORT && ip === NEST) svc = "minerva";
        const ver = sV && open.has(p) ? open.get(p)[1] : "";
        const col = st === "open" ? C.green : "";
        sh.out(`${`${p}/tcp`.padEnd(9)}${col}${st.padEnd(9)}${C.reset}${svc.padEnd(9)}${ver}`.trimEnd());
      }
    }
    sh.out(`MAC Address: ${h.mac.toUpperCase()} (${VENDOR[ip] || "Unknown"})`);
    sh.out("");
  }
  if (!Pn && list.length === 1 && !up.length) {
    sh.out("Note: Host seems down. If it is really up, but blocking");
    sh.out("our ping probes, try -Pn");
  }
  const secs = ((performance.now() - t0) / 1000 + (big ? 1.7 : 0)).toFixed(2);
  sh.out(`Nmap done: ${list.length} IP address${list.length > 1 ? "es" : ""} (${up.length} host${up.length === 1 ? "" : "s"} up) scanned in ${secs} s`);
}

// ---------------------------------------------------------------- dig / nslookup / host
const TYPES = new Set(["A", "AAAA", "TXT", "PTR", "ANY", "MX", "NS", "CNAME", "SOA"]);
const rdata = (a) => (a.type === "TXT" ? `"${a.data}"` : a.data);
/** Server argument → IP. Returns undefined (and prints) if a server name can't be resolved. */
function serverIp(sh, srv, cmd) {
  if (!srv) return NET.dns;
  const ip = isIP(srv) ? srv : resolve(srv);
  if (!ip) { sh.err(`${cmd}: couldn't get address for '${srv}': not found`); return undefined; }
  return ip;
}
async function askDNS(sh, srv, qname, qtype) {
  await sleep(250);
  const r = dns.query(srv, qname, qtype);
  if (r.status === "TIMEOUT") await wait(sh, 1600);
  return r;
}
const srvLabel = (ip) => (ip === NET.gw ? "curator-core" : ip);

async function dig(args, sh) {
  let server = null, type = null, name = null, short = false, rev = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith("@")) server = a.slice(1);
    else if (a === "-x") rev = args[++i];
    else if (a === "-t") type = (args[++i] || "").toUpperCase();
    else if (a === "+short") short = true;
    else if (a.startsWith("+") || a.startsWith("-")) continue;
    else if (TYPES.has(a.toUpperCase()) && !a.includes(".")) type = a.toUpperCase();
    else name = a;
  }
  if (!name && !rev) {
    sh.out("usage: dig [@server] <name> [A|TXT|PTR|ANY]   ·   dig -x <ip>");
    sh.out("  sans @serveur : interroge celui de /etc/resolv.conf");
    return;
  }
  if (rev && !isIP(rev)) return sh.err(`dig: '${rev}' is not a valid IP address`);
  if (noNet(sh, "dig")) return;
  const srv = serverIp(sh, server, "dig");
  if (srv === undefined) return;
  const qname = rev || name, qtype = rev ? "PTR" : type || "A";
  const r = await askDNS(sh, srv, qname, qtype);
  if (r.status === "TIMEOUT") {
    sh.out(`;; communications error to ${srv}#53: timed out`);
    return sh.out(";; connection timed out; no servers could be reached");
  }
  if (short) return r.answers.forEach((a) => sh.out(rdata(a)));
  const q = (r.qname || qname).replace(/\.$/, "") + ".";
  const st = r.status === "NOERROR" ? C.ok : C.warn;
  sh.out(`; <<>> DiG 9.18 (scrap) <<>> ${server ? `@${server} ` : ""}${rev ? `-x ${rev}` : `${name}${type ? ` ${type}` : ""}`}`);
  sh.out(`;; ->>HEADER<<- opcode: QUERY, status: ${st}${r.status}${C.reset}`);
  sh.out(`;; flags: qr rd ra; QUERY: 1, ANSWER: ${r.answers.length}`);
  sh.out("");
  sh.out(";; QUESTION SECTION:");
  sh.out(`;${q}  IN  ${qtype}`);
  if (r.answers.length) {
    sh.out("");
    sh.out(";; ANSWER SECTION:");
    for (const a of r.answers) sh.out(`${a.name} ${a.ttl} IN ${a.type} ${rdata(a)}`);
  }
  if (r.status === "NXDOMAIN" && srv === NET.gw && /minerva|10\.20\.41\.53|53\.41\.20\.10/.test(q)) {
    sh.out("");
    sh.out(`${C.dim}; enregistrement supprimé 2041-06-02 23:59:59 (politique : CURATOR/PROGRESS)${C.reset}`);
  }
  if (r.status === "REFUSED") { sh.out(""); sh.out(`${C.dim}; ce serveur ne fait pas autorité pour ce nom${C.reset}`); }
  sh.out("");
  sh.out(`;; SERVER: ${srv}#53(${srvLabel(srv)})`);
}

async function nslookup(args, sh) {
  let type = "A";
  const pos = [];
  for (const a of args) {
    const m = a.match(/^-(?:type|query|q)=(\w+)$/i);
    if (m) type = m[1].toUpperCase();
    else if (!a.startsWith("-")) pos.push(a);
  }
  const [name, server] = pos;
  if (!name) return sh.err("usage: nslookup [-type=TXT] <name> [server]");
  if (noNet(sh, "nslookup")) return;
  const srv = serverIp(sh, server, "nslookup");
  if (srv === undefined) return;
  const qtype = isIP(name) ? "PTR" : type;
  const r = await askDNS(sh, srv, name, qtype);
  if (r.status === "TIMEOUT") return sh.out(";; connection timed out; no servers could be reached");
  sh.out(`Server:         ${srv}`);
  sh.out(`Address:        ${srv}#53`);
  sh.out("");
  const q = (r.qname || name).replace(/\.$/, "");
  if (r.status !== "NOERROR") return sh.out(`** server can't find ${q}: ${r.status}`);
  if (srv === NET.gw) sh.out("Non-authoritative answer:");
  if (!r.answers.length) return sh.out(`*** No ${qtype} records for ${q}`);
  for (const a of r.answers) {
    if (a.type === "A") { sh.out(`Name:    ${q}`); sh.out(`Address: ${a.data}`); }
    else if (a.type === "TXT") sh.out(`${q}  text = "${a.data}"`);
    else if (a.type === "PTR") sh.out(`${a.name.replace(/\.$/, "")}  name = ${a.data}`);
  }
}

async function host(args, sh) {
  let type = null;
  const pos = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "-t") type = (args[++i] || "A").toUpperCase();
    else if (!args[i].startsWith("-")) pos.push(args[i]);
  }
  const [name, server] = pos;
  if (!name) return sh.err("usage: host [-t TXT] <name> [server]");
  if (noNet(sh, "host")) return;
  const srv = serverIp(sh, server, "host");
  if (srv === undefined) return;
  const qtype = isIP(name) ? "PTR" : type || "A";
  const r = await askDNS(sh, srv, name, qtype);
  if (r.status === "TIMEOUT") return sh.out(";; connection timed out; no servers could be reached");
  if (server) { sh.out("Using domain server:"); sh.out(`Name: ${server}`); sh.out(`Address: ${srv}#53`); sh.out(""); }
  const code = { NXDOMAIN: 3, REFUSED: 5 }[r.status];
  if (code) return sh.out(`Host ${name} not found: ${code}(${r.status})`);
  if (!r.answers.length) return sh.out(`${name} has no ${qtype} record`);
  for (const a of r.answers) {
    if (a.type === "A") sh.out(`${name} has address ${a.data}`);
    else if (a.type === "TXT") sh.out(`${name} descriptive text "${a.data}"`);
    else if (a.type === "PTR") sh.out(`${a.name.replace(/\.$/, "")} domain name pointer ${a.data}`);
  }
}

// ---------------------------------------------------------------- nc (+ the relay)
const BANNERS = {
  "10.20.41.33:23": ["doorctl maintenance · porte 2041 : OUVERTE · visiteurs : 1"],
  "10.20.41.12:554": ["RTSP/1.0 200 OK", "flux : salle-des-annees · aucun mouvement depuis 18262 jours"],
  "10.20.41.1:80": ["HTTP/1.1 400 Bad Request", "Server: CURATOR portal 2041", "(il parle http : essaie curl)"],
  "10.20.41.1:443": ["(octets de négociation TLS)"],
  "10.20.41.1:53": ["(réponse dns binaire : ce port parle dns, essaie dig)"],
  [`${NEST}:53`]: ["(réponse dns binaire : ce port parle dns, essaie dig)"],
};
async function relay(sh) {
  const line = (t) => sh.out(`${OWL}${t}${C.reset}`);
  line("RELAIS MINERVA · le nid de y.morel · en ligne depuis 18262 jours");
  line("je garde : lien de la capsule, fragment 2/3");
  line("le Conservateur demande des mots de passe. moi, je demande une raison.");
  for (let tries = 0; tries < 3; tries++) {
    line("vers quelle année retournons-nous ?");
    const a = await sh.ask(`${OWL}> ${C.reset}`);
    if (a === null) return sh.out(`${C.dim}(connexion fermée)${C.reset}`);
    const y = a.trim();
    if (y === "2026") {
      state.relayDone = true;
      sfx.chime();
      sh.out(`${C.green}seq=2/3 ${FRAG[1]}${C.reset}`);
      line("le chemin du retour est complet. va.");
      return sh.out(`${C.dim}(connexion fermée)${C.reset}`);
    }
    sfx.buzz();
    line(y === "2041" ? "c'est l'année où tout s'est arrêté." : y === "2091" ? "c'est là où tu es, pas là où tu vas." : "non.");
  }
  sh.out(`${C.dim}connexion fermée par l'hôte distant${C.reset}`);
}
async function nc(args, sh) {
  const verbose = args.some((a) => a.startsWith("-") && a.includes("v"));
  const [target, port] = args.filter((a) => !a.startsWith("-"));
  if (!target || !port) return sh.err("usage: nc [-v] <host> <port>");
  if (!/^\d+$/.test(port) || +port > 65535) return sh.err(`nc: port number invalid: ${port}`);
  if (noNet(sh, "nc")) return;
  const ip = resolve(target);
  if (!ip) return sh.err(`nc: getaddrinfo for host "${target}" port ${port}: Name or service not known`);
  const fail = (why) => sh.err(`nc: connect to ${target} port ${port} (tcp) failed: ${why}`);
  const h = HOSTS[ip];
  if (!inLan(ip)) { await wait(sh, 1200); return fail("Network is unreachable"); }
  if (!h) { await wait(sh, 1500); return fail("No route to host"); }
  if (!hasPort(ip, port)) {
    if (h.filtered) { if (await wait(sh, 1800)) fail("Connection timed out"); return; }
    return fail("Connection refused");
  }
  await sleep(250);
  if (verbose) sh.out(`Connection to ${target} ${port} port [tcp/*] succeeded!`);
  if (ip === NEST && +port === RELAY_PORT) return relay(sh);
  (BANNERS[`${ip}:${port}`] || ["(no banner)"]).forEach((l) => sh.out(l));
  sh.out(`${C.dim}(connexion fermée)${C.reset}`);
}

// ---------------------------------------------------------------- curl / traceroute
async function curl(args, sh) {
  const head = args.some((a) => /^-[a-z]*I/.test(a)), inc = args.some((a) => /^-[a-z]*i/.test(a));
  let url = args.find((a) => !a.startsWith("-"));
  if (!url) return sh.err("usage: curl [-I] <url>");
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) url = "http://" + url;
  let u;
  try { u = new URL(url); } catch { return sh.err("curl: (3) URL rejected: Bad hostname"); }
  if (noNet(sh, "curl")) return;
  await sleep(350);
  const page = (headers, body) => {
    if (head || inc) headers.forEach((l) => sh.out(l));
    if (head) return;
    if (inc) sh.out("");
    body.forEach((l) => sh.out(l));
  };
  if (await isCapsule(url)) {
    page(["HTTP/1.1 200 OK", "X-Capsule-Year: 2026", "Content-Type: text/html"],
      ["<title>Time Capsule · 2026</title>", `${C.dim}curl : (deck) une balise de capsule répond. ouvre-la avec chrono.${C.reset}`]);
    return;
  }
  const ip = resolve(u.hostname);
  if (ip === NET.gw) {
    page(["HTTP/1.1 200 OK", "Server: CURATOR portal 2041", "Content-Type: text/plain"], [
      `${C.cyan}MUSÉE DE LA CIVILISATION · PORTAIL DU CONSERVATEUR${C.reset}`,
      "INDICE DE PROGRÈS ..... 88.8x",
      "VISITEURS ............. 1",
      "merci de votre visite.",
      `${C.cyan}il n'y a pas de retour en arrière. seulement en avant.${C.reset}`,
    ]);
    return;
  }
  if (ip && inLan(ip)) {
    const port = +(u.port || (u.protocol === "https:" ? 443 : 80));
    if (HOSTS[ip]?.filtered) { await wait(sh, 1600); return sh.err(`curl: (28) Failed to connect to ${u.hostname} port ${port}: Timed out`); }
    return sh.err(`curl: (7) Failed to connect to ${u.hostname} port ${port}: Connection refused`);
  }
  if (!ip && /\.lan$/i.test(u.hostname)) return sh.err(`curl: (6) Could not resolve host: ${u.hostname}`);
  await wait(sh, 900);
  sh.err(`curl: (7) Failed to connect to ${u.hostname}: aucune route vers le monde extérieur (2091)`);
}

async function traceroute(args, sh) {
  const target = args.find((a) => !a.startsWith("-"));
  if (!target) return sh.err("usage: traceroute <host>");
  if (noNet(sh, "traceroute")) return;
  const ip = resolve(target);
  if (!ip) return sh.err(`traceroute: ${target}: Name or service not known`);
  sh.out(`traceroute to ${target} (${ip}), 30 hops max, 60 byte packets`);
  const hop = async (n, text) => { if (await wait(sh, 450)) sh.out(` ${n}  ${text}`); };
  if (inLan(ip)) {
    if (HOSTS[ip]?.ping) await hop(1, `${HOSTS[ip].name || ip} (${ip})  ${latency(ip).toFixed(3)} ms`);
    else { await hop(1, "* * *"); await hop(2, "* * *"); sh.out(`${C.dim}(pas de réponse : la machine ignore les sondes)${C.reset}`); }
    return;
  }
  await hop(1, `curator-core (${NET.gw})  0.412 ms`);
  await hop(2, "* * *"); await hop(3, "* * *");
  sh.out(`${C.dim}(rien ne répond au-delà de curator-core : le monde extérieur a disparu)${C.reset}`);
}

// ---------------------------------------------------------------- chrono: the win
async function chrono(args, sh) {
  const link = args.find((a) => !a.startsWith("-"));
  if (!link) {
    sh.out("chrono · client de capsule · y.morel 2041");
    sh.out("usage : chrono <lien-de-la-capsule>");
    return;
  }
  if (state.solved) return sh.out("chrono : la capsule est déjà ouverte.");
  if (noNet(sh, "chrono")) return;
  let host = link;
  try { host = new URL(link).hostname || link; } catch { /* keep as typed */ }
  sh.term.write(`${C.dim}chrono : appel de ${host} `);
  for (let i = 0; i < 6; i++) { sh.term.write("."); await sleep(120); }
  sh.term.write(` ${C.reset}`);
  if (await isCapsule(link)) {
    sh.out(`${C.ok}CONNECTÉ${C.reset}`);
    let url = link.trim();
    try { url = new URL(url).href; } catch { /* hash already matched */ }
    state.url = url;
    await playEnding(sh, url, ui);
    markSolved();
    return;
  }
  state.failedAttempts++;
  if (isDecoy(link)) {
    state.decoyTries++;
    sh.out(`${C.err}REFUSÉ${C.reset}`);
    sfx.buzz();
    return sh.curator(state.decoyTries >= 3 ? "Toujours en avant, visiteur. Toujours en avant." : "Il n'y a pas de retour en arrière, visiteur. Seulement en avant.");
  }
  sh.out(`${C.err}PAS DE RÉPONSE${C.reset}`);
  sfx.buzz();
  const pieces = FRAG.filter((f) => link.includes(f)).length;
  if (pieces === 2) sh.err("chrono : lien de capsule incomplet (2 morceaux sur 3)");
  else sh.err(`chrono : aucune capsule ne répond à ${link}`);
}

// ---------------------------------------------------------------- shell
const commands = {
  ip: ipCmd, ifconfig, route, arp, ping, nmap, dig, nslookup, host, nc, netcat: nc, ncat: nc, curl, wget: curl,
  traceroute, tracepath: traceroute, chrono, "./chrono": chrono, "2041/chrono": chrono, "~/2041/chrono": chrono,
  "/home/nour/2041/chrono": chrono,
  whoami: (_, { out }) => out("nour"),
  owl: (_, sh) => owlReplay(sh),
  curator: (_, { curator }) => {
    curator(CURATOR_LINES[Math.min(state.curatorHints++, CURATOR_LINES.length - 1)]);
    state.hintsUsed++;
  },
};

// rows `help` shows in this chapter (replace the crypto tools of Challenge 02 when the deck is adopted)
const HELP_ROWS = [
  ["ip a | ip route | ifconfig", "ton adresse et ton réseau"],
  ["ping [-c n] <hôte>", "est-ce qu'il répond ? (pas tout le monde)"],
  ["arp -a", "les voisins qui t'ont parlé"],
  ["nmap [-sn] [-Pn] <cible>", "trouver machines / ports ouverts (10.20.41.0/24)"],
  ["dig [@serveur] <nom> [type]", "interroger un serveur DNS (aussi nslookup, host)"],
  ["nc <hôte> <port>", "se connecter à un port et lire ce qu'il dit"],
  ["curl <url>", "récupérer une page web"],
  ["chrono <lien>", "le client de capsule de Y.M. : le chemin du retour"],
  ["owl", "réécouter la dernière transmission de la Chouette"],
  ["curator", "demander au Conservateur (il n'a peut-être pas envie d'aider)"],
];

// The terminal this chapter runs in: its own (story3.html on its own), or the Scene 02 deck, adopted in place when
// Challenge 02 is solved (story2.html → adoptShell), so both scenes share one terminal with no transition.
let shell = null;
const ownShell = () => (shell ??= createShell({
  files: FILES, user: "nour", host: "deck", home: "/home/nour", start: "/home/nour", boot: BOOT, commands,
  promptColor: C.green, help: HELP_ROWS,
}));

// what scene3.js may change in the world
const ui = {
  talk(on) { document.getElementById("stage")?.classList.toggle("talking", on); },
  linkUp() { state.link = true; document.dispatchEvent(new CustomEvent("net:up")); },
  addArp(ip) { if (!state.arp.includes(ip)) state.arp.push(ip); },
};

function markSolved() {
  if (state.solved) return;
  state.solved = true;
  help?.disable();
  const detail = { id: 3, failedAttempts: state.failedAttempts, hintsUsed: state.hintsUsed, ms: Date.now() - state.startedAt,
    skipped: state.skipped, solutionViewed: state.solutionViewed, url: state.url };
  document.dispatchEvent(new CustomEvent("challenge:solved", { detail }));
  document.dispatchEvent(new CustomEvent("game:complete", { detail }));
  if (window.parent !== window) {
    window.parent.postMessage({ type: "cyber-escape:solved", id: 3 }, "*");
    window.parent.postMessage({ type: "cyber-escape:complete" }, "*");
  }
}

// ---- help panel (HINT / Skip / View solution) under the terminal ----
let help = null;
function skipChallenge() {
  if (state.solved || state.skipped) return;
  state.skipped = true;
  shell.interrupt(async (sh) => {
    sh.out(`${C.warn}>> DÉFI PASSÉ${C.reset}`);
    state.url = FRAG.join("");
    sh.out(`${C.dim}chrono : lien de la capsule restauré (forçage manuel)${C.reset}`);
    await playEnding(sh, state.url, ui);
    markSolved();
  });
}
function mountHelp(wrap) {
  if (help) return;
  help = mountHelpPanel({
    wrap,
    hints: HELP_HINTS,
    solution: decodeSolution(SOLUTIONS[3]),
    onHint: () => { state.hintsUsed++; },
    onSkip: skipChallenge,
    onSolution: () => { state.solutionViewed = true; },
  });
  if (state.solved) help.disable();
}

let started = false;
/** story3.html: the xterm of this chapter's own terminal. */
export const getTerm = () => ownShell().term;
export function mountTerminal(el) {
  const t = ownShell().mount(el);
  mountHelp(el.closest("#term-wrap"));
  window.term = t;
  return t;
}
/** story2.html: continue in the Scene 02 deck. Adds the extracted archive and the network files, the network
 *  commands (and the `help` rows), and Challenge 03's help bar under the same terminal window. */
export function adoptShell(existing, wrap) {
  shell = existing;
  const sh = existing.sh;
  sh.fs.add(EXTRA);
  Object.assign(sh.commands, commands);
  sh.helpList.splice(0, sh.helpList.length, ...HELP_ROWS);
  state.startedAt = Date.now();
  mountHelp(wrap);
}
/** Play Scene 03 beats A–E in the terminal, then hand it to the player. skip: straight to the challenge. */
export function startScene({ skip = false } = {}) {
  if (started) return;
  started = true;
  shell.interrupt((sh) => (skip ? skipIntro(sh, ui) : playIntro(sh, ui)));
}
export const fitTerminal = () => shell?.fit();
export function getState() { return { ...state, cwd: shell?.sh.state.cwd }; }
