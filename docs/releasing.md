# Publier Roomify

Le dépôt public Alln13k/Roomify héberge les artefacts. Avant une éventuelle privatisation, transférer la distribution vers un dépôt public et migrer le point d’accès des clients existants.

## Initialisation unique sur une machine de confiance

Le premier installateur de test 0.1.0 a été compilé en mode développement depuis Linux, avec une clé publique vide. Il ne peut pas vérifier les mises à jour signées. Installer manuellement la 0.1.0 publiée par le workflow Windows avant le test de passage à 0.1.1.

Depuis la racine du dépôt sous PowerShell, exécuter `npm ci`. Si une paire existe déjà, la conserver et passer directement à la configuration des secrets.

```powershell
New-Item -ItemType Directory -Force "$HOME\.tauri"
if (Test-Path "$HOME\.tauri\roomify.key*") { throw "Paire existante à vérifier" }
npx tauri signer generate -w "$HOME\.tauri\roomify.key"
```

Choisir un mot de passe non vide. Sauvegarder la paire et le mot de passe dans des emplacements sûrs. Coller uniquement le contenu de roomify.key.pub dans `plugins.updater.pubkey` de `src-tauri/tauri.conf.json`, puis committer la configuration publique. Ne jamais déposer la clé privée dans le projet ou dans un message.

Dans [Settings → Secrets and variables → Actions](https://github.com/Alln13k/Roomify/settings/secrets/actions), créer deux secrets de dépôt.

- `TAURI_SIGNING_PRIVATE_KEY` contient le texte complet de roomify.key.
- `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` contient le mot de passe.

Le workflow fournit ces secrets seulement à la compilation signée. Les installateurs publiés sont produits par le workflow Release sur un runner Windows. La CI seule ne publie aucun fichier. Pour Authenticode, ajouter plus tard une étape de provisionnement du certificat sur le runner et renseigner `bundle.windows.certificateThumbprint`, `digestAlgorithm` et `timestampUrl` ou un `signCommand` compatible avec le prestataire choisi.

## Pré-release 0.2.0

[v0.2.0-rc.1](https://github.com/Alln13k/Roomify/releases/tag/v0.2.0-rc.1) est une pré-release publiée via `preview-release.yml` sur Windows. Elle contient l’installateur et sa signature, sans latest.json. Le canal stable reste 0.1.1 ; installer manuellement pour le test. Le workflow est actuellement spécifique au tag RC. Ne pas le relancer sans vérifier l’existence du tag et de la release. Le workflow `preview.yml` fournit aussi un artefact Actions avec un manifeste préparatoire visant la future release stable.

La release stable 0.2.0 attend le test réel à deux comptes et l’autorisation de l’utilisateur. Après validation, vérifier la mise à jour et les données depuis 0.1.1. Avant une diffusion large, consulter [sécurité](SECURITY.md) au sujet de la sauvegarde et de la rotation des clés.

## Chaque version

1. Vérifier l’identité Git et les droits sur les workflows. Mettre à jour CHANGELOG.md et exécuter `npm run version:sync -- 0.1.0` avec la version SemVer voulue.
2. Exécuter les contrôles du README, committer, pousser main et attendre la CI.
3. Créer le tag correspondant, par exemple `git tag -a v0.1.0 -m "Roomify 0.1.0"`, puis `git push origin v0.1.0`.
4. Le workflow Windows vérifie le tag et les versions, compile NSIS, contrôle l’identifiant de clé, crée latest.json et les notes depuis les commits. Il vérifie la présence des trois fichiers avant et après publication. En cas d’échec, examiner les journaux et le brouillon avant toute nouvelle tentative.
5. Contrôler le téléchargement public de latest.json, de l’installateur et de la signature. Tester installation, lancement, raccourcis, redimensionnement et désinstallation sous Windows 10 et 11. Pour 0.1.1, installer d’abord 0.1.0, ouvrir À propos, rechercher la mise à jour et vérifier la reprise des données après redémarrage. Vérifier le refus d’une signature invalide sur un environnement de test isolé.
