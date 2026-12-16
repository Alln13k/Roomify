# Audit d’interface avant migration

[main au départ](https://github.com/Alln13k/Roomify/tree/c8c2fef7c0cf7e53305450540cccfc386581035d) = [stable 1.0.0](https://github.com/Alln13k/Roomify/releases/tag/v1.0.0). Le [manifeste public](https://github.com/Alln13k/Roomify/releases/latest/download/latest.json) répond avec 1.0.0. Sur les [releases GitHub](https://api.github.com/repos/Alln13k/Roomify/releases?per_page=100), 18 pré-releases et zéro fichier latest.json parmi elles. Le README évoque encore 0.8.1. La branche de migration part de la stable. Aucun tag de migration.

## Contrats actuels

| Vue                                  | Commandes IPC et services                                                                                                                                       | Retour                                                                         |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Discussion, rail, recherche, palette | workspace (projets, historique, épinglage, contexte), export_markdown                                                                                           | instantanés et actions clavier                                                 |
| Composeur et inspecteur              | ask, control, full_access, attachment, project_image, build_diagnostic                                                                                          | Channel de fragments, activité et approbations, roomify-progress, roomify-drop |
| Bascule                              | workspace (transfer, suggest, threshold), check_account_status                                                                                                  | résumé éditable et confirmation                                                |
| Comptes et catalogue                 | list_accounts, list_providers, refresh_catalog, check_account_status, rename_account, reorder_accounts, set_account_enabled, disconnect_account, remove_account | réponses et store Zustand                                                      |
| Assistant                            | create_account, authenticate_account, cancel_authentication, import_text_provider, installation_help, discover_provider_tools, approve_provider_tool            | état du profil et rafraîchissement                                             |
| Roomify                              | start_room, stop_room                                                                                                                                           | Channel par mission, file, lancement, limite, livraison                        |
| Paramètres et outils                 | portable_archive, revoke_terminal, tool_update                                                                                                                  | roomify-restored, roomify-tool-progress, préférences locales                   |
| À propos et mise à jour              | open_issues, open_repository, plugin updater, diagnose_update_server, restart_after_update                                                                      | progression de téléchargement                                                  |
| Première ouverture                   | consentement local                                                                                                                                              | roomify.terms                                                                  |

Sources dans frontend/src et src-tauri/src/main.rs. Le banc remplace l’IPC par des données de test. Il ne valide pas les comptes ni Windows.

## Room

Dans src-tauri/src/room/engine.rs, 2 à 8 agents, 1 à 3 tours parallèles, 30 à 1 800 secondes. Premier agent, contributions dépendantes puis synthèse. Une file par compte. Room.tsx et TeamView.tsx affichent objectif, équipe, roue ou grille, journal en mémoire et arrêt. Un seul nœud correspond à une préparation. Pas de mission solo. Pas de worktrees, de fusion, de boîte d’autorisations de Room ni de restauration durable dans ce parcours Plan. Les livraisons des tests sont simulées. Ne pas en déduire une exécution réelle.

**Écart critique.** Le routage Rust peut choisir un autre profil si le profil affecté est indisponible. Je propose avant toute modification moteur de suspendre la tâche et d’ajouter une commande de confirmation avec aperçu du contexte, refus et expiration. Ne pas se contenter d’un avertissement après envoi. Les événements de lecture, écriture et fusion ne peuvent pas être déduits des livraisons.

## État visuel initial

![Données de test, Chromium](avant.jpg)

À 840 px, les catégories inactives sont difficiles à découvrir. Les lignes de compte tronquent les noms très tôt. L’inspecteur comprime la lecture. Le catalogue laisse les longues descriptions occuper plusieurs lignes. Paramètres combine rail, index et onglets. La palette ajoute une couche au-dessus de l’inspecteur. À 840 et 1220 px, la composition à huit passe en grille. À 2000 px la roue déborde sous la ligne de flottaison. Les captures statiques ne permettent pas de noter la fluidité. Les 13 SVG Lobe ne constituent pas une preuve d’autorisation de marque. Débordement généralisé non établi.

## Migration

Conserver la production actuelle derrière un choix interne de point d’entrée jusqu’à parité. Extraire d’abord les contrats des composants imbriqués App et Conversation. Tester séparément les préférences persistées, les canaux et les raccourcis. Remplacer les surfaces une à une, comparer les captures, tester les régressions puis retirer l’ancienne présentation. Conserver CSP et schéma. Supprimer la transition de largeur lors du remplacement. Réutiliser la validation NSIS isolée du workflow manuel, actuellement limitée à une autre branche. Aucune question bloquante pour le banc.
