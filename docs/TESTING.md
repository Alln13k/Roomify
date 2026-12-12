# Tests

Depuis la racine, commandes de référence :

```sh
npm run version:check
npm run format
npm run lint
npm test
npm run build
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo clippy --locked --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
cargo test --locked --manifest-path src-tauri/Cargo.toml
```

## Jalon 4

Phase A réussie sous Linux (29 Rust et 15 frontend) et Windows (20 Rust et 15 frontend). Phase B réussie sous Linux (32 Rust et 16 frontend) et Windows (24 Rust et 16 frontend). Le test officiel sans compte vérifie la négociation du modèle et des protections, la fermeture du Job Object et le nettoyage du répertoire temporaire. Contrôles Chromium avec IPC simulé à 840 × 590 et 1220 × 800. Voir [tests réels à effectuer](test-0.3.0.md).

## Jalon 3

Pour la rc.2 (`c926a12`), les contrôles ci-dessus ont réussi sous Linux (28 Rust, 14 frontend) et dans la [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49009807122) (19 Rust, 14 frontend). La CI installe le paquet npm officiel 0.173.0 dans un dossier temporaire. Le test canonical_windows_launch copie son exécutable dans un chemin Unicode avec espaces, contrôle le préfixe canonique étendu, calcule et revérifie l’empreinte, puis lance --version. Hors CI ce test requiert ROOMIFY_TEST_CLI pour exercer le binaire.

Comparaison Chromium sans compte à 960 × 600 et 1280 × 720, avec cinq fournisseurs simulés. Dans la rc.1 le clic central ajoutait un panneau sous l’état vide et le bouton Choisir du dernier fournisseur se trouvait sous la fenêtre. La rc.2 ouvre une modale et les clics barre latérale, en-tête, centre puis catalogue ont atteint le formulaire. L’absence de réaction sur le PC utilisateur reste à retester sous WebView2.

Sur le travail `83b4122`, 26 tests Rust Linux et 12 tests frontend ont réussi. La CI Windows correspondante a réussi avec 16 tests Rust et 12 frontend ; l’écart provient notamment des tests conditionnés par plateforme. La construction NSIS signée et la vérification du sous-système graphique ont réussi sur Windows Actions. Les tests de connexions et isolation avec doublures sont simulés. Le binaire officiel Codex Linux 0.177.3 a été interrogé sans connexion réelle, voir [recherches](codex-research.md).

L’utilisateur a confirmé le passage 0.1.0 → 0.1.1. Le test réel de deux comptes sur la rc.2 de 0.2.0 a été confirmé. Suivre [test-0.2.0.md](test-0.2.0.md), puis consigner les observations précises sans secrets. L’inspection visuelle Chromium avec données simulées ne valide pas le rendu natif Windows. Les mesures de performances et d’accessibilité réelles restent à mener.
