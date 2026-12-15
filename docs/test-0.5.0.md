# Mise à niveau Windows 0.4.0 → 0.5.0

À effectuer par Allan après publication. Le retour oral global sur la candidate ne valide pas cette mise à niveau.

1. En stable 0.4.0, relever localement les comptes, projets, préférences et conversations témoins. Terminer tout échange.
2. Fermer Roomify complètement. Sauvegarder en privé la base locale avec ses éventuels fichiers WAL et SHM et les préférences. Ne pas extraire les identifiants Codex.
3. Relancer la 0.4.0, ouvrir Paramètres et vérifier les mises à jour. Attendre la proposition 0.5.0 stable. Si la version diffère, arrêter ce test.
4. Accepter la mise à jour intégrée sans désinstaller. En cas d’erreur de signature, arrêter et noter le message expurgé.
5. Vérifier la version stable après redémarrage, les comptes et leur ordre, les dossiers, les conversations et les préférences. Rouvrir un fil témoin et vérifier sa continuité.
6. Quitter et relancer, comparer à nouveau les données et vérifier qu’aucune candidate n’est proposée. Signaler toute différence sans joindre la base.

# Validation de 0.5.0-rc.1 sous Windows

Protocole historique. Les [captures](design/captures) sont simulées dans Chromium. Avant un autre testeur, effectuer la [rotation](rotation-cle.md).

1. Quitter Roomify. Sauvegarder en privé %LOCALAPPDATA%\Roomify (base, WAL et SHM présents) et les préférences WebView2 locales. Garder une CLI Codex indépendante ouverte. Ne transmettre aucune sauvegarde.
2. Télécharger le NSIS x64 de la [candidate](https://github.com/Alln13k/Roomify/releases/tag/v0.5.0-rc.1), vérifier la provenance et le SHA-256 avec Get-FileHash. Installer manuellement sans désinstaller. Vérifier la version, le canal, la fenêtre sans console et la conservation des comptes, dossiers, messages et préférences.
3. Vérifier les états au lancement et ouvrir un projet jetable avec deux comptes autorisés. Essayer Ctrl+K, les flèches, Tab et Échap. Lire les noms longs, détails et quotas sans débordement.
4. Essayer Ciel, Nuit, Black, Personnalisé et Windows, les tailles 14, 16 et 18, les densités, les profils d’animation et le commutateur de l’orbe. Vérifier aussi la réduction Windows.
5. Choisir English et redémarrer. Vérifier les écrans principaux, puis rétablir Français et redémarrer. Les retours natifs et les documents gardent leur langue source.
6. Tester Plan, lecture, arrêt et copie. Vérifier qu’aucune écriture n’a lieu. En Build, accepter ou refuser une demande et vérifier le résultat réel, la sortie, le diff et l’image témoin si disponible.
7. Annuler Accès complet. Dans le seul projet jetable, vérifier le double accord, le bandeau permanent et le retour en Build. Ce mode peut supprimer des fichiers sans accord individuel.
8. Passer de A à B avec un brouillon. Annuler puis reprendre. Relire le paquet de contexte, modifier le mot témoin, confirmer et envoyer. Vérifier les auteurs, le séparateur et l’absence de renvoi automatique.
9. Vérifier outils et mises à jour sans installer de version antérieure. La stable 0.4.0 ne doit pas proposer la candidate. Vérifier les licences et relire le diagnostic avant partage.
10. Fermer puis rouvrir, vérifier les données et le retour en Plan. Pour mesurer le démarrage, filmer cinq lancements hors installation et noter le délai médian entre lancement et fenêtre visible. Après dix secondes au repos, relever le groupe Roomify (mémoire et processus). Vérifier sa disparition après fermeture et la survie de la CLI indépendante.
11. Noter versions Windows et Codex, échelle, étapes réussies et échecs. Masquer les données privées. Rapporter les anomalies séparément de la décision sur la stable.
