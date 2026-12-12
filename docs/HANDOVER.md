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

# Passation

Le jalon 3 est validé par le test réel utilisateur de la rc.2 sur Windows avec deux comptes Codex, y compris persistance, renommage, réorganisation, déconnexion, reconnexion et suppression ciblée. La stable 0.2.0 est publiée, sa CI Windows et ses trois fichiers publics sont vérifiés, ainsi que la signature et latest.json. Faire vérifier la mise à jour intégrée depuis 0.1.1 et la conservation des données.

[Phase A publiée](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0-rc.1) sur ec4c8ae. [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49014963908) et [compilation NSIS](https://github.com/Alln13k/Roomify/actions/runs/49014963277) réussies. Installateur public et signature Tauri vérifiés, sans latest.json.

[Phase B publiée](https://github.com/Alln13k/Roomify/releases/tag/v0.3.0-rc.2) sur df03063 le 12 décembre 2026 après [CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49016524228) et [compilation NSIS](https://github.com/Alln13k/Roomify/actions/runs/49016523684). Le serveur officiel 0.173.0 a ouvert un fil sans compte, sans envoi de message. Les deux pré-releases contiennent uniquement Roomify_0.3.0_x64-setup.exe et Roomify_0.3.0_x64-setup.exe.sig. Les téléchargements publics et signatures ont été vérifiés avec la clé intégrée. Le manifeste stable pointe toujours vers 0.2.0.

Stable 0.2.0 inchangée. Aucun test utilisateur du jalon 4 confirmé. Suivre [le protocole Windows](test-0.3.0.md). Attendre test réel et autorisation explicite avant toute stable 0.3.0.

Premier essai CI rc.2 sur 07afaba interrompu par un verrou Windows (erreur 32) au test Codex hors compte. Le test utilise désormais le Job Object de production, attend la fin du processus et exige la disparition du répertoire temporaire après libération des verrous.
