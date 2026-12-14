# Validation Windows de 0.4.0-validation.2

À effectuer par Allan et au moins un testeur externe. Noter Windows, version Codex, résultat de chaque étape et anomalie, sans identifiants. [Sources, limites et conditions](providers.md).

1. Fermer Roomify, sauvegarder en privé roomify.sqlite3 et ses éventuels WAL/SHM dans %LOCALAPPDATA%\Roomify. Installer manuellement la [pré-release](https://github.com/Alln13k/Roomify/releases/tag/v0.4.0-validation.2). Ne pas rétrograder la base migrée.
2. Contrôler projets, historique et comptes existants. Vérifier deux comptes ChatGPT autorisés A et B. Ouvrir un projet jetable sans secrets. Garder une CLI indépendante ouverte.
3. En Plan avec A, demander de lire un fichier témoin et d’en proposer une modification. Vérifier le mode, la progression, les métadonnées et l’absence d’écriture. Demander de lancer une commande de lecture. Examiner la sortie groupée et le code si fournis.
4. En Build, demander une création de fichier. Vérifier MXC, mode effectif et résultat sur disque. Refuser une autorisation si proposée. Un repli doit restaurer Plan et le brouillon. Copier les informations techniques dans À propos si nécessaire.
5. Demander modification, renommage et suppression du seul fichier témoin. Examiner l’activité repliable, les diffs et les changements réellement observés. Contrôler les limites de sortie dans Paramètres → Continuité.
6. Joindre un PNG non sensible si le modèle le permet. Si une image est générée et signalée, vérifier la miniature, les dimensions, l’agrandissement et le dossier lorsque le fichier est local. Un fichier modifié doit rendre sa référence obsolète. Sans image, aucun aperçu inventé.
7. Annuler d’abord Accès complet. Uniquement dans le dossier jetable, confirmer les deux avertissements, contrôler le bandeau rouge et demander une action inoffensive. Revenir en Build. Réactiver puis fermer et vérifier le retour en Plan.
8. Dans une discussion avec A, donner un mot témoin et écrire un brouillon. Choisir B, annuler, puis recommencer. Examiner le résumé, instructions et références. Remplacer le mot dans le résumé. Tester le seuil bas puis confirmer et envoyer. Vérifier mot remplacé, historique, auteurs et séparateur.
9. Revenir à A pendant une réponse. Attendre ou arrêter explicitement. Contrôler le nouveau fil, le quota par durée et le modèle disponible. Si une limite survient naturellement, vérifier la proposition et l’absence de renvoi automatique. Ne pas contourner les plafonds.
10. Redémarrer. Vérifier l’historique d’activité, déconnecter A et revérifier B puis inverser. Quitter et vérifier que la CLI indépendante reste ouverte. Tester séparément le [profil local](provider.codex.json), qui utilise le même service.
11. Inter-services en attente. Quand deux adaptateurs seront autorisés et intégrés, répéter les étapes 8 à 10 avec deux comptes par service. Vérifier le consentement au partage et les différences de modèle, d’outils et de protection. Claude, Gemini, Cursor et OpenCode restent indisponibles.
12. Vérifier le diagnostic expurgé et l’exclusion de la pré-release depuis la stable 0.3.0. Transmettre les résultats avant toute décision de publication stable.
