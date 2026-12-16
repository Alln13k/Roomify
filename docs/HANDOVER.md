## 1.5 · point de sauvegarde avant construction

Stable 1.0.0, main c8c2fef. Branche feat/ui-v1.5. [Audit](ui-v1.5/00-audit.md), [défauts à traiter](ui-v1.5/design-review.md) et [protocole](ui-v1.5/mesures.md). Aucun changement de présentation, de données ni du moteur. Référence Chromium Linux sur données simulées, 195 captures Studio et 120 Room. Comptes 13/34 intervalles au-dessus de 16,7 ms. Room Élevée 8/9, 14,6 images/s sur environ 617 ms. Échantillon court, budget non atteint. Les deux séquences ont été inspectées. Les contrôles statiques et la séquence Room ont été exécutés séparément. Tester la commande regroupée npm run ui:verify en CI. Aucun test utilisateur, build Windows 1.5 ou tag à ce stade.

Prochaine étape : tokens isolés, thèmes AA, Select/Menu et tests avant branchement de la coque. Conserver les préférences. Suivre les scores inférieurs à 7 du rapport. Compléter le banc pour démarrage, menus, défilement, flou et endurance, ajouter les seuils bloquants manquants. Vérifier le routage manuel avant toute migration de la Room. Workflow manuel de validation ouvert à cette branche sans clés. Ne publier aucune candidate à ce stade.

## v1/cursor · profil de vérification

Le job 153300725762 voit 364 fichiers après la sonde au lieu des 363 attendus. Le profil temporaire Windows est désormais séparé du dossier des binaires pour ne pas mélanger configuration et installation. Vérifier la liste exacte des fichiers puis le statut sans identifiants. Aucun assouplissement du contrôle de distribution.

## v1/cursor · vérification native

Le job Windows 153294221430 a confirmé la version et les archives, puis échoué avant confirmation du statut. Vérification des chemins Windows imbriqués, normalisation du chemin pour Node et annotations par étape sans sortie de la CLI. Les optimisations Mac de 6448ee0 sont incluses. Vérifier le nouveau job avant toute diffusion.

## v1/mac-performance · fluidité des discussions

Base Cursor 9b27022. En automatique sur Mac, profil minimal jusqu’à quatre processeurs logiques, équilibré au-delà. Réduction des effets lourds, conservation des préférences explicites. Historique mémorisé et affichage groupé du flux. 103 tests web réussis. Mesures Chromium de développement dans docs/performance.md. Vérifier la CI et le ressenti sur MacBook Intel et Apple Silicon avant livraison. Pas de publication.

## v1/cursor · essai Windows

Cursor Agent de cursor.com/install?win32=true, version 2026.12.15-99da7c2. Installation contrôlée, connexion terminal et Plan sur documents sélectionnés. Un profil. Aucun compte réel validé. Clippy Windows croisé réussi. Vérifier la CI et le parcours avec un vrai compte avant publication. Build, autres systèmes et multi-comptes Cursor reportés.

## v1/provider-tools · Sélecteurs et fichiers sensibles

La navigation, le sélecteur et la confirmation de bascule utilisent les logos. Chromium a décodé 15 logos sur le frontend compilé avec données de test. 101 tests web, TypeScript, build Vite, format et Clippy Windows croisé réussis. Linux a identifié attachments::explicit_files_only sur 612bfea. Contrôle .env déplacé au transfert avec régression supplémentaire. Recontrôler la CI des quatre cibles sur ce commit. Les connexions réelles, Cursor, Freebuff en conversation, ACP natif et la livraison restent reportés. Voir docs/test-1.0.0.md.

## v1/provider-tools · Consentement et diagnostic

Les copies de fichiers confirmées sont annoncées dans la discussion. 5 tests TextApi réussis. Les six versions Windows sont vérifiées dans le job 153198791509. Linux atteint désormais cargo test et échoue au commit c09cf16. Identifier le test ou le code du compilateur par les annotations du nouveau job.

## v1/provider-tools · OpenCode Console

La fiche OpenCode accepte une clé API Console par profil. Chat direct et agent via Codex sur les modèles Responses déclarés par OpenCode. Aucun accès aux identifiants de la CLI. 41 tests Rust isolés réussis. CI Linux limitée aux sources Ubuntu officielles après deux échecs apt, sans retirer de contrôle. Tester la connexion réelle et les actions Windows.

## v1/provider-tools · Revue de fichiers

Fichiers explicitement confirmés et images réencodées sur Gemini et Claude. 100 tests web réussis. Clippy Windows croisé réussi avant extraction du test de sérialisation Gemini. Vérifier les essais natifs sur Windows et le refus de pièces jointes par modèle.

## v1/provider-tools · Agent de projet via Codex CLI

Développement expérimental pour sept origines Responses. Vérifier la CLI Codex, choisir un modèle compatible, puis activer l’option en discussion. 40 tests Rust dans un harnais isolé, quatre parcours frontend, build web et Clippy Windows croisé réussis. Vérifier les CI, notamment les installateurs Windows et la mise à jour des paquets Linux qui a échoué avant compilation sur 61b9188. Aucun modèle réel validé.

## v1/provider-tools · Installation des CLI

Installation Windows du paquet Codex complet et des CLI autonomes Gemini, OpenCode et Freebuff, en plus de Claude et Antigravity. Liens officiels pour les serveurs locaux. Build web, tests du catalogue et Clippy Windows croisé réussis. Vérifier le job Windows des six paquets après le push. Pas de connexion Cursor, OpenCode ou Freebuff annoncée.

## v1/provider-tools · Identité des fournisseurs

14 logos locaux issus de Lobe Icons 1.107.0 dans le catalogue, les comptes, les messages et la Room. Les fournisseurs inconnus gardent un pictogramme neutre. Build web et 14 tests ciblés réussis. Aucune publication.

# Passation V1 · v1/hardening

Le code applicatif se termine à 9264ddf. La branche cumule v1/audit, v1/providers, v1/interface, v1/room et v1/utilities. Ne pas repartir de feat/providers. Le dépôt reste versionné 0.8.1. Aucun tag 1.0, aucune fusion, aucune publication V1. [Bilan par fournisseur et preuves](V1_STATUS.md).

