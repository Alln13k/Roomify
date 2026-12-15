## 1.0 · reprise bornée dans la Room Plan

Après le build de test 6ff0c8d, le moteur accepte une reprise avant le premier fragment de réponse en cas de limite ou de déconnexion signalée par le fournisseur. Les quotas déjà épuisés sont écartés. Le choix reste limité aux profils et modèles sélectionnés dans l'équipe et vérifiés au départ. Le rôle, l'objectif et les contributions filtrées sont conservés. Une erreur de permission, une réponse partielle ou l'absence de profil compatible ne déclenchent pas de nouvel essai. Le journal indique le profil de remplacement et le motif. Aucun changement de compte automatique dans la discussion ordinaire.

Validation par tests de moteur et d'interface uniquement. Pas de compte réel. La livraison de la Room complète reste reportée.

## V1 · moteur de revue en mode Plan

Branche v1/room après c7970d2. Graphe borné à 2–8 membres, un tour chacun. Mission et consignes explicites en JSON, contributions indépendantes après le chef, relecture après toutes les livraisons. Un seul envoi à la fois par compte, jusqu'à trois en parallèle, délai global et arrêt avec attente de destruction des tâches. Pas de projet monté. Dossier temporaire pour Codex Plan, Claude sans outils sur Windows, API texte sans fichiers. Toute demande d'autorisation arrête le parcours. Aucune écriture Build ni fusion. La reprise bornée décrite ci-dessus a été ajoutée ensuite sur v1/hardening.

Les commandes Rust sont reliées à la vue. La validation sur comptes réels reste à effectuer selon [le protocole de la Room](test-room.md).

## Archive · étude 1.1 antérieure à la décision V1

Les propositions suivantes donnent le contexte historique. Le plan V1 et les limites ci-dessus font foi.

Étude à mener en F. Aucun agent livré. La [documentation app-server](https://developers.openai.com/codex/app-server/) est le point de départ pour contrôler, version par version, plusieurs fils concurrents sur un même compte, les limites, l’interruption, les approbations et la reprise. Ne pas déduire une garantie de concurrence de la seule existence des fils.

1. Option éteinte par défaut. Expliquer risques et coûts avant activation. Exiger Git, proposer son initialisation avec accord distinct. Orchestrateur en Plan. Montrer les instructions, tâches et dépendances pour modification et validation.
2. Afficher comptes choisis, coût estimé et plafonds de durée, tours et jetons. Trois agents par défaut, aucune rotation de comptes. Accord explicite avant lancement.
3. Une branche et un worktree par tâche depuis le même commit. Le bac à sable officiel doit interdire toute écriture dans le dossier principal, les autres copies et les métadonnées Git partagées. Un worktree seul ne garantit pas cette isolation. Aucun Accès complet.
4. Afficher activité expurgée et fichiers par agent, boîte d’approbation attribuée, arrêt global. Relecteur en lecture seule, analyse des conflits puis revue des diffs par Allan avant chaque fusion.
5. Fermer les processus, préserver les travaux non fusionnés sur branches et nettoyer les copies identifiées sans supprimer de modifications non sauvegardées. Tester en environnement jetable avec agents simulés uniquement en tests, y compris crash, plafonds, refus, conflits et annulation.
