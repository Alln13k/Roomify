## SHA-256 des fichiers publics v0.8.0

```text
7c91fa7c90793fafe97ea546389004fd156fe9168ff17035bffa4d0d7e8ab47a  latest.json
9dcebfcbbee223ccef6c13835d1c9c8bf56f0f30f1366b5bb098d4f80984c4a7  Roomify-Linux-amd64.deb
2e62446c16861df4dc920231092d89cd661dfe6ff4ee48f62c743b5a9c756aff  Roomify-Mac-Intel.dmg
f59ed56a78b1dafef7b816ad8b51baaf1917d15bd97c5dfa15061e31b48900ac  Roomify-Mac-Silicon.dmg
b6d717758b7ba2fa0cb4e29dc7d53394ce650bde34efec698620e3c81a9f2ef5  Roomify_0.8.0_x64-setup.exe
6045a73534db917480b295fbf5b4c4c1c4fd7d07f29c868ac6d2c096505f42a7  Roomify_0.8.0_x64-setup.exe.sig
```

## Vérification de la version 0.8.0

1. Sauvegarder les données, comparer le SHA-256 du paquet et installer sur un profil de test. Vérifier démarrage et conservation des projets.
2. Sous Windows sans agy ou Claude, ouvrir Installer. Annuler puis vérifier l’absence de fichier. Relancer, contrôler commande, liens et destination avant accord. Vérifier version, terminal et redétection.
3. Codex, créer deux comptes, choisir modèle et effort, comparer les fenêtres officielles. Déconnecter A et vérifier B.
4. Gemini, essayer une clé invalide puis deux clés AI Studio autorisées dans deux comptes nommés. Vérifier les modèles et la persistance après redémarrage. Ne communiquer aucune clé.
5. Si le coût est accepté, générer un message court avec chaque clé, contrôler modèle annoncé et jetons, puis déconnecter A et revérifier B. Les limites peuvent être communes.
6. Antigravity 1.5.31, utiliser un profil Windows jetable. Vérifier le refus du deuxième ajout, la liste agy models, le flux sans préfixe et les jetons. La déconnexion affecte aussi agy.
7. Claude Code 2.1.347, lire et accepter les conditions si éligible. Connecter deux profils officiels, tester les alias, déconnecter A, vérifier B. Révoquer le consentement dans Paramètres.
8. Sur les terminaux, interrompre une réponse et vérifier la fermeture des seuls processus Roomify. Comparer à une CLI indépendante laissée ouverte.
9. Tester le changement manuel de fournisseur avec résumé relu. Vérifier qu’aucun message ne part avant envoi.
10. Vérifier qu’une limite ou un modèle refusé ne provoque aucun renvoi et que le brouillon reste disponible.
11. Vérifier l’absence de jauge inventée et les motifs de report de Cursor et OpenCode.
12. Sur les deux Mac et Linux, vérifier le démarrage du paquet natif, Codex, Gemini, le trousseau et la déconnexion ciblée.

# Test des fournisseurs · build de travail postérieur à 4c50eaf

