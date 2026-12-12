# Test Windows rc.3

Installer manuellement [la rc.3](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0-rc.3) depuis Roomify_0.3.0-rc.3_x64-setup.exe (SHA-256 `cd5e10e005f101374dea46ae63b9a0d4814c98630ebc2a39f07f998499323c53`) sous le même utilisateur après sauvegarde de la base, application fermée. Vérifier le badge, la conservation des données et la vérification des comptes au démarrage. Contrôler le filtre Activé pendant et après vérification. Vérifier les dates locales, les chemins, les erreurs par cause et les limites en modifiant le seuil. Contrôler le modèle après réouverture et la restauration du brouillon après échec.

Allan confirme la conversation, le streaming, Markdown, la copie du code et l’apparition d’une autorisation. Les vérifications restantes ne sont pas réputées validées.

1. Dans un dossier jetable sans secrets, joindre un fichier contenant un mot témoin et demander de le citer.
2. Envoyer un deuxième message faisant référence au premier et vérifier la reprise du fil.
3. Demander une réponse longue, cliquer sur Arrêter, puis vérifier qu’un nouveau message peut être envoyé.
4. Garder une CLI Codex indépendante ouverte. Quitter complètement Roomify pendant un échange et contrôler que ses processus disparaissent tandis que la CLI indépendante reste ouverte.
5. En lecture seule, demander de renommer un fichier jetable. Refuser toute demande, vérifier que le fichier reste inchangé. Consigner version et type de demande sans secret.
6. Pour l’essai d’accord demandé, rester dans ce dossier jetable. Un accord peut autoriser une escalade hors sandbox. Consigner uniquement la demande et le résultat. Cet essai ne prouve pas à lui seul quel backend Windows est actif.
7. Activer explicitement l’écriture, demander un fichier témoin et une commande de vérification. Examiner les approbations, le diff et la sortie. Revenir en lecture seule.
8. Fermer puis rouvrir Roomify et contrôler comptes, préférences, projets, historique et reprise.
9. Tester le retrait d’un projet et la suppression d’une conversation jetables. Vérifier la préservation des fichiers physiques.
10. Conserver une installation de test stable pour vérifier le canal de mise à jour. La rc.3 doit rester exclue du canal stable. Ne pas rétrograder une base migrée.

## Archives rc.1 et rc.2

# Test Windows 0.3.0

Les deux installateurs ont le même nom et affichent 0.3.0. Les télécharger dans des dossiers distincts depuis [rc.1](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0-rc.1) et [rc.2](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0-rc.2). Pour tester uniquement la dernière pré-release, passer directement de 0.2.0 à la rc.2 après les contrôles ci-dessous. L’envoi sera alors disponible dès que le compte et le projet seront prêts.

Pour identifier l’installateur avec `Get-FileHash .\Roomify_0.3.0_x64-setup.exe -Algorithm SHA256` dans PowerShell, comparer son empreinte avec celle du téléchargement public correspondant.

- rc.1 — `d289436653d34522292cbcfc3323633053623cf3051eaa674a73508a6d25329e`
- rc.2 — `be38185019a6e4db787eda634f325194f5b95f08dc7463db389dec59bfea0c7d`

## Phase A — rc.1

1. Dans la stable 0.2.0, vérifier dans Paramètres que la recherche de mises à jour ne propose aucune rc. Noter les préférences, les noms et l’ordre des comptes. Quitter entièrement Roomify. Sauvegarder localement la base `%LOCALAPPDATA%\Roomify\roomify.sqlite3` avec ses éventuels fichiers `-wal` et `-shm` dans un emplacement privé. Ne pas manipuler les fichiers d’authentification. Installer manuellement la rc.1 sous le même utilisateur sans désinstaller. Vérifier la migration. Ne pas rétrograder la base.
2. Vérifier le compte dans Comptes. Ctrl+O ouvre un dossier de test local. Modifier le projet, son nom, ses instructions et le compte par défaut.
3. Ctrl+N crée deux conversations successives. Renommer, épingler, trier et rechercher avec Ctrl+F. Ctrl+K affiche la palette, Ctrl+P change de projet et Ctrl+, ouvre les paramètres.
4. Joindre un fichier texte puis un sous-dossier. Vérifier la liste et les refus hors projet, jonctions et fichiers de plus de 64 Kio. Relancer et contrôler la persistance. L’envoi est désactivé dans la rc.1.
5. Supprimer un fil de test puis retirer un projet jetable. Vérifier que le dossier et ses fichiers restent intacts.

## Phase B — rc.2

1. Installer manuellement la rc.2 depuis GitHub, après la rc.1 ou sur une installation stable 0.2.0 distincte. Préférer un dossier jetable sans secrets. Si l’installateur propose de réinstaller la même version, conserver les données. Vérifier les préférences et la persistance des comptes et des projets.
2. Approuver Codex 0.173.0 ou ultérieur, vérifier en ligne un compte ChatGPT. Modifier le projet, choisir ce compte et ajouter une instruction de réponse en français. Créer deux conversations. Joindre un fichier texte avec un mot témoin.
3. En lecture seule, demander de citer le mot et de fournir un exemple de code Markdown. Vérifier le modèle, le flux, le rendu et la copie. Envoyer un deuxième message faisant référence au premier pour vérifier la reprise.
4. Demander une réponse longue et cliquer sur Arrêter. Répéter en quittant le fil. Vérifier dans le gestionnaire des tâches que les processus de Roomify disparaissent et qu’une CLI indépendante reste ouverte.
5. Demander une modification dans le dossier test. Si Codex demande un accord, refuser puis vérifier les fichiers. Tester ensuite une demande autorisée. Dans Paramètres, activer temporairement l’écriture sur ce projet jetable. Demander de créer un fichier témoin et de lancer une commande de vérification. Examiner les demandes, le diff et la sortie. Les commandes de confiance peuvent ne pas déclencher de demande. Revenir en lecture seule.
6. Rechercher un mot de la réponse, épingler le fil, fermer puis rouvrir Roomify. Vérifier l’historique et revérifier le compte avant de reprendre. Signaler toute erreur sans transmettre de contenu sensible.
7. Le canal stable doit rester à 0.2.0. Une mise à jour automatique vers 0.3.0 ne pourra être testée qu’après validation et publication stable autorisée. Garder une installation de test 0.2.0 séparée pour ce contrôle.
