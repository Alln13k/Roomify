# Roomify

[Validation Windows 0.4.0-validation.2](docs/NOTES_TESTEURS.md) · [Essai à deux comptes](docs/test-0.4.0.md) · [Compatibilité](docs/providers.md). La discussion conserve ses messages quand vous changez de profil Codex. Vérifiez le résumé avant tout partage. Aucun renvoi automatique. Les autres services restent indisponibles.

La [stable 0.3.0](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0) réunit les comptes Codex, les projets et les conversations. La [candidate 0.4.0-rc.6](docs/test-0.4.0-rc.6.md) précise pourquoi Codex revient en lecture seule et permet de vérifier chaque profil Windows. Les pré-releases s’installent manuellement.

La [pré-release Windows](https://github.com/Alln13k/Roomify/releases/tag/v0.4.0-validation.2) ajoute un journal d’activité repliable, les sorties de commandes, les diffs et les aperçus locaux. Plan reste initial. Build demande MXC par processus. **Accès complet permet de modifier et supprimer des fichiers dans le projet sans confirmation individuelle** après double accord. Travaillez dans un dossier de test sauvegardé. [Protocole de validation](docs/test-0.4.0.md).

## Aperçu

Diagnostic Build en RC6. Capture Chromium avec compte et réponses de Codex simulés.

![Diagnostic Build de la RC6 avec profil simulé](docs/images/roomify-rc6-diagnostic.png)

Captures Chromium de la RC5 en thème Black avec cinq comptes fictifs.

![Menu des comptes](docs/images/roomify-rc5-comptes.png)

![Paramètres et préférences de quota](docs/images/roomify-rc5-parametres.png)

[Licences de l’interface et des polices locales](THIRD_PARTY_NOTICES.md)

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

- `frontend/src` contient React, Zustand pour les préférences visuelles persistées localement, Motion et les tokens CSS. Thème sombre monochrome et police Inter embarquée. Les thèmes supplémentaires sont prévus ultérieurement. Paramètres regroupe les préférences et la recherche manuelle de mises à jour.
- `src-tauri/src` initialise Windows, Mica si disponible et SQLite dans le dossier local de l’application. Les migrations SQL numérotées sont appliquées dans une transaction. Ajouter chaque nouveau fichier à la fin de MIGRATIONS, sans modifier les versions publiées.
- `src-tauri/capabilities` limite les commandes WebView à la fenêtre locale et à la mise à jour. Le manifeste de production utilise un point d’accès HTTPS fixe.
- [Ajouter un fournisseur](docs/providers.md) explique le contrat à implémenter, la priorité aux comptes et les limites de la configuration déclarative.
- `assets/branding/roomify.svg` est le logo source. Régénérer les icônes avec `npm run tauri -- icon assets/branding/roomify.svg -o src-tauri/icons`.

## Jalons

| Jalon | Version | Livrable                                                                                                |
| ----- | ------- | ------------------------------------------------------------------------------------------------------- |
| 1     | 0.1.0   | Fondations Windows, CI, NSIS et vérification manuelle                                                   |
| 2     | 0.1.1   | Lancement sans console, espace de travail sobre, paramètres et mise à jour intégrée testée depuis 0.1.0 |
| 3     | 0.2.0   | Registre générique, catalogue, capacités, comptes isolés, trousseau et Codex via ChatGPT                |
| 4     | 0.3.0   | Projets, conversations, historique, streaming, diff, terminal et commandes                              |
| 5     | 0.4.0   | Limites, basculement entre comptes et fournisseurs, Claude Code                                         |
| 6     | 0.5.0   | Gemini, Cursor et fournisseur personnalisé                                                              |
| 7     | 0.6.0   | Refonte complète de l’interface à partir de zéro                                                        |
| 8     | 0.7.0   | 3D, performances, accessibilité, thèmes, langues et optimisation                                        |

[Index de la documentation](docs/README.md) · [Critères de validation](docs/jalons.md) · [Licence MIT](LICENSE) · [Changements](CHANGELOG.md)
