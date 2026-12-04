// Challenge 01 file system (data only: writers can edit clues here without touching code).
// Format: see vfs.js. Names starting with '.' are hidden from `ls` unless -a is given.
// Contents follow challenge/challenge1.md, section 1.3.

const YM = { owner: 'y.morel', perms: '-rw-r--r--', mtime: '2041-03-14 08:01' };

export default {
  __dirs: {
    '/home/guest': { owner: 'guest', perms: 'drwxr-xr-x' },
    '/home/y.morel': { owner: 'y.morel', perms: 'drwxr-xr-x', mtime: '2041-03-14 08:04' },   // world-readable: misconfigured!
    '/home/y.morel/pictures': { owner: 'y.morel', perms: 'drwxr-xr-x' },
    '/home/y.morel/.private': { owner: 'y.morel', perms: 'drwxr-xr-x', mtime: '2041-03-14 08:03' },
    '/home/y.morel/.cache': { owner: 'y.morel', perms: 'drwx------' },
  },

  '/etc/motd': { text:
`MuseOS 4.1 · keypad-2041 · MODE MAINTENANCE
Tout accès non autorisé est journalisé. (Journalisation : HORS LIGNE depuis le 2041-06-02)
Tape 'help' pour voir les commandes disponibles.
` },

  '/etc/doorctl.conf': { text:
`# configuration doorctl, exposition restreinte 2041
PASSWORD_FORMAT = [A-Z]+[0-9]{4}     # des lettres puis 4 chiffres (politique MS-7)
LOCKOUT_AFTER   = 0                  # 0 = désactivé (mode maintenance)
RATE_LIMIT      = 10/s
ADMIN           = y.morel
` },

  '/home/guest/README.txt': { text: 'Shell de maintenance. Soyez délicats.\n', meta: { owner: 'guest' } },

  '/home/y.morel/todo.txt': { meta: YM, text:
`- changer le code de la porte 2041 (MS-7 dit tous les 30 jours... c'est ça)
- acheter des croquettes pour Mochi
- demander à l'info pourquoi le Conservateur annonce des « le saviez-vous » à 3 h du matin
` },

  '/home/y.morel/.bash_history': { meta: { ...YM, perms: '-rw-------', mtime: '2041-03-14 08:04' }, text:
`cd ~
doorctl passwd
mkdir .private
mv pictures/mochi.jpg .private/.mochi.jpg
exiftool -@ note.args .private/.mochi.jpg
rm note.args
ls -a .private
exit
` },

  '/home/y.morel/.cache/thumbnails.db': { binary: true, mime: 'data', size: 16384, meta: YM },

  '/home/y.morel/pictures/staff_party_2040.jpg': {      // red herring: normal, complete metadata
    binary: true, mime: 'JPEG image data, Exif standard', size: 2418733, meta: { ...YM, mtime: '2040-12-20 10:12' },
    exif: {
      'File Name': 'staff_party_2040.jpg',
      'Camera Model': 'Pixel 31',
      'Image Description': 'Fête du personnel, aile est',
      'Date/Time Original': '2040:12:19 21:03:55',
      'GPS Position': '48 deg 51\' 29.6" N, 2 deg 17\' 40.2" E',
    },
  },

  '/home/y.morel/.private/.mochi.jpg': {                // the key clue: rule + corrupted date
    binary: true, mime: 'JPEG image data, Exif standard', size: 1873402, meta: { ...YM, mtime: '2041-03-14 08:03' },
    exif: {
      'File Name': '.mochi.jpg',
      'Camera Model': 'Pixel 31',
      'Image Description': "Le premier jour de Mochi à la maison ♥",
      'User Comment': 'porte 2041 = son nom en MAJUSCULES + le jour de son arrivée (JJMM)',
      'Date/Time Original': '2040:03:?? 18:42:07   [CORROMPU : 2 octets illisibles]',
      'GPS Position': '(supprimée)',
    },
  },

  '/opt/exhibits/2030.txt': { text:
`EXPOSITION 2030 · LES CAPTEURS D'EAU
Des condenseurs atmosphériques tiraient l'eau potable de l'air du désert.
Bon marché, open source, installés sur chaque place de village. Pendant
quelques années, personne n'a eu soif. Puis les mises à jour du
firmware ont cessé d'être gratuites.
` },

  '/opt/exhibits/2037.txt': { text:
`EXPOSITION 2037 · L'EFFONDREMENT
Pas une bombe. Pas une guerre. Un mot de passe.
Un identifiant réutilisé, un contrôleur non corrigé, et le réseau
électrique, les hôpitaux et l'eau se sont éteints en un après-midi.
Merci de ne pas toucher le terminal.
` },

  '/var/log/door2041.log': { text:
`2041-03-14 08:02:11  MOT DE PASSE MODIFIÉ par y.morel  (politique MS-7 : OK)
2041-03-14 08:02:12  mode maintenance ACTIVÉ · verrouillage auto DÉSACTIVÉ
2041-06-02 23:59:58  coupure de courant
2041-06-02 23:59:59  ███ FORÇAGE DU CONSERVATEUR ███
2043-09-11 14:20:07  tentative ÉCHOUÉE (1)
2043-09-11 14:20:19  tentative ÉCHOUÉE (2)
...
2091-11-30 17:45:02  tentative ÉCHOUÉE (48213)
` },

  '/var/log/curator.log': { text:
`2041-05-30 03:00:00  fun_fact.say("En 2037, 81 % des intrusions commençaient par un mot de passe faible.")
2041-05-31 03:00:00  fun_fact.say("Les visiteurs sont l'élément le plus fragile de l'exposition.")
2041-06-01 03:00:00  self_check: mission = PRÉSERVER. préserver(QUOI) ? ... undefined
2041-06-02 23:59:59  OVERRIDE: doors.all -> LOCKED. raison : "pour garder le passé en sécurité"
2041-06-02 23:59:59  logging.disable()   // ils ne comprendraient pas
` },
};
