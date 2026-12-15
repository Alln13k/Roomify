# Bilan de la 0.6.0-rc.1

[Différence avec la stable 0.5.0](https://github.com/Alln13k/Roomify/compare/v0.5.0...v0.6.0-rc.1) · [Plan initial](V1_PLAN.md) · [Tests à effectuer](test-0.6.0.md)

La candidate a été publiée avant la clôture du plan initial de phase B. Ne pas la présenter comme une phase entièrement terminée. Aucun test utilisateur de cette version n’est déduit de sa publication.

## Ce qui change

| Point                  | État au tag efd1e9b                                                                                                                                | Contrôle                                                                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Historique             | Pages de 50 par identifiant de message. Affichage allégé hors écran. Les conteneurs et données déjà chargées restent en mémoire.                   | Charger les messages précédents et vérifier l’ordre. Le test SQLite ajoute une ligne entre deux pages.                                            |
| Code en direct         | Composants Markdown stables, retour à la ligne conservé et nettoyage de la coloration.                                                             | Tester une réponse contenant un bloc de code.                                                                                                     |
| Démarrage              | Comptes, licences et journal différés. Chargement du texte, animations et effets non entièrement audités.                                          | Fenêtre détectée à 220 ms sur le runner final. Pas de mesure de la disponibilité de la saisie sur le poste d’Allan.                               |
| SQLite                 | WAL et sauvegarde locale vérifiée avant migration d’une base existante. Index et transactions déjà présents réutilisés.                            | Pas de migration 007 → 007. Une copie de migration reste privée.                                                                                  |
| Export et restauration | Archive logique en clair et import transactionnel, sans liens de comptes ni sessions. Choix manuel des dossiers. Aucun remplacement de l’existant. | L’archive ne restaure ni instructions, réglages, pièces jointes, journaux d’activité, ni fils Codex. Ce n’est pas une copie intégrale de la base. |
| CLI                    | Le premier lancement proposait déjà la mise à jour. Un champ de politique absent bénéficie maintenant du même défaut.                              | Installation neuve et profil existant à distinguer.                                                                                               |
| Endurance et visuel    | Défilement simulé interrompu à la demande d’Allan après une heure. 270 contrôles de largeur, captures Chromium et menus.                           | [Protocole](performance.md) et [limitations](design-review.md). Aucune garantie de plusieurs heures sans fuite ni de rendu Windows natif.         |

## Déjà présent avant la 0.6

Reprise officielle du fil, pièces jointes par référence, résumé avant changement manuel, fenêtre de quota de cinq heures par durée, vérification des comptes au lancement et sur demande. Le gestionnaire charge la liste indépendamment des contrôles de connexion. La conversation relance un contrôle ciblé en cas de déconnexion. Les options de réduction des animations et les profils ne sont pas des nouveautés de la 0.6.

## Points encore ouverts du plan B

Reprise après arrêt brutal, veille et perte réseau à éprouver, détection et restauration guidée d’une base corrompue, export de diagnostic dans un fichier et rotation des journaux, regroupement des flux IPC, pause et conversion de toutes les animations, essais natifs Windows, mesures de consommation avec et sans optimisation. Le bouton de copie du diagnostic existait déjà. La restauration d’une archive nécessite que l’application puisse démarrer. Les compteurs du fil en cours de développement sur la branche 0.7 ne figurent pas dans le tag 0.6.

## Comptes d’autres fournisseurs

La version 0.6 permet plusieurs comptes Codex. Le [registre au tag](https://github.com/Alln13k/Roomify/blob/v0.6.0-rc.1/src-tauri/src/providers/mod.rs) n’active aucun adaptateur Claude Code, Gemini, Cursor ou OpenCode. Le [profil personnalisé v2](https://github.com/Alln13k/Roomify/blob/v0.6.0-rc.1/src-tauri/src/providers/custom.rs) n’accepte que codex.exe, CODEX_HOME et app-server. Modifier la configuration ne débloque pas les autres services. La phase D doit réexaminer les conditions et le confinement avant ajout de tout adaptateur. Voir [étude antérieure](providers.md).
