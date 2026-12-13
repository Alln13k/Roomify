# Jalon 5 · 0.4.0-rc.3 prête pour le contrôle Windows final

La branche feat/rc3 part de 8abce29 et laisse feat/jalon-6-reprise séparée. Développé en deux phases, cache des comptes, Plan et Build, quotas officiels, pièces par référence en flux, puis Ciel et Nuit et 17 composants MIT. Les réponses aux dossiers, références persistantes ou documents sensibles restent visibles temporairement et sont remplacées par une mention dans SQLite.

Contrôles locaux réussis, 62 tests Rust Linux, 58 frontend, Clippy, TypeScript, ESLint, version et compilation web. Une première matrice Chromium simulée a réussi, avec une seconde passe après les finitions sur les profils. Consulter la [revue](design-review.md), le [contrat fournisseur](providers.md) et les [essais Windows](test-0.4.0-rc.3.md). Aucun test réel de cette version par Allan. Aucune conclusion sur le matériel, le son, les comptes réels ou les interactions natives.

Attendre la CI Windows du dernier commit sur feat/rc3. Si elle réussit, intégrer en avance rapide et déclencher preview-release.yml depuis main. Vérifier la pré-release, les empreintes, la signature publique, l’absence de manifeste de candidate et le canal stable 0.3.0. Consigner les liens après publication. Aucune nouvelle stable autorisée.

## Historique de préparation de la rc.3

## Phase 2 · vérifications de la rc.3

