# RC5 · protocole de validation Windows

Stable inchangée. Utiliser uniquement la pré-release signée. Les vérifications réelles du compte, des droits et de l’installation sont en attente d’Allan.

1. Avant mise à jour de la CLI, noter la version de Roomify, la méthode d’installation et la version Codex dans Outils. Dans PowerShell, exécuter `Set-Location -LiteralPath 'C:\Users\chaum\Desktop\Test'`, puis `codex --version` et `codex`. Si le Bureau est redirigé, relever le chemin réellement ouvert.
2. Sur un projet de test maîtrisé, vérifier la confiance et les indications de configuration de la CLI indépendante. Ne consentir qu’aux étapes comprises. Demander la création de `rc5-test.py` contenant uniquement `print(42)`. Noter confirmation, résultat et dossier. Garder les protections. Retirer le fichier de test entre essais s’il a bien été créé pour ce test.
3. Installer RC5 manuellement. Vérifier comptes, historique et réglages. Pour une comparaison contrôlée, démarrer hors ligne et choisir Manuel dans Paramètres → Outils avant de rétablir le réseau. Vérifier ensuite le compte. Le profil indépendant et le profil Roomify sont isolés.
4. Sur le même projet, ouvrir une conversation neuve. Vérifier le modèle connu et « 1 jeton » avec un caractère sans référence. Demander la création du fichier en Plan. Il doit rester absent.
5. Sélectionner Build, confirmer et répéter la demande. Contrôler le fichier et les approbations. En cas de lecture seule, contrôler Plan, brouillon et Diagnostic Build → Copier. Masquer le chemin personnel avant partage.
6. Si le bac à sable est non configuré et que la politique du PC l’autorise, essayer volontairement MXC temporaire dans Diagnostic Build. Resélectionner Build et comparer la réponse et le fichier. Aucun changement de configuration permanente, aucune élévation par Roomify.
7. Comparer les quotas et heures locales, changer les trois options du rond, inverser les thèmes et tester les listes au clavier. Vérifier la lisibilité des noms longs, des dates et des badges.
8. Fermer la conversation. Essayer Proposer puis Automatique avec npm standard et une stable plus récente. Contrôler le journal dans Outils, puis redémarrer. Si 0.177.4 est déjà la dernière stable, attendre une nouvelle stable sans rétrograder. Avec standalone, attendre seulement une proposition.
9. Refaire les étapes 1 à 6 après changement de CLI. Le préfixe privé Roomify peut différer du PATH. Pour comparer à version égale, actualiser la CLI indépendante par sa méthode officielle si souhaité. Vérifier qu’aucun processus extérieur n’a été arrêté.
10. Vérifier que la recherche de mises à jour Roomify n’offre pas cette candidate aux utilisateurs de 0.3.0. Transmettre uniquement les versions, résultats et diagnostics expurgés.

## Résultats techniques et limites

[Sonde initiale](https://github.com/Alln13k/Roomify/actions/runs/49335845580) et [sonde avec confiance et option temporaire](https://github.com/Alln13k/Roomify/actions/runs/49337139399). Binaires npm officiels sur Windows, profils sans compte, aucun tour de modèle. Même résultat pour [0.173.0](https://github.com/openai/codex/releases/tag/rust-v0.173.0), [0.177.3](https://github.com/openai/codex/releases/tag/rust-v0.177.3) et [0.177.4](https://github.com/openai/codex/releases/tag/rust-v0.177.4), dernière stable consultée.

| Hypothèse                  | Observation et limites                                                                                                                                            | Référence                                                                                                     |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Configuration Windows      | Profil vierge, `notConfigured` et `readOnly`. Avec MXC explicite, `ready` et `workspaceWrite`. Cause plausible sur le poste, à confirmer.                         | [Windows](https://developers.openai.com/codex/windows/)                                                       |
| Confiance                  | Le réglage trusted du dossier temporaire seul ne change pas la réponse. Confiance du vrai dossier inconnue.                                                       | [Configuration](https://developers.openai.com/codex/config-reference/)                                        |
| Protocole                  | `thread/start.sandbox` accepté dans les trois versions. La rétrogradation précède `turn/start.sandboxPolicy`. Aucun essai d’écriture authentifiée.                | [App Server](https://developers.openai.com/codex/app-server/)                                                 |
| Chemin                     | Dossier temporaire avec espaces, cwd identique. Windows étendu simplifié avant envoi. Bureau redirigé, OneDrive et droits du vrai dossier non vérifiés.           | [Ticket 31888](https://github.com/openai/codex/issues/31888)                                                  |
| Régression                 | Pas de différence observée entre versions. Les notes ne démontrent pas ce problème précis. Le ticket sur les commandes en lecture seule concerne une autre étape. | [Ticket 62670](https://github.com/openai/codex/issues/62670), notes ci-dessus                                 |
| Politique locale et droits | Politique untrusted, reviewer user et réseau coupé confirmés par les sondes. Des restrictions locales peuvent encore empêcher l’écriture.                         | [Code et sélection Windows](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/app-server/README.md) |

La documentation Windows consultée recommande MXC sur matériel compatible et ne le présente pas comme expérimental. La sélection explicite échoue si indisponible ou interdite. Aucun réglage automatique ni appel de configuration. Le mode temporaire utilise exclusivement l’option officielle de processus `-c`. La CI ne confirme ni l’élévation, ni l’accès au dossier d’Allan, ni les droits d’un compte connecté.

Pour rejouer les captures avec cinq comptes fictifs, servir Vite sur 127.0.0.1:4173 et lancer `node scripts/menus.mjs` avec Playwright disponible, CHROMIUM pointant vers le navigateur et CAPTURES vers le dossier de sortie. Le test vérifie les rectangles de texte de chaque nom, les dates, les badges, la largeur et les limites de fenêtre.

## Contrôle après publication

[CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49338270581) et [publication Windows](https://github.com/Alln13k/Roomify/actions/runs/49338266691) réussies sur d5d42d2. [Release GitHub](https://github.com/Alln13k/Roomify/releases/tag/v0.4.0-rc.5) publique, prerelease true, draft false, deux fichiers. Installateur de 6 078 382 octets et signature de 448 octets. SHA-256 du programme téléchargé `a92841821be0223e48a5b8acb7b5ee9a86ab9827fe2e7d027b1f56aa1a521cee`. Signature Tauri vérifiée avec la clé publique inchangée. [Manifeste stable](https://github.com/Alln13k/Roomify/releases/latest/download/latest.json) HTTP 200, version 0.3.0, aucune des 11 pré-releases ne contient ce fichier.

### Neuf captures Chromium

Comptes et données simulés. Aucun identifiant personnel. Résultats positifs pour les trois jauges, les deux fenêtres du pied de page, les dimensions du menu, les libellés, les badges et les dates.

| Thème | 840 px                               | 1220 px                                | 2000 px                                |
| ----- | ------------------------------------ | -------------------------------------- | -------------------------------------- |
| Ciel  | [840](screenshots/rc5/Ciel-840.png)  | [1220](screenshots/rc5/Ciel-1220.png)  | [2000](screenshots/rc5/Ciel-2000.png)  |
| Nuit  | [840](screenshots/rc5/Nuit-840.png)  | [1220](screenshots/rc5/Nuit-1220.png)  | [2000](screenshots/rc5/Nuit-2000.png)  |
| Black | [840](screenshots/rc5/Black-840.png) | [1220](screenshots/rc5/Black-1220.png) | [2000](screenshots/rc5/Black-2000.png) |
