# Publier Roomify

## Depuis 0.8.1

En cas d’indisponibilité des runners, relancer Release sur main avec release_tag et validated_run. La reprise accepte uniquement une CI push réussie du dépôt sur le commit exact du tag stable, avec quatre jobs réussis. Les binaires Unix proviennent de cette CI. Windows recompile le tag et vérifie les empreintes avant signature. Attendre la fin du workflow précédent pour éviter deux publications concurrentes.

La CI native produit les deux DMG et leurs archives de mise à jour après signature ad hoc, le DEB et l’AppImage. Le job Windows vérifie les empreintes des six fichiers avant de signer les quatre charges utiles Unix avec la même clé Tauri que le NSIS. Les clés du manifeste sont windows-x86_64, darwin-x86_64, darwin-aarch64, linux-x86_64-deb et linux-x86_64-appimage. La version doit figurer dans le commentaire signé. Ne pas remplacer un format par un autre. Compter 13 fichiers sur une stable, dont cinq signatures et latest.json.

Pour le test réel, installer deux versions stables successives à partir de 0.8.1 sur les deux Mac et les deux formats Linux. Créer un projet de test, vérifier « Plus tard », relancer la recherche manuelle, confirmer, contrôler la relance, le numéro et le maintien des données. Tester le DEB dans une session graphique avec autorisation système et l’AppImage depuis un emplacement utilisateur accessible en écriture. Un test de démarrage du paquet ne valide pas ce remplacement.

Les indications sur les trois fichiers ci-dessous décrivent les anciennes versions Windows.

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

## Pré-releases 0.3.0

Le workflow preview-release.yml compile et signe sur Windows, attend la CI du commit et publie uniquement le .exe et sa signature. Vérifier le tag prévu et sa disponibilité avant déclenchement. La stable 0.2.0 reste distribuée jusqu’à validation et autorisation explicite.

## Chaque version

1. Vérifier l’identité Git et les droits sur les workflows. Mettre à jour CHANGELOG.md et exécuter `npm run version:sync -- 0.1.0` avec la version SemVer voulue.
2. Exécuter les contrôles du README, committer, pousser main et attendre la CI.
3. Créer le tag correspondant, par exemple `git tag -a v0.1.0 -m "Roomify 0.1.0"`, puis `git push origin v0.1.0`.
4. Le workflow Windows vérifie le tag et les versions, compile NSIS, contrôle l’identifiant de clé, crée latest.json et les notes depuis les commits. Il vérifie la présence des trois fichiers avant et après publication. En cas d’échec, examiner les journaux et le brouillon avant toute nouvelle tentative.
5. Contrôler le téléchargement public de latest.json, de l’installateur et de la signature. Tester installation, lancement, raccourcis, redimensionnement et désinstallation sous Windows 10 et 11. Pour 0.1.1, installer d’abord 0.1.0, ouvrir À propos, rechercher la mise à jour et vérifier la reprise des données après redémarrage. Vérifier le refus d’une signature invalide sur un environnement de test isolé.
