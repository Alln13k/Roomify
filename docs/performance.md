# Mesures intermédiaires · phase B

## Candidate Windows

Sur le [build final efd1e9b](https://github.com/Alln13k/Roomify/actions/runs/49544558028), même protocole sous Windows. Fenêtre à 220 ms, sept processus, working sets cumulés de 402 399 232 octets, zéro PID échantillonné présent trois secondes après fermeture.

Sur [GitHub Actions Windows, commit 5d0e018](https://github.com/Alln13k/Roomify/actions/runs/49534760256), après installation NSIS silencieuse, scripts/measure.ps1 relève la fenêtre principale au bout de 162 ms par scrutation toutes les 25 ms. Au repos après dix secondes, sept processus et 388 321 280 octets de working sets cumulés (pages partagées potentiellement comptées plusieurs fois). Aucun des sept PID encore présent trois secondes après fermeture normale. Un lancement sur runner sans compte. Mesurer séparément la disponibilité de la saisie et le matériel d’Allan.

Sur le même commit avec Linux x64 et Node 24.22.3, `npm run build` puis `node scripts/bundle-size.mjs` donnent une entrée de 736 121 octets (241 714 gzip) et 6 185 930 octets pour les ressources. L’avertissement Vite au-dessus de 500 ko subsiste.

## Défilement

Seconde exécution avec les mêmes paramètres, arrêt demandé par Allan après environ une heure. Dernier échantillon à 3 602 038 ms, cycle 6 176. Tas JS après collecte de 11 285 336 octets au premier cycle et 12 002 888 au dernier. Au cycle 2 901, 11 965 008 octets. Pas d’erreur observée avant interruption. Fin volontaire par SIGINT, aucun résultat final de deux heures. Le test ne mesure pas la mémoire native ou le GPU.

Sur Linux x64, Chromium 156.0.8078.79, build Vite servi avec `npx vite preview --host 127.0.0.1 --port 4173 --strictPort`. Dans un autre terminal, `CHROMIUM=/usr/bin/chromium SECONDS_TO_TEST=90 node scripts/endurance.mjs`. Deux mille messages et pagination simulés, 1220 × 900, mouvement réduit. Le test atteint réellement les deux extrémités, vérifie moins de 100 articles après stabilisation et relève le tas JS après collecte forcée tous les 25 cycles. Premier essai de 90 152 ms · 132 cycles, maximum échantillonné de 12 articles, tas de 11 291 152 octets au cycle 1 à 11 683 032 au cycle 126. Les conteneurs de mesure restent montés. Ni test SQLite ni certification d’absence de fuite. Durée par défaut du script sans variable · deux heures.

Linux x64, Node 24.22.3, dépendances du verrou de la 0.5.0. Sur 8ffbbf9 puis sur la branche perf/v0.6.0 avec le même journal des changements embarqué, lancer `npm run build` puis `node scripts/bundle-size.mjs`. Le script lit le module référencé par index.html et additionne les fichiers directement dans dist/assets. Pour rejouer la référence, utiliser le script de la branche B sur le build de référence. Un nouveau texte du journal peut modifier les tailles.

| Mesure en octets                      |   Avant | Après découpage |
| ------------------------------------- | ------: | --------------: |
| Entrée JS brute                       |  776349 |          732408 |
| Entrée JS gzip, comparaison seulement |  252259 |          240423 |
| Tous les fichiers assets              | 6180579 |         6181623 |

Comptes, licences et journal différés. L’entrée reste au-dessus de 500 ko, comme le fragment C++ différé de 785490 octets. L’augmentation totale de 1044 octets interdit de conclure à une réduction de la distribution. Aucune mesure de latence ou de mémoire ne découle de ces tailles.

À mesurer sur Windows avec le même poste et le même projet avant et après B. Séparer lancement à froid et cinq lancements à chaud, lever de fenêtre et disponibilité de la saisie. Noter médiane et maximum, RAM de l’arbre après 10 s et après plusieurs heures, nombre de processus après fermeture. Vérifier la cible de deux secondes, les pertes de trames et les mouvements du défilement sur plusieurs milliers de messages. Aucun de ces budgets n’est validé ici.
