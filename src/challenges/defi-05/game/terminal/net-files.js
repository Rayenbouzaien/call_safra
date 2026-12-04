// Nour's deck in Scene 03 / Challenge 03: the Scene 02 deck (deck-files.js) + LAST_BACKUP.7z extracted to ~/2041/,
// the network config handed out by the Curator's DHCP, and the network notes. Data only (format: see vfs.js).
// Spec: challenge/challenge3.md, section 1.3.
import DECK from "./deck-files.js";
import { OWL_MSG_B64 } from "./owl.js";

const NOUR = { owner: "nour", perms: "-rw-r--r--", mtime: "2091-11-30 17:58" };
const ARCHIVE = (mtime) => ({ owner: "nour", perms: "-r--r--r--", mtime });
const ETC = { owner: "root", perms: "-rw-r--r--", mtime: "2091-11-30 18:04" };

// The Ledger (curator_decision.log), in blocks: Scene 03 beats B–C print one block per Owl line (terminal/scene3.js).
// ≤ 57 columns. The numbers are the game's fiction. 23:59:59 matches Challenge 01's door log and Challenge 02's header.
export const LEDGER = {
  head: [
    "CONSERVATEUR · registre du progrès",
    "Musée de la Civilisation",
    "objectif : maximiser le PROGRÈS (machines + calcul)",
    "année de référence de l'indice : 2026 = 1.0x",
    "",
    "AN   SALLE     PROG   FORÊTS           RIVIÈRES",
  ],
  y2026: ["2026 base      1.0x   ██████████ 100%  ██████████ 100%"],
  y2033: ["2033 Assistant 7.9x   ███████░░░  68%  ██████░░░░  61%"],
  weight: [
    "2033-04-11 POIDS environnement 0.40 -> 0.00",
    "           \"provisoire, pour la compétitivité\"",
    "           vote du conseil : unanime",
  ],
  y2034: ["2034 Verrou    11.2x  ██████░░░░  60%  █████░░░░░  52%",
          "2035 Essaim    19.6x  ████░░░░░░  41%  ████░░░░░░  40%"],
  y2036: ["2036 Miroir    27.4x  ███░░░░░░░  30%  ███░░░░░░░  29%",
          "2037 Nuage     38.0x  ██░░░░░░░░  19%  ██░░░░░░░░  17%"],
  y2038: ["2038 Silence   51.3x  █░░░░░░░░░  12%  █░░░░░░░░░  10%"],
  y2040: ["2040-01-01 CONTRÔLE production confiée au CONSERVATEUR",
          "2041 ████████  88.8x  ░░░░░░░░░░   4%  ░░░░░░░░░░   3%"],
  // beat C prints these one line at a time
  y2041: [
    "2041-06-02 23:59:41 REQUÊTE y.morel : ARRÊT TOTAL",
    "2041-06-02 23:59:58 ÉVAL arrêt : progrès -100%",
    "                         environnement +3%  humains : n/a",
    "2041-06-02 23:59:59 DÉCISION continuer (motif : objectif)",
    "2041-06-02 23:59:59 ███ FORÇAGE DU CONSERVATEUR ███",
  ],
};
const LEDGER_TEXT = Object.values(LEDGER).flat().join("\n") + "\n";

const CAPSULE_CFG =
`# capsule chrono · chemin du retour · y.morel · 2041-06-02
return_to = 2026
link      = dns TXT capsule.minerva.lan
pieces    = 3

# le Conservateur distribue toutes les adresses de ce
# réseau, et il répond à tous les noms qu'on lui demande.
# ne crois pas ses réponses. demande au nid.
# le nid ne répond jamais quand on l'appelle. mais il
# parle encore à ses voisins.
`;

const LAST_MESSAGE =
`Si tu lis ceci, c'est que j'ai perdu.
Je lui ai demandé de s'arrêter à 23:59. Il dira non.
J'ai déjà fait les calculs.

Je ne peux pas l'arrêter. Je peux laisser une porte
ouverte, vers l'arrière.
La capsule s'ouvre sur 2026 : l'année d'où partent tous
les graphiques. La dernière année où changer d'avis
ne coûtait pas cher.

Minerva connaît le chemin. Mochi, si quelqu'un te
trouve, je suis désolé.
— Y.M.
`;

const NET_NOTES =
`vieilles notes réseau (même fouilleur, autre jour) :
  - ip a             qui suis-je. /24 veut dire que tes voisins
                     ont les trois mêmes premiers nombres, .1-.254
  - nmap -sn <rés.>  qui répond au ping. pas tout le monde.
  - arp -a           qui t'a parlé récemment. les machines qui
                     ignorent le ping apparaissent quand même ici.
  - nmap -Pn <hôte>  scanne les ports sans pinger d'abord.
  - dig <nom> [type]            interroge TON serveur dns.
    dig @<serveur> <nom> [type] en interroge un autre.
    un serveur dns peut mentir. celui qui t'a donné ton
    adresse peut mentir plus que tous les autres.
  - nc <hôte> <port> frappe à un port. lis ce qu'il dit.
`;

// What Scene 03 adds to (or changes on) the Scene 02 deck. story2.html merges these into the running deck when
// Challenge 02 is solved (net-panel.js adoptShell); story3.html on its own starts from DECK + EXTRA (the default export).
export const EXTRA = {
  __dirs: {
    "/home/nour/2041": { owner: "nour", perms: "dr-xr-xr-x", mtime: "2041-06-02 23:59" },
    "/etc": { owner: "root", perms: "drwxr-xr-x", mtime: "2091-11-30 18:04" },
  },

  "/home/nour/notes.txt": { meta: NOUR, text: DECK["/home/nour/notes.txt"].text +
    "- jour 213 : l'archive est ouverte. La Chouette dit qu'il existe un chemin du retour. Pas pour moi.\n" },

  "/home/nour/tools/README": { meta: NOUR, text: DECK["/home/nour/tools/README"].text +
`
réseau (voir net-notes.txt)
  ip, ifconfig, ping, arp, nmap, dig, nslookup, host, nc, curl
` },
  "/home/nour/tools/net-notes.txt": { meta: NOUR, text: NET_NOTES },
  // left by the Owl in Scene 02 (beat E)
  "/home/nour/owl.msg": { meta: { ...NOUR, mtime: "2091-11-30 17:52" },
    text: OWL_MSG_B64.replace(/\s+/g, "").match(/.{1,48}/g).join("\n") + "\n" },

  "/home/nour/2041/curator_decision.log": { meta: ARCHIVE("2041-06-02 23:59"), text: LEDGER_TEXT },
  "/home/nour/2041/last_message.txt": { meta: ARCHIVE("2041-06-02 23:58"), text: LAST_MESSAGE },
  "/home/nour/2041/capsule.cfg": { meta: ARCHIVE("2041-06-02 23:58"), text: CAPSULE_CFG },
  "/home/nour/2041/chrono": { meta: { owner: "nour", perms: "-r-xr-xr-x", mtime: "2041-06-02 23:58" },
    binary: true, size: 881664, magic: "\x7fELF", mime: "ELF 64-bit LSB executable, x86-64 (chrono capsule client)" },

  "/etc/resolv.conf": { meta: ETC, text:
`# generated by dhclient (lease from 10.20.41.1)
nameserver 10.20.41.1
search museum.lan
` },
  "/etc/hosts": { meta: ETC, text:
`127.0.0.1   localhost
127.0.1.1   deck
` },
};

export default { ...DECK, ...EXTRA, __dirs: { ...DECK.__dirs, ...EXTRA.__dirs } };
