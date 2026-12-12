# Rc.3 — arrêt après trois échecs du même test

Le 12 décembre 2026, reprise selon la nouvelle consigne d’Allan. L’absence de preuve Windows authentifiée ne bloque plus le développement. Le test manuel d’écriture reste non prouvé. Le blocage documentaire de la session précédente est levé.

## Condition d’arrêt atteinte

npm test a échoué trois fois successivement sur le test « filtre, valide le nom et actualise après renommage » de frontend/src/features/accounts/AccountsPage.test.tsx. Même assertion, ligne 214, après sélection de active dans Tous les états, Perso, compte désactivé, reste affiché. Résultats frontend successifs 14/16, 15/16 et 15/16. Aucun test supprimé ni assoupli. Aucune quatrième exécution effectuée.

Cause probable identifiée par inspection après arrêt, les options du filtre sont construites à partir des badges courants. La vérification automatique transforme active en checking avant que le filtre active soit sélectionné. Une option active absente fait échouer la sélection. La modification du prédicat match seule n’a pas résolu ce problème. Cette explication doit encore être confirmée par une correction et un test dans une reprise autorisée.

Aucune rc.3 publiée. Aucun nouveau commit, push ni workflow déclenché. Modifications locales non committées sur main, base 2a25f21. Ne pas déclencher le workflow preview tant que les tests n’ont pas réussi. Il cible désormais rc.3 dans les changements locaux. La version locale est 0.3.0-rc.3, tandis que GitHub distribue toujours les versions précédentes.

## Code en cours, incomplet et non validé

1. workspace_error.rs ajoute des catégories sérialisées sans chemins bruts. workspace.rs utilise ces catégories pour plusieurs contrôles et les erreurs SQLite. Projects.tsx sépare les erreurs de dialogue de celles de l’espace principal et ajoute les détails par code. La couverture d’une cause par test et le traitement de toutes les opérations introuvables restent à compléter. Un test parcourt les catégories, ce qui ne remplace pas leur reproduction réelle.
2. Paramètres de contexte persistés dans settings, limites initiales proposées de 128 fichiers et 512 Kio, plafonds de 512 fichiers et 2 Mio. Aperçu des fichiers, octets et estimation approximative par quatre octets, case de confirmation au-delà du seuil. Ces valeurs sont des choix de développement, sans mesure de coût réel. Vérifier la fraîcheur de l’aperçu quand les pièces jointes changent, l’application du consentement côté backend et ajouter les tests de limites exigés avant publication.
3. Demandes d’autorisation structurées, champs absents masqués, texte de commande brut, JSON replié, valeurs untrusted et read-only/workspace-write affichées, avertissement sur la lecture seule et portée des décisions. La politique et la sandbox transmises sont inchangées. Les tests de rendu, d’attente et de refus restent à compléter.
4. Helpers de chemins et dates locales. Migration additive 005_model.sql et stockage du modèle annoncé. Champ vidé avant envoi et restauré après erreur. Ajouter les tests spécifiques de migration depuis rc.2, de rendu et de restauration du texte.
5. Versions locales synchronisées en 0.3.0-rc.3 et expression du script étendue aux suffixes rc.N. Compatibilité NSIS et plugin updater non validée. La documentation du schéma Tauri accepte SemVer et le plugin compare release.version > current_version, mais cela ne remplace pas les tests et le build Windows demandés. Ne pas annoncer une preuve de compatibilité complète.
6. Vérification automatique des comptes actifs et activés, une fois par chargement d’application, en arrière-plan avec checking puis résultat ou unknown. Bouton manuel conservé. Régression du filtre à résoudre, tests multi-comptes et erreurs à ajouter. Les profils désactivés et pending ne sont pas revérifiés dans cette implémentation en cours.

## Contrôles effectués

Rust Linux, 33 tests réussis après correction de la colonne name de settings. Le premier essai Rust avait échoué car la requête utilisait key. Les tests couvrant spécifiquement toutes les nouvelles exigences ne sont pas encore écrits. ESLint a réussi avant les derniers ajustements. TypeScript et Vite ont compilé avant la synchronisation finale du suffixe. Rustfmt a été exécuté. Pas de nouveau Clippy, pas de contrôle final Prettier et aucun build Windows pour ce travail. Ne pas présenter ces contrôles partiels comme une validation de rc.3.

La stabilité, les signatures et le canal GitHub n’ont pas été modifiés par cette reprise. Aucun contrôle distant supplémentaire ne doit être déduit de cette absence de publication. Licence, clé publique, CSP et permissions Tauri conservées dans les modifications locales.

