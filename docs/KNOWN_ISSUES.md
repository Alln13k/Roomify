# Limites du jalon 4

La stable 0.2.0 a été validée à deux comptes. Les échanges avec un compte réel, la reprise et les protections de 0.3.0 restent à tester sur Windows. Les conversations nécessitent une vérification ChatGPT en ligne. Les clés API seules ne permettent pas cette vérification. La recherche SQLite est sensible à la casse sur certains caractères accentués. Les sorties et diffs temporaires dépendent des événements de la CLI. Les sessions très longues peuvent dépasser les plafonds de trames. Voir [protocole](providers.md).

## Historique du jalon 3

- La pré-release 0.2.0 n’a pas encore été testée avec deux vrais comptes Windows. L’isolation et la déconnexion indépendante sont des comportements à valider, pas une certification acquise.
- Codex CLI stable 0.57.0 est le minimum de la rc.2. La provenance du binaire doit être vérifiée par l’utilisateur avant approbation ; le hachage détecte ensuite les changements, sans prouver l’origine.
- L’état enregistré localement n’est pas toujours une preuve de connexion réseau ; les quotas ne sont pas affichés. Les processus enfants directs sont suivis ; le comportement des descendants indépendants et après arrêt brutal reste à vérifier.
- La pré-release contient `.exe` et `.sig`, sans `latest.json`. Elle n’est pas proposée par le canal stable. Le manifeste préparatoire de l’artefact Actions vise la future release stable. Pour la rc.1, le téléchargement de cet artefact depuis le cloud a répondu HTTP 403 ; GitHub a signalé le build et la vérification réussis.
- Le fournisseur personnalisé dispose d’un modèle et d’une validation inertes, pas d’import ni d’exécution opérationnelle. Claude Code, Gemini, Cursor, conversations et changement à chaud restent à venir.
- L’interface a été inspectée dans Chromium avec des données simulées ; le rendu natif Windows et les performances réelles ne sont pas validés. Voir [tests](TESTING.md).
