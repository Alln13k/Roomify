# Critères de validation

Le [plan des huit jalons](../README.md#jalons) fixe les versions.

## Distribution et mises à jour

1. Vérifier la publication publique stable de 0.1.0, le runner Windows et les trois fichiers. Contrôler le manifeste après redirection, la signature et la clé publique intégrée.
2. Pour 0.1.1, utiliser exclusivement GitHub Actions sur Windows. Vérifier le lancement sans console et les processus enfants. Présenter les projets et comptes vides à gauche, la conversation et son champ au centre. Regrouper apparence et mises à jour dans Paramètres.
3. Vérifier au démarrage, toutes les six heures et sur demande. Afficher « Aucune mise à jour disponible » sans résultat. Distinguer une panne réseau, un transfert incomplet, une signature invalide et un échec d’installation. Permettre une nouvelle tentative.
4. Présenter version et notes avec « Mettre à jour » et « Plus tard ». Après accord, suivre la progression, vérifier la signature avant installation et redémarrer. Tester sur une installation signée 0.1.0 avec des préférences enregistrées. Vérifier la version affichée, les données et les migrations après redémarrage.

## Fonctionnalités et interface

Les jalons 3 à 6 suivent le [contrat des fournisseurs](providers.md). La connexion officielle par compte est prioritaire. Les clés personnelles sont facultatives. Roomify ne lit jamais les jetons internes.

Au jalon 7, définir ensemble la direction artistique à partir des références fournies. Créer de nouveaux tokens, composants et maquettes pour tous les écrans. Reconstruire chaque écran en conservant la logique métier et les données. Faire valider les captures de chaque écran principal avant publication.

Au jalon 8, mesurer démarrage, mémoire et fluidité sous Windows, tester le clavier et la réduction des animations, puis valider la 3D, les thèmes et les langues.
