# Point de départ du 14 décembre 2026

[Stable 0.4.0](https://github.com/Alln13k/Roomify/releases/tag/v0.4.0), [publication Windows réussie](https://github.com/Alln13k/Roomify/actions/runs/49363986595), NSIS x64, signature et manifeste latest.json lu en 0.4.0. Aucun ticket ouvert, aucun nouveau bug fourni dans la consigne.

Le registre Rust providers/mod.rs et [la matrice](../providers.md) concordent. Codex partiel sous Windows (profil local limité à Codex également). Claude Code, Gemini, Cursor et OpenCode indisponibles pour raisons de confinement, droits ou isolation. MXC dépend de Windows. La reprise réelle, les commandes, les images et les diffs dépendent du compte et des événements émis. Le filtre de secrets est imparfait. Pas de changement du protocole, de la recherche SQLite (casse accentuée) ni des limites de trames. La validation utilisateur de la version ne documente pas chaque geste séparément.

Défaut reproduit dans Choice.test, Fin intercepté même dans une recherche sans résultat, index calculé à -1. Préserver le déplacement du curseur et ignorer la navigation dans une liste vide.

Pour 0.5, workflow manuel build-test (preview.yml) sur feat/v0.5 ou main. Artefact Roomify-test- suivi du SHA, vérification de signature puis installation silencieuse et lecture de version. Aucune publication dans ce workflow.

Avant promotion, le workflow manuel de publication sur main exige la CI main du même SHA et récupère uniquement le build-test Windows réussi du même commit (branche de travail ou main). Il revérifie les deux noms et la signature avec la clé embarquée, puis publie les deux fichiers uniquement. La mesure facultative du démarrage sur le runner après dépôt de l’artefact ne déclenche aucune connexion.

## Build de travail 1669090

[195 captures](captures/rc2/) du frontend de production dans Chromium Linux. Les données, cinq comptes aux noms longs et les interactions Tauri sont simulées dans le test. Le thème Windows utilise les préférences du navigateur. Les captures ne valident ni le rendu Windows ni les fournisseurs.

Avec le serveur de [mesures](mesures.md) lancé, exécuter `STUDIO_URL=http://127.0.0.1:4174 CHROMIUM=/usr/bin/chromium CAPTURES=/tmp/room080final node scripts/studio.mjs`. La matrice croise 840, 1220 et 2000 px de large sur 900 px de haut avec Nuit, Ciel, Black, Personnalisé et Windows. États contrôlés pour chaque combinaison — assistant, autorisation, bascule, catalogue, chargement, comptes, conversation, erreur, inspecteur, menu, palette, paramètres et écran vide.

Le premier contrôle a repéré un débordement de 3 px à 840 px avec inspecteur. Après correction du retour à la ligne, les contrôles de largeur des éléments ciblés (tolérance de 2 px) et de position des menus passent. Minimum de contraste des paires mesurées de 6,81 pour 1. Les captures restent à examiner individuellement. Les contrastes sur fonds translucides, les lecteurs d’écran, les échelles Windows et la couverture anglaise restent à vérifier.
