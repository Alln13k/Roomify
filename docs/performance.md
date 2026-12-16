# Profil Mac et historique · v1/mac-performance

Comparaison locale de deux builds Vite avec TAURI_ENV_PLATFORM=macos, avant (9b27022) et après, via Chromium 156 sous Linux. Pour reproduire, exécuter `CHROMIUM=/usr/bin/chromium node scripts/compare-history.mjs chemin/avant/dist chemin/apres/dist`. Cinq paires alternées. Fenêtre 1220 × 900, animations réduites, données de test, thème Nuit, historique de 200 messages. Le délai d’ouverture court du retour du jeu de données jusqu’à deux frames après insertion. Le test de saisie mesure une rafale synthétique de 20 événements input en attendant une microtâche après chacun. Il exclut le temps de peinture à l’écran et ne représente pas une latence de frappe physique.

| Mesure en ms       | Avant | Après |
| ------------------ | ----- | ----- |
| Ouverture, médiane | 446,8 | 277,5 |
| Rafale, médiane    | 1 516 | 49,1  |

Ouvertures avant 682,5 / 446,8 / 392,3 / 554,6 / 420,3 et après 204,8 / 277,5 / 301,1 / 258,7 / 287,6. Rafales avant 1 722,1 / 1 516 / 1 420 / 1 638,3 / 1 504,3 et après 37,2 / 49 / 49,1 / 89,8 / 80,8.

Contrôler sur Mac réel avec WebKit, en Automatique puis en Élevée, en branchant et débranchant le secteur. Comparer repos, saisie, défilement et flux. Ces chiffres ne mesurent ni le GPU Retina, ni la batterie, ni les éventuels plantages de la version de bureau.

# Windows x64 · installateurs de validation

Deux builds sur runners Windows GitHub Actions. Numéro temporaire 1.0.0-validation.1, aucune signature de mise à jour ni diffusion. Les deux installateurs ont passé la vérification GUI, l’installation silencieuse et la lecture de version. Les jobs de relecture ont comparé le SHA-256 du ZIP au digest GitHub et celui du NSIS au relevé SHA256SUMS.txt, sans réexécution.

