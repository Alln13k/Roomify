# Test Windows 0.3.0

1. Fermer la stable 0.2.0, sauvegarder les données locales de Roomify et noter les préférences et comptes. Installer manuellement la rc.1 sous le même utilisateur. Vérifier la migration. Ne pas rétrograder la base.
2. Vérifier le compte dans Comptes. Ctrl+O ouvre un dossier de test local. Modifier le projet, son nom, ses instructions et le compte par défaut.
3. Ctrl+N crée deux conversations successives. Renommer, épingler, trier et rechercher avec Ctrl+F. Ctrl+K affiche la palette, Ctrl+P change de projet et Ctrl+, ouvre les paramètres.
4. Joindre un fichier texte puis un sous-dossier. Vérifier la liste et les refus hors projet, jonctions et fichiers de plus de 64 Kio. Relancer et contrôler la persistance. L’envoi est désactivé dans la rc.1.
5. Supprimer un fil de test puis retirer un projet jetable. Vérifier que le dossier et ses fichiers restent intacts.
