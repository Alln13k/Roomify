# Test Windows 0.3.0

1. Fermer la stable 0.2.0, sauvegarder les données locales de Roomify et noter les préférences et comptes. Installer manuellement la rc.1 sous le même utilisateur. Vérifier la migration. Ne pas rétrograder la base.
2. Vérifier le compte dans Comptes. Ctrl+O ouvre un dossier de test local. Modifier le projet, son nom, ses instructions et le compte par défaut.
3. Ctrl+N crée deux conversations successives. Renommer, épingler, trier et rechercher avec Ctrl+F. Ctrl+K affiche la palette, Ctrl+P change de projet et Ctrl+, ouvre les paramètres.
4. Joindre un fichier texte puis un sous-dossier. Vérifier la liste et les refus hors projet, jonctions et fichiers de plus de 64 Kio. Relancer et contrôler la persistance. L’envoi est désactivé dans la rc.1.
5. Supprimer un fil de test puis retirer un projet jetable. Vérifier que le dossier et ses fichiers restent intacts.

## Phase B — rc.2

1. Installer manuellement la rc.2 depuis GitHub, après la rc.1 ou sur une installation stable 0.2.0 distincte. Préférer un dossier jetable sans secrets. Vérifier les préférences et la persistance des comptes et des projets.
2. Approuver Codex 0.173.0 ou ultérieur, vérifier en ligne un compte ChatGPT. Modifier le projet, choisir ce compte et ajouter une instruction de réponse en français. Créer deux conversations. Joindre un fichier texte avec un mot témoin.
3. En lecture seule, demander de citer le mot et de fournir un exemple de code Markdown. Vérifier le modèle, le flux, le rendu et la copie. Envoyer un deuxième message faisant référence au premier pour vérifier la reprise.
4. Demander une réponse longue et cliquer sur Arrêter. Répéter en quittant le fil. Vérifier dans le gestionnaire des tâches que les processus de Roomify disparaissent et qu’une CLI indépendante reste ouverte.
5. Demander une modification dans le dossier test. Si Codex demande un accord, refuser puis vérifier les fichiers. Tester ensuite une demande autorisée. Dans Paramètres, activer temporairement l’écriture sur ce projet jetable. Demander de créer un fichier témoin et de lancer une commande de vérification. Examiner les demandes, le diff et la sortie. Les commandes de confiance peuvent ne pas déclencher de demande. Revenir en lecture seule.
6. Rechercher un mot de la réponse, épingler le fil, fermer puis rouvrir Roomify. Vérifier l’historique et revérifier le compte avant de reprendre. Signaler toute erreur sans transmettre de contenu sensible.
7. Le canal stable doit rester à 0.2.0. Une mise à jour automatique vers 0.3.0 ne pourra être testée qu’après validation et publication stable autorisée. Garder une installation de test 0.2.0 séparée pour ce contrôle.
