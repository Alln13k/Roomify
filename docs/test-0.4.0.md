# Validation Windows de 0.4.0-validation.1

Essais réels à effectuer par Allan. Aucune saturation de quota à provoquer.

1. Fermer Roomify. Sauvegarder en privé %LOCALAPPDATA%\Roomify\roomify.sqlite3 et ses éventuels WAL/SHM. Installer la pré-release manuellement sous le même utilisateur. Ne pas rouvrir une base migrée avec une ancienne version.
2. Contrôler les anciens projets, messages et réglages. Sur une installation neuve vérifier Proposer pour les outils et préparation automatique désactivée.
3. Dans Comptes, vérifier le binaire officiel et connecter deux comptes ChatGPT autorisés A et B distincts. Vérifier leurs états. Ne jamais ouvrir de fichier d’identifiants.
4. Dans un projet jetable en Plan, envoyer avec A un mot témoin non sensible. Joindre une référence texte. Écrire un brouillon.
5. Choisir B dans la même discussion. Examiner résumé, instructions, références, taille et estimation. Annuler et contrôler le brouillon. Recommencer en retirant un détail et en remplaçant le mot par un autre. Confirmer puis envoyer. Vérifier le mot de remplacement, les auteurs et le séparateur. Un échec avant le tour doit laisser A intact.
6. Revenir vers A. Tester un seuil très bas, le refus sans accord puis la confirmation. Le résumé IA facultatif coûte des jetons et transmet le texte au compte sélectionné. Ne le tester qu’avec autorisation.
7. Changer pendant une génération. Attendre ou arrêter explicitement. Contrôler le nettoyage des processus et le maintien d’une CLI indépendante. Vérifier le mode réellement confirmé. Ne pas modifier le bac à sable pour cet essai.
8. Fermer et rouvrir. Vérifier la discussion unique et les auteurs. Déconnecter B et vérifier A. Reconnecter B, déconnecter A et vérifier B. Ne partager aucune information personnelle comme preuve.
9. Si une limite survient naturellement, contrôler durée, heure locale et indisponibilité de la cible limitée. Vérifier les propositions facultatives et l’absence de renvoi automatique. Respecter les restrictions.
10. Essai du profil personnalisé avec [la déclaration validée](provider.codex.json). Approuver le binaire, connecter un profil autorisé et refaire les étapes 4 à 8. Même moteur Codex.
11. Inter-fournisseurs réels en attente. Quand deux services seront officiellement utilisables, répéter les étapes 3 à 8 avec deux profils par service. Vérifier avertissement, autorisation de partager, outils, protections et modèle du destinataire. Claude Code, Gemini, Cursor et OpenCode doivent rester indisponibles ici.
12. Vérifier le diagnostic copié, la confidentialité et la page Issues. Contrôler que la stable ne propose aucune pré-release.
