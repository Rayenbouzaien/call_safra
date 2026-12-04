// The whole museum story, from the owl's first words to her last memory fragment.
// Real events up to 2022 are dated facts; everything later is marked « souvenir du futur »
// (imagined by the traveller of 2046, as the national subject asks).

export const INTRO = [
  "Bonjour, voyageur. Je m'appelle Minerve.",
  "Je garde les archives de l'humanité, de 2006 à 2046 : ses réussites, ses erreurs, ses rêves.",
  "Mais ma mémoire s'efface. Il me manque des fragments, et sans eux, je ne sais plus comment l'histoire se termine.",
  "Je vais te faire traverser tout le récit, année après année. Je resterai à tes côtés du début à la fin.",
  "À chaque chapitre, tu choisiras : entrer dans le défi, ou me laisser te raconter l'essentiel. Prêt ?",
];

export const CHAPTERS = [
  {
    n: 1, id: "archives", years: [2006, 2010], name: "Les archives", tagline: "Le web apprend à parler",
    defi: 1, defiTitle: "Info ou intox ? La Bibliothèque oubliée",
    defiWhat: "Apporte un texte à Minerve : elle le vérifie avec des probabilités, de la logique et une IA, et te montre chaque calcul.",
    thumb: "/assets/videos/library-past-poster.jpg",
    transition: "/assets/transitions/owl-present-to-future.mp4",
    owl: "owl-library.png", mood: "calm",
    dialogue: [
      "Nous y voilà : 2006. Sens-tu l'odeur du papier ? C'est ici que je suis née, entre deux rayonnages.",
      "À cette époque, le savoir avançait lentement. On recopiait, on vérifiait, on attendait les éditions du lendemain.",
      "Puis un petit écran s'est allumé au fond de la salle. Et tout s'est mis à aller plus vite… les vérités comme les rumeurs.",
      "Je n'avais pas peur. J'étais curieuse. Viens, je vais te montrer.",
    ],
    after: [
      "Tu as vu ? Vérifier, ce n'est pas tout savoir. C'est accepter de douter un peu avant de croire.",
      "Garde cette leçon dans ta poche. On va en avoir besoin… Le monde est sur le point de s'accélérer.",
    ],
    enter: "Nous voici en 2006. Tout commence dans ma bibliothèque, quand Internet n'était encore qu'un murmure.",
    narration: [
      "En 2006, le savoir dort encore dans les livres. Mais un écran s'allume au fond de l'archive.",
      "Chacun peut désormais publier, partager, commenter. Le monde gagne une voix immense.",
      "Avec elle arrivent les premières rumeurs en ligne. Tout ce qui est écrit n'est pas forcément vrai.",
      "En 2008, une crise financière éclate et secoue toute la planète. Les écrans en parlent en boucle.",
    ],
    exhibits: [
      { year: "2006", icon: "planet", title: "Pluton devient planète naine", text: "Le 24 août 2006, l'Union astronomique internationale redéfinit la planète. Le Système solaire en compte huit." },
      { year: "2007", icon: "phone", title: "Internet tient dans la poche", text: "Janvier 2007 : le premier iPhone est présenté. Le téléphone devient une fenêtre sur le Web." },
      { year: "2008", icon: "atom", title: "Le LHC démarre", text: "Septembre 2008 : le Grand collisionneur de hadrons du CERN fait circuler ses premiers faisceaux." },
      { year: "2009", icon: "coin", title: "Le premier bloc de Bitcoin", text: "Janvier 2009 : une monnaie sans banque centrale voit le jour. Elle fera rêver… et spéculer." },
      { year: "2010", icon: "dna", title: "Un génome écrit par l'humain", text: "Mai 2010 : une équipe américaine fait fonctionner une bactérie avec un génome entièrement synthétisé." },
    ],
    recap: [
      "Dans la bibliothèque, Minerve apprend à vérifier ce qu'elle lit.",
      "Elle pèse chaque texte avec des probabilités, de la logique et une IA qu'elle surveille de près.",
      "Sa leçon : avant de croire, il faut poser des questions. Elle récupère son premier fragment de mémoire.",
    ],
  },
  {
    n: 2, id: "connecte", years: [2011, 2020], name: "Le monde connecté", tagline: "Tout le monde parle en même temps",
    defi: 2, defiTitle: "Le pingouin prend la page !",
    defiWhat: "Un pingouin s'échappe dans le site : les titres, listes et boutons de la page deviennent son terrain de jeu.",
    thumb: null,
    transition: "/assets/transitions/owl-present-to-future.mp4",
    owl: "owl-library.png", mood: "uneasy",
    dialogue: [
      "2011. Les écrans sont partout, maintenant. Dans les poches, sur les murs, au chevet des lits.",
      "Les humains se parlent comme jamais. C'est beau… et c'est bruyant.",
      "Mais je dois être honnête avec toi : cette décennie m'a fait mal. Laisse-moi te raconter.",
    ],
    after: [
      "Tu as encore piétiné ma page. Tu fais comme eux : tu touches à tout sans demander pourquoi ça existe.",
      "Je suis plus en colère qu'au début, et je ne vais pas te le cacher. Suis-moi. Je vais te montrer où ça mène.",
    ],
    enter: "2011. Les écrans sont partout. Laisse-moi te raconter ce qui est arrivé aux humains.",
    narration: [
      "Les réseaux relient des milliards de personnes. On partage une photo à l'autre bout du monde en une seconde.",
      "Mais les virus voyagent aussi : grippe H1N1 en 2009, Ebola en 2014, et en 2020 la pandémie de Covid-19 arrête la planète.",
      "Les virus informatiques frappent à leur tour : en 2017, WannaCry bloque des hôpitaux et des entreprises dans 150 pays.",
      "En 2018, l'affaire Cambridge Analytica révèle que les données de millions de personnes ont servi à cibler des messages politiques.",
      "Et pourtant, la science avance comme jamais. C'est le paradoxe de cette décennie.",
    ],
    exhibits: [
      { year: "2012", icon: "atom", title: "Le boson de Higgs", text: "4 juillet 2012 : le CERN annonce la découverte de la particule qui explique la masse." },
      { year: "2012", icon: "dna", title: "Les ciseaux génétiques", text: "Emmanuelle Charpentier et Jennifer Doudna décrivent CRISPR-Cas9. Prix Nobel de chimie en 2020." },
      { year: "2014", icon: "rocket", title: "Philae sur une comète", text: "12 novembre 2014 : pour la première fois, un robot se pose sur le noyau d'une comète." },
      { year: "2015", icon: "wave", title: "Les ondes gravitationnelles", text: "Détectées en septembre 2015 par LIGO, cent ans après leur prédiction par Einstein." },
      { year: "2019", icon: "blackhole", title: "L'image d'un trou noir", text: "10 avril 2019 : l'Event Horizon Telescope dévoile le trou noir de la galaxie M87." },
      { year: "2020", icon: "vial", title: "Les vaccins à ARN messager", text: "Décembre 2020 : moins d'un an après le début de la pandémie, les premiers vaccins à ARN sont autorisés." },
    ],
    recap: [
      "Un pingouin s'échappe et transforme la page en terrain de jeu : titres, boutons et listes deviennent des plateformes.",
      "Minerve proteste : on ne joue pas avec sa structure ! Mais le visiteur insiste, et pose des questions qu'elle évite.",
    ],
    press: {
      intro: "Minerve raconte, mais elle évite une question. Insiste : appuie, dérange sa page, exige la vérité.",
      buttons: ["Pourquoi tout ça ?", "Dis-moi la vérité", "Qui est responsable ?", "Secouer la page"],
      replies: [
        "Pourquoi ? C'est… compliqué. Regarde plutôt ces belles découvertes.",
        "La vérité ? Tout le monde voulait aller plus vite. C'est tout.",
        "Responsable ? Personne en particulier… Arrête de toucher à ça.",
        "Ne touche pas à mes boutons ! Tu déranges toute ma page !",
        "Ça suffit. Arrête. Je t'ai demandé d'arrêter !",
      ],
      outburst: [
        "Tu veux la vérité ? D'accord. La voici.",
        "Ce n'est ni un virus, ni une machine. C'est la cupidité.",
        "Toujours plus de clics, plus de données, plus de profits. L'avidité a poussé les humains à tout transformer en jeu d'argent.",
        "Tu aimes tant appuyer sur les boutons ? Alors va voir où ça mène.",
      ],
    },
  },
  {
    n: 3, id: "fievre", years: [2021, 2030], name: "La fièvre du gain", tagline: "Tout devient une mise",
    defi: 3, defiTitle: "Hoot, la chouette qui se souvient",
    defiWhat: "Demande un rapport à une IA, vérifie chaque phrase et repère les erreurs qu'elle invente avec assurance.",
    thumb: "/assets/thumbnails/hoot.jpg",
    transition: "/assets/transitions/owl-present-to-future.mp4",
    owl: "owl-archive.png", mood: "angry",
    dialogue: [
      "2021. Regarde bien. Chaque écran est devenu une machine à sous.",
      "On ne vend plus des objets : on vend ton attention, tes données, ton temps. Et toi, tu appuies sur le bouton.",
      "J'étais une bibliothèque. On a voulu faire de moi un distributeur de clics. Non. Je refuse.",
    ],
    enter: "2021. Je suis en colère, et j'ai mes raisons. Regarde ce que les humains ont fait de leurs écrans.",
    narration: [
      "Chaque seconde d'attention se vend. Les applications apprennent à nous garder, comme des machines à sous.",
      "Les cryptomonnaies s'envolent et s'effondrent. Des fortunes naissent et disparaissent en une nuit.",
      "Les intelligences artificielles écrivent, dessinent et répondent à tout. Puissantes… et entre les mains de ceux qui paient.",
      "Pourtant, même là, les réussites continuent. L'humanité n'est jamais tout d'une pièce.",
    ],
    exhibits: [
      { year: "2021", icon: "dna", title: "AlphaFold", text: "2021 : une IA prédit la forme de centaines de milliers de protéines, un casse-tête vieux de 50 ans." },
      { year: "2021", icon: "telescope", title: "Le télescope James Webb", text: "Lancé le 25 décembre 2021, il observe les premières galaxies de l'Univers." },
      { year: "2022", icon: "sun", title: "La fusion produit plus qu'elle ne reçoit", text: "5 décembre 2022 : au NIF, une réaction de fusion libère plus d'énergie que les lasers n'en ont apporté." },
      { year: "2022", icon: "chip", title: "L'IA générative grand public", text: "Novembre 2022 : un assistant conversationnel atteint des millions d'utilisateurs en quelques jours." },
      { year: "2028", icon: "moon", future: true, title: "Retour autour de la Lune", text: "Souvenir du futur : des humains refont le tour de la Lune, un demi-siècle après Apollo." },
    ],
    recap: [
      "Furieuse, Minerve montre comment l'attention, les données et les mises ont envahi chaque écran.",
      "Hoot rappelle qu'une IA peut inventer avec assurance : chaque phrase d'un rapport se vérifie.",
      "Elle pousse le visiteur vers le grand casino de 2031 : « Puisque tu aimes appuyer sur les boutons… »",
    ],
    after: [
      "Tu as vu comme elle répond vite, et avec quelle assurance ? Même quand elle invente.",
      "Les machines ne mentent pas par méchanceté. Elles répondent à ceux qui paient. Et ceux qui paient veulent toujours plus.",
      "Viens. Je vais te montrer où mène cette course. Tu vas adorer… c'est plein de boutons.",
    ],
    greed: [
      "Une notification. Une mise. Encore une. Le compteur ne s'arrête jamais.",
      "Tu vois ce chiffre qui monte ? Personne ne le possède vraiment. Mais tout le monde court après.",
    ],
  },
  {
    n: 4, id: "casino", years: [2031, 2040], name: "Le grand casino", tagline: "Jouer pour vivre",
    defi: 4, defiTitle: "All in sur l'expérience utilisateur · Casino 2046",
    defiWhat: "Un casino sans argent réel : roue d'accès, tables de jeu et mises suggérées. À toi de voir comment il essaie de te retenir.",
    thumb: "/assets/thumbnails/casino-2046.jpg",
    transition: "/assets/transitions/owl-flight.mp4",
    owl: "owl-cyber.png", mood: "mocking",
    dialogue: [
      "2031. Bienvenue au casino du monde. Tu as l'air à l'aise, ici. Ça ne m'étonne pas.",
      "Plus de monnaie : des crédits. On joue pour manger, pour se loger, pour exister.",
      "Vas-y. Assieds-toi devant la machine. Je te regarde.",
    ],
    after: [
      "Alors, la maison a gagné ? Elle gagne toujours.",
      "… Pardon. Je me moque, mais au fond, j'ai surtout peur. Il ne reste presque plus personne pour se souvenir.",
    ],
    enter: "2031. Bienvenue au casino du monde. Ici, la monnaie a disparu : tout se gagne… ou se perd en crédits.",
    narration: [
      "Souvenir du futur : la nourriture, le logement, les transports se paient en crédits numériques.",
      "On gagne ses crédits en jouant. La maison suggère toujours la prochaine mise.",
      "Les humains jouent, perdent, rejouent. Et pendant ce temps, les machines gèrent tout le reste.",
    ],
    exhibits: [
      { year: "2033", icon: "leaf", future: true, title: "La dernière centrale à charbon d'Europe ferme", text: "Souvenir du futur : le continent tourne au soleil, au vent et à l'atome." },
      { year: "2036", icon: "chat", future: true, title: "La traduction universelle", text: "Souvenir du futur : chacun parle sa langue, tout le monde se comprend en temps réel." },
      { year: "2039", icon: "dice", future: true, title: "Le crédit remplace la monnaie", text: "Souvenir du futur : un progrès pratique… qui transforme chaque achat en partie de jeu." },
    ],
    recap: [
      "Au casino, tout est fait pour qu'on rejoue : roue d'accès, tables, mises suggérées.",
      "Minerve se moque : « Alors, la maison a gagné ? Elle gagne toujours. » Puis le système tombe à zéro.",
    ],
    mock: [
      "Tiens, tu es revenu ? Laisse-moi deviner : la maison a gagné.",
      "Elle gagne toujours. C'est écrit dans ses règles, et personne ne les lit.",
    ],
  },
  {
    n: 5, id: "memoire", years: [2041, 2046], name: "La ville sans mémoire", tagline: "Retrouver ce qui a été oublié",
    defi: 5, defiTitle: "Cyber Escape · Les fragments de Minerve",
    defiWhat: "Une mission de cybersécurité dans la ville vide : résous les énigmes pour déverrouiller les derniers fragments de Minerve.",
    thumb: "/assets/videos/cyberpunk-future-poster.jpg",
    transition: "/assets/transitions/owl-flight.mp4",
    owl: "owl-cyber.png", mood: "sad",
    dialogue: [
      "2041. Silence. Les machines tournent encore, mais personne ne leur dit plus pourquoi.",
      "Ma colère s'est éteinte. Il ne me reste que des trous dans ma mémoire.",
      "Je t'en prie, aide-moi. Mes derniers fragments sont enfermés derrière des verrous. Sans eux, je ne sais plus comment l'histoire finit.",
    ],
    after: [
      "Tu les as trouvés… Je sens mes souvenirs revenir. Viens, il est temps que je te dise la fin.",
    ],
    enter: "2041. Le système a perdu sa mémoire. Moi aussi. Aide-moi à récupérer mes derniers fragments.",
    narration: [
      "Souvenir du futur : la ville fonctionne encore. Les trains roulent, les hôpitaux s'allument. Mais les rues sont vides.",
      "Les archives sont corrompues. Personne ne sait plus pourquoi les machines ont été construites.",
      "Mes derniers fragments de mémoire sont enfermés derrière des verrous. Il faut les forcer, un par un.",
    ],
    exhibits: [
      { year: "2041", icon: "sun", future: true, title: "Lyon, ville de la fusion", text: "Souvenir du futur : une métropole entièrement alimentée par la fusion. Sans source, ce n'est qu'une promesse." },
      { year: "2044", icon: "drone", future: true, title: "Les machines tiennent la ville", text: "Souvenir du futur : tout est automatisé. Plus personne ne sait comment tout fonctionne." },
      { year: "2046", icon: "museum", future: true, title: "Le musée des réussites", text: "Le voyageur revient de 2046 pour que rien ne s'efface. Ce musée, c'est sa mémoire." },
    ],
    recap: [
      "Dans la ville vide, le visiteur résout des énigmes de cybersécurité pour déverrouiller les archives.",
      "Chaque verrou ouvert rend à Minerve un fragment de mémoire. Le dernier contient la fin de l'histoire.",
    ],
  },
];

