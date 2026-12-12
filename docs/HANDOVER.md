# Jalon 3 — préparation de la rc.2

Le test Windows rc.1 a révélé un ajout sans retour visible et le refus de Codex standalone 0.173.0. Assistant modal, groupes, détection et diagnostics corrigés dans le code. Seuil de protocole 0.57.0. Tests locaux Linux réussis (28 Rust, 14 frontend). CI et publication rc.2 à vérifier. [Test réel à reprendre](test-0.2.0.md). Stable 0.1.1 inchangée.

## Historique rc.1

## Point de reprise

Version des fichiers 0.2.0 ; jalon 3 en attente de validation utilisateur ; dernier jalon explicitement confirmé : jalon 2, passage 0.1.0 → 0.1.1. Dernier commit fonctionnel `83b4122`, workflow de pré-release `fe9f42e`. Le commit documentaire qui contient ce fichier suit ces commits ; utiliser `git log -1` pour son identifiant exact. Dernière publication : [v0.2.0-rc.1](https://github.com/Alln13k/Roomify/releases/tag/v0.2.0-rc.1), pré-release, et dernière stable [v0.1.1](https://github.com/Alln13k/Roomify/releases/tag/v0.1.1).

Les travaux développés et leur niveau de vérification figurent dans [PROJECT_STATUS](PROJECT_STATUS.md). Aucune modification fonctionnelle en cours au moment de cette passation documentaire ; vérifier `git status -sb` et les commits distants, surtout après interruption. Le dossier local peut ne pas contenir tous les tags distants ; vérifier avec GitHub. Les modules sont décrits dans [ARCHITECTURE](ARCHITECTURE.md) et [providers.md](providers.md).

## Suite précise

1. Attendre le résultat de l’utilisateur sur [la procédure Windows à deux comptes](test-0.2.0.md). L’installateur RC s’installe manuellement ; le canal stable ne la propose pas.
2. S’il signale une erreur, reproduire et corriger dans le périmètre du jalon 3, puis refaire les tests appropriés. Vérifier indépendance des comptes, persistance, déconnexion, reconnexion et suppression.
3. Après validation réelle et autorisation de publication stable, suivre [releasing.md](releasing.md), vérifier les artefacts et le passage 0.1.1 → 0.2.0. Ne pas supposer que le manifeste préparatoire de l’artefact RC est une release stable.
4. Attendre une instruction avant le jalon 4.

Les tests locaux et CI Windows sont résumés dans [TESTING](TESTING.md). Un téléchargement d’artefact Actions depuis le cloud a échoué avec HTTP 403 ; le workflow Windows a néanmoins validé la signature durant la construction. Le test utilisateur réel, le rendu natif et la mise à jour vers 0.2.0 restent à effectuer. Le contrôle historique des secrets et les limites de sauvegarde sont documentés dans [SECURITY](SECURITY.md). Les décisions et limitations sont dans [DECISIONS](DECISIONS.md) et [KNOWN_ISSUES](KNOWN_ISSUES.md).
