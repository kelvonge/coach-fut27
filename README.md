# Coach FUT 27

App installable (iPhone et Android) pour EA FC 27 Ultimate Team : grind du jour, classement des SBC par rapport qualité-prix, menu grind avec réglages FC Enhancer, joueurs méta, tactiques des pros.

Chaque soir vers 19h15 (heure suisse, hiver), GitHub Actions lance `scripts/update.mjs` :
1. l'API Claude cherche sur le web les SBC, évolutions, méta et tactiques du moment (EasySBC, FUTBIN, EA, X) ;
2. le résultat est écrit dans `app/data/report.json` ;
3. l'app est remise en ligne sur GitHub Pages ;
4. une notification part sur ton téléphone via ntfy.

La méta et les tactiques sont mises à jour le vendredi (ou à la demande).

## Mise en place (une fois)

1. **Clé API** : sur https://console.anthropic.com, crée une clé API et ajoute un peu de crédit.
2. **Secrets GitHub** : dans le dépôt, Settings → Secrets and variables → Actions → New repository secret :
   - `ANTHROPIC_API_KEY` : ta clé API ;
   - `NTFY_TOPIC` : un nom long et impossible à deviner, par exemple `coach-fut27-xxxxxxxx`.
3. **GitHub Pages** : Settings → Pages → Source : **GitHub Actions**.
4. **Premier lancement** : onglet Actions → « Rapport du soir et mise en ligne » → Run workflow, coche « Mettre aussi à jour la méta et les tactiques ».
5. **Notifications** : installe l'app ntfy sur ton iPhone et abonne-toi au même nom que `NTFY_TOPIC`.
6. **Installer l'app** : ouvre `https://kelvonge.github.io/coach-fut27/` dans Safari → Partager → « Sur l'écran d'accueil ».

## Coût

Environ 3 recherches de 12 à 20 recherches web par semaine pour la méta et les tactiques, et une quinzaine par soir pour le rapport : à 10 $ les 1 000 recherches plus les tokens, compte quelques dollars par mois. Pour réduire : passe `MODEL` à un modèle plus petit ou baisse `max_uses` dans `scripts/update.mjs`.

## Tester sans API

`node scripts/update.mjs --dry` vérifie que le rapport actuel est lisible.

## Ce que l'app ne fait pas

Elle ne lit pas ton club EA : ça demanderait tes identifiants EA dans un script, contraire aux règles d'EA. L'onglet Équipe est une photo faite avec l'import EasySBC.
