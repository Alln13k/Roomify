> **Branche de développement 1.0** · [Plan](docs/V1_PLAN.md) · [Test des fournisseurs](docs/test-1.0.0.md) · [Room en Plan](docs/test-room.md). Les nouveautés de cette branche ne font pas partie de la [stable 0.8.1](https://github.com/Alln13k/Roomify/releases/tag/v0.8.1). La Room expérimente une revue textuelle de deux à huit agents. Les contributions circulent entre les comptes sélectionnés et peuvent être facturées. Aucun projet n'est transmis à la Room. Les captures Chromium utilisent des données de test.

# Roomify

[Dernière version stable](https://github.com/Alln13k/Roomify/releases/latest) · [Compatibilité](docs/providers.md) · [Essais](docs/test-0.8.0.md) · [Plateformes](docs/PLATFORMS.md)

Roomify regroupe vos projets et vos comptes IA. Vérifiez le résumé avant tout changement de compte. Dans une discussion ordinaire, le changement de compte reste manuel. Dans la [Room expérimentale](docs/V1_STATUS.md), un tour sans réponse peut être réattribué à un autre compte sélectionné dans l’équipe en cas de limite ou de déconnexion. **Accès complet peut modifier ou supprimer les fichiers du projet sans nouvelle confirmation.**

**Branche de développement uniquement.** Sur [v1/provider-tools](https://github.com/Alln13k/Roomify/tree/v1/provider-tools), le catalogue intègre 15 logos locaux et six installateurs Windows x64. OpenCode Console utilise une clé par profil. Huit fournisseurs proposent un agent de projet expérimental via Codex CLI sur les modèles compatibles Responses et outils. Voir les [capacités et limites](docs/providers.md). La connexion native Cursor, Freebuff et OpenCode, l’agent Gemini ACP et les installations intégrées hors Windows restent reportés.

La série 0.8 propose Codex et Gemini par clé AI Studio en texte seul. Sous Windows x64, les terminaux Claude Code et Antigravity sont limités aux versions vérifiées. Cursor et OpenCode restent reportés. Les ports macOS Intel, Apple Silicon et Linux amd64 sont expérimentaux. Les DMG portent une signature ad hoc sans notarisation Apple.

## Mises à jour

Depuis la 0.8.0 sur macOS ou Linux, installer manuellement la 0.8.1 une fois. Sur Mac, copier Roomify dans Applications avant de l’ouvrir. Sous Linux, garder le format DEB ou utiliser l’AppImage dans un dossier accessible en écriture et la rendre exécutable. Le DEB peut demander les droits d’administration lors de l’installation. Windows peut déjà proposer la 0.8.1 depuis la 0.8.0.

À partir de la 0.8.1, Roomify recherche les versions stables au démarrage puis toutes les six heures. Dans Paramètres → Mises à jour, lancer une recherche manuelle ou choisir « Plus tard ». Seul un clic sur « Mettre à jour » déclenche le téléchargement, la vérification de signature, l’installation et la relance. Enregistrer ses travaux avant de confirmer.

[Essai Mac Intel](docs/test-mac-intel.md) · [Essai Linux](docs/test-linux.md) · [Pré-release Windows rc.2](https://github.com/Alln13k/Roomify/releases/tag/v0.8.0-rc.2) · [Captures de démonstration](docs/design/captures/rc2/)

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
