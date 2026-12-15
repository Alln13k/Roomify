# Mesures de la candidate

Chromium Linux 156.0.8078.79 sans interface graphique, Vite de production, 1220 × 900, Nuit, animations réduites. En local à la révision applicative 7a67d55, scripts/performance.mjs vise le port 4174. Cinq pages neuves, historique simulé de 200 messages courts alternés, sans réseau fournisseur. Chronométrage de la fourniture du tableau jusqu’à deux requestAnimationFrame après apparition de 200 articles. Résultats en ms, 428,8 / 356,2 / 375,4 / 502,9 / 390,6. Médiane 390,6 ms. Les essais visuels tournaient aussi sur cette machine. Ni coût SQLite ni preuve du rendu physique. Somme des tailles de dist/assets non compressées à cette étape, 6 179 089 octets. Les documents inclus dans À propos peuvent modifier la taille finale. Vite signale un fragment de plus de 500 ko.

Rejouer les captures sur le port 4173 avec scripts/studio.mjs et scripts/menus.mjs, variable CHROMIUM pointant vers le navigateur. Les comptes, actions, erreurs et historiques sont simulés. Le test compare les couleurs de texte, texte secondaire, accent et états aux trois surfaces principales. Il ne valide pas toutes les superpositions translucides ni les couleurs arbitraires de l’utilisateur. Le mode Windows reprend Ciel ou Nuit.

La sonde Windows du build-test mesure le premier handle de fenêtre principale observé par scrutation toutes les 25 ms sur le runner, hors installation. Le contenu peut encore se charger. Après 10 s, échantillon de l’arbre de processus et somme des working sets (pages partagées potentiellement comptées plusieurs fois). Après fermeture normale, vérification des PID échantillonnés à trois secondes. Aucune conclusion générale sur les fuites ou le délai sur un autre PC. [Mesures utilisateur](../test-0.5.0.md).

Contrôle complémentaire en anglais sur données simulées à 840, 960, 1220 et 2000 px, tailles 14 et 18 px. Aucun débordement horizontal constaté sur les conteneurs examinés. Les libellés de gestion manuelle de Codex et de taille de sortie, encore en français pendant ce contrôle, ont été corrigés et ajoutés au test de traduction.

## Résultat publié · 35bcdcc

[Runner Windows](https://github.com/Alln13k/Roomify/actions/runs/49377544723), un lancement sans identifiants. Fenêtre principale détectée après 144 ms. À dix secondes, sept processus, somme des working sets de 390 868 992 octets. Aucun des sept PID encore présent trois secondes après fermeture. La fin du chargement de WebView2 et un tour connecté restent à mesurer par Allan.

Même protocole Chromium sur la version finale, sans campagne visuelle parallèle. Assets bruts 6 180 233 octets. Cinq durées de 340,7 / 369,1 / 361,7 / 327,4 / 323,4 ms pour les 200 messages, médiane 340,7 ms. Vite conserve un avertissement de taille. Vérifications en anglais répétées après corrections aux quatre largeurs et deux tailles de police, sans débordement des conteneurs vérifiés.

156 captures à 840, 1220 et 2000 px, 13 états par largeur et par palette. Contraste minimal des paires testées de 6,81 (Ciel), 8,25 (Nuit), 9,54 (Black) et 9,42 (Personnalisé avec couleurs initiales), arrondi inférieur au centième. Les captures françaises précèdent la dernière correction des libellés anglais. La mention des tests de ces couleurs ne vaut pas certification WCAG.

## Build de travail 1669090

Linux x64, Chromium 156.0.8078.79 sans fenêtre, build Vite de production. Lancer `npm run build`, puis `npx vite preview --host 127.0.0.1 --port 4174 --strictPort` et dans un autre terminal `CHROMIUM=/usr/bin/chromium node scripts/measure-browser.mjs`. Cinq nouveaux contextes, écran Black à 1220 × 900, cinq comptes simulés. Premier contenu peint depuis la navigation, puis 120 intervalles entre rappels requestAnimationFrame après apparition de l’orbe, puis tas JS utilisé selon CDP. Temps en ms.

| Essai | Premier contenu | Intervalle médian |  p95 | Tas JS en octets |
| ----- | --------------: | ----------------: | ---: | ---------------: |
| 1     |            1892 |                50 | 83,3 |          6079480 |
| 2     |            2256 |              33,4 |  100 |          6056228 |
| 3     |            1972 |              16,7 |   50 |          6054876 |
| 4     |             960 |              33,3 | 83,4 |          6062988 |
| 5     |            1580 |              16,7 | 66,7 |          6081340 |

Médiane du premier contenu à 1892 ms. Un essai dépasse deux secondes. Les intervalles varient fortement sur ce serveur partagé. Il reste à mesurer la fenêtre native, la mémoire totale de WebView2 et la fluidité sur GPU Windows. Ces essais courts ne permettent aucune conclusion sur l’endurance.

[Runner Windows GitHub Actions](https://github.com/Alln13k/Roomify/actions/runs/49573818471), un seul essai avec scripts/measure.ps1. Fenêtre principale détectée en 124 ms, sans garantie que le contenu soit prêt. Après dix secondes, sept processus, somme des jeux de travail de 389 955 584 octets (pages partagées potentiellement comptées plusieurs fois). Trois secondes après fermeture, aucun des processus échantillonnés encore présent. Aucun compte connecté.