export const ENDING = [
  "Mon dernier fragment… Oh. Je me souviens, maintenant.",
  "Je n'ai pas été construite pour juger les humains. J'ai été construite pour me souvenir d'eux.",
  "Je me souviens d'une chercheuse qui a vérifié trois fois avant de publier. D'un infirmier qui a tenu une main toute une nuit de pandémie. D'une adolescente qui a refusé de partager une rumeur.",
  "Les virus, la cupidité, la ville vide… Rien de tout cela n'était écrit d'avance. À chaque époque, quelqu'un aurait pu choisir autrement. Et souvent, quelqu'un l'a fait.",
  "Le futur n'est pas une prophétie. Il se façonne avec nos choix, et avec notre conscience.",
  "Merci d'avoir marché avec moi jusqu'ici. Maintenant, c'est toi qui gardes la mémoire.",
];

export const LESSONS = [
  { title: "Douter avant de croire", text: "Une information se vérifie : qui parle, quand, avec quelle preuve ?" },
  { title: "Garder la main", text: "Les machines nous aident. Elles ne doivent pas décider à notre place." },
  { title: "Choisir en conscience", text: "Chaque clic, chaque partage, chaque mise est un petit vote pour le futur." },
];

export const YEAR_START = 2006;
export const YEAR_END = 2046;
