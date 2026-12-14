# Point de départ du 14 décembre 2026

[Stable 0.4.0](https://github.com/Alln13k/Roomify/releases/tag/v0.4.0), [publication Windows réussie](https://github.com/Alln13k/Roomify/actions/runs/49363986595), NSIS x64, signature et manifeste latest.json lu en 0.4.0. Aucun ticket ouvert, aucun nouveau bug fourni dans la consigne.

Le registre Rust providers/mod.rs et [la matrice](../providers.md) concordent. Codex partiel sous Windows (profil local limité à Codex également). Claude Code, Gemini, Cursor et OpenCode indisponibles pour raisons de confinement, droits ou isolation. MXC dépend de Windows. La reprise réelle, les commandes, les images et les diffs dépendent du compte et des événements émis. Le filtre de secrets est imparfait. Pas de changement du protocole, de la recherche SQLite (casse accentuée) ni des limites de trames. La validation utilisateur de la version ne documente pas chaque geste séparément.

Défaut reproduit dans Choice.test, Fin intercepté même dans une recherche sans résultat, index calculé à -1. Préserver le déplacement du curseur et ignorer la navigation dans une liste vide.

Pour 0.5, workflow manuel build-test (preview.yml) sur feat/v0.5 ou main. Artefact Roomify-test- suivi du SHA, vérification de signature puis installation silencieuse et lecture de version. Aucune publication dans ce workflow.
