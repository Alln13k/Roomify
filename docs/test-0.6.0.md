# Essai Windows · 0.6.0-rc.1

À exécuter uniquement après publication. Le [test de mise à jour 0.4 vers 0.5](test-0.5.0.md) est indépendant et toujours à faire. Commencer sur un profil Windows de test, sans données personnelles.

1. Sauvegarder la base fermée et ses fichiers WAL et SHM en privé. Installer manuellement la candidate signée, vérifier la version et comparer les [mesures](performance.md) au même poste de référence.
2. Ouvrir Comptes puis revenir à la conversation. Vérifier le chargement, l’absence de vérifications répétées à l’ouverture des sélecteurs et le comportement avec un compte désactivé.
3. Dans À propos, ouvrir et refermer le journal et les licences. Vérifier la lecture au clavier dans les deux langues.
4. Afficher une réponse avec code en cours de génération. Activer le retour à la ligne et vérifier la continuité, puis copier la réponse complète.
5. Vérifier les fenêtres de quota puis suivre le [protocole de mesure](token-efficiency.md) uniquement après instrumentation et accord. Ne transmettre aucune donnée privée.

6. Sur installation neuve, vérifier « Proposer » dans les mises à jour Codex. Aucun téléchargement d’installation sans accord. Sur profil existant vérifier que le choix explicite est conservé.
7. Ouvrir un historique de plus de 100 messages. Vérifier les 50 derniers, charger les précédents deux fois et contrôler l’ordre, les dates, les changements de compte et le retour en bas. Tester aussi après veille.
8. Exporter un petit projet témoin dans un nouveau fichier .roomify en dehors du projet. Garder cette archive en clair privée. Sur le profil de test, annuler une restauration puis utiliser un dossier déjà enregistré. Vérifier l’absence de modifications partielles.
9. Restaurer dans un dossier non enregistré par projet. Contrôler titres, épingles et messages après redémarrage. Vérifier l’absence d’instructions, de sessions et de liens de comptes importés. Réaffecter explicitement les comptes. Un schéma 007 déjà à jour ne provoque aucune migration.
10. Tester les cinq thèmes, les deux langues et les échelles Windows 100, 125 et 150 %. Contrôler clavier, sélecteurs, son, orbe et lisibilité. Fermer Roomify et vérifier la disparition de son groupe de processus et la survie d’une CLI indépendante.
