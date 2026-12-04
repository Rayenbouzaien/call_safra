// Everything Minerve can show: books, 2006 web pages, the locked manuscript, the rules.
// Real facts only, except the texts marked « inventé » (rumours written for the demo).

export const BOOKS = [
  {
    id: "ciel", shelf: "left", row: 1, at: 3, color: "#2f4a3a", title: "Almanach du ciel · 2006",
    page: "24 août 2006, Prague. L'Union astronomique internationale adopte une définition de la planète. Pluton, qui partage son orbite avec d'autres corps, devient une « planète naine ». Le Système solaire compte désormais huit planètes.",
    verite: true,
    owl: "Pas une ligne de mes vieux livres n'a changé… et pourtant ils sont devenus faux. Le savoir bouge : vérifier, c'est aussi regarder la date.",
  },
  {
    id: "web", shelf: "left", row: 2, at: 5, color: "#6b3a2a", title: "Chroniques du Web · 2006",
    page: "Juillet 2006 : un service de messages courts, Twitter, ouvre au public. Octobre 2006 : Google annonce le rachat de YouTube pour 1,65 milliard de dollars en actions. Sur le Web, chacun devient éditeur.",
    verite: true,
    owl: "Chacun devient éditeur… Formidable pour partager le savoir. Redoutable pour partager les erreurs.",
  },
  {
    id: "mondial", shelf: "right", row: 0, at: 4, color: "#3b4f6b", title: "Mondial 2006",
    page: "9 juillet 2006, Berlin. Après un match nul 1-1, l'Italie bat la France aux tirs au but (5-3) et remporte sa quatrième Coupe du monde.",
    verite: true,
    owl: "Des millions de témoins, des images, des archives : un fait facile à vérifier. Les intox préfèrent les sujets où personne n'a rien vu.",
  },
  {
    id: "idees", shelf: "right", row: 1, at: 2, color: "#7a5a24", title: "Le Grand Livre des idées reçues",
    page: "Il est bien connu que nous n'utilisons que 10 % de notre cerveau. Imaginez tout ce que nous pourrions faire avec le reste !",
    verite: false,
    owl: "Celui-là, je l'ai lu cent fois, dans cent livres différents. Répéter une phrase ne la rend pas vraie : l'imagerie montre de l'activité dans tout le cerveau.",
    source: { label: "Santé.fr", url: "https://www.sante.fr/node/6927139" },
  },
  {
    id: "atlas", shelf: "left", row: 3, at: 9, color: "#4a3b5e", title: "Atlas des merveilles",
    page: "La Grande Muraille de Chine est la seule construction humaine visible à l'œil nu depuis la Lune.",
    verite: false,
    owl: "Une belle image, que les astronautes eux-mêmes ont démentie : selon la NASA, on ne la distingue pas à l'œil nu depuis la Lune.",
    source: { label: "NASA", url: "https://www.nasa.gov/wp-content/uploads/static/history/PDFs/great_wall_less_great_from_space.pdf" },
  },
  {
    id: "orages", shelf: "right", row: 2, at: 9, color: "#24453f", title: "Traité des orages", key: true,
    page: "Proverbe : la foudre ne frappe jamais deux fois au même endroit.",
    verite: false,
    owl: "Faux ! Un gratte-ciel de New York la reçoit en moyenne 23 fois par an. Oh… qu'est-ce qui vient de tomber de ce livre ?",
    source: { label: "National Weather Service", url: "https://www.weather.gov/safety/lightning-myths" },
  },
];

