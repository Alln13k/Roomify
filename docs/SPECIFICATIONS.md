# Spécifications du projet

**Règle permanente dès le portage de v0.8.0-rc.2** — Maintenir et compiler Windows x64, macOS Intel x86_64 et Linux x86_64 à chaque évolution. Lire le [contrat des plateformes](PLATFORMS.md). Exiger les trois CI vertes sur le même commit avant fusion ou livraison. Les ports Mac et Linux restent expérimentaux jusqu’à validation réelle.

Ce document synthétise le cahier des charges initial et ses modifications. Le texte intégral de la demande détaillée du jalon 3 est conservé dans [specifications/jalon-3.md](specifications/jalon-3.md). Le texte intégral initial n’est pas présent dans le dépôt. Cette synthèse ne prétend pas le reproduire mot pour mot. Une idée non définie reste hors feuille de route.

## Produit et sécurité

- Application Windows x64, Mac Intel et Linux x64 avec Tauri 2, cœur Rust, frontend React, TypeScript et Vite ; compilations natives obligatoires. Zustand gère l’état, Motion les animations, Three.js la future 3D ciblée. SQLite stocke les données locales, keyring les clés API et tracing les journaux.
- Catalogue et registre extensibles avec capacités déclarées, connexion officielle par compte prioritaire, clés API en option. Isolation par compte, sans extraction ni copie de jetons internes, API privées ou contournement de protections. Afficher les capacités indisponibles honnêtement.
- Projets liés à un dossier, conversations persistantes, contexte, instructions, streaming Markdown, code, diff et terminal, recherche, épingles et raccourcis. Le basculement doit conserver le contexte, même entre fournisseurs. Détection de limite avec proposition de confirmation ; automatisation désactivée par défaut.
- Paramètres d’apparence et d’accessibilité, français par défaut et structure pour l’anglais. Design actuel noir et blanc ; refonte future avec références fournies par l’utilisateur, puis thèmes et 3D mesurée. Lisibilité, contraste et performance restent prioritaires.
- Installateur NSIS par utilisateur, mises à jour Tauri signées avec consentement, progression et reprise sur erreur, migrations préservant les données. CI et releases Windows, versions synchronisées, documentation et tests. Voir [publication](releasing.md).

## Ordre et acceptation

[Roadmap et critères](ROADMAP.md). Le test réel à deux comptes est validé. La stable 0.3.0 est publiée et attend un essai complet. Les intégrations futures dépendent de mécanismes officiels compatibles ; documenter les limites sans contournement. L’utilisateur a demandé une refonte complète au jalon 5 avec une direction graphite.
