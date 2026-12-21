# Coach FUT 27

App installable (iPhone et Android) pour EA FC 27 Ultimate Team : grind du jour, classement des SBC par rapport qualité-prix, menu grind avec réglages FC Enhancer, joueurs méta, tactiques des pros.

Chaque soir vers 19h15 (heure suisse), une **tâche planifiée Claude** (avec ton abonnement Claude, sans clé API) :
1. cherche sur le web les SBC, évolutions, méta et tactiques du moment (EasySBC, FUTBIN, EA, X) ;
2. écrit le résultat dans `app/data/report.json` et l'envoie dans ce dépôt avec le message « Rapport du AAAA-MM-JJ ».

GitHub Actions remet alors l'app en ligne sur GitHub Pages et envoie une notification ntfy.
La méta et les tactiques sont mises à jour le vendredi.

## Mise en place (une fois)

1. **Secret GitHub** : Settings → Secrets and variables → Actions → New repository secret : `NTFY_TOPIC` = ton nom de canal ntfy (long et secret).
2. **GitHub Pages** : Settings → Pages → Source : **GitHub Actions**, puis Actions → « Mise en ligne et notification » → Run workflow.
3. **Notifications** : app ntfy sur l'iPhone, abonnement au même nom que `NTFY_TOPIC`.
4. **Installer l'app** : ouvre `https://kelvonge.github.io/coach-fut27/` dans Safari → Partager → « Sur l'écran d'accueil ».

## Format du rapport

`app/data/report.json` : `updated`, `resume`, `a_faire[]`, `classement[]` (nom, type, nouveau, recompense, cout, expiration, tier S/A/B/C/Skip, verdict, raison), `grind` (chaine[], etapes[], garder), `meta` (updated, postes[], body_types[]), `tactiques` (updated, liste[]), `sources[]`.

## Ce que l'app ne fait pas

Elle ne lit pas ton club EA : ça demanderait tes identifiants EA dans un script, contraire aux règles d'EA. L'onglet Équipe est une photo faite avec l'import EasySBC.
