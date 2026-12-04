// Nour's salvaged deck (laptop) for Scene 02 / Challenge 02, with the ARCHIVE KEY drive mounted at /media/2041.
// Data only (format: see vfs.js). Challenge 02 (challenge/challenge2.md): the cipher notes in tools/README teach the
// known-plaintext attack, tools/tabula.txt is the Vigenère table for doing it by hand. ~/owl.msg is added by owl.js.

// Tabula recta, generated: row = key letter, column = plain letter, cell = cipher letter. 55 columns wide.
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const TABULA = ['    ' + [...A].join(' '),
  ...[...A].map((r, i) => `  ${r} ` + [...A.slice(i) + A.slice(0, i)].join(' ')),
  '',
  'mode d\'emploi : ligne = lettre de la clé,',
  '                colonne = lettre claire,',
  '                case = lettre chiffrée.',
  'trouver une lettre de la clé : va dans la colonne de la',
  'lettre claire, descends jusqu\'à la lettre chiffrée ;',
  'la ligne donne la lettre de la clé.',
  ''].join('\n');

const NOUR = { owner: 'nour', perms: '-rw-r--r--', mtime: '2091-11-30 17:20' };
const KEY_DRIVE = { owner: 'root', perms: '-r--r--r--', mtime: '2041-06-02 23:41' };

export default {
  __dirs: {
    '/home/nour': { owner: 'nour', perms: 'drwxr-xr-x', mtime: '2091-11-30 17:20' },
    '/media/2041': { owner: 'root', perms: 'dr-xr-xr-x', mtime: '2041-06-02 23:41' },
  },

  '/home/nour/notes.txt': { meta: NOUR, text:
`journal de fouille, jour 212
- Musée de la Civilisation. Salle des Années. Tableaux toujours aux murs (personne ne mange de tableaux).
- Le Conservateur tourne encore. Il parle trop.
- Porte 2041 : craquée. Le chef de la sécurité avait pris le nom de son chat. Les gens ne changent jamais.
- Dedans : une table, une clé USB. L'étiquette dit « Pour la génération future ».
- Branchée. À FAIRE : comprendre ce qu'il y a dessus.
` },

  '/home/nour/tools/README': { meta: NOUR, text:
`boîte à outils de récup
  7z        archives (7z l / 7z t / 7z x)
  exif      métadonnées d'image
  base64    base64 -d <fichier|texte> pour décoder, sans -d pour encoder
  rot       rot <n> <fichier|texte> : décalage de César, n = 1..25
  vigenere  vigenere -k <clé> <fichier|texte> : chiffre à clé (déchiffre ; -e chiffre)
  find, grep, file   les classiques

vieilles notes de crypto (d'un fouilleur qui s'y connaissait) :
  - un texte qui finit par = ou == est souvent du base64. décode-le d'abord.
  - lettres brouillées mais ponctuation, espaces et chiffres intacts = chiffre par lettre.
  - un décalage de César garde les lettres doubles doubles. un chiffre à clé, en général non.
  - perdu la clé ? pas besoin de toute la clé. devine un mot que tu SAIS être dans le message
    (un nom, une salutation) et soustrais-le du chiffré, lettre par lettre :
    chiffré - clair = clé.  la clé se répète. trouve où.
  - tabula.txt contient la table si tu préfères le faire à la main.
` },

  '/home/nour/tools/tabula.txt': { meta: NOUR, text: TABULA },

  '/media/2041/README.txt': { meta: KEY_DRIVE, text:
`Si tu lis ceci, c'est que le Conservateur t'a laissé entrer. Il n'aurait pas dû.
— Y.M.
` },

  '/media/2041/LAST_BACKUP.7z': {
    meta: KEY_DRIVE, binary: true, archive: true, size: 48213904, magic: "7z¼¯'..",
    mime: '7-zip archive data, version 0.4 (encrypted headers)',
  },
};
