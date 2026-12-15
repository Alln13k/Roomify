# Limites du jalon 4

Correction sur feat/providers · recherche Unicode des titres et messages avec conservation des accents. La limitation de casse ci-dessous est historique.

Le test réel à deux comptes portait sur la rc.2 de 0.2.0. Les échanges avec un compte réel, la reprise et les protections de 0.3.0 restent à tester sur Windows. Les conversations nécessitent une vérification ChatGPT en ligne. Les clés API seules ne permettent pas cette vérification. La recherche SQLite est sensible à la casse sur certains caractères accentués. Les sorties et diffs temporaires dépendent des événements de la CLI. Les sessions très longues peuvent dépasser les plafonds de trames. Voir [protocole](providers.md).

## Historique du jalon 3

- Le test utilisateur de la rc.2 du jalon 3 a confirmé l’isolation et la déconnexion indépendante de deux comptes Windows.
- Codex CLI stable 0.57.0 est le minimum de la rc.2. La provenance du binaire doit être vérifiée par l’utilisateur avant approbation ; le hachage détecte ensuite les changements, sans prouver l’origine.
- L’état enregistré localement n’est pas toujours une preuve de connexion réseau ; les quotas ne sont pas affichés. Les processus enfants directs sont suivis ; le comportement des descendants indépendants et après arrêt brutal reste à vérifier.
- La pré-release contient `.exe` et `.sig`, sans `latest.json`. Elle n’est pas proposée par le canal stable. Le manifeste préparatoire de l’artefact Actions vise la future release stable. Pour la rc.1, le téléchargement de cet artefact depuis le cloud a répondu HTTP 403 ; GitHub a signalé le build et la vérification réussis.
- État historique du jalon 3, déclaration de métadonnées uniquement. Voir le contrat v3 dans providers.md pour la candidate 0.8. Claude Code, Gemini, Cursor, conversations et changement à chaud restent à venir.
- L’interface a été inspectée dans Chromium avec des données simulées ; le rendu natif Windows et les performances réelles ne sont pas validés. Voir [tests](TESTING.md).
