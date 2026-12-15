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