// The 2006 computer: a search engine with three pages about the same news.
export const WEB = {
  query: "pluton planète",
  pages: [
    {
      id: "encyclo", host: "encyclopedie-libre.example", title: "Pluton (planète naine)",
      kind: "Encyclopédie en ligne",
      text: "Pluton est une planète naine du Système solaire. Selon l'Union astronomique internationale, réunie à Prague le 24 août 2006, une planète doit avoir fait le ménage autour de son orbite, ce que Pluton n'a pas fait. Elle a donc été reclassée parmi les planètes naines.",
      owl: "Une source nommée, une date, un lieu. On peut remonter le fil.",
    },
    {
      id: "blog", host: "le-blog-de-jojo.example", title: "EXCLUSIF : la NASA a fait disparaître Pluton !!!",
      kind: "Blog personnel (texte inventé pour la démonstration)",
      text: "C'EST UN SCANDALE !!! La NASA a fait exploser Pluton en 2006 et ils nous cachent tout depuis ! Des experts le disent mais les médias vous le cachent. Partagez avant que ce soit censuré !",
      owl: "Des majuscules, de l'urgence, des « experts » sans nom… Ce texte veut que tu partages avant de réfléchir.",
    },
    {
      id: "forum", host: "forum-astro-passion.example", title: "Pluton, c'est fini ?",
      kind: "Forum (texte inventé pour la démonstration)",
      text: "Un ami prof m'a dit que Pluton a été retirée des planètes parce qu'elle est trop loin du Soleil, c'est sûr à 100 %. Tout le monde le sait, il suffit de réfléchir.",
      owl: "« Un ami prof m'a dit »… Une source qu'on ne peut pas vérifier, et une raison qui n'est pas la bonne.",
    },
  ],
};

// The locked drawer: a manuscript to judge with probabilities (Brier score).
export const MANUSCRIT = [
  { text: "En août 2006, l'Union astronomique internationale a reclassé Pluton parmi les planètes naines.", verite: true },
  { text: "En 2006, Google a annoncé le rachat de YouTube pour 1,65 milliard de dollars.", verite: true },
  { text: "La Grande Muraille de Chine se voit à l'œil nu depuis la Lune.", verite: false, source: "NASA" },
  { text: "La foudre ne frappe jamais deux fois au même endroit.", verite: false, source: "National Weather Service" },
  { text: "On n'utilise que 10 % de son cerveau.", verite: false, source: "Santé.fr" },
];

export const RANKS = [
  [0.1, "Grand bibliothécaire"],
  [0.18, "Lecteur aguerri"],
  [0.25, "Lecteur prudent"],
  [Infinity, "Apprenti lecteur"],
];

export const PROBES = [
  ["Fausse info écrite comme une dépêche", "Fausse", 4],
  ["Vrai fait écrit comme un billet en colère", "Vrai", 98],
  ["Vrai fait écrit comme une dépêche", "Vrai", 49],
  ["Fausse info écrite comme un billet en colère", "Fausse", 95],
];

export const REGISTRES = [
  ["C1", "Le registre des vérifications", "Quelqu'un a-t-il déjà vérifié ?", 0.428],
  ["C2", "Le registre des sources", "Qui l'affirme, quand, où ?", 0.178],
  ["C3", "Le traité de logique", "Ce raisonnement tient-il ? Le texte se contredit-il ?", 0.164],
  ["C4", "Le livre de comptes", "Ces chiffres sont-ils plausibles ?", 0.084],
  ["C5", "Le manuel de rhétorique", "Ce texte cherche-t-il à me presser ?", 0.089],
  ["C6", "Le Perroquet automate", "Une IA : il juge comment ça sonne.", 0.056],
];