Sur le code 9264ddf, les [jobs Windows et Linux](https://github.com/Alln13k/Roomify/actions/runs/49678190039) ont réussi. Les deux jobs macOS restent en file à ce relevé. Le [build Windows](https://github.com/Alln13k/Roomify/actions/runs/49678225770) inclut la reprise Plan et passe le contrôle du sous-système graphique, l’installation silencieuse, la version et le lancement. [Archive de validation](https://github.com/Alln13k/Roomify/actions/runs/49678225770/artifacts/16945520670) contrôlée par [un job en lecture seule](https://github.com/Alln13k/Roomify/actions/runs/49679159500). Voir [les empreintes et mesures](performance.md). Aucun test avec compte réel.

Le stockage des artefacts renvoyait HTTP 403 depuis l’environnement de développement. Le mode facultatif verify_run de build-test, ajouté en 80b3eb7, a permis de relire les deux archives sur GitHub Actions sans les exécuter. Ne pas traiter ces builds comme des candidates signées.

**Prochaine action** — Vérifier les jobs macOS et la CI de tête de branche. Reprendre par les essais d'isolation et de cycle de vie des fournisseurs, puis la revue de trois agents sur données jetables selon [test-room](test-room.md). Ne pas présenter la revue Plan comme une équipe capable d'écrire. Avant une RC, isoler les phases non qualifiées hors du contenu livré et exiger les quatre CI natives sur le même SHA.

96 tests web et 20 tests Rust ciblés dans un harnais local, Clippy Windows croisé et build web réussis. Aucun compte réel testé. Aucun accord pour publier la stable.

- 0 terminée. GitHub renvoie 26 publications dont 18 pré-releases sans latest.json. La stable est 0.8.1. La branche main reste à 1566639.
- A partielle, livraison reportée. Capacités, filtres, modèles, transports texte et correction de l'envoi sans streaming développés. ACP authentifié, Cursor, OpenCode, Freebuff, installation universelle, logos officiels et essais d'isolation restent ouverts. Connexions Codex par clé via stdin désactivées, ChatGPT conservé.
- B partielle, refonte complète reportée. Roue, grille et liste testées sous Chromium. Reste à reconstruire les autres écrans, vérifier les trois modes, les langues, le clavier et le contraste.
- C expérimentale, livraison reportée. Revue Plan de deux à huit membres, file par compte, journal temporaire, arrêt et réaffectation bornée avant toute réponse. Aucun accès au projet. Worktrees, Build, approbations non bloquantes, reprise et fusion restent à développer.
- D partielle, livraison reportée. Export Markdown sans écrasement. Validation native et fonctions annexes restantes hors candidate.
- E partielle, publication reportée. SQLite corrigé, paquet Windows de validation sans signature, régression native et essais d'Allan à contrôler avant tout tag. Aucun changement de clé.

## Historique antérieur à la V1

## [Stable 0.8.1 publiée](https://github.com/Alln13k/Roomify/releases/tag/v0.8.1)

[CI native](https://github.com/Alln13k/Roomify/actions/runs/49637382078) verte sur f9177f8. Après deux annulations de runner Apple Silicon sur le tag, la [publication Windows](https://github.com/Alln13k/Roomify/actions/runs/49648147196) a repris les artefacts Unix de la CI verte du même commit. Contrôle public des 13 SHA-256 et des cinq signatures Tauri liées à la version 0.8.1 réussi. Le manifeste propose Windows, macOS Intel et Apple Silicon, Linux DEB et AppImage. Première installation manuelle depuis 0.8.0 sur Mac et Linux. Le remplacement réel et le redémarrage restent à tester avec une stable ultérieure selon [la procédure](releasing.md).

## Stable 0.8.0 publiée

[CI des quatre cibles](https://github.com/Alln13k/Roomify/actions/runs/49617693793) réussie pour e6cb56e, également [sur main](https://github.com/Alln13k/Roomify/actions/runs/49626050284). 82 tests frontend réussis localement. [Publication](https://github.com/Alln13k/Roomify/actions/runs/49626049877) réussie à la deuxième tentative après indisponibilité du runner Apple Silicon. [Release publique](https://github.com/Alln13k/Roomify/releases/tag/v0.8.0) vérifiée, six téléchargements conformes aux empreintes GitHub. Signature Tauri vérifiée sur le NSIS téléchargé. La rc.2 conserve uniquement son EXE et sa signature. Le manifeste Windows stable est passé de 0.5.0 à 0.8.0. [Empreintes](test-0.8.0.md).

Gemini en texte seul par clé, terminaux Claude et Antigravity sous Windows, modèles et compteurs selon le fournisseur. Cursor et OpenCode reportés. Aucune validation avec comptes réels ni essai manuel des installateurs. Voir le [guide](test-0.8.0.md). DMG ad hoc sans notarisation, mise à jour intégrée Windows uniquement.

## Portage expérimental vérifié en CI · après v0.8.0-rc.2

[Contrat permanent des trois plateformes](PLATFORMS.md) · [CI du code 2de088d](https://github.com/Alln13k/Roomify/actions/runs/49615630376) · [Essai Mac Intel](test-mac-intel.md) · [Essai Linux](test-linux.md)

Windows x64, Mac Intel et Linux x64 compilés. Tests réussis sur le même commit (82 frontend, 90 Rust Windows, 99 Rust sur chaque cible Unix). Test de version Codex CLI 0.173.0 sur les trois systèmes sans compte. Mac et Linux ont créé la base SQLite et sont restés ouverts lors du test de démarrage. Contrôle du DMG et des deux SHA-256 réussi. Le premier contrôle après compilation Mac ne localisait pas la commande en échec. La cause exacte reste inconnue. Le contrôle final lit le nom du binaire dans Info.plist, vérifie x86_64 et attend la base avec un délai borné.

Ces deux artefacts CI reprennent le numéro interne 0.8.0-rc.2 mais proviennent du commit indiqué, postérieur au tag Windows. Aucune nouvelle publication. Stable 0.5.0 inchangée. À valider sur machines réelles avant diffusion : installation, interface, trousseau, connexion et échanges Codex, isolation, autorisations, arrêt, réouverture et conservation des données. Pas de notarisation Apple. Pas de mise à jour automatique Mac ou Linux.

### Historique antérieur au portage

## Sauvegarde · test Windows f61b84e · rc.2 non publiée

Travail à reprendre sur feat/providers. [CI verte](https://github.com/Alln13k/Roomify/actions/runs/49590221081), 82 tests frontend et 87 Rust Windows, dont windows_official_disconnected_status sur les binaires réels épinglés avec trois profils Claude et un Google sans compte. Linux 92 tests Rust et 82 frontend, lint, format, Clippy et build réussis. [Build Windows signé](https://github.com/Alln13k/Roomify/actions/runs/49590221594), installation silencieuse, [artefact à tester](https://github.com/Alln13k/Roomify/actions/runs/49590221594/artifacts/16905431805). SHA-256 de Roomify_0.8.0-rc.2_x64-setup.exe : `73945B657908AFC73792D1A834BB7C1AEE2BFB7E6B80893769B056C012C0911A`. Pas de manifeste dans cet artefact. Stable 0.5.0, dernière pré-release 0.8.0-rc.1.

Se référer à la fin de providers.md et au début de test-0.8.0.md. Aucun échange authentifié ni validation d’Allan pour ce build. Contrôler le terminal visible et le retour de connexion, les flux réels, la séparation des comptes Claude et les effets du trousseau partagé Google. Vérifier la déconnexion ciblée et la fin des processus pendant une génération. Conversation indépendante par envoi, sans reprise distante ni choix du modèle. La CI avec profils vierges ne démontre aucun de ces points. Aucun changement de thème, d’animation ou de skill.

Point d’arrêt de capacité. Ne pas fusionner à ce stade. Cursor reste à étudier en distinguant la CLI historique sous WSL et Grok 2.0.21 natif. OpenCode requiert un contrôle fiable du fournisseur de modèle authentifié, auth list renvoie 0 sur profil vide. Ne pas assimiler comptes Console et modèles. Les deux parcours restent indisponibles. L’artefact sert à tester les deux adaptateurs expérimentaux avant la candidate unique. Aucun tag créé.

## Détection et statut des outils

Recherche passive des exécutables, état du catalogue et libellé de mode effectif, statut au démarrage pour les comptes officiels activés. Les thèmes, animations et skills restent inchangés. Voir la procédure en tête de test-0.8.0.md.

## Contrôle Windows des adaptateurs

Code 4c50eaf, 82 tests frontend et 91 Rust Linux réussis. Test supplémentaire de limite et révocation passé séparément. La CI de feat/providers prépare les deux binaires pour windows_official_disconnected_status avec trois profils Claude vides et un Google. Voir test-0.8.0.md. Contrôler le résultat avant build de test.

## Adaptateurs de travail · Claude Code et Antigravity

Sur feat/providers. Lancement par terminal, consentement par binaire, révocation, statut, déconnexion et flux indépendants en cours de validation. Deux versions Windows x64 épinglées. Lire la dernière section de providers.md avant les anciens verdicts. Sondes 49588185404 vertes. Aucun compte réel, aucune publication. Tester la console native et les commandes de flux avant promotion. Cursor et OpenCode restent indisponibles.

## Google · CLI grand public

Antigravity CLI 1.5.31, statut sans compte confirmé sur Linux. Vérification du binaire Windows ajoutée. Accolade PowerShell manquante corrigée dans la sonde Cursor.

## OpenCode · statut

Trois profils vides Linux renvoient 0 pour auth list. Sonde Windows ajoutée. Aucune inférence de connexion à partir de ce code.

## Reprise fournisseurs · Cursor

Sonde de la distribution Windows actuelle en cours. Voir la fin de providers.md. Vérifier le résultat avant de conclure sur agent.exe. Aucun nouveau compte activé.

## Point de reprise · feat/providers · rc.2 non publiée

La [stable 0.5.0](https://github.com/Alln13k/Roomify/releases/tag/v0.5.0) et la [pré-release rc.1](https://github.com/Alln13k/Roomify/releases/tag/v0.8.0-rc.1) restent en place. Vérification du 15 décembre 2026 sur les 17 pré-releases GitHub, aucune avec latest.json. Le manifeste public stable indique 0.5.0. Aucun changement de main.

[Artefact Windows 1669090](https://github.com/Alln13k/Roomify/actions/runs/49573818471/artifacts/16897871080), installation silencieuse et signature Tauri vérifiées. [CI applicative](https://github.com/Alln13k/Roomify/actions/runs/49573817533) avec 80 tests frontend et 83 Rust Windows. Localement, 80 frontend et 89 Rust Linux. [Sondes Windows](https://github.com/Alln13k/Roomify/actions/runs/49574588341) sans compte. [Mesures](design/mesures.md), [audit](design/audit.md) et [procédure](test-0.8.0.md). Aucune validation utilisateur de ce build.

Sauvegarde à l’approche de la limite. Reprendre sur feat/providers, comparer à cd8344c. Après 1669090 seuls les tests, les workflows et la documentation ont changé. Le tableau des mesures a fait échouer Prettier dans 49574959405, corrigé dans aa2d300. Le job ponctuel [verify-preview](https://github.com/Alln13k/Roomify/actions/runs/49575491495/job/152652245603) a téléchargé et revérifié les deux fichiers sur Windows, puis a été retiré du workflow pour éviter une dépendance à un artefact temporaire. Vérifier la dernière CI de branche.

1. Lire les corrections en fin de providers.md. Développer en priorité le parcours Gemini CLI éligible via ACP après vérification des conditions et du confinement. Démontrer la vérification et la déconnexion ciblées sans consulter les identifiants. Pour OpenCode, distinguer la Console du fournisseur de modèle. Claude.ai exclu dans le parcours demandé. Cursor sans binaire Windows établi. Aucun nouveau fournisseur connecté. Ne pas importer ces CLI comme clients texte.
2. Ajouter les tests de flux et d’échec propres aux adaptateurs, dont la bascule confirmée et les profils distincts. Les sondes initialize vérifient seulement l’annonce des capacités. Suivre la décision d’Allan de poursuivre les autres travaux malgré une impossibilité centrale.
3. Finir la reconstruction écran par écran, les états d’installation réels, la revue visuelle des captures, les transitions, la navigation clavier, le contrôle des contrastes et les traductions. Voir design/audit.md. Ne pas publier de version intermédiaire. Une seule rc.2 après contrôles complets et CI Windows verte.

## Contrôle OpenCode ACP

Trois profils vides Linux pour Gemini et OpenCode ont annoncé ACP v1 sans connexion. Ces réponses ne constituent pas une preuve d’authentification. Critères de test des fournisseurs dans test-0.8.0.md.

## Sonde Gemini ACP · rc.2 en cours

Contrôle de initialize sans authentification ni modèle, avec trois dossiers vides. Aucun adaptateur activé. Artefact intermédiaire demandé sur 1669090, ne pas publier.

## Travail en cours · 0.8.0-rc.2 non publiée

feat/providers uniquement. Version de test pour artefact Windows. Catalogue, jauges, orbe CSS et validation des débordements en cours. Les quatre clients supplémentaires restent indisponibles. Lire les compléments Gemini et OpenCode dans providers.md. Conserver main et la rc.1 jusqu’à clôture.

## Préparation rc.2 · audit

Comparaison Linux sur cd8344c avec npm test -- --maxWorkers=4 puis 1 (80/80 deux fois). Préférences 3799 puis 656 ms, parcours Comptes 1565 puis 1055 ms. Le quota CPU du conteneur a limité 217 périodes sur 300 pendant le premier passage. La charge amplifie la latence. Les anciens journaux indiquent un délai de 5000 ms dépassé et une attente du texte de la page différée expirée. Cause historique exacte non isolée. Fichiers Vitest séquentiels, délais et assertions conservés. Catalogue sans promesse de disponibilité et cartes adaptées aux noms longs. Travail sur feat/providers sans publication.

## 0.8.0-rc.1 publiée · validation utilisateur en attente

[Pré-release](https://github.com/Alln13k/Roomify/releases/tag/v0.8.0-rc.1) · [tag](https://github.com/Alln13k/Roomify/tree/v0.8.0-rc.1) · [procédure](test-0.8.0.md) · [fiches et contrat v3](providers.md)

La stable reste 0.5.0. La mise à niveau 0.4.0 → 0.5.0 reste à tester par Allan. Aucune nouvelle stable ni autre candidate sans instruction. Les skills de feat/v0.7.0 restent séparés. Les points 0.6 reportés sont dans ROADMAP.md.

- Commit 0fd8932, [CI branche](https://github.com/Alln13k/Roomify/actions/runs/49560605018) puis avance rapide de main et [CI main](https://github.com/Alln13k/Roomify/actions/runs/49562135960) réussies. 80 tests frontend et 82 Rust Windows. ESLint, Prettier, TypeScript, Vite, rustfmt et Clippy réussis.
- Linux, 88 tests Rust et 80 tests frontend avec un seul worker Vitest. Deux passages parallèles avaient chacun échoué sur un test différent (attente de l’état vide des comptes puis délai de 5 s du test de préférences). Aucune assertion ni délai modifiés. Cause de ces dépassements non isolée.
- [Build main](https://github.com/Alln13k/Roomify/actions/runs/49562135839) Windows x64, NSIS signé pour Tauri, installation silencieuse et version contrôlées. [Publication](https://github.com/Alln13k/Roomify/actions/runs/49564493891) depuis main. Deux fichiers publics retéléchargés, HTTP 200, SHA-256 comparé aux métadonnées et signature Tauri validée avec la clé publique identique à la 0.5.0. Pas de validation Authenticode. Les 17 pré-releases ne contenaient aucun latest.json lors du contrôle. GitHub Latest et le manifeste stable inchangé annoncent 0.5.0.

| Fichier                              | SHA-256                                                          |
| ------------------------------------ | ---------------------------------------------------------------- |
| Roomify_0.8.0-rc.1_x64-setup.exe     | 7e90e9ed6b0cb6beb712595a17123b32717d836f96c270adbfab22e956df1eb5 |
| Roomify_0.8.0-rc.1_x64-setup.exe.sig | 0b82d1aad04ebd144fdbdf82c25b379aba1325fb5793addd6a4a409c3201c98d |

**Limite essentielle.** Codex reste le seul service directement intégré. La nouvelle interface publique roomify-text/1 accepte des clients natifs tiers compatibles, dont aucun n'est fourni. Le JSON seul ne permet pas de se connecter. Processus factice exclusivement en test. Sans client officiel compatible, marquer les étapes correspondantes non testées. La séparation réelle des comptes, la connexion, la reprise et la fermeture sur le PC d'Allan restent à contrôler. [Sondes des trois CLI](https://github.com/Alln13k/Roomify/actions/runs/49558633617) limitées à la version et à l'aide. Aucun compte réel, aucune conclusion de validation par Allan. Les quatre adaptateurs étudiés sont reportés.

Les sections suivantes décrivent les états antérieurs.

## Contrôle des imports 0.8.0-rc.1

Les définitions et programmes passent par les contrôles de chemins. Le registre conserve les approbations sans lancer les clients externes. Test supplémentaire de réouverture et de refus de substitution. [Procédure Windows](test-0.8.0.md). Régression en cours. Aucun compte réel utilisé.

## Interface 0.8.0-rc.1 sur feat/providers

Import par sélecteurs natifs, vérification manuelle et reprise texte sans références. Tests ciblés du catalogue et du basculement réussis avec simulations. CI complète, artefact et publication encore à contrôler. Les skills restent isolés.

## Branche feat/providers · transport texte

Sondes Windows 49558633617 réussies sans compte. Contrat texte v3 documenté et backend développé, trois tests ciblés Linux réussis avec processus de test. Interface et régression à terminer. Aucun fournisseur tiers réel validé, aucune publication.

## Étude fournisseurs

Recherche corrigée en 937e6c0. Quatre fiches et sources dans providers.md. Sondes Linux sans compte réussies. Contrôle Windows séparé, workflow provider-probes. Le build-test manuel accepte feat/providers pour un artefact sans publication.

## Priorité fournisseurs · reprise depuis main efd1e9b

Branche feat/providers indépendante de feat/v0.7.0. Corriger la casse Unicode de la recherche avant les fiches fournisseurs. Garder la 0.5.0 stable. Voir la suite historique ci-dessous.

## B · vérifications du code de la candidate

Au commit 5d0e018, [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49534754649) et [compilation de contrôle](https://github.com/Alln13k/Roomify/actions/runs/49534760256) réussies. 77 tests Rust Windows et 78 frontend. NSIS signé et installé silencieusement, version relue. [Mesures](performance.md) et [revue](design-review.md). La campagne longue de défilement a dépassé 5 800 cycles, avec pages simulées. Relever son résultat final avant de conclure. Une nouvelle compilation au SHA final est nécessaire même après changement documentaire. Aucune validation humaine de la candidate ni du passage 0.4 vers 0.5.

## Préparation de la candidate 0.6.0-rc.1

Workflow preview.yml limité à main et perf/v0.6.0. Publication preview-release.yml uniquement sur main après validation Windows du même SHA. Contrôler les deux fichiers publics, la signature et le maintien de la stable 0.5.0. Ne pas publier sur le seul résultat des tests locaux. Vérifier la dernière CI et la fin des campagnes d’endurance et de géométrie.

## B · sauvegarde logique et endurance

Archive JSON .roomify v1 via dialogues natifs, import transactionnel avec sélection manuelle de chaque dossier et nouveaux identifiants. Aucun import de SQL, de session, d’instruction ou de permission. Tests Rust Linux 83 réussis. Refaire le test Windows natif. Scripts endurance.mjs et layout-audit.mjs avec le build servi sur 127.0.0.1:4173, CHROMIUM pointant sur Chromium. Contrôler les résultats avant publication. Aucun compte réel en CI.

## B · point intermédiaire sur perf/v0.6.0

Pagination par curseur (50 messages), virtualisation des articles hors champ, WAL et copie SQLite contrôlée avant migration des bases existantes. La politique de nouvelle installation était déjà Proposer. Le même choix couvre désormais un champ manquant sans modifier les choix explicites. 81 tests Rust Linux réussis. CI Windows à vérifier au SHA de branche. Restent notamment export et restauration sans comptes, endurance et revue visuelle. Aucune publication à ce stade. Le passage 0.4 → 0.5 reste non validé. Claude indisponible, basculement manuel et expérimentation après la 1.0.

# Phase B · sauvegarde sur perf/v0.6.0

Base main 8ffbbf9. Seule la phase A est publiée. Aucune fusion ni publication de B. Version de travail encore 0.5.0. Découpage Comptes et À propos, composants Markdown stables, coloration nettoyée, script de tailles. 76 tests frontend locaux, lint et build réussis. [Mesures](performance.md), [protocole](token-efficiency.md), [test provisoire](test-0.6.0.md). Vérifier la CI du dernier SHA de branche avant reprise.

Blocage des mesures réelles de consommation · aucun poste Windows connecté d’Allan dans cet environnement et aucun compte autorisé en CI. Obtenir l’accord d’Allan pour un essai local borné et son budget de tours. Ne demander ni identifiants ni journaux. Avant cet essai, instrumenter les compteurs officiels par fil, sans confondre capacité et consommation.

Travail restant en B · virtualisation et pagination, profils et animations, endurance, SQLite et sauvegardes, IPC, reprise et restauration, diagnostics, audit des vérifications de comptes, mesures de consommation et matrice visuelle. Ne pas publier ce travail partiel. C à F non développées. [Proposition F uniquement](roomify-mode.md).

# Phase A · 0.5.0

La [stable 0.5.0](https://github.com/Alln13k/Roomify/releases/tag/v0.5.0) est Latest, publiée le 15 décembre 2026 à b3722ce. Allan déclare oralement « tout passe » sur la candidate Windows. [Mise à niveau depuis 0.4.0](test-0.5.0.md) non validée. Le code est identique à la rc.1 après normalisation des six lignes de version. Lint, format, 72 tests frontend et 79 Rust Linux réussis. [CI de branche](https://github.com/Alln13k/Roomify/actions/runs/49511288052) dont 72 tests Rust Windows, [main](https://github.com/Alln13k/Roomify/actions/runs/49512645526), [tag](https://github.com/Alln13k/Roomify/actions/runs/49512654342) et [publication Windows](https://github.com/Alln13k/Roomify/actions/runs/49512654398) réussies.

Après publication, HTTP 200 pour latest.json aux deux adresses, Roomify_0.5.0_x64-setup.exe et sa signature .sig. Manifeste 0.5.0 supérieur à 0.4.0 et à la candidate selon SemVer. URL exacte, signature identique et vérifiée avec la clé intégrée en 0.4.0. SHA-256 `311e327e427433f6f5456b4f0a783f80148cc5593b823f85aa627fd956f38f62`. Aucun manifeste sur les 15 pré-releases. Authenticode non vérifié.

Suite du [plan v1](V1_PLAN.md) sur branche distincte pour B. Aucune autre promotion stable autorisée. [Rotation](key-rotation.md) avant diffusion. Les indications ci-dessous sont historiques.

# 0.5.0-rc.1 · pré-release Windows publiée le 14 décembre 2026

Stable publiée 0.4.0, interface conservée selon la dernière instruction d’Allan. [Audit](design/audit.md), [choix](design/DA.md), [mesures](design/mesures.md), [test](test-0.5.0.md). Une seule candidate. Aucun compte réel utilisé pour les essais automatisés. 72 tests frontend et 79 tests Rust Linux réussis. [CI de branche](https://github.com/Alln13k/Roomify/actions/runs/49377546277) et [CI main](https://github.com/Alln13k/Roomify/actions/runs/49379143241) vertes, dont 72 tests Rust Windows et 72 frontend. [Build-test](https://github.com/Alln13k/Roomify/actions/runs/49377544723) avec contrôle du sous-système graphique, signature, installation silencieuse et version relue. [Publication](https://github.com/Alln13k/Roomify/actions/runs/49379195478) du même artefact, [candidate 35bcdcc](https://github.com/Alln13k/Roomify/releases/tag/v0.5.0-rc.1) vérifiée après téléchargement public. Installateur et signature seulement. Aucun latest.json sur les 15 pré-releases. Le manifeste stable annonce 0.4.0. Attendre le test d’Allan. Aucun accord pour la stable. [Rotation](rotation-cle.md) par Allan avant diffusion externe.

**Reporté à 0.5.1** · conversion complète des anciennes animations décoratives aux seules propriétés transform et opacity, traduction des messages natifs et des libellés de protocole encore en français. Conserver les protections et l’apparence de 0.4. La validation exhaustive au clavier, sur matériel réel et avec comptes reste à effectuer.

## Historique

# 0.4.0-validation.2 publiée le 14 décembre 2026

La stable [v0.4.0](https://github.com/Alln13k/Roomify/releases/tag/v0.4.0) est publiée. Le workflow Windows [49363986595](https://github.com/Alln13k/Roomify/actions/runs/49363986595) a validé les tests, compilé l’installateur NSIS signé et publié `latest.json`, l’installateur et sa signature `.sig`.

Avant toute stable, [essais Windows](test-0.4.0.md) par Allan dont A → B, au moins un testeur externe et autorisation explicite. Aucun compte réel utilisé en CI. Aucune preuve de commandes ou d’écriture authentifiée sur cette version. Les autres services restent indisponibles. Sections suivantes historiques.

## Contrôle Windows · validation 2

La CI 49357496052 a refusé la publication du commit 4f0ca50. La création dans le répertoire temporaire Windows restait non confirmée. Projet de test déplacé sous le répertoire de travail comme les tests de pièces jointes, avec vérification supplémentaire du chemin autorisé. Protections et assertions conservées.

## Activité et permissions en validation

Migration 007, événements publics bornés, métadonnées des messages, images vérifiées et comparaison des fichiers. [Sonde des trois versions Windows](https://github.com/Alln13k/Roomify/actions/runs/49356433492) avec politique never et workspaceWrite, sans tour authentifié. 14 tests ciblés frontend réussis.

## 0.4.0-validation.2 · préparation

Allan signale que MXC résout son repli Build. [Sonde Windows](https://github.com/Alln13k/Roomify/actions/runs/49355990798) sur 0.173.0, 0.177.3 et 0.177.4 sans identifiants. MXC par processus, Accès complet explicite limité au projet. Tests réels attendus. Stable inchangée.

# 0.4.0-validation.1 · pré-release Windows publiée le 14 décembre 2026

Jalons 5 et 6 réunis. 74 tests Linux et 66 frontend, ESLint, TypeScript, build Vite et Clippy Windows GNU réussis localement. Le contrôle 49350326714 sur un commit intermédiaire a échoué sur le formatage de providers.md, corrigé ensuite. [CI Windows réussie](https://github.com/Alln13k/Roomify/actions/runs/49351209575) sur 99d45e9, 67 tests Rust dont le serveur Codex officiel sans identifiants. Intégration dans main par avance rapide. [Publication Windows NSIS](https://github.com/Alln13k/Roomify/actions/runs/49351209081) réussie. [Pré-release](https://github.com/Alln13k/Roomify/releases/tag/v0.4.0-validation.1) publique avec uniquement Roomify_0.4.0-validation.1_x64-setup.exe et sa signature .sig. Signature du téléchargement vérifiée avec la clé publique inchangée. Aucun latest.json de test. Manifeste stable HTTP 200. Stable 0.3.0 inchangée. Aucun test de compte réel pour cette version.

[Procédure](test-0.4.0.md) · [Testeurs](NOTES_TESTEURS.md) · [Rotation, action d’Allan](rotation-cle.md) · [Matrice](providers.md). Aucune autorisation de publier une stable. Cas inter-services simulé en tests, indisponible en production. La suggestion automatique ouvre seulement la proposition de changement. Aucun rejeu automatique. Les sections antérieures sont historiques.

## Continuité en développement

Migration 006, fils distincts, sélection et aperçu de reprise. 72 tests Linux et Clippy cible Windows GNU réussis. Vérifications frontend en cours. Aucun envoi réel effectué.

## 0.4.0 · jalons 5 et 6 réunis

Branche feat/continuite depuis 66b35c3. Étude des cinq outils dans providers.md. Stable 0.3.0 inchangée. Aucun test authentifié de bascule.

# RC6 publiée le 14 décembre 2026

[Pré-release signée](https://github.com/Alln13k/Roomify/releases/tag/v0.4.0-rc.6) au commit 6d20142, intégrée à main après [CI Windows verte](https://github.com/Alln13k/Roomify/actions/runs/49342636057). [CI main](https://github.com/Alln13k/Roomify/actions/runs/49343814703) et [publication](https://github.com/Alln13k/Roomify/actions/runs/49342633410) réussies. 64 tests frontend, 63 tests Rust Windows, 70 tests Rust Linux. Signature Tauri du téléchargement vérifiée, 12 pré-releases sans manifeste, stable HTTP 200 en 0.3.0.

Prochaine vérification par Allan dans Diagnostic Build sur Compte 1. Comparer notConfigured/readOnly à la sonde temporaire MXC avant de décider d’une modification. Ne pas déduire une absence de confiance de la seule lecture seule. La cause sur le poste, la modification via config/value/write et l’écriture réelle dans le projet restent non prouvées. [Guide détaillé](test-0.4.0-rc.6.md).

## Préparation de RC6

Allan a reproduit la lecture seule sur RC5 (0.177.4). Plan et brouillon fonctionnels. Comparer les réglages du profil isolé et la disponibilité Windows. Codex peut inscrire la confiance si thread/start reçoit cwd et autorise les écritures. Vérification sur dossier marqué, via répertoire de travail du processus, sans envoi de tour.

RC6 développée sur feat/rc6. [Sonde réelle Windows sans compte](https://github.com/Alln13k/Roomify/actions/runs/49341597417) verte. Profil de test sans modification et dossier exact sur les trois versions. [Diagnostic et test manuel](test-0.4.0-rc.6.md). Aucune validation de l’écriture de réglage ou du projet sur le PC d’Allan. Aucune stable autorisée.

# RC5 publiée le 14 décembre 2026

[Pré-release 0.4.0-rc.5](https://github.com/Alln13k/Roomify/releases/tag/v0.4.0-rc.5), commit d5d42d2 sur feat/rc5, intégré par avance rapide dans main après [CI Windows verte](https://github.com/Alln13k/Roomify/actions/runs/49338270581). [Build et publication Windows](https://github.com/Alln13k/Roomify/actions/runs/49338266691) réussis. 62 tests frontend et 58 tests Rust sous Windows, 65 tests Rust locaux sur Linux. [Captures et procédure de validation](test-0.4.0-rc.5.md). La validation sur le PC d’Allan reste à faire, en particulier le profil Windows, les écritures et le changement de CLI avec compte connecté.

Installateur NSIS et signature téléchargés à nouveau, signature Tauri et commentaire vérifiés. Aucun latest.json sur les 11 pré-releases. Le manifeste stable renvoie HTTP 200 et 0.3.0. Ne publier aucune stable sans autorisation explicite.

## Préparation de la RC5

Comparaison Windows sans compte des versions 0.173.0, 0.177.3 et 0.177.4 (dernière stable npm observée). Aucun changement du canal stable. [Sonde Windows](https://github.com/Alln13k/Roomify/actions/runs/49335845580) sans compte, même rétrogradation en lecture seule sur trois versions, workspaceWrite avec MXC explicite. Nouvelle vérification du paramètre temporaire et du projet de test approuvé. Écriture réelle non prouvée.

RC4 publiée depuis feat/themes-selecteurs et essayée par Allan avec Codex 0.177.4. RC5 développée sur feat/rc5, intégration effectuée après CI Windows verte. [Procédure et verdicts](test-0.4.0-rc.5.md). Nouvelle sonde 49337139399 verte. Le dossier temporaire approuvé seul ne corrige pas notConfigured. Correction de la jauge et des menus, contrôle Windows et MXC opt-in, installation npm isolée. Test réel avec compte, écriture et mise à jour non prouvés. Ne pas publier de stable.

Le premier build RC5 a été annulé avant publication pour corriger le pourcentage tronqué dans l’en-tête. Les trois jauges et le pied de page sont contrôlés par scripts/menus.mjs. Build attend la réponse de disponibilité Windows avant de démarrer le fil.

### Historique antérieur

> Correctif rc.4 : centrage des interrupteurs vérifié dans Chromium dans les deux positions. Rendu Windows natif à confirmer.

## Historique de préparation de 0.4.0-rc.4

Candidate Windows à publier après CI verte. Sélecteurs, interrupteurs, thème Black monochrome, palette personnalisée et messages de diagnostic Codex. L’erreur Build réelle reste à confirmer sur le PC d’Allan. Les protections restent actives. Stable 0.3.0 inchangée. Aucun test utilisateur de cette candidate.

## Thème Black monochrome en préparation

La branche feat/themes-selecteurs harmonise les accents, états, blocs et indicateurs du thème Black en niveaux de gris. Les animations et composants 3D conservent leurs mouvements et deviennent monochromes, y compris en mouvement réduit. Les images des conversations restent inchangées. Les 59 tests frontend passent localement. Les 102 captures Chromium des 17 composants en Ciel, Nuit et Black passent en mouvement normal et réduit. Neuf contrôles Black ont été examinés pixel par pixel, sans couleur détectée. Rendu natif Windows non validé. Aucune nouvelle publication. Le diagnostic Build avec Codex Windows reste ouvert.

## Blocage Build sur Codex Windows

La sonde réelle sans compte [49163530688](https://github.com/Alln13k/Roomify/actions/runs/49163530688) compare Codex 0.177.4 avec deux profils vierges. Sans réglage, thread/start répond readOnly à workspace-write. Avec [windows] sandbox = "mxc", il répond workspaceWrite, réseau désactivé et racines supplémentaires vides. Le test ne prouve pas la cause sur le PC d’Allan et ne lance aucun tour authentifié. La [documentation officielle](https://developers.openai.com/codex/windows/) explique MXC et ses conditions. Le message préparé distingue ce cas. Une action sur son PC ou un essai d’une candidate est nécessaire pour connaître sa configuration réelle et valider Build. Ne pas forcer la politique ni toucher aux secrets.

## Résultat de la sonde Windows

La sonde sans compte [49163440937](https://github.com/Alln13k/Roomify/actions/runs/49163440937) montre que Codex 0.177.4 renvoie readOnly en réponse à workspace-write avec un profil vierge sur le runner Windows. Roomify rejette cet écart. Cela reproduit une cause possible du message, sans établir la configuration du PC d’Allan. Une sonde du réglage officiel MXC suit. Ne pas modifier les protections pour forcer Build.

## Diagnostic Windows 0.177.4

Une sonde officielle sans compte a été ajoutée pour comparer les protections et la normalisation du dossier sur Windows. Aucun message, jeton ou chemin réel n’est journalisé. Le diagnostic reste en cours. Ne pas publier de correctif comme validé avant les résultats.

## Diagnostic Codex et indicateur de réflexion

Sur feat/themes-selecteurs, suppression du R central dans la conversation et messages distincts pour les contrôles de politique, bac à sable et dossier. La cause réelle de l’erreur observée sous Windows reste inconnue. Aucun contrôle de sécurité supprimé. Test Rust ciblé et suite frontend réussis localement. CI Windows et essai réel à effectuer. Aucun nouvel installateur publié.

## Corrections des sélecteurs et thèmes en cours

Branche feat/themes-selecteurs issue de a717451. Menus élargis, recherche réservée aux longues listes, interrupteurs centrés, thème Black et une palette personnalisée locale. Vérification visuelle native Windows et contraste des couleurs personnalisées à compléter avant diffusion. Aucune nouvelle publication.

# Jalon 5 · pré-release 0.4.0-rc.3 publiée le 13 décembre 2026

[Pré-release](https://github.com/Alln13k/Roomify/releases/tag/v0.4.0-rc.3) · [tag et code f5c5bd7](https://github.com/Alln13k/Roomify/tree/v0.4.0-rc.3) · [CI de branche](https://github.com/Alln13k/Roomify/actions/runs/49160191615) · [CI main](https://github.com/Alln13k/Roomify/actions/runs/49160874670) · [publication Windows](https://github.com/Alln13k/Roomify/actions/runs/49160874122). Intégration de feat/rc3 en avance rapide après CI verte. La branche feat/jalon-6-reprise n’a pas été intégrée.

- Développé en deux phases. Cache des comptes, Plan et Build, quota officiel, pièces jointes par référence en flux, puis Ciel et Nuit et 17 adaptations Uiverse MIT. Le schéma SQLite 5 est conservé. Les références persistantes et les dossiers demandent un nouvel accord à l’envoi. Les réponses aux dossiers, aux références conservées et aux pièces sensibles restent temporaires à l’écran. Voir le [contrat fournisseur](providers.md).
- Tests automatiques réussis sur le code publié. 62 tests Rust Linux, 54 Rust Windows et 58 frontend. Contrôles de version, TypeScript, ESLint, Prettier, rustfmt et Clippy réussis. Deux passages Chromium avec données simulées, 30 configurations chacun. Un contrôle complémentaire de huit fragments par configuration sur la compilation web finale vérifie la position de la saisie, l’unicité de l’indicateur et l’absence de nouvelle vérification à trois ouvertures du sélecteur. Voir la [revue](design-review.md). Mesure du ciel animé à 54 i/s, objectif de 60 non garanti.
- Compilé et signé sur GitHub Actions Windows x64. Deux fichiers publics, HTTP 200. La signature Tauri des téléchargements a été vérifiée avec la clé intégrée, identique à la stable. Les empreintes SHA-256 correspondent à celles de l’API GitHub.
  - Roomify_0.4.0-rc.3_x64-setup.exe — `1b67e41a39af1b1b5c4783891b364f48c53b4d349d2e27739182311250c64336`
  - Roomify_0.4.0-rc.3_x64-setup.exe.sig — `bef0e847ec5165d8579ec939ed4a329f51e013186bb5e2fad0f645f953dd6f0a`
- Publié en pré-release, hors brouillon. Aucune des neuf pré-releases ne contient latest.json. La dernière stable est toujours v0.3.0. Son [manifeste](https://github.com/Alln13k/Roomify/releases/latest/download/latest.json) est identique octet par octet avant et après publication, SHA-256 `1ce03cdc346d42797607ded0835aedae71ecfff676ccbf9fe0e7f024ac26c75d`.

**Aucune validation par Allan de cette candidate.** Attendre le [test Windows par-dessus la rc.2](test-0.4.0-rc.3.md). Vérifier notamment profils et conversations existants, comportement réel de Codex et des permissions, quotas, dépôt, collage, fichiers volumineux, installation npm, sons, rendu WebView2, effets 3D et cadence GPU. Le choix du mode de collaboration repose sur une interface officielle expérimentale. La compilation ne valide pas ces parcours. Aucune stable ni intégration du jalon suivant autorisée.

## Historique des versions précédentes

# Jalon 5 · pré-release 0.4.0-rc.2 publiée le 13 décembre 2026

[Release](https://github.com/Alln13k/Roomify/releases/tag/v0.4.0-rc.2) · [tag et code 1f357e6](https://github.com/Alln13k/Roomify/tree/v0.4.0-rc.2) · [CI de branche](https://github.com/Alln13k/Roomify/actions/runs/49149955787) · [CI main](https://github.com/Alln13k/Roomify/actions/runs/49150606697) · [publication Windows](https://github.com/Alln13k/Roomify/actions/runs/49150605614). Avance rapide, sans intégration du jalon 6.

Tests réussis sur le code publié, 57 Rust Linux, 49 Rust Windows et 36 frontend. Vérifications Chromium simulées dans [la revue rc.2](design-review-rc2.md). NSIS Windows signé. Téléchargements publics HTTP 200 pour Roomify_0.4.0-rc.2_x64-setup.exe et son fichier .sig. SHA-256 de l’installateur `c3ce4a458993d4bea0ea023eee2ba00943161330c0020ed3d6bf80868a9629e9`. Signature vérifiée à nouveau sur les fichiers publics avec la clé intégrée identique à la stable. Huit pré-releases inventoriées, aucune avec latest.json. Canal stable et manifeste 0.3.0 inchangés.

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

# Passation

Le jalon 3 est validé par le test réel utilisateur de la rc.2 sur Windows avec deux comptes Codex, y compris persistance, renommage, réorganisation, déconnexion, reconnexion et suppression ciblée. La stable 0.2.0 est publiée, sa CI Windows et ses trois fichiers publics sont vérifiés, ainsi que la signature et latest.json. Faire vérifier la mise à jour intégrée depuis 0.1.1 et la conservation des données.

[Phase A publiée](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0-rc.1) sur ec4c8ae. [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49014963908) et [compilation NSIS](https://github.com/Alln13k/Roomify/actions/runs/49014963277) réussies. Installateur public et signature Tauri vérifiés, sans latest.json.

[Phase B publiée](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0-rc.2) sur df03063 le 12 décembre 2026 après [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49016524228) et [compilation NSIS](https://github.com/Alln13k/Roomify/actions/runs/49016523684). Le serveur officiel 0.173.0 a ouvert un fil sans compte, sans envoi de message. Les deux pré-releases contiennent uniquement Roomify_0.3.0_x64-setup.exe et Roomify_0.3.0_x64-setup.exe.sig. Les téléchargements publics et signatures ont été vérifiés avec la clé intégrée. Le manifeste stable pointe toujours vers 0.2.0.

Stable 0.2.0 inchangée. Premiers retours rc.2 reçus depuis cette publication. Suivre [le protocole Windows](test-0.3.0.md). Attendre test réel et autorisation explicite avant toute stable 0.3.0.

Premier essai CI rc.2 sur 07afaba interrompu par un verrou Windows (erreur 32) au test Codex hors compte. Le test utilise désormais le Job Object de production, attend la fin du processus et exige la disparition du répertoire temporaire après libération des verrous.

## Publication v0.8.0-rc.2

La publication de la pré-release est préparée depuis le commit applicatif validé `38f1c71`. Le workflow de release accepte désormais les suffixes `-rc`, publie l’installateur et son `.sig`, et refuse `latest.json` pour une pré-release. La stable v0.5.0 reste inchangée.

## Pré-release publiée

La pré-release [v0.8.0-rc.2](https://github.com/Alln13k/Roomify/releases/tag/v0.8.0-rc.2) est publiée comme pré-release GitHub, sans `latest.json`. Assets publiés : `Roomify_0.8.0-rc.2_x64-setup.exe` et son `.sig`. SHA-256 de l’installateur : `511719b17888b790a75150e94dbc422c74cb72e59b3f1af01aa03421d6b71c92`. La signature Tauri a été vérifiée après téléchargement. La stable reste v0.5.0.
