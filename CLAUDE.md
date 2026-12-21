# Coach FUT 27 : instructions pour coder l'app

Tu travailles sur l'app de Kelvin (dépôt `kelvonge/coach-fut27`). Réponds en français. Kelvin n'est pas développeur : explique en mots simples ce qui a changé, pas le code.

## Vision

Une app compagnon FC 27 Ultimate Team **aussi complète que FUTBIN, EasySBC et FUT.GG réunis**, mais **plus belle, plus élégante et plus fluide**, pensée d'abord pour l'iPhone (installée sur l'écran d'accueil). Chaque écran doit donner la réponse en un coup d'œil : quoi faire, quoi garder, quoi acheter.

## Architecture (à respecter)

- **App statique installable (PWA)** dans `app/` : `index.html`, `manifest.webmanifest`, `sw.js`, `icons/`. Servie par GitHub Pages.
- **Pas de framework, pas d'étape de build, pas de npm côté app.** HTML + CSS + JavaScript simple. Une bibliothèque seulement si elle fait un vrai travail, chargée depuis cdnjs ou jsdelivr, version fixée.
- **Les données viennent de fichiers JSON dans `app/data/`.** Aujourd'hui : `report.json`, écrit chaque soir vers 19h15 par une tâche planifiée Claude (recherche web), avec le message de commit « Rapport du AAAA-MM-JJ ».
- **GitHub Actions** (`.github/workflows/update.yml`) remet l'app en ligne à chaque push dans `app/**` et envoie la notification ntfy (`scripts/notify.mjs`) quand le commit commence par « Rapport du ».
- **Aucune clé API, aucun secret dans le code.** Le seul secret est `NTFY_TOPIC`, dans GitHub.
- **Jamais de connexion au compte EA** ni de lecture automatique du club (règles d'EA, risque de ban). Le club passe par l'import EasySBC, mis à jour à la main.
- **Pas de scraping de FUTBIN, EasySBC ou FUT.GG** depuis l'app ou GitHub Actions : les infos arrivent par la tâche du soir (recherche web), qui cite ses sources.

## Contrat des données

`app/data/report.json` : `updated` (ISO UTC), `resume`, `a_faire[]`, `classement[]` {nom, type, nouveau, recompense, cout, expiration, tier S/A/B/C/Skip, verdict, raison}, `grind` {chaine[], etapes[{nom, entree, sortie, repetitions, reglage}], garder}, `meta` {updated, postes[{poste, joueurs[{nom, carte, note, meta, prix, budget, acceleration, body, playstyles, pourquoi}]}], body_types[{poste, conseil}]}, `tactiques` {updated, liste[{nom, createur, role, formation, code, popularite, defense, construction, ligne, style}]}, `sources[]` {url, title}, `evolutions` {updated, liste[{nom, tier, conditions, gains, cout, expiration, chaine, candidats}]}, `objectifs` {updated, liste[{nom, type, reste, recompense, expiration}], semaine[{jour, quoi}]}, `marche` {updated, conseils[], suivi[{nom, carte, prix, variation, historique[nombres]}]}, `sbc` {updated, source, categories[], liste[{rang, nom, categorie, tier, cout_score, cout_credits, recompense, meta_recompense, expiration, repetable, nouveau, votes_pct, votes, verdict, raison, url}]} (tous les SBC disponibles, onglet SBC : tier list, tout, une catégorie par sous-onglet).

`app/data/club.json` (synchro EasySBC à la demande) : `updated`, `source`, `nom`, `valeur`, `joueurs_total`, `fodder` {score_total, par_note[{note, nb, score}]}, `equipe` {nom, formation, meta, collectif, joueurs[{nom, poste, note, meta}]}, `recos[{source, poste, sort, entre, cout, meta_joueur, gain_equipe, collectif}]}, `evolution_conseillee` {joueur, meta_apres, gain}, `sbc_conseille`.

`app/data/joueurs.json` (base de la recherche, enrichie par la tâche du soir) : `updated`, `source`, `joueurs[{nom, note, postes[], carte, meta, tier, role, prix (nombre), gestes, mauvais_pied, playstyles_plus[], playstyles[], pays, championnat, club, acceleration, body, taille, pied, url, photo (image FUT.GG player-item), club_logo, dans_club, stats{RAP,TIR,PAS,DRI,DEF,PHY} ou {PLO,JAM,DEG,REF,VIT,POS} pour les gardiens}]`.

`app/data/report.sample.json` : données factices pour tester (`index.html?data=sample`).

- Pour ajouter des données : **ajoute un nouveau champ ou un nouveau fichier** (`app/data/evolutions.json`, `app/data/joueurs.json`…), ne renomme et ne supprime jamais un champ existant. L'app doit fonctionner si un champ manque.
- Si un champ nouveau doit être rempli chaque soir, **mets aussi à jour le prompt de la tâche planifiée « Rapport FUT 27 du soir »** (sinon le champ restera vide) et dis-le à Kelvin.
- Toute donnée venant du JSON est du texte : affiche-la avec `textContent` ou la fonction `esc()`, jamais en HTML brut. Liens seulement en `https://`.

## Design (le style de l'app)

- **Ambiance** : sombre « FUT », élégante, calme. Fond `#0b0f17`, panneaux `#141b27` / `#1b2433`, traits `#26324a`, texte `#eef2f7`, secondaire `#9fb0c6`, accent cyan `#5fe1e0`, or `#ffd46b`, vert `#4ade80`, rouge `#ff8a8a`, violet `#a78bfa`. Couleurs des cartes : bronze, argent, or, Winter Wildcards (dégradés déjà dans le CSS).
- **Typo** : Barlow Condensed (titres, notes, chiffres), Barlow (texte). Titres 30 à 40 px, texte 16 px, rien sous 12 px.
- **Composants à réutiliser** avant d'en créer : `.card`, `.item`, `.tier`, `.verdict`, `.chip`, `.btn`, `.tags`, `.pl` (ligne joueur), `.tac` (ligne tactique), `.pre` (réglage dépliable), barre d'onglets du bas.
- **Mobile d'abord** : largeur 360 px sans défilement horizontal, cibles tactiles de 44 px, `env(safe-area-inset-*)` respecté, une seule colonne sur téléphone.
- **Fluide** : transitions courtes (150-200 ms) sur l'opacité et la position seulement, aucune animation lourde, rien sous `prefers-reduced-motion`. Afficher d'abord la dernière version en cache (`localStorage`), puis rafraîchir. Squelettes de chargement plutôt que des écrans vides. Longues listes : afficher 30 éléments puis « Voir plus ».
- **Élégant** : beaucoup d'espace, un seul accent fort par écran, pas d'emoji comme icônes (SVG simples), pas de dégradés violets criards, pas de bordures colorées sur chaque carte.

## Fonctions visées (feuille de route)

Fait : Jour (« Que faire maintenant ? » + grind à cocher + compteur Winter Wildcards), Club (inventaire du fodder, cartes les plus rentables, calculateur de recyclage, meilleurs changements, à ne jamais brûler), SBC (classement), Méta, et dans « Plus » : Grind et FC Enhancer, Évolutions, Objectifs et semaine, Marché (prix suivis + conseils), Tactiques, Équipe méta.

Navigation : 5 onglets en bas (Jour, Club, SBC, Méta, Plus) ; les autres vues s'ouvrent depuis « Plus » (`#reglages`, `#evolutions`, `#objectifs`, `#marche`, `#tactiques`, `#equipe`).

À faire, dans cet ordre conseillé :
1. ~~Recherche de joueurs~~ : fait (`#joueurs`, depuis « Plus » et l'onglet Méta : filtres poste, pays, championnat, PlayStyle+, accélération, prix, mauvais pied, gestes, dribbles, tri, favoris, fiche).
2. **Évolutions et chaînes d'évolution** façon EasySBC : conditions, gains, ordre de la chaîne, candidats conseillés.
3. **Détail d'un SBC** : coût, solution type, réglage FC Enhancer prêt à recopier, historique de la note.
4. **Suivi de prix** des joueurs favoris (prix relevés chaque soir, petite courbe).
5. **Tactique selon le style de jeu** : filtres Possession / Contre / Pressing / Défensif / Centres, et profil de joueur par poste.
6. **Mon club** : import manuel (coller un texte ou une capture analysée par Claude) pour des conseils sur ses vrais joueurs.

Chaque fonction = un onglet ou une vue, routée par `#nom` dans l'adresse.

## Synchroniser le club (« synchronise mon club »)

1. Ouvre EasySBC dans le navigateur (easysbc.io/fr/my-club). Si la page demande une connexion, utilise l'outil de connexion du navigateur : Kelvin tape lui-même son mot de passe.
2. Lis : l'aperçu (valeur, équipe active, note méta, collectif), `my-club/sbc-fodder-breakdown` (note, nb, score), `my-club/recommendations` (appuie sur « Mettre à jour les recommandations » si elles ont plus d'un jour), et la carte d'évolution conseillée.
3. Réécris `app/data/club.json` au même format, vérifie le JSON, commit « Synchro du club AAAA-MM-JJ », push. Ne lis pas la liste complète des joueurs (trop longue) sauf si Kelvin le demande.

## Travailler sans gaspiller (important)

- **Lis seulement ce dont tu as besoin.** Cherche avec grep/rg l'endroit à modifier, lis cette zone, pas tout `index.html`. Ne relis pas un fichier que tu viens de modifier.
- **Modifie par petites retouches** (outil Edit), ne réécris pas un fichier entier pour changer quelques lignes.
- **Pas de recherche web pendant le code**, sauf si la fonction demande une info externe précise (format d'une donnée EasySBC, par exemple). Les vraies données arrivent par la tâche du soir.
- **Teste avec des données factices** : crée ou réutilise `app/data/report.sample.json` et charge-le en local (`python3 -m http.server` dans `app/`, puis `index.html?data=sample` si tu ajoutes cette option). Ne lance jamais la tâche du soir pour tester.
- **Une seule vérification visuelle** par lot de changements : une capture à 390 px de large des écrans touchés, et la console sans erreur.
- **Regroupe les demandes** : si Kelvin demande plusieurs choses, fais-les dans un seul lot, un seul commit, un seul push.
- **Demande avant** un gros changement (nouvelle source de données, refonte d'un écran, nouvelle bibliothèque). Pour une petite retouche, fais-la directement.
- **Ne change pas le service worker** sauf pour incrémenter `CACHE` (`coach-fut27-vN`) quand des fichiers de l'app changent, sinon l'iPhone garde l'ancienne version.

## Avant chaque push

1. Le JSON est valide et l'app s'ouvre sans erreur avec et sans données.
2. L'écran passe à 360 px de large, sans texte coupé.
3. `CACHE` incrémenté dans `app/sw.js` si l'app a changé.
4. Commit en français, court et clair (jamais « Rapport du … », réservé à la tâche du soir).
5. Push sur `main` : la mise en ligne est automatique, environ 1 minute.
6. Dis à Kelvin en 2-3 phrases ce qui a changé et où le voir dans l'app.
