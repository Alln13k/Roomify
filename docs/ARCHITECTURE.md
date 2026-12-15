## Branche de travail V1

Le catalogue décrit les capacités dans providers. Les API texte utilisent des origines compilées et des requêtes HTTPS sans redirection ou des ports locaux explicites. Le transport est distinct du lancement d'outils. Le dialogue d'export Markdown récupère une seule conversation et crée un nouveau fichier sans écrasement.

Room.tsx envoie la mission à start_room via IPC. room/mod.rs valide comptes, droits et modèles, conserve une réservation par compte et prépare un répertoire temporaire par tour. room/engine.rs borne le graphe de dépendances, les délais, la concurrence et les reprises. Les événements du canal alimentent la vue et le journal en mémoire. stop_room déclenche l'annulation. Le journal de la Room n'est pas persisté. Voir [limites de la revue](roomify-mode.md).

# Architecture

**Règle permanente dès le portage de v0.8.0-rc.2** — Maintenir et compiler Windows x64, macOS Intel x86_64 et Linux x86_64 à chaque évolution. Lire le [contrat des plateformes](PLATFORMS.md). Exiger les trois CI vertes sur le même commit avant fusion ou livraison. Les ports Mac et Linux restent expérimentaux jusqu’à validation réelle.

Tauri 2 héberge une interface React/TypeScript/Vite sur WebView2, WKWebView ou WebKitGTK et un cœur Rust partagé. `frontend/src/App.tsx` organise la navigation ; `features/accounts` regroupe catalogue, gestionnaire, service Tauri et état Zustand ; `ui.tsx`, `global.css` et `i18n.ts` portent l’interface et les libellés. Motion anime l’interface. Art.tsx charge Scene.tsx (Three.js et react-three-fiber) à la demande. Inspector.tsx présente les sorties. sound.ts gère la synthèse Web Audio.

`src-tauri/src/main.rs` configure les commandes et le plugin de mise à jour. `commands.rs` orchestre les opérations ; `accounts.rs` et `database.rs` gèrent métadonnées et migrations SQLite ; `environment.rs` construit les dossiers isolés ; `process.rs` supervise les enfants directs ; `secrets.rs` utilise le trousseau Windows. `providers/` contient le registre, le trait générique et l’adaptateur Codex. Voir [providers.md](providers.md).

Les migrations numérotées sont dans `src-tauri/migrations`, les capacités Tauri dans `src-tauri/capabilities`, la configuration et la CSP dans `tauri.conf.json`, les scripts dans `scripts/`, les workflows dans `.github/workflows/`. Projects.tsx et workspace.rs gèrent les projets. Conversation.tsx, conversation.rs et providers/session.rs gèrent les tours Codex et le flux IPC. Détails et limites dans [problèmes connus](KNOWN_ISSUES.md).

## Reprise 0.8.0-rc.2 · frontière des adaptateurs

Le registre fournit les capacités et les opérations par compte. Le cœur conserve le paquet de reprise manuelle, la persistance et le suivi des processus. Actuellement prepare_turn et stream_turn distinguent texte et app-server. Un autre client doit ajouter son propre transport côté providers, sans se faire passer pour Codex ni être envoyé par défaut vers app-server. Une définition texte ne constitue pas un adaptateur officiel. Ne jamais identifier un compte en lisant ses fichiers de connexion.
