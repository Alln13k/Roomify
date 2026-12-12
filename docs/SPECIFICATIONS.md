# Spécifications du projet

Ce document synthétise le cahier des charges initial et ses modifications. Le texte intégral de la demande détaillée du jalon 3 est conservé dans [specifications/jalon-3.md](specifications/jalon-3.md). Le texte intégral initial et un cahier des charges détaillé du mode multi-agents ne sont pas présents dans le dépôt ; cette synthèse ne prétend pas les reproduire mot pour mot.

## Produit et sécurité

- Application Windows x64 Tauri 2, cœur Rust, frontend React, TypeScript et Vite ; portabilité ultérieure possible. Zustand gère l’état, Motion les animations, Three.js la future 3D ciblée. SQLite stocke les données locales, keyring les clés API et tracing les journaux.
- Catalogue et registre extensibles avec capacités déclarées, connexion officielle par compte prioritaire, clés API en option. Isolation par compte, sans extraction ni copie de jetons internes, API privées ou contournement de protections. Afficher les capacités indisponibles honnêtement.
- Projets liés à un dossier, conversations persistantes, contexte, instructions, streaming Markdown, code, diff et terminal, recherche, épingles et raccourcis. Le basculement doit conserver le contexte, même entre fournisseurs. Détection de limite avec proposition de confirmation ; automatisation désactivée par défaut.
- Paramètres d’apparence et d’accessibilité, français par défaut et structure pour l’anglais. Design actuel noir et blanc ; refonte future avec références fournies par l’utilisateur, puis thèmes et 3D mesurée. Lisibilité, contraste et performance restent prioritaires.
- Installateur NSIS par utilisateur, mises à jour Tauri signées avec consentement, progression et reprise sur erreur, migrations préservant les données. CI et releases Windows, versions synchronisées, documentation et tests. Voir [publication](releasing.md).

## Ordre et acceptation

[Roadmap et critères](ROADMAP.md). Le test réel à deux comptes est validé. La stable 0.3.0 attend les tests du jalon 4 et une autorisation explicite. Les intégrations futures dépendent de mécanismes officiels compatibles ; documenter les limites sans contournement. L’utilisateur a demandé une refonte complète au jalon 7 et de définir ensemble sa direction artistique.
