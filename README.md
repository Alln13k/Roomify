# Roomify

**Règle permanente dès le portage de v0.8.0-rc.2** — Maintenir et compiler Windows x64, macOS Intel x86_64 et Linux x86_64 à chaque évolution. Lire le [contrat des plateformes](docs/PLATFORMS.md). Exiger les trois CI vertes sur le même commit avant fusion ou livraison. Les ports Mac et Linux restent expérimentaux jusqu’à validation réelle.

[Pré-release Windows v0.8.0-rc.2](https://github.com/Alln13k/Roomify/releases/tag/v0.8.0-rc.2) · [Essai Mac Intel](docs/test-mac-intel.md) · [Essai Linux x64](docs/test-linux.md) · [Test de l’interface](docs/test-0.8.0.md) · [Captures avec données simulées](docs/design/captures/rc2/). Les ports expérimentaux Mac et Linux prennent en charge Codex uniquement.

[Stable Windows 0.5.0](https://github.com/Alln13k/Roomify/releases/tag/v0.5.0) · [Test de mise à jour](docs/test-0.5.0.md) · [Compatibilité](docs/providers.md)
[Guide de la candidate 0.8.0-rc.1](docs/test-0.8.0.md) · Import de clients texte compatibles. Aucun service supplémentaire fourni. Voir les [fiches des fournisseurs](docs/providers.md).

Roomify organise les projets, comptes et discussions Codex sous Windows. Vérifiez le résumé avant tout changement de compte. Aucun renvoi automatique. Les autres services restent indisponibles. **Accès complet peut modifier ou supprimer les fichiers du projet sans nouvelle confirmation.** Utilisez un dossier jetable.

## Aperçu

La 0.5.0 garde l’interface 0.4 et améliore les sélecteurs, la taille du texte, les langues et les préférences de mouvement. [Captures Chromium sur données simulées](docs/design/captures) et [licences](THIRD_PARTY_NOTICES.md).

![Conversation en thème Nuit](docs/design/captures/Nuit-1220-conversation.png)
![Comptes en thème Black](docs/design/captures/Black-1220-comptes.png)
![Paramètres en thème Ciel](docs/design/captures/Ciel-1220-parametres.png)

## Installation

Télécharger la version stable sur [GitHub Releases](https://github.com/Alln13k/Roomify/releases/latest). Lancer le fichier NSIS `.exe`, choisir le dossier et vérifier les raccourcis du bureau et du menu Démarrer. L’installation cible l’utilisateur courant. WebView2 est nécessaire. Désinstaller via les applications installées de Windows.

La signature Tauri authentifie les mises à jour. Sans certificat Authenticode, Windows SmartScreen peut avertir que l’éditeur est inconnu. Vérifier la provenance du fichier. Ne jamais utiliser un binaire de développement pour une installation de production.

## Développement

Installer Node.js 24, Rust stable MSVC, les outils de compilation Visual Studio avec C++ et le SDK Windows, ainsi que WebView2. Voir les [prérequis Tauri](https://v2.tauri.app/start/prerequisites/).

```powershell
npm ci
npm run tauri -- dev
```

La commande `npm run dev` affiche uniquement le frontend. La fenêtre native et la mise à jour requièrent Windows. Pour construire sans publier, utiliser `npm run tauri -- build --no-bundle`. Voir le [guide de publication](docs/releasing.md) pour NSIS.

```powershell
npm run version:check
npm run format
npm run lint
npm test
npm run build
cd src-tauri
cargo fmt --check
cargo clippy --locked --all-targets -- -D warnings
cargo test --locked
```

## Architecture

- `frontend/src` contient React, Zustand pour les préférences visuelles persistées localement, Motion et les tokens CSS. Thèmes Windows, Nuit, Ciel, Black et Personnalisé, polices locales. Paramètres regroupe les préférences et la recherche manuelle de mises à jour.
- `src-tauri/src` initialise Windows, Mica si disponible et SQLite dans le dossier local de l’application. Les migrations SQL numérotées sont appliquées dans une transaction. Ajouter chaque nouveau fichier à la fin de MIGRATIONS, sans modifier les versions publiées.
- `src-tauri/capabilities` limite les commandes WebView à la fenêtre locale et à la mise à jour. Le manifeste de production utilise un point d’accès HTTPS fixe.
- [Ajouter un fournisseur](docs/providers.md) explique le contrat à implémenter, la priorité aux comptes et les limites de la configuration déclarative.
- `assets/branding/roomify.svg` est le logo source. Régénérer les icônes avec `npm run tauri -- icon assets/branding/roomify.svg -o src-tauri/icons`.

[Feuille de route](docs/ROADMAP.md) · [Index de la documentation](docs/README.md) · [Critères de validation](docs/jalons.md) · [Licence MIT](LICENSE) · [Changements](CHANGELOG.md)