Les essais Windows utilisateur restant à effectuer sont décrits dans test-0.3.0.md. Le retour réel sur rc.2 couvre conversation, streaming, Markdown, copie de code et apparition d’une autorisation, sans valider le reste.


## Historique

# Reprise rc.3 — investigation et arrêt avant développement

Le 12 décembre 2026, Allan confirme sur Windows avec ses vrais comptes la conversation rc.2, le streaming, Markdown, la copie de code et l’apparition d’une autorisation. Cela ne valide pas encore l’arrêt, le nettoyage des processus, les écritures, le diff, la sortie, le contexte joint et la reprise après fermeture.

Aucune rc.3 publiée. Aucune correction produit dans cette reprise. Stable 0.2.0 inchangée. Le dépôt main a été vérifié et récupéré sans écraser de changements locaux.

## Point nécessitant une vérification d’Allan

La mission exige une preuve d’exécution réelle d’une écriture approuvée en lecture seule sur Windows. Cette reprise dispose d’un environnement Linux et d’aucun compte de test autorisé. Le test Windows antérieur sans compte s’arrête avant turn/start, il ne prouve aucune exécution après approbation. Une simulation du dialogue ne prouverait pas la protection effective du PC d’Allan.

Les sources officielles 0.173.0 distinguent la politique du fil du backend de sandbox Windows. prepare_windows_sandbox_config peut retourner SandboxType::None si aucun mode n’est sélectionné. sandbox_override_for_first_attempt peut sélectionner BypassSandboxFirstAttempt pour une escalade, ou EscalatedSandboxWithRestrictions si les restrictions de lecture interdisent le contournement du sandbox. La réponse thread/start contrôlée par Roomify ne suffit donc pas à établir l’isolation Windows réelle. La demande observée et le backend effectif sur le PC restent inconnus.

Avant de revendiquer la preuve demandée, faire un essai Windows contrôlé sur un dossier jetable sans secrets, avec le compte réel d’Allan, la version exacte, les demandes d’approbation et le résultat du renommage avant refus puis après accord. Conserver uniquement les métadonnées nécessaires, sans fichier d’authentification, jeton ou contenu privé. Ne pas conclure automatiquement qu’une commande de lecture ayant demandé un accord signifie que le sandbox est désactivé. La politique untrusted de Roomify peut déjà expliquer la demande.

Arrêt conformément à la condition utilisateur demandant de consigner le blocage lorsqu’une action d’Allan est nécessaire. Le développement des points 1 à 6 et la publication restent à faire. La possibilité d’un test Windows officiel sans compte couvrant ce chemin exact n’est pas établie ici et ne doit pas être présentée comme impossible.

## Résultats de l’inspection

Le message vague est émis à un seul endroit, le map_err final de workspace.rs, et agrège toutes les erreurs de apply. Projects.tsx réutilise le même état error dans la barre latérale et les dialogues. Le contexte est fixé à 32 fichiers et 65536 octets. Conversation.tsx affiche le détail JSON brut, conserve le modèle uniquement dans l’état React et laisse text rempli pendant la génération. Projects.tsx affiche folder et les dates SQLite directement. store.ts recharge les comptes sans les revérifier. Les scripts de version n’acceptent actuellement que X.Y.Z. Ces causes sont établies par lecture du code, sans nouveau test d’exécution des fonctionnalités.

L’étude sans code des quotas, modèles et économies de jetons est dans [ETUDE_CODEX_0.173.0.md](ETUDE_CODEX_0.173.0.md). L’affichage quota indisponible est une lacune de Roomify, puisque codex_rpc.rs appelle déjà account/rateLimits/read et abandonne les données.

## Historique antérieur

# Jalon 4 — projets et conversations

[Phase A publiée](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0-rc.1) sur ec4c8ae. [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49014963908) et [compilation NSIS](https://github.com/Alln13k/Roomify/actions/runs/49014963277) réussies. Installateur public et signature Tauri vérifiés, sans latest.json.

[Phase B publiée](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0-rc.2) sur df03063 le 12 décembre 2026 après [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49016524228) et [compilation NSIS](https://github.com/Alln13k/Roomify/actions/runs/49016523684). Le serveur officiel 0.173.0 a ouvert un fil sans compte, sans envoi de message. Les deux pré-releases contiennent uniquement Roomify_0.3.0_x64-setup.exe et Roomify_0.3.0_x64-setup.exe.sig. Les téléchargements publics et signatures ont été vérifiés avec la clé intégrée. Le manifeste stable pointe toujours vers 0.2.0.

Stable 0.2.0 inchangée. Aucun test utilisateur du jalon 4 confirmé. Suivre [le protocole Windows](test-0.3.0.md). Attendre test réel et autorisation explicite avant toute stable 0.3.0.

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
