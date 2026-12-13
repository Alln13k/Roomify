# Jalon 6 partiel · feat/jalon-6-reprise

Non intégré, non publié. Aucun changement de version de distribution. Reprise manuelle Codex entre profils autorisés, aperçu local intégral avant accord, six extraits récents, objet initial, noms relatifs filtrés des diffs conservés par la migration 006 et pièces relues. Consentement lié à l’empreinte en Rust, nouveau fil et conservation du journal SQLite. Bandeau de quota officiel à zéro. 54 tests Rust Linux et 32 frontend réussis. Les doublures Tauri des tests ont reçu isTauri après une erreur d’import, sans changement d’assertions. [Première CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49043998216) et [CI Windows sur 3498552](https://github.com/Alln13k/Roomify/actions/runs/49044199492) réussies. Sur le dernier commit applicatif, 46 tests Rust Windows et 32 frontend réussis. Sonde du paquet officiel @anthropic-ai/claude-code-win32-x64 2.1.346 réussie, deux dossiers de configuration vierges, version attendue, état déconnecté et répertoire attendu pour chacun. Aucun compte réel ni génération. Compilation de test Windows uniquement, aucun installateur du jalon 6. Tests des limites structurées usageLimitExceeded et rateLimitExceeded. Le premier essai avait perdu le classement de la réponse 401 de compatibilité. Classement restauré, test conservé.

Blocage de publication décrit dans [les sources officielles](providers.md). Le bac à sable de commandes Claude sur Windows demande WSL2. Ne pas remplacer par le mode plan ni par une exécution sans confinement. Aucune acceptation des conditions commerciales ne peut être présumée. L’adaptateur Claude Code reste inactif. Avant reprise, établir le cadre contractuel et une exécution WSL2 confinée qui vérifie chemins et binaire et sait arrêter ses seuls descendants. Puis implémenter l’adaptateur complet, tester les approbations, le flux et la fermeture. Pour Codex, vérifier la reprise avec comptes réels, les chemins atypiques de diffs, le bandeau des limites et la reprise après interruption. Pas de rotation automatique. J7 et J8 non démarrés.

# Jalon 5 · pré-release 0.4.0-rc.1 publiée

Stable 0.3.0, dernière candidate 0.4.0-rc.1 sur ee94954. [Rapport, liens de CI, signature et essais](OVERNIGHT_REPORT.md). 52 tests Rust Linux, 44 Windows, 30 frontend et matrice Chromium simulée réussis. Aucune validation complète confirmée pour 0.3.0, 0.3.1-rc.1 ou 0.4.0-rc.1. Suite autorisée sur branche séparée pour le jalon 6. Vérifier les conditions et l’isolation avant intégration. Aucune publication stable autorisée.

## Archives

# Correctif 0.3.1-rc.1 publié en pré-release le 13 décembre 2026

Hors jalon 5. Sélection par conversation via model/list, affichage des fenêtres de quota à la dernière vérification, retrait des réglages de volume. 51 tests Rust Linux et 25 frontend réussis. CLI officielles Linux 0.173.0 et 0.177.4 sondées sans compte. Voir [protocole](providers.md) et [validation Windows restante](test-0.3.1.md). [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49038000166) réussie sur 397f2d5 avec 43 tests Rust et 25 frontend. [Compilation signée](https://github.com/Alln13k/Roomify/actions/runs/49037999910) et [pré-release](https://github.com/Alln13k/Roomify/releases/tag/v0.3.1-rc.1) vérifiées. Installateur et signature publics uniquement. Signature valide et manifeste stable toujours en 0.3.0. Aucun test utilisateur de ce correctif confirmé.

# Jalon 4 validé — v0.3.0 stable publiée

Allan a confirmé le 12 décembre 2026 le succès du test réel de la rc.3 sous Windows et autorisé la publication stable. La validation est globale. Les exemples de scénarios ne constituent pas une liste de résultats individuels. Le passage par l’updater de 0.2.0 à 0.3.0 reste à tester sur son PC.

[Stable v0.3.0](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0) publiée sur 2a641cb, avec le code de la rc.3. [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49029043358) réussie avec 39 tests Rust et 22 frontend. [Publication Windows](https://github.com/Alln13k/Roomify/actions/runs/49029754107) réussie. GitHub désigne v0.3.0 comme dernière stable. Les trois fichiers répondent en HTTP 200. Le manifeste latest est identique au manifeste versionné et référence Roomify_0.3.0_x64-setup.exe. Signature Tauri vérifiée avec la clé inchangée de 0.2.0. SHA-256 de l’installateur `8015fb0d9cbc99740f7c1144cd002d9fd9f20965b72101064cadf476cd0f4613`.

## Historique de la rc.3

Sauvegarde 46e4ee8 sur wip/rc3. Le diagnostic a reproduit la disparition de l’option active lorsque checking remplaçait le badge. Sélection vide et compte désactivé toujours visible. Filtre désormais indépendant de la vérification. Test contrôlé avant et après résolution. Les autres corrections couvrent erreurs typées, limites et consentement contrôlé en Rust, approbations, migration 005, affichage, version et comptes. 47 tests Rust Linux et 22 frontend réussis. Stable 0.2.0. [CI de branche](https://github.com/Alln13k/Roomify/actions/runs/49021414051) réussie avec installation NSIS de test et version contrôlée dans le registre. Intégration par avance rapide de 8305b8a, [CI main](https://github.com/Alln13k/Roomify/actions/runs/49022077321) réussie avec 39 tests Rust Windows et 22 frontend. [Compilation et publication](https://github.com/Alln13k/Roomify/actions/runs/49022076525) de la [rc.3](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0-rc.3). Installateur public et signature vérifiés. Aucune pré-release avec latest.json, manifeste stable vérifié en 0.2.0. Aucun point reporté à rc.4. La comparaison de versions est testée, la mise à niveau vers la future stable reste à essayer après autorisation.

Allan a observé sur rc.2 la conversation, le flux, Markdown, la copie et une demande d’autorisation. Le comportement réel après accord en lecture seule reste non prouvé. Voir [tests Windows](test-0.3.0.md).

## Publications précédentes

# Passation

Le jalon 3 est validé par le test réel utilisateur de la rc.2 sur Windows avec deux comptes Codex, y compris persistance, renommage, réorganisation, déconnexion, reconnexion et suppression ciblée. La stable 0.2.0 est publiée, sa CI Windows et ses trois fichiers publics sont vérifiés, ainsi que la signature et latest.json. Faire vérifier la mise à jour intégrée depuis 0.1.1 et la conservation des données.

[Phase A publiée](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0-rc.1) sur ec4c8ae. [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49014963908) et [compilation NSIS](https://github.com/Alln13k/Roomify/actions/runs/49014963277) réussies. Installateur public et signature Tauri vérifiés, sans latest.json.

[Phase B publiée](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0-rc.2) sur df03063 le 12 décembre 2026 après [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49016524228) et [compilation NSIS](https://github.com/Alln13k/Roomify/actions/runs/49016523684). Le serveur officiel 0.173.0 a ouvert un fil sans compte, sans envoi de message. Les deux pré-releases contiennent uniquement Roomify_0.3.0_x64-setup.exe et Roomify_0.3.0_x64-setup.exe.sig. Les téléchargements publics et signatures ont été vérifiés avec la clé intégrée. Le manifeste stable pointe toujours vers 0.2.0.

Stable 0.2.0 inchangée. Premiers retours rc.2 reçus depuis cette publication. Suivre [le protocole Windows](test-0.3.0.md). Attendre test réel et autorisation explicite avant toute stable 0.3.0.

Premier essai CI rc.2 sur 07afaba interrompu par un verrou Windows (erreur 32) au test Codex hors compte. Le test utilise désormais le Job Object de production, attend la fin du processus et exige la disparition du répertoire temporaire après libération des verrous.