CI [49159038647](https://github.com/Alln13k/Roomify/actions/runs/49159038647) verte pour 4511dcd. Depuis, contrôle supplémentaire des références vivantes et des confirmations avant envoi, limite du modèle signalée quand le serveur l’indique, détails des comptes, textes i18next et mesures des 17 composants. Localement, 62 tests Rust Linux, 57 frontend et première matrice Chromium simulée réussis. Une seconde passe tourne après les finitions sur les profils. Mesure du ciel animé à 54 i/s, p95 de 17 ms sur Chromium, sans mesure du GPU Windows.

Finaliser la galerie et les guides, contrôler la CI de tête de feat/rc3 avant avance rapide, publier exclusivement la pré-release depuis main, contrôler la signature publique et le canal stable 0.3.0. Aucun essai Windows réel de la rc.3 par Allan. La branche de reprise du jalon 6 reste séparée.

## Phase 2 · branche feat/rc3 en chantier

Brief rédigé, ciel SVG, navigation, thèmes, contrôles et crédits en place. La version d’application est 0.4.0-rc.3, aucun tag publié. La progression npm indique la proportion des deux paquets effectivement mis en cache avant installation hors ligne. Essai local npm 11.19.1 dans un préfixe temporaire Linux avec @openai/codex 0.177.4, sans exécuter de script d’installation. L’installation Windows reste à tester. Les 39 tests frontend passent localement. Premiers relevés Chromium simulés à 960 et 1 280 px, corrections du dimensionnement des boutons et des notifications.

À terminer avant publication : textes i18next et revue des contrôles, tests des 17 composants et des parcours, matrices Chromium complètes, mesures, documentation de test et revue, CI Windows finale. Aucun accord utilisateur pour une stable.

## Contrôle Windows intermédiaire rc.3

CI [49157782965](https://github.com/Alln13k/Roomify/actions/runs/49157782965) verte pour 81e7d8b. Sur 1d1f1e8, 62 tests Rust Linux et 39 frontend réussis localement. [49158156749](https://github.com/Alln13k/Roomify/actions/runs/49158156749) a trouvé un import fs inutilisé dans la cible Windows hors tests. Import limité aux tests, sans désactiver de contrôle. Continuer la phase 2 suivant le brief en préparation, vérifier la nouvelle CI avant toute fusion.

# rc.3 · phase 1 sur feat/rc3

Développé en branche, sans publication. Le cache de connexion est distinct de la sonde de compatibilité des binaires (quotas et catalogue). Les contrôles locaux couvrent le sélecteur, les politiques Plan/Build et les trames de quota simulées, la réouverture d’une base de schéma 5 avec données, le dépôt simulé, un fichier temporaire de 2 Gio + 1 octet, un dossier de 4 097 fichiers et l’annulation du traitement. Les essais du protocole ne prouvent pas le comportement réel du modèle. La CI Windows est à consulter sur la branche.

Suite dans l’ordre demandé : rédiger le brief, remplacer la présentation, contrôler les deux thèmes, les composants et les performances, documenter et vérifier la CI Windows finale. Aucune fusion avant CI verte, aucune stable. Ne pas intégrer feat/jalon-6-reprise. Tester sur Windows le dépôt et le collage natifs, la copie externe, les comptes, les modes et les quotas. Dernière publication rc.2, stable 0.3.0, aucune validation d’Allan pour la rc.3.

# Jalon 5 · préparation rc.3 sur feat/rc3

Phase 1 en cours. Cache de connexion, catalogue séparé, Plan et Build natifs, questions de Codex, approbations et jauge de quota en développement. Dernière publication rc.2, stable 0.3.0. Pas de validation réelle de la rc.3 ni de fusion autorisée avant CI Windows verte. Continuer avec les pièces jointes par référence en flux, puis le brief et la phase 2. Ne pas intégrer feat/jalon-6-reprise. Les essais du protocole par trames simulées ne démontrent ni les permissions natives ni le comportement avec de vrais comptes.

# Jalon 5 · pré-release 0.4.0-rc.2 publiée le 13 décembre 2026

[Release](https://github.com/Alln13k/Roomify/releases/tag/v0.4.0-rc.2) · [tag et code 1f357e6](https://github.com/Alln13k/Roomify/tree/v0.4.0-rc.2) · [CI de branche](https://github.com/Alln13k/Roomify/actions/runs/49149955787) · [CI main](https://github.com/Alln13k/Roomify/actions/runs/49150606697) · [publication Windows](https://github.com/Alln13k/Roomify/actions/runs/49150605614). Avance rapide, sans intégration du jalon 6.

Tests réussis sur le code publié, 57 Rust Linux, 49 Rust Windows et 36 frontend. Vérifications Chromium simulées dans [la revue](design-review.md). NSIS Windows signé. Téléchargements publics HTTP 200 pour Roomify_0.4.0-rc.2_x64-setup.exe et son fichier .sig. SHA-256 de l’installateur `c3ce4a458993d4bea0ea023eee2ba00943161330c0020ed3d6bf80868a9629e9`. Signature vérifiée à nouveau sur les fichiers publics avec la clé intégrée identique à la stable. Huit pré-releases inventoriées, aucune avec latest.json. Canal stable et manifeste 0.3.0 inchangés.

En attente des [essais Windows](test-0.4.0-rc.2.md), notamment installation par-dessus rc.1, comptes réels, mise à jour npm ou guidage autonome, dépôt natif et collage, autorisations, audio et fluidité 3D. Aucune validation utilisateur de la rc.2. Aucun passage en stable autorisé.

## Historique de préparation

# Contrôle avant publication · 0.4.0-rc.2

Dernière revue de la maintenance manuelle. Vérifier la compatibilité avant de remplacer une ancienne empreinte lorsqu’un compte actif est disponible, puis rafraîchir modèles et efforts. Test de réapprobation simulé ajouté. Aucune fusion avant succès de la CI du dernier commit. Après publication vérifier les deux fichiers, la signature, le canal stable et consigner les liens. Aucun test utilisateur de cette candidate.

# Jalon 5 · phase 3 · candidate 0.4.0-rc.2

Développé sur feat/rc2. Composants, thèmes, conversation, son et orbe documentés dans design-system.md. 35 tests frontend, contrôle Chromium de charge réussi sur 15 formats, 585 captures étendues contrôlées, 57 tests Rust Linux réussis et 10 répétitions de l’annulation réussies. Les premières CI de branche ont détecté un test créant sa fixture en zone protégée et un appel TLS déprécié, corrigés sans levée de protection. Sous Linux, correction d’une course dans le test d’annulation (marqueur PID vide). Voir design-review.md. Attendre la CI Windows verte avant fusion. Aucune publication rc.2 ni validation sur PC utilisateur.

# Jalon 5 · phase 2 · branche feat/rc2

Maintenance Codex développée, automatisation limitée à npm global standard avec vérification SHA-256. Procédure manuelle pour standalone. 56 tests Rust Linux, 33 frontend, essais simulés de la politique et du refus de compatibilité. Aucun essai de remplacement réel. Les 450 captures après correction des titres passent le contrôle Chromium. À suivre : phase visuelle, CI et publication conditionnelle. Aucune validation utilisateur ni publication rc.2.

# Jalon 5 · feat/rc2 · phase 1

Développement en cours, aucune publication ni validation utilisateur. Dialogues, catalogue et effort, compte du premier tour, écriture locale avec garde globale, références et pièces jointes. 32 tests frontend et 54 Rust Linux réussis avant dernières finitions. 450 captures Chromium de référence simulées, contrôle après modification en cours. Voir providers.md. À suivre : mises à jour des outils, design, CI Windows puis publication conditionnelle. La stable reste 0.3.0 et la dernière candidate publiée 0.4.0-rc.1. Le jalon 6 reste isolé.

# Point de reprise · 13 décembre 2026

Le code de main correspond à la candidate du jalon 5. Jalon 6 partiel, sauvegardé uniquement sur [feat/jalon-6-reprise](https://github.com/Alln13k/Roomify/tree/feat/jalon-6-reprise). Ne pas intégrer ni publier cette branche. [Rapport complet](OVERNIGHT_REPORT.md) et [blocage détaillé](providers.md). La reprise Codex et la migration 006 restent sur la branche, CI Windows réussie sur 3498552. Aucun adaptateur Claude actif. Clarifier le cadre commercial et établir un environnement de test WSL2 confiné avant d’exécuter des commandes Claude dans Roomify. Aucun basculement automatique. Ni jalon 7 ni jalon 8 commencé.

# Jalon 5 · pré-release 0.4.0-rc.1 publiée

Stable 0.3.0, dernière candidate 0.4.0-rc.1 sur ee94954. [Rapport, liens de CI, signature et essais](OVERNIGHT_REPORT.md). 52 tests Rust Linux, 44 Windows, 30 frontend et matrice Chromium simulée réussis. Aucune validation complète confirmée pour 0.3.0, 0.3.1-rc.1 ou 0.4.0-rc.1. Aucune publication stable autorisée.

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

# Jalon 4 — projets et conversations

[Phase A publiée](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0-rc.1) sur ec4c8ae. [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49014963908) et [compilation NSIS](https://github.com/Alln13k/Roomify/actions/runs/49014963277) réussies. Installateur public et signature Tauri vérifiés, sans latest.json.

[Phase B publiée](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0-rc.2) sur df03063 le 12 décembre 2026 après [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49016524228) et [compilation NSIS](https://github.com/Alln13k/Roomify/actions/runs/49016523684). Le serveur officiel 0.173.0 a ouvert un fil sans compte, sans envoi de message. Les deux pré-releases contiennent uniquement Roomify_0.3.0_x64-setup.exe et Roomify_0.3.0_x64-setup.exe.sig. Les téléchargements publics et signatures ont été vérifiés avec la clé intégrée. Le manifeste stable pointe toujours vers 0.2.0.

Stable 0.2.0 inchangée. Premiers retours rc.2 reçus depuis cette publication. Suivre [le protocole Windows](test-0.3.0.md). Attendre test réel et autorisation explicite avant toute stable 0.3.0.

# Jalon 3 validé — stable 0.2.0 publiée

Le 12 décembre 2026, l’utilisateur confirme sous Windows avec la rc.2 deux comptes Codex connectés, leur persistance, renommage, réorganisation, déconnexion, reconnexion et suppression ciblée sans effet sur l’autre compte. Le jalon 3 est validé. [Stable v0.2.0](https://github.com/Alln13k/Roomify/releases/tag/v0.2.0) publiée sur Windows, avec installateur, signature et latest.json publics vérifiés. La mise à jour intégrée depuis 0.1.1 reste à valider après publication.

Le 12 décembre 2026, [v0.2.0-rc.2](https://github.com/Alln13k/Roomify/releases/tag/v0.2.0-rc.2) a été publiée sur `c926a12` après [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49009807122) et [construction NSIS Windows](https://github.com/Alln13k/Roomify/actions/runs/49010531547). Les deux fichiers publics Roomify_0.2.0_x64-setup.exe et sa signature .sig ont été téléchargés et la signature Tauri vérifiée avec la clé publique intégrée. Aucun latest.json dans la pré-release. À cette date, le canal stable désignait encore 0.1.1.

Assistant modal commun, groupes par fournisseur, détection standalone et npm, diagnostics copiables et minimum Codex 0.57.0. [Tests](TESTING.md) réussis sous Linux (28 Rust, 14 frontend) et Windows (19 Rust, 14 frontend), dont le lancement de Codex 0.173.0 sur chemin canonique Windows. Le test réel à deux comptes est confirmé par l’utilisateur.

## Historique rc.1

Dernière vérification documentaire : 12 décembre 2026. Vérifier Git et GitHub avant toute reprise.

- **Version stable publiée :** 0.1.1. L’utilisateur a confirmé le passage depuis 0.1.0 ; aucune autre validation manuelle exhaustive n’est attestée ici.
- **Version en développement :** 0.2.0 dans les fichiers de version. **Jalon 3 en attente de test utilisateur.**
- **Développé :** registre et catalogue génériques, adaptateur Codex CLI 0.177.3, gestion des comptes, dossiers isolés, clé API facultative, base et migrations ; interface de gestion et aide à l’installation. Des déclarations personnalisées inertes sont validées par le registre ; leur import et leur exécution ne sont pas proposés à l’utilisateur.
- **Testé automatiquement :** 26 tests Rust et 12 tests frontend sous Linux ; CI Windows réussie sur `83b4122`, avec 16 tests Rust et 12 frontend. Les tests de comptes utilisent des simulations et ne prouvent pas deux comptes réels.
- **Compilé :** installateur NSIS signé sur GitHub Actions Windows. **Publié :** pré-release [v0.2.0-rc.1](https://github.com/Alln13k/Roomify/releases/tag/v0.2.0-rc.1), contenant un `.exe` et son `.sig`, sans `latest.json`. La version stable reste 0.1.1.
- **Validation utilisateur :** test réel 0.2.0 avec deux comptes non confirmé. Pas de release stable 0.2.0 avant ce test. Claude, Gemini, Cursor, projets, conversations réelles et basculement restent planifiés.

[Passation et suite](HANDOVER.md) · [Limites](KNOWN_ISSUES.md) · [Tests](TESTING.md)
