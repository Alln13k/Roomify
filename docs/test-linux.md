# Essai Linux x64

1. Sous Ubuntu 24.04 x64, télécharger et décompresser l’artefact Roomify-Linux-amd64 depuis la CI du commit testé. Vérifier avec `sha256sum -c SHA256.txt`.
2. Examiner le paquet avec `dpkg-deb -I Roomify-Linux-amd64.deb` puis installer avec `sudo apt install ./Roomify-Linux-amd64.deb` sur une machine de test.
3. Démarrer Roomify depuis le menu de la session graphique sans droits administrateur. Vérifier la fenêtre, le thème, la langue et le sélecteur de dossiers.
4. Installer la [CLI Codex officielle](https://developers.openai.com/codex/cli/) x64. Utiliser un binaire natif dans ~/.local/bin ou une installation npm globale sous /usr/local. Vérifier sa provenance avant approbation.
5. Avec le trousseau Secret Service déverrouillé, connecter un compte de test. Vérifier les modèles, Plan, le flux et la reprise.
6. Dans un projet temporaire, tester une pièce jointe, le refus d’un lien symbolique, Build, une demande refusée et l’arrêt.
7. Quitter, vérifier les processus dans le moniteur système puis relancer pour contrôler la persistance. Ne pas désactiver le bac à sable en cas d’erreur.