| Code                                                                                         | Fenêtre | Processus | Mémoire cumulée après 10 s | PID échantillonnés encore présents 3 s après fermeture |
| -------------------------------------------------------------------------------------------- | ------: | --------: | -------------------------: | -----------------------------------------------------: |
| [6ff0c8d](https://github.com/Alln13k/Roomify/actions/runs/49679028536), avant bascule        |  243 ms |         7 |         407 568 384 octets |                                                      0 |
| [9264ddf](https://github.com/Alln13k/Roomify/actions/runs/49679159500), reprise Plan incluse |   86 ms |         7 |         387 698 688 octets |                                                      0 |

- [Archive du second build](https://github.com/Alln13k/Roomify/actions/runs/49678225770/artifacts/16945520670) · SHA-256 ZIP `83a5087ab61c960fddc8c978327463225849759df3540d28cbcf81b8e988d7cd`.
- Roomify_1.0.0-validation.1_x64-setup.exe de 9264ddf · SHA-256 `868538323601f699e5defc5f2af4389f9978273ad3cf633e55bba8001367cee4`.
- L’exécutable de 6ff0c8d porte le même nom. SHA-256 `69da14be7ac51f9982bdf61c5088ed0c6282ac48b45fe7067000dd6833672b09`. Ne pas confondre les versions.

Une observation par build, sans compte. scripts/measure.ps1 lance le binaire du dossier de compilation après vérification de l'installation. Il observe la présence d’une fenêtre par scrutation toutes les 25 ms. La saisie prête, l’absence de toute fuite et la disponibilité des CLI en session réelle restent à établir. La somme des working sets peut compter plusieurs fois les pages partagées.

# Room V1 · charge de rendu sur 9264ddf

Linux x64, Chromium 156.0.8078.79 sans interface graphique, conteneur limité à quatre CPU. Après `npm run build` et `npx vite preview --port 4215`, exécuter `CHROMIUM=/usr/bin/chromium ROOM_PERF=1 CAPTURES=/tmp/room-pressure node scripts/test-room.mjs`. Tests de géométrie réussis sur les 120 combinaisons. Les captures déjà suivies dans Git proviennent de la série précédente en mouvement réduit.

Le flux IPC simulé démarre après les contrôles de taille à 2000 × 1000, sans préférence de réduction de mouvement. Huit agents partagent un même compte fictif. Pour chaque thème, une revue séquentielle de 16 événements espacés de 300 ms, avec liens de livraison et texte de 2 400 caractères par contribution. Mesure des intervalles requestAnimationFrame sur environ cinq secondes.

| Thème        | Intervalles | Images/s moyennes | 95e centile en ms | Intervalles au-delà de 50 ms |
| ------------ | ----------: | ----------------: | ----------------: | ---------------------------: |
| Black        |         143 |              28,7 |                50 |                            7 |
| Nuit         |         268 |              53,2 |              16,8 |                            1 |
| Ciel         |         263 |              52,8 |              16,8 |                            1 |
| Personnalisé |         266 |              51,7 |              16,8 |                            1 |
| Windows      |         266 |              53,4 |              16,8 |                            1 |

La cible de 60 images/s reste ouverte. Une passe par thème dans cet ordre ne permet pas d’attribuer l’écart à Black. Le test mesure la cadence des callbacks du navigateur, sans GPU Windows, IPC natif, compte réel ni charge prolongée.

Build Vite Linux x64, Node 24.22.3, `node scripts/bundle-size.mjs`. Entrée index-C60Pgg_S.js de 756 844 octets, 249 278 sous gzip. Ressources totales 6 223 350 octets. L’avertissement de taille demeure.

# V1 · point intermédiaire sur v1/room

Après intégration de la Room, build Vite Linux x64, Node 24.22.3, `node scripts/bundle-size.mjs`. Entrée index-BKWX8WBP.js de 755 539 octets, 248 626 sous gzip. Ressources totales 6 219 829 octets. L'avertissement de taille Vite reste présent. Les essais de géométrie à huit agents ne mesurent ni les images par seconde ni la consommation native. Démarrage, mémoire, longues conversations et charge soutenue restent à mesurer.

# Mesures intermédiaires · phase B

## Candidate Windows

Sur [GitHub Actions Windows, commit 5d0e018](https://github.com/Alln13k/Roomify/actions/runs/49534760256), après installation NSIS silencieuse, scripts/measure.ps1 relève la fenêtre principale au bout de 162 ms par scrutation toutes les 25 ms. Au repos après dix secondes, sept processus et 388 321 280 octets de working sets cumulés (pages partagées potentiellement comptées plusieurs fois). Aucun des sept PID encore présent trois secondes après fermeture normale. Un lancement sur runner sans compte. Mesurer séparément la disponibilité de la saisie et le matériel d’Allan.

Sur le même commit avec Linux x64 et Node 24.22.3, `npm run build` puis `node scripts/bundle-size.mjs` donnent une entrée de 736 121 octets (241 714 gzip) et 6 185 930 octets pour les ressources. L’avertissement Vite au-dessus de 500 ko subsiste.

## Défilement

Sur Linux x64, Chromium 156.0.8078.79, build Vite servi avec `npx vite preview --host 127.0.0.1 --port 4173 --strictPort`. Dans un autre terminal, `CHROMIUM=/usr/bin/chromium SECONDS_TO_TEST=90 node scripts/endurance.mjs`. Deux mille messages et pagination simulés, 1220 × 900, mouvement réduit. Le test atteint réellement les deux extrémités, vérifie moins de 100 articles après stabilisation et relève le tas JS après collecte forcée tous les 25 cycles. Premier essai de 90 152 ms · 132 cycles, maximum échantillonné de 12 articles, tas de 11 291 152 octets au cycle 1 à 11 683 032 au cycle 126. Les conteneurs de mesure restent montés. Ni test SQLite ni certification d’absence de fuite. Durée par défaut du script sans variable · deux heures.

Linux x64, Node 24.22.3, dépendances du verrou de la 0.5.0. Sur 8ffbbf9 puis sur la branche perf/v0.6.0 avec le même journal des changements embarqué, lancer `npm run build` puis `node scripts/bundle-size.mjs`. Le script lit le module référencé par index.html et additionne les fichiers directement dans dist/assets. Pour rejouer la référence, utiliser le script de la branche B sur le build de référence. Un nouveau texte du journal peut modifier les tailles.

| Mesure en octets                      |   Avant | Après découpage |
| ------------------------------------- | ------: | --------------: |
| Entrée JS brute                       |  776349 |          732408 |
| Entrée JS gzip, comparaison seulement |  252259 |          240423 |
| Tous les fichiers assets              | 6180579 |         6181623 |

Comptes, licences et journal différés. L’entrée reste au-dessus de 500 ko, comme le fragment C++ différé de 785490 octets. L’augmentation totale de 1044 octets interdit de conclure à une réduction de la distribution. Aucune mesure de latence ou de mémoire ne découle de ces tailles.

À mesurer sur Windows avec le même poste et le même projet avant et après B. Séparer lancement à froid et cinq lancements à chaud, lever de fenêtre et disponibilité de la saisie. Noter médiane et maximum, RAM de l’arbre après 10 s et après plusieurs heures, nombre de processus après fermeture. Vérifier la cible de deux secondes, les pertes de trames et les mouvements du défilement sur plusieurs milliers de messages. Aucun de ces budgets n’est validé ici.