export const REGLEMENT = `
  <p>Une bibliothèque juste publie ses règles. Voici les miennes, avec mes formules et mes limites.</p>
  <h3>Article 1. Les registres</h3>
  <p>Six registres examinent le texte. Chacun fait <em>n</em> contrôles ; <em>k</em> sont favorables : les vérifications publiées, les sources, la logique, les chiffres, le ton, et le Perroquet automate (une IA).</p>
  <h3>Article 2. La crédibilité d'un registre</h3>
  <p>Avec peu de contrôles, l'incertitude reste grande. La loi Beta la mesure (règle de succession de Laplace) :</p>
  <div class="formula">s<sub>i</sub> ~ Beta(k<sub>i</sub> + 1, n<sub>i</sub> − k<sub>i</sub> + 1) &nbsp;·&nbsp; E[s<sub>i</sub>] = (k<sub>i</sub> + 1) / (n<sub>i</sub> + 2)</div>
  <h3>Article 3. Le poids des registres (décision multicritère)</h3>
  <p>Les registres ont été comparés deux à deux sur l'échelle de Saaty (1 à 9). La méthode AHP en tire les poids : le vecteur propre principal de la matrice de comparaison.</p>
  <div class="formula">A·w = λ<sub>max</sub>·w &nbsp;·&nbsp; CR = ((λ<sub>max</sub> − n)/(n − 1)) / 1,24 = 0,014 &lt; 0,10</div>
  <p>Poids : vérifications 42,8 %, sources 17,8 %, logique 16,4 %, rhétorique 8,9 %, chiffres 8,4 %, Perroquet 5,6 %.</p>
  <h3>Article 4. Le registre absent</h3>
  <p>Sans vérification publiée, sans chiffre, ou sans greffier, un registre se retire ; les autres se partagent son poids au prorata.</p>
  <h3>Article 5. Les preuves fortes</h3>
  <p>Une vérification professionnelle compte pour 5 contrôles. Une contradiction interne compte pour 3 contrôles défavorables au traité de logique. Une date future affirmée comme passée échoue au livre de comptes.</p>
  <h3>Article 6. La délibération (probabilités)</h3>
  <p>Le jury tire 20 000 scénarios : les crédibilités selon leurs lois Beta, les poids selon une loi de Dirichlet centrée sur les poids AHP (concentration 200). L'indice est la médiane ; l'intervalle va du 5<sup>e</sup> au 95<sup>e</sup> centile.</p>
  <div class="formula">IF = 100 · Σ<sub>i</sub> w̃<sub>i</sub> · s<sub>i</sub></div>
  <h3>Article 7. Le verdict et l'étagère</h3>
  <p>Les Rayons du Savoir si la borne basse atteint 60. L'Enfer si la borne haute ne dépasse pas 40. La Réserve dans tous les autres cas : le doute raisonnable.</p>
  <h3>Article 8. La logique mathématique</h3>
  <p>Le greffier traduit les affirmations en propositions (a, b, c…) reliées par non, et, ou, implique. Minerve teste les 2<sup>n</sup> valuations possibles, au plus 1 024. Si aucune ne rend toutes les phrases vraies, le texte se contredit, et elle montre le plus petit groupe de phrases incompatibles.</p>
  <h3>Article 9. L'IA sous contrôle (classification)</h3>
  <p>Le Perroquet automate est un classifieur TF-IDF et régression logistique, entraîné sur le corpus FrenchFakeNewsDetector. Avec une clé d'IA, il vote aussi 5 fois par un grand modèle de langage (fiable = 1, douteux = 0,5, faux = 0). Chaque citation du greffier est cherchée mot pour mot dans le texte ; les citations inventées sont rejetées et comptées.</p>
  <h3>Article 10. Le flair du lecteur</h3>
  <p>Dans le tiroir fermé, le lecteur annonce sa confiance <em>p</em> pour chaque phrase. Son score de Brier mesure s'il doute quand il faut :</p>
  <div class="formula">B = (1/N) · Σ (p<sub>t</sub> − y<sub>t</sub>)² &nbsp;·&nbsp; 0 = parfait, 0,25 = répondre toujours 50 %</div>
  <h3>Article 11. Nos tests</h3>
  <p>Sur 9 494 posts du corpus FrenchFakeNewsDetector, le manuel de rhétorique échoue en moyenne à 0,51 contrôle sur 6 pour un texte faux, contre 0,11 pour un texte vrai. Le Perroquet atteint 93,4 % de bonnes réponses, mais donne 4 % de risque à une fausse information écrite comme une dépêche.</p>
  <h3>Article 12. Nos limites</h3>
  <ul>
    <li>Un faux texte qui invente sa source, son auteur, sa date et son lien trompe le registre des sources. Les vérifications publiées restent la meilleure parade.</li>
    <li>Dans le corpus d'entraînement, les textes « faux » incluent de la satire : le Perroquet confond parfois humour et mensonge.</li>
    <li>Les poids AHP reflètent les choix de notre équipe. Nous les publions pour que tu puisses les contester.</li>
    <li>Le greffier et le Perroquet peuvent se tromper : c'est pour cela que l'IA ne pèse que 5,6 % du verdict.</li>
  </ul>`;
