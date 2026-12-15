# Mesures intermédiaires · phase B

Linux x64, Node 24.22.3, dépendances du verrou de la 0.5.0. Sur 8ffbbf9 puis sur la branche perf/v0.6.0 avec le même journal des changements embarqué, lancer `npm run build` puis `node scripts/bundle-size.mjs`. Le script lit le module référencé par index.html et additionne les fichiers directement dans dist/assets. Pour rejouer la référence, utiliser le script de la branche B sur le build de référence. Un nouveau texte du journal peut modifier les tailles.

| Mesure en octets                      |   Avant | Après découpage |
| ------------------------------------- | ------: | --------------: |
| Entrée JS brute                       |  776349 |          732408 |
| Entrée JS gzip, comparaison seulement |  252259 |          240423 |
| Tous les fichiers assets              | 6180579 |         6181623 |

Comptes, licences et journal différés. L’entrée reste au-dessus de 500 ko, comme le fragment C++ différé de 785490 octets. L’augmentation totale de 1044 octets interdit de conclure à une réduction de la distribution. Aucune mesure de latence ou de mémoire ne découle de ces tailles.

À mesurer sur Windows avec le même poste et le même projet avant et après B. Séparer lancement à froid et cinq lancements à chaud, lever de fenêtre et disponibilité de la saisie. Noter médiane et maximum, RAM de l’arbre après 10 s et après plusieurs heures, nombre de processus après fermeture. Vérifier la cible de deux secondes, les pertes de trames et les mouvements du défilement sur plusieurs milliers de messages. Aucun de ces budgets n’est validé ici.
