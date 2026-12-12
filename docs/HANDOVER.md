# Passation du jalon 3

La [rc.2](https://github.com/Alln13k/Roomify/releases/tag/v0.2.0-rc.2) est publiée et sa signature vérifiée. Le dernier jalon validé reste le jalon 2 (mise à jour 0.1.0 → 0.1.1). Le test Windows rc.1 a révélé un ajout sans retour visible et le refus de Codex standalone 0.173.0. Le commit `c926a12` corrige l’assistant, les groupes, la détection et les diagnostics. Le seuil 0.57.0 correspond au protocole utilisé. Voir [état et publication](PROJECT_STATUS.md), [preuves](TESTING.md) et [recherches](codex-research.md).

Aucune modification fonctionnelle en cours au moment de cette passation documentaire ; vérifier `git status -sb` et les commits distants, surtout après interruption. Le dossier local peut ne pas contenir tous les tags distants ; vérifier avec GitHub. Les modules sont décrits dans [ARCHITECTURE](ARCHITECTURE.md) et [providers.md](providers.md).

## Suite précise

1. Attendre le résultat de l’utilisateur sur [la procédure Windows à deux comptes](test-0.2.0.md). L’installateur RC s’installe manuellement ; le canal stable ne la propose pas.
2. S’il signale une erreur, reproduire et corriger dans le périmètre du jalon 3, puis refaire les tests appropriés. Vérifier indépendance des comptes, persistance, déconnexion, reconnexion et suppression.
3. Après validation réelle et autorisation de publication stable, suivre [releasing.md](releasing.md), vérifier les artefacts et le passage 0.1.1 → 0.2.0. Ne pas supposer que le manifeste préparatoire de l’artefact RC est une release stable.
4. Attendre une instruction avant le jalon 4.

Les tests locaux et CI Windows sont résumés dans [TESTING](TESTING.md). Pour la rc.1, un téléchargement d’artefact Actions depuis le cloud a échoué avec HTTP 403 ; le workflow Windows a néanmoins validé la signature durant la construction. Le test utilisateur réel, le rendu natif et la mise à jour vers 0.2.0 restent à effectuer. Le contrôle historique des secrets et les limites de sauvegarde sont documentés dans [SECURITY](SECURITY.md). Les décisions et limitations sont dans [DECISIONS](DECISIONS.md) et [KNOWN_ISSUES](KNOWN_ISSUES.md).
