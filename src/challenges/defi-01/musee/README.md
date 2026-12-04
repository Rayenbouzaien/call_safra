# Musée 2006–2046 · Nuit de l'Info 2026

Aile du Passé : **la Bibliothèque de Minerve**, défi A2TS « Info ou intox ? Les maths et l'IA à l'épreuve ».

## Lancer en local

```bash
pip install -r requirements.txt
uvicorn backend.main:app --reload
# http://localhost:8000/bibliotheque/
```

Le classifieur s'entraîne au démarrage (environ 3 secondes).

## Clés (facultatives, mais nécessaires pour un vrai verdict)

| Variable | Rôle | Sans elle |
| --- | --- | --- |
| `GROQ_API_KEY` | Le greffier (logique, sophismes, sources) et les 5 votes du Perroquet | Le traité de logique se retire, le Perroquet ne garde que son classifieur |
| `GROQ_MODEL` | Modèle Groq, par défaut `llama-3.3-70b-versatile` | Vérifier qu'il existe encore dans la console Groq |
| `FACTCHECK_API_KEY` | Google Fact Check Tools API (claims:search) | Le registre des vérifications se retire |

Sans clés, l'appli fonctionne (mode « sans IA ») mais les trois coupures de démo finissent toutes en Réserve. Avec les clés, refaire le cache de démo :

```bash
python -m backend.cache_demos
```

## Déployer sur Render

Le site du musée n'en a pas besoin : son Worker Cloudflare fait la même analyse (voir `../README.md`). Render sert seulement à héberger le serveur Python seul.

Web service Python, commande de build `pip install -r requirements.txt`, commande de démarrage :

```
uvicorn backend.main:app --host 0.0.0.0 --port $PORT
```

Ajouter les clés dans Environment. Le service gratuit s'endort après 15 minutes : l'ouvrir 2 minutes avant le jury.

## Héberger sur notre propre site

**Si l'hébergeur fait tourner Python** (VPS, serveur avec accès SSH) : copier tout le projet, définir les clés en variables d'environnement, lancer `uvicorn backend.main:app --host 0.0.0.0 --port 8000` derrière le serveur web du site.

**Si l'hébergeur accepte seulement des fichiers** (FTP, cPanel, PHP, site statique) :

1. Déployer le back end sur Render avec les clés, comme ci-dessus.
2. Sur Render, ajouter `ALLOWED_ORIGINS=https://notre-site.fr` (l'adresse exacte du site, plusieurs séparées par des virgules).
3. Dans `frontend/shared/config.js`, mettre `window.MUSEE_API = "https://notre-api.onrender.com";`
4. Envoyer le contenu de `frontend/` sur le site. Les clés restent sur Render.

## API

| Route | Entrée | Sortie |
| --- | --- | --- |
| `GET /api/health` | | `ok`, `ia`, `factcheck`, `perroquet_precision` |
| `POST /api/analyse` | `{"text": "..."}` (8 mots minimum) | Verdict complet : voir le brief développeurs, section 2 |
| `POST /api/perroquet` | `{"text": "..."}` | `p_faux` du classifieur et les mots qui l'influencent |
| `POST /api/reecrire` | `{"text": "...", "style": "depeche" \| "billet_indigne" \| "tweet"}` | Le texte réécrit (503 sans clé Groq) |

## Fichiers

```
backend/
  main.py                FastAPI + site statique
  cache_demos.py         régénère frontend/bibliotheque/cache/
  analyse/
    signals.py           C5 manuel de rhétorique (6 contrôles, lexiques.json)
    numbers.py           C4 livre de comptes (pourcentages, années futures)
    sources.py           C2 registre des sources sans IA (motifs)
    llm.py               greffier, votes du Perroquet, réécriture (Groq)
    logic.py             C3 table de vérité sur les formules du greffier
    factcheck.py         C1 Google Fact Check
    classifier.py        C6 Perroquet : TF-IDF + régression logistique
    fusion.py            poids AHP, Beta, Dirichlet, 20 000 tirages, verdict
    pipeline.py          assemble tout et rédige les dépositions
  data/                  lexiques, sophismes, schéma, quiz, corpus FrenchFakeNewsDetector
frontend/
  index.html             page d'accueil temporaire du musée
  shared/wallet.js       les sabliers, partagés par toutes les ailes
  bibliotheque/          le roman visuel de Minerve
```

## Ce qui reste pour le défi A2TS

- Mettre les clés et régénérer le cache de démo.
- « Le faussaire » et « Le défi de Minerve » (quiz.json est prêt).
- La présentation finale.

## Vidéos de la bibliothèque

`frontend/bibliotheque/assets/` contient le décor tiré des vidéos de l'équipe :
`library.jpg` (image fixe), `library-loop.mp4` (Minerve qui lit, en boucle),
`travel-1.mp4` et `travel-2.mp4` (le voyage vers 2016), `future.jpg` (image finale).
Les zones cliquables sont placées en pourcentage sur `library.jpg` (attributs `--x --y --w --h`
dans `index.html`, positions des livres dans `BOOK_SPOTS` de `js/main.js`).
Changer de décor demande de repositionner ces zones.