[Artefact Windows f61b84e](https://github.com/Alln13k/Roomify/actions/runs/49590221594/artifacts/16905431805) · [SHA-256 et signature](https://github.com/Alln13k/Roomify/actions/runs/49590221594).

1. Utiliser un profil Windows x64 de test avec sauvegarde. Fermer Roomify. Installer le dernier artefact de feat/providers après vérification de son empreinte. L’ancien 1669090 ne contient aucun de ces adaptateurs.
2. Installer le binaire officiel claude.exe 2.1.347 et agy.exe 1.5.31. Vérifier les versions et les conditions du fournisseur. Ne pas importer les exécutables comme fournisseurs texte. Aucune mise à jour automatique de ces outils par Roomify.
3. Comptes → Ajouter → Claude Code → Chercher l’outil. Vérifier que la sélection seule ne permet pas de lancer l’outil. Consulter les conditions, accepter puis approuver le binaire.
4. Créer A. Terminer l’authentification uniquement dans le terminal officiel. Contrôler le retour à Roomify et Vérifier. Si la console est invisible ou inutilisable, arrêter et noter ce constat sans transmettre de contenu d’authentification.
5. Avec une seconde identité autorisée, créer B. Déconnecter A et vérifier B, reconnecter A, redémarrer puis vérifier les deux comptes. Contrôler que la CLI indépendante conserve son état.
6. Si le coût est accepté, tester un message court avec chaque compte et l’affichage progressif. Les tours sont indépendants. Vérifier Arrêter et la disparition des processus enfants sans interrompre une CLI indépendante.
7. Répéter l’approbation du binaire pour Antigravity CLI. Le trousseau est partagé. N’utiliser aucun compte dont la déconnexion ailleurs serait gênante.
8. Ajouter le compte Google dans le terminal, vérifier le statut. Confirmer que le deuxième ajout Google est bloqué. Tester le flux et l’annulation sans données privées.
9. Tester le changement manuel de fournisseur après aperçu du contenu transmis. Vérifier la déconnexion Google et contrôler de nouveau les comptes Claude.
10. Dans Paramètres, révoquer séparément chaque consentement. Redémarrer. Vérifier que le lancement exige une nouvelle approbation.
11. Contrôler que Cursor et OpenCode restent indisponibles avec explication. Ne pas assimiler Grok à une connexion Cursor. Pour ces deux clients, reporter les tests de deux comptes et de déconnexion ciblée jusqu’à disponibilité du parcours officiel.

# Test intermédiaire 1669090 · interface uniquement

1. Fermer Roomify, sauvegarder les données et relever la version et les comptes. Utiliser de préférence un profil Windows de test.
2. Télécharger [l’artefact GitHub Actions](https://github.com/Alln13k/Roomify/actions/runs/49573818471/artifacts/16897871080) après connexion à GitHub, puis extraire le ZIP. Comparer le SHA-256 du fichier .exe avec celui du [contrôle Windows](https://github.com/Alln13k/Roomify/actions/runs/49575491495/job/152652245603) via Get-FileHash.
3. Installer Roomify_0.8.0-rc.2_x64-setup.exe, vérifier la version et les données conservées.
4. Dans Comptes, ouvrir le catalogue. Contrôler les retours à la ligne et l’absence de proposition de connexion pour les clients indisponibles.
5. Avec des noms longs, tester les menus aux flèches, Espace, Entrée et Échap à 840, 1220 et 2000 px selon l’écran.
6. Si un compte Codex connecté expose son quota, contrôler les durées, l’heure locale de réinitialisation et les alertes.
7. Parcourir les cinq thèmes, tester le profil minimal, la réduction des animations de Windows et le retour après minimisation.
8. Ouvrir une conversation avec inspecteur à petite largeur. Vérifier la lisibilité du composeur, puis fermer et rouvrir Roomify. Aucun envoi requis.

# Validation Windows de Roomify 0.8.0-rc.1

Installation manuelle de la pré-release. Le canal stable reste en 0.5.0. Le passage 0.4.0 → 0.5.0 reste [un test distinct](test-0.5.0.md).

Codex est le seul service intégré utilisable sans développer ou obtenir un programme supplémentaire. Le [JSON d'exemple](provider.text.json) décrit le contrat de l'éditeur et ne fournit aucun service. Les étapes 5 à 10 nécessitent un exécutable de confiance implémentant [roomify-text/1](providers.md) et deux comptes autorisés. Si vous n'en avez aucun, consignez ces étapes comme non testées. Ne sélectionnez ni un interpréteur de commandes, ni l'une des quatre CLI reportées. Les vrais échanges peuvent consommer du quota.

1. Fermer Roomify, sauvegarder les discussions et noter les noms des comptes et projets. Conserver les sauvegardes en privé. Télécharger l'installateur de la pré-release et comparer son empreinte avec `Get-FileHash -Algorithm SHA256` dans PowerShell.
2. Installer par-dessus la version existante sans effacer les données. Vérifier le badge 0.8.0-rc.1, les projets et conversations. Chercher « Équipe » par « équipe » et « façade » par « FAÇADE ».
3. Vérifier les comptes Codex puis, sur un projet de test, envoyer une courte demande en Plan. Contrôler le flux, Arrêter, la reprise et la séparation des comptes après déconnexion ciblée.
4. Dans Comptes → Ajouter un compte, vérifier les quatre fournisseurs indisponibles. Importer une copie de la déclaration avec un champ supplémentaire « arguments ». Elle doit être refusée avant la sélection du programme.
5. Avec le JSON valide, choisir le programme compatible, contrôler le chemin, les arguments et le SHA-256. Refuser une première fois et vérifier qu'aucun compte ni processus n'apparaît. Recommencer et approuver. L'import seul ne doit rien lancer.
6. Ajouter deux comptes texte A et B. Contrôler le nom et l'éditeur du programme avant chaque lancement. Se connecter uniquement via le parcours officiel de l'éditeur. Vérifier dans son interface que les deux identités sont distinctes sans consulter aucun fichier d'authentification.
7. Ouvrir un nouveau fil par compte, utiliser deux mots témoins différents. Vérifier le flux, la reprise du fil et l'absence du témoin de l'autre compte. Contrôler l'absence de Build, de modèles inventés et de quota chiffré.
8. Arrêter une réponse en cours. Contrôler la disparition du processus lancé par Roomify et le maintien d'une CLI ouverte indépendamment. Déconnecter A, vérifier que B fonctionne toujours. Fermer complètement puis rouvrir Roomify. Aucun lancement silencieux du client texte. Vérifier B manuellement.
9. Dans une conversation Codex, choisir B. Annuler la reprise et contrôler qu'aucune donnée ne part. Recommencer, éditer le résumé, vérifier les instructions et l'absence de références. Confirmer puis envoyer. Contrôler le séparateur et l'historique. Faire le trajet inverse.
10. Avec une copie de test du programme, vérifier le refus d'une empreinte modifiée. Ne modifier aucun exécutable installé. Ne partager que la version, le résultat de chaque étape et les erreurs nettoyées.
11. Contrôler que la recherche de mises à jour n'annonce aucune pré-release. Noter séparément les étapes réussies, échouées et non testées.

Aucune validation par Allan enregistrée pour cette version. Les résultats des faux clients automatisés ne démontrent ni l'isolation des services réels ni le comportement des navigateurs d'authentification.

## Préparation rc.2 · contrôles à venir

L’artefact de branche est destiné aux essais d’interface. Les quatre intégrations sont indisponibles. Les tests de comptes suivants sont des critères de validation pour une future intégration officielle. Ne pas saisir de secret dans Roomify. Interrompre les contrôles si le fournisseur ne propose pas de connexion compatible.

1. Claude Code, uniquement si le parcours est autorisé. Choisir deux profils CLAUDE_CONFIG_DIR distincts, vérifier auth status, la déconnexion ciblée et le confinement Bash sous WSL2. Un simple mode Plan ne garantit pas la lecture seule.
2. Gemini CLI avec deux comptes Code Assist éligibles. Dossiers GEMINI_CLI_HOME distincts et stockage chiffré par fichier forcé avant connexion. Contrôler les identités par l’interface Google, redémarrer puis déconnecter le premier profil. Ne jamais ouvrir les fichiers de connexion.
3. OpenCode, exiger un parcours de compte de modèle officiellement documenté et deux racines XDG distinctes. Confirmer l’identité et le service effectivement utilisé par chaque modèle. Une connexion Console seule est insuffisante.
4. Cursor, exiger la documentation du client officiel et du stockage avant tout essai. Confirmer que le client est bien Cursor et que deux connexions séparées survivent à la fermeture.
5. Pour chaque parcours autorisé, utiliser deux projets de test, deux mots témoins, un arrêt en cours de réponse et une déconnexion ciblée. Vérifier les processus et l’absence de mélange après redémarrage. Ne communiquer ni identifiants ni extraits des profils.

### Contrôle immédiat dans le build de travail

Contrôler le catalogue et les libellés, les fenêtres de quota, le menu au clavier avec Espace et Échap, le retour à la ligne sur une fenêtre étroite avec inspecteur et la réduction des animations. Vérifier les comptes Codex existants et la conservation des conversations. La version de travail peut porter le suffixe rc.2 avant publication. Identifier le build par son SHA Git.
