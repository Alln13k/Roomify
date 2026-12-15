# Roomify sur Mac Intel · essai expérimental

Cible x86_64, macOS 13 minimum déclaré. Le test automatisé cible macOS 15 Intel. L’image de test contient une signature locale ad hoc, sans certificat Developer ID ni notarisation Apple. Gatekeeper peut refuser l’ouverture. Ne désactivez aucune protection.

1. Téléchargez l’artefact Roomify-Mac-Intel du workflow Mac Intel, décompressez-le et vérifiez avec `shasum -a 256 -c SHA256.txt` depuis son dossier.
2. Ouvrez le DMG, glissez Roomify dans Applications et lancez-le. Si macOS bloque l’app, relevez le message exact et arrêtez le test.
3. Vérifiez le thème système, le redimensionnement et les boutons de fenêtre. Créez un dossier de projet vide dans Documents.
4. Installez [Codex CLI](https://developers.openai.com/codex/cli/) via npm global Intel, par exemple sous /usr/local, ou placez le binaire officiel Intel dans ~/.local/bin/codex. Roomify cherche le binaire natif, sans exécuter les liens symboliques ni les scripts d’installation.
5. Dans Comptes, cherchez l’outil et vérifiez sa provenance avant de l’approuver. Connectez un compte de test via la connexion officielle. Vérifiez le trousseau, les modèles et les quotas disponibles.
6. Ouvrez le projet. Envoyez un message en Plan, vérifiez le flux et la reprise. Joignez un fichier texte sans secret, puis vérifiez qu’un lien symbolique est refusé.
7. Passez en Build et demandez une modification limitée à ce dossier. Contrôlez les demandes d’autorisation, testez le refus, puis l’arrêt d’une génération.
8. Quittez complètement avec Cmd+Q en gardant une CLI indépendante ouverte. Vérifiez les processus dans Moniteur d’activité puis relancez Roomify pour contrôler la persistance.

Données locales dans ~/Library/Application Support/Roomify. Les exécutables Windows, leur assistant MXC, l’accès complet, les mises à jour automatiques et l’import de fournisseurs Windows ne sont pas proposés sur Mac. Les mises à jour de la CLI sont manuelles. Aucun compte réel en CI.
