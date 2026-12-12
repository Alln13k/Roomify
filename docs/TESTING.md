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

Sur le travail `83b4122`, 26 tests Rust Linux et 12 tests frontend ont réussi. La CI Windows correspondante a réussi avec 16 tests Rust et 12 frontend ; l’écart provient notamment des tests conditionnés par plateforme. La construction NSIS signée et la vérification du sous-système graphique ont réussi sur Windows Actions. Les tests de connexions et isolation avec doublures sont simulés. Le binaire officiel Codex Linux 0.177.3 a été interrogé sans connexion réelle, voir [recherches](codex-research.md).

L’utilisateur a confirmé le passage 0.1.0 → 0.1.1. Aucun résultat de test réel 0.2.0 à deux comptes n’a encore été communiqué. Suivre [test-0.2.0.md](test-0.2.0.md), puis consigner les observations précises sans secrets. L’inspection visuelle Chromium avec données simulées ne valide pas le rendu natif Windows. Les mesures de performances et d’accessibilité réelles restent à mener.
