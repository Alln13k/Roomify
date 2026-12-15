# Mode Roomify · proposition expérimentale pour 1.1

Étude à mener en F. Aucun agent livré. La [documentation app-server](https://developers.openai.com/codex/app-server/) est le point de départ pour contrôler, version par version, plusieurs fils concurrents sur un même compte, les limites, l’interruption, les approbations et la reprise. Ne pas déduire une garantie de concurrence de la seule existence des fils.

1. Option éteinte par défaut. Expliquer risques et coûts avant activation. Exiger Git, proposer son initialisation avec accord distinct. Orchestrateur en Plan. Montrer les instructions, tâches et dépendances pour modification et validation.
2. Afficher comptes choisis, coût estimé et plafonds de durée, tours et jetons. Trois agents par défaut, aucune rotation de comptes. Accord explicite avant lancement.
3. Une branche et un worktree par tâche depuis le même commit. Le bac à sable officiel doit interdire toute écriture dans le dossier principal, les autres copies et les métadonnées Git partagées. Un worktree seul ne garantit pas cette isolation. Aucun Accès complet.
4. Afficher activité expurgée et fichiers par agent, boîte d’approbation attribuée, arrêt global. Relecteur en lecture seule, analyse des conflits puis revue des diffs par Allan avant chaque fusion.
5. Fermer les processus, préserver les travaux non fusionnés sur branches et nettoyer les copies identifiées sans supprimer de modifications non sauvegardées. Tester en environnement jetable avec agents simulés uniquement en tests, y compris crash, plafonds, refus, conflits et annulation.
