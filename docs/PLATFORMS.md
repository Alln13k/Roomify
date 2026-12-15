# Contrat de compatibilité permanent

Décision d’Allan à partir du portage de v0.8.0-rc.2. Ce contrat s’applique à toutes les versions suivantes. Les anciennes mentions « Windows uniquement » décrivent l’historique.

| Cible obligatoire  | Construction native | Paquet    | Données locales                                  |
| ------------------ | ------------------- | --------- | ------------------------------------------------ |
| Windows x64        | windows-latest      | NSIS      | %LOCALAPPDATA%/Roomify                           |
| macOS Intel x86_64 | macos-15-intel      | DMG       | ~/Library/Application Support/Roomify            |
| macOS ARM64        | macos-15            | DMG       | ~/Library/Application Support/Roomify            |
| Linux x86_64       | Ubuntu 24.04        | DEB amd64 | $XDG_DATA_HOME/Roomify ou ~/.local/share/Roomify |

## Avant chaque fusion et publication

1. Lire AGENTS.md, ce contrat et la passation. Conserver une interface partagée, isoler les dépendances natives. Pour chaque changement vérifier chemins, permissions, processus, authentification officielle, trousseau, WebView et dossiers protégés.
2. Sur le même commit, exiger la CI Windows et les workflows réutilisables macOS (Intel et Apple Silicon) et Linux. Un test Rust sous Linux ne remplace jamais une compilation du bureau. Un binaire ARM seul ne remplace jamais le binaire Intel. Si le runner change, conserver un contrôle x86_64 et signaler toute validation manquante.
3. Vérifier les paquets et leur SHA-256. Les artefacts de CI servent aux essais. Les joindre à une publication uniquement après les contrôles requis et l’autorisation correspondante. Garder NSIS et la signature Tauri sur Windows. Aucun manifeste de mise à jour pour les pré-releases. Ne jamais présenter la signature ad hoc comme une notarisation Apple.
4. Mettre à jour la matrice des limites et les résultats dans PROJECT_STATUS et HANDOVER. Distinguer compilation, démarrage automatique, test réel avec compte, validation humaine et publication. Bloquer la livraison si une cible obligatoire échoue.

## Périmètre du portage initial

Les Mac Intel, Apple Silicon et Linux utilisent le client Tauri partagé, Codex CLI natif, les profils séparés, Plan et Build avec validation de la politique et du bac à sable. Sur Mac, minimum déclaré macOS 13, essai CI macOS 15. Sous Linux, prévoir WebKitGTK 4.1, un portail de bureau et un trousseau Secret Service fonctionnels. Les méthodes de connexion réelles restent à tester sur chaque système. Les groupes de processus Unix ne garantissent pas la fermeture d’un descendant qui se détache.

Les adaptateurs de terminaux épinglés pour Windows, l’import de programmes Windows, MXC et l’accès complet restent réservés à Windows. Depuis la 0.8.1 les mises à jour intégrées couvrent aussi macOS Intel et Apple Silicon, Linux DEB et AppImage. Voir la [procédure de publication](releasing.md). Les commandes indisponibles sont masquées et leur accès IPC est bloqué.

## Reproduire les essais

- Mac Intel avec Xcode Command Line Tools, Node 24 et Rust stable. Exécuter npm ci puis npm run tauri -- build --target x86_64-apple-darwin --bundles app --ci. Le workflow macos-intel.yml crée et vérifie le DMG. Suivre [le test Mac](test-mac-intel.md).
- Linux avec Node 24 et Rust stable. Installer les paquets de linux.yml puis exécuter npm ci et npm run tauri -- build --bundles deb --ci. Suivre [le test Linux](test-linux.md).
- Windows selon [la procédure de publication](releasing.md). Vérifier que les versions, les tests et les protections du canal stable sont conservés.

## Premiers artefacts vérifiés

[CI 49615630376](https://github.com/Alln13k/Roomify/actions/runs/49615630376), commit 2de088d. Les téléchargements GitHub Actions nécessitent une connexion et expirent. Pour une nouvelle compilation, utiliser le SHA-256 livré avec le nouveau paquet.

| Fichier                 | SHA-256                                                            |
| ----------------------- | ------------------------------------------------------------------ |
| Roomify-Mac-Intel.dmg   | `dcf7a37cfbd5e7b021fd43b577e041f44ba799116605e7da1b08fc37ed214747` |
| Roomify-Linux-amd64.deb | `06bdf566d26958daade642987831d3f705ecc0a6e7c1605289a4cb37c97e638a` |
