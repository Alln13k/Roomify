# Essais V1 · protocole de travail

## Branche v1/provider-tools

1. Sur un profil Windows x64 jetable, ouvrir Comptes et le catalogue. Comparer les logos et les noms avec la [liste des fournisseurs](providers.md).
2. Sur chaque CLI manquante, cliquer sur Installer puis annuler. Vérifier que le dossier de l’outil reste absent. Recommencer en confirmant après lecture de la commande et de la source. Vérifier la version, puis relancer Roomify. Aucun changement de PATH attendu.
3. Vérifier la distinction entre la détection des outils et les comptes. Les CLI Gemini, OpenCode et Freebuff sont indépendantes. Pour Gemini vérifier aussi l’indication de Node manquant.
4. Ajouter deux profils OpenCode avec des clés Console distinctes. Tester une clé invalide, la liste des modèles, l’envoi puis la déconnexion ciblée. Ne jamais partager les clés ou des captures de la saisie.
5. Avec Gemini et Claude, soumettre un document public et une image non sensible. Annuler puis autoriser. Vérifier le refus des dossiers et des fichiers protégés. Ne jamais soumettre de vrais secrets.
6. Approuver Codex CLI, puis dans une discussion sélectionner un modèle compatible et cocher « Agent de projet via Codex CLI ». Sur un dépôt jetable tester Plan en lecture et Build avec approbation. Vérifier le refus, l’annulation et le diff. Contrôler la destination et le modèle à chaque tour. Les appels réels peuvent être facturés.
7. Changer de compte. Vérifier que le mode agent se décoche. Tester un modèle incompatible et confirmer qu’aucun autre service ne reçoit la demande. Consigner les résultats par version et plateforme.

## Régression générale

Aucune RC n’est annoncée par ce document. Noter la plateforme, la version de Roomify, celle du binaire, le scénario et le résultat. Garder les captures et rapports exempts de contenu privé.

1. Sauvegarder les données, tester sur un profil Windows jetable. Vérifier la signature Tauri et le SHA-256 de l'installateur avant installation.
2. Tester séparément l’installation propre et la migration d’une copie sans secrets depuis 0.5.0 puis 0.8.1. Comparer les comptes, projets, historiques et préférences. Ne pas rétrograder la base modifiée.
3. Rechercher chaque outil dans Comptes. Vérifier que les filtres n’ajoutent aucun bouton de connexion à un fournisseur désactivé.
4. Sur Windows, tester l'installation d'Antigravity ou Claude Code avec annulation puis confirmation. Vérifier la version, la source affichée, la redétection et l’empreinte. Aucun autre processus utilisateur ne doit s'arrêter.
5. Avec Codex, créer deux profils distincts, vérifier leurs modèles et fenêtres réelles. Comparer Plan et Build sur un dépôt jetable. Refuser une action puis arrêter une réponse.
6. Avec Antigravity, vérifier le refus d'un second profil, agy models, le modèle choisi et l’absence de préfixe text. Déconnecter uniquement sur une session Windows de test, la CLI indépendante peut partager la connexion.
7. Avec Gemini, essayer une clé invalide puis deux clés de test autorisées, chacune avec son nom. Vérifier la liste de modèles et le message sur les limites du projet Google.
8. Avec Claude Code, vérifier le consentement révocable, deux connexions indépendantes, modèles et arrêt. Contrôler que la déconnexion ciblée ne ferme pas la seconde.
9. Pour chaque API distante activée, tester deux profils et une clé invalide. Vérifier la liste puis envoyer un message court seulement après accord sur les frais. Le modèle annoncé et les jetons connus doivent correspondre à la réponse. Déconnecter un seul profil.
10. Pour chaque serveur local activé, vérifier le processus sur le port attendu, démarrer sans clé, tester une liste vide, un modèle, une annulation et un arrêt du serveur. Aucun serveur ne doit être lancé ou fermé par Roomify.
11. Contrôler le refus de modèle, le retour au choix précédent, la raison d'un quota indisponible et le passage manuel entre deux comptes dans une discussion. Vérifier les données transmises.
12. Si la Room est incluse, suivre [le protocole de la Room](test-room.md). Sinon consigner le report.
13. Contrôler le clavier et la réduction des animations aux trois largeurs. Vérifier les langues et signaler toute chaîne non traduite.
14. Vérifier la fermeture des processus, la réouverture et la désinstallation. Ne jamais joindre de fichier de configuration d’outil ou de trousseau à un rapport.
15. Vérifier qu’une candidate ne modifie pas le manifeste stable. L’essai réel de mise à jour nécessite une version admissible plus récente. Distinguer une installation manuelle d'une mise à jour intégrée.
