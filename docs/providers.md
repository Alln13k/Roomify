## Cursor Agent · branche v1/cursor

Le [script Windows spécifique](https://cursor.com/install?win32=true) distribue [Cursor Agent](https://downloads.cursor.com/lab/2026.12.15-99da7c2/windows/x64/agent-cli-package.zip) indépendamment du lien générique redirigé vers Grok. Roomify utilise le node.exe et index.js livrés ensemble, comme le lanceur officiel. SHA-512 avant extraction, puis contrôle de la liste de fichiers et du contenu de la distribution. Un agent.exe du PATH ou un runtime Node global ne convient pas.

Dans Comptes, choisir Installer, puis vérifier l’outil et lire les [conditions](https://cursor.com/terms-of-service). Suivre le lien de login affiché dans le terminal. NO_OPEN_BROWSER est actif. Après connexion ou déconnexion, status --format json doit retourner isAuthenticated. Un code zéro seul ne suffit pas. Dossier CURSOR_CONFIG_DIR dédié. Un seul profil tant que l’isolation du stockage système n’est pas vérifiée. Aucune lecture des fichiers d’authentification.

Plan uniquement, dans le répertoire isolé, sans ouvrir le projet entier. Les documents confirmés sont envoyés via stdin. Le flux stream-json exige un résultat complet. Aucun quota estimé. Tester le statut avant et après connexion, un fichier jetable, les modèles, l’annulation et logout. Linux sans identifiants a confirmé la version, les options et le statut déconnecté. Aucune preuve de connexion réelle. Expérimental, hors distribution.

## OpenCode Console · voie API

Le client OpenCode installé et la connexion de la fiche sont distincts. Dans la [console officielle](https://opencode.ai/console), créer une clé API de portée minimale. Les sessions d’abonnement et les jetons échangés ne sont pas acceptés. Chaque profil utilise son entrée de trousseau. La déconnexion supprime cette entrée, sans révoquer la clé chez le fournisseur.

[GET /console/api/v2/me](https://opencode.ai/console/api/v2/llms.txt) valide le statut sans génération. Le corps de la réponse n’est pas exploité. Le [catalogue public](https://opencode.ai/inference/v1/models) est ensuite interrogé sans clé. Seuls les modèles annonçant Responses à l’origine OpenCode épinglée sont proposés. [Documentation des routes et de la facturation](https://opencode.ai/docs/zen/). Le chat direct refuse les sorties incomplètes ou contenant un appel d’outil. L’agent de projet utilise la même origine via Codex CLI, sur activation explicite. Aucun quota restant estimé.

Contrôle sans clé · 401 sur le profil et 200 sur la liste, avec 36 modèles Responses au relevé. L’accès aux modèles et la facturation dépendent de l’offre. Tests des filtres, du refus des jetons échangés et du décodage sans compte réel.

## Documents et images en discussion

Les adaptateurs intégrés Gemini, Claude Code, Antigravity et les API compatibles acceptent des fichiers sélectionnés. Limites de 12 fichiers et 128 Kio de texte UTF-8. Les dossiers, liens et contenus suspects sont refusés. Les aperçus PNG pour [Gemini](https://ai.google.dev/gemini-api/docs/image-understanding) et [Claude](https://platform.claude.com/docs/en/build-with-claude/vision) sont réencodés à 720 × 480 maximum, quatre images au plus. Une confirmation native rappelle la destination et la liste des fichiers. Les copies envoyées sont figées avant confirmation. Le filtrage ne sait pas repérer les secrets visibles sur une image. La réponse reste temporaire dans Roomify. Aucun accès général au projet ou droit d’écriture par cette voie. Les images nécessitent un modèle compatible, certaines offres peuvent les refuser.

## Agent de projet via Codex CLI · option expérimentale

Dans Comptes, faire détecter et approuver la CLI officielle Codex. Dans une discussion avec un modèle compatible, cocher « Agent de projet via Codex CLI ». Le compte sélectionné fournit le modèle. Aucun abonnement ChatGPT requis pour ce chemin. Le chat direct reste disponible. Les changements de profil réinitialisent cette option.

Le moteur officiel utilise le [protocole app-server](https://developers.openai.com/codex/app-server/) et un [fournisseur Responses](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/core/config.schema.json) sur une origine fixe. Dossier de configuration propre au compte, tour éphémère, réseau du bac à sable fermé, vérification du fournisseur, du modèle, du dossier et des approbations avant le prompt. Plan en lecture seule ou Build avec approbations. Aucun Accès complet. Aucun quota ChatGPT attribué au tiers. La Room reste distincte.

- Sans clé sur boucle locale uniquement · [Ollama](https://docs.ollama.com/api/openai-compatibility) et [LM Studio](https://lmstudio.ai/docs/developer/openai-compat/responses).
- Avec clé API utilisateur · [OpenRouter](https://openrouter.ai/docs/cookbook/coding-agents/codex-cli), [Groq](https://console.groq.com/docs/responses-api), [Mistral](https://docs.mistral.ai/llms/api/endpoint/responses/llms.txt), [Together](https://docs.together.ai/docs/inference/responses-api) et [xAI](https://docs.grok.com/developers/model-capabilities/text/comparison). La CLI approuvée reçoit la clé du trousseau par variable de processus. Exclusion explicite de la variable pour les commandes, instantanés shell et hooks désactivés. Refus des configurations .codex/config.toml rencontrées dans le projet. Ne choisir qu’un binaire officiel et un projet de confiance.
- L’API Responses n’est pas à elle seule une garantie de compatibilité des modèles, des outils, des paramètres ou des offres. Aucun renvoi automatique au chat et aucun transfert vers OpenAI après échec. DeepSeek n’est pas inscrit sur ces routes. Le protocole Chat Completions seul ne suffit pas.

Vérifications locales avec le vrai client Codex 0.177.3 et un serveur Responses de test sur la boucle locale, avec et sans clé synthétique. Pas de service payant ni de modèle local réel testé. Contrôler chaque service et son modèle sur un dépôt jetable avant toute distribution.

## Windows x64 · installation depuis le catalogue

L’installateur accepte uniquement l’identifiant du fournisseur. Confirmation native, PowerShell visible sans profil, répertoire temporaire, SHA-512 avant extraction, contrôle de version dans un environnement séparé puis déplacement sans écrasement vers LOCALAPPDATA/Roomify/tools. Aucun changement de PATH. L’approbation du binaire pour les conversations reste distincte.

| Distribution                                                                               | Version | Portée                                                                                                                                        |
| ------------------------------------------------------------------------------------------ | ------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| [Codex Windows](https://www.npmjs.com/package/@openai/codex/v/0.177.4-win32-x64)           | 0.177.4 | Ensemble vendor complet avec assistants du bac à sable.                                                                                       |
| [Antigravity](https://antigravity.google/cli/install.ps1)                                  | 1.5.31  | Client approuvable.                                                                                                                           |
| [Claude Code](https://www.npmjs.com/package/@anthropic-ai/claude-code-win32-x64)           | 2.1.347 | Client approuvable.                                                                                                                           |
| [Gemini CLI](https://geminicli.com/docs/get-started/installation/)                         | 0.73.0  | Bundle autonome, Node 20+ dans Program Files/nodejs. Lancer avec node et le chemin affiché. La clé de la fiche REST ne lui est pas transmise. |
| [OpenCode](https://www.npmjs.com/package/opencode-windows-x64/v/1.19.6)                    | 1.19.6  | Exécutable indépendant.                                                                                                                       |
| [Freebuff](https://github.com/CodebuffAI/codebuff-community/releases/tag/freebuff-v0.2.39) | 0.2.39  | Exécutable x64 baseline et tree-sitter.wasm. Digest GitHub contrôlé avant épinglage.                                                          |

Les commandes indépendantes ne deviennent pas des connexions approuvées. Le lien [Cursor CLI](https://cursor.com/docs/cli/installation) redirige vers Grok Build lors de cette vérification. Pas de substitution automatique. [Ollama](https://ollama.com/download) et [LM Studio](https://lmstudio.ai/download) gardent leur installateur officiel distinct. Sur Mac et Linux suivre les liens d’installation disponibles.

## Historique antérieur à v1/provider-tools

Les sections suivantes décrivent les étapes précédentes. Pour OpenCode, les pièces jointes, le mode agent et les installations, consulter les sections ci-dessus.

### V1 · contrôle d'envoi et politique de clés CLI

Correction de la condition d'envoi de Projects.tsx. Une API texte peut répondre en une fois. Le streaming n'est plus nécessaire pour autoriser l'envoi ou la sélection de ce profil comme destination. Régression testée par appels IPC de test sur Gemini, Ollama et Mistral.

Le parcours Codex historique login --with-api-key lit l'entrée standard. Ce parcours est incompatible avec la règle des sous-processus limitée aux variables d'environnement. Dans cette branche, la déclaration et la commande d'authentification n'autorisent donc plus les nouvelles connexions ou reconnexions Codex par clé. L'authentification officielle ChatGPT reste accessible. Ne pas supprimer ni migrer les anciennes fiches sans l'utilisateur. Les clients HTTPS directs ne lancent aucun sous-processus. Leurs en-têtes sont sensibles et propres à la requête.

## V1 · transport compatible Chat Completions

Texte uniquement, réponse finale sans flux, sans outils ni historique distant. Origines dans compatible.rs, aucune URL fournie par le frontend. GET models filtre les noms, sans garantie que chaque référence accepte le chat. POST chat/completions restitue le modèle annoncé et usage.total_tokens si disponible. Refus des réponses partielles, appels d'outils et redirections. Seules les erreurs catégorisées remontent. Vérification avec serveurs de test en boucle locale. Aucun compte réel validé.

- [Mistral](https://docs.mistral.ai/api) · [conditions](https://mistral.ai/terms/). Origine https://api.mistral.ai/v1 avec clé individuelle. GET models sans clé a renvoyé 401. Aucun essai facturable.
- [DeepSeek](https://api-docs.deepseek.com/api/list-models) · [conditions](https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html). Origine https://api.deepseek.com avec clé individuelle. GET models sans clé a renvoyé 401. Aucun essai facturable.
- [Groq](https://console.groq.com/docs/openai) · [conditions](https://groq.com/terms-of-use/). Origine https://api.groq.com/openai/v1 avec clé individuelle. GET models sans clé a renvoyé 401. Aucun essai facturable.
- [Together](https://docs.together.ai/docs/openai-api-compatibility) · [conditions](https://www.together.ai/terms-of-service). Origine https://api.together.ai/v1 avec clé individuelle. GET models sans clé a renvoyé 401. Aucun essai facturable.
- [xAI](https://docs.x.ai/) · [conditions](https://x.ai/legal/terms-of-service). Origine https://api.x.ai/v1 avec clé individuelle. GET models sans clé a renvoyé 401. Aucun essai facturable.
- [LM Studio](https://lmstudio.ai/docs/developer/openai-compat) · [conditions](https://lmstudio.ai/terms). Serveur local sur le port 1234 sans authentification ni proxy, un profil partagé.
- [OpenRouter](https://openrouter.ai/docs/api/reference/overview) · [conditions](https://openrouter.ai/terms). GET /api/v1/key en plus du catalogue public. La clé reste dans le trousseau entre deux requêtes HTTPS. Envoi à des opérateurs tiers selon le routage OpenRouter.
- [Ollama](https://docs.ollama.com/api/openai-compatibility) · [conditions](https://ollama.com/terms). Serveur personnel sans authentification sur la boucle locale IPv4, port 11434, sans proxy. Un profil de connexion par serveur. Le serveur choisi peut relayer des demandes à distance, vérifier les modèles et le service qui écoute avant l'envoi. La déconnexion ne ferme pas le serveur.

## V1 · Freebuff reporté

La [CLI de Freebuff](https://freebuff.com) existe. Le [paquet npm 0.2.39](https://www.npmjs.com/package/freebuff/v/0.2.39) documente npm install -g freebuff et le lancement interactif. Les [publications du distributeur](https://github.com/CodebuffAI/codebuff-community/releases?q=freebuff-v) fournissent les binaires. Aucune preuve suffisante dans la notice consultée d'un statut authentifié automatisable, d'une isolation de comptes Windows et d'un protocole de contrôle des écritures. Pas d'intégration ni d'exécution. Consulter la [confidentialité](https://freebuff.com/privacy-policy).

## V1 · Gemini

[Liste des modèles](https://ai.google.dev/api/models) pour la vérification sans génération, [generateContent](https://ai.google.dev/api/generate-content) pour le texte. Le transport direct existant est réservé aux adaptateurs intégrés. Refus des redirections et des identifiants de modèle contenant la clé, y compris dans modelVersion. Une erreur HTTP ne doit pas transmettre son corps aux diagnostics. Le [mode clé de Gemini CLI](https://geminicli.com/docs/get-started/authentication/) et ACP ne sont pas activés, faute d'essai de confinement complet.

# Contrat V1 en développement

La déclaration Rust distingue sélection et obligation d'un modèle, raisonnement, reprise, annulation, diff, approbations, bac à sable, fichiers et vérification au démarrage. La limite singleAccount est appliquée lors de la création en Rust et dans le catalogue. Une option déclarée reste soumise au statut et au catalogue effectifs du compte. Les entrées historiques ci-dessous décrivent des étapes successives.

**Antigravity 1.5.31**. Maintenir une fiche par profil Windows. Le répertoire de travail distinct de la CLI ne suffit pas à isoler la connexion. La commande agy models détermine le choix après connexion, --model applique le choix. L'adaptateur extrait les compteurs fournis par le résultat et ne connaît aucune fenêtre de quota officielle vérifiée. Le mode interne text est masqué dans la discussion. Les tours indépendants sont un choix d'intégration de Roomify, pas une preuve d'absence de reprise dans l'outil. [Référence](https://antigravity.google/docs/cli/headless/).

# Diagnostic 0.8.0

Sur Windows, le sélecteur interroge [agy models](https://antigravity.google/docs/cli/headless/) et propose les [alias officiels Claude](https://code.claude.com/docs/en/model-config). Un alias ne garantit pas les droits du compte. --model reçoit uniquement un élément du catalogue contrôlé côté Rust. Les niveaux intégrés aux slugs agy restent inclus. --conversation existe, son usage entre sessions Roomify est reporté.

Installation Windows par utilisateur. Le catalogue propose les binaires officiels [Antigravity 1.5.31](https://antigravity.google/cli/install.ps1) et [Claude 2.1.347](https://registry.npmjs.org/@anthropic-ai/claude-code-win32-x64/2.1.347). PowerShell visible, tar Windows pour Claude, empreinte SHA-512 du manifeste Google ou de l’intégrité npm avant exécution. Aucun script distant, aucune modification du PATH. Détection dans LOCALAPPDATA/Roomify/tools. L’approbation du binaire reste séparée et revérifie le SHA-256. Aucune mise à jour automatique.

Quota. Seules les fenêtres officielles utilisables alimentent la jauge. Une explication accompagne l’état neutre. Gemini distingue les jetons de la réponse du solde disponible. Le choix précédent est mémorisé par compte et conversation après une réponse réussie.

Gemini via [Google AI Studio](https://ai.google.dev/gemini-api/docs/api-key), [conditions](https://ai.google.dev/gemini-api/terms). La [CLI 0.73.0](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/docs/get-started/authentication.mdx) accepte GEMINI_API_KEY mais la sélection de méthode et l’isolation ACP avec clé restent non validées. Repli HTTPS direct, clé dans l’en-tête sensible x-goog-api-key sans redirection, trousseau par UUID. [models.list](https://ai.google.dev/api/models) vérifie sans génération. [generateContent](https://ai.google.dev/api/generate-content) en texte seul, sans outils ni reprise, une réponse par appel. [Limites partagées par projet](https://ai.google.dev/gemini-api/docs/rate-limits).

Antigravity 1.5.31 sous Windows. La limite est appliquée dans accounts::add et le catalogue car le profil de connexion est partagé. Aucune isolation de deux identités confirmée. Les tours indépendants résultent de l’adaptateur Roomify qui démarre un processus par tour sans transmettre d’identifiant de reprise. Le [flux structuré](https://antigravity.google/docs/cli/headless/) et [ACP](https://antigravity.google/docs/cli/acp/) existent. La reprise authentifiée reste à vérifier. Le marqueur interne de mode text est masqué dans les messages.

# Réexamen 0.8.0-rc.2

[Sonde Windows](https://github.com/Alln13k/Roomify/actions/runs/49574588341) réussie. Gemini et OpenCode ont annoncé ACP v1 et le chargement de session sur trois profils vides chacun. Aucune authentification, génération ou vérification de quota. L’isolation des comptes réels reste à démontrer. Les modes effectifs, le refus, l’annulation, la déconnexion et la reprise inter-fournisseurs restent à tester avant toute activation.

Versions et méthodes de la [sonde Windows sans identifiants](https://github.com/Alln13k/Roomify/actions/runs/49558633617) reprises de la rc.1. Les fiches ci-dessous complètent la matrice. Tout comportement de compte réel reste non vérifié.

## Claude Code 2.1.347

Le [paragraphe sur le binaire](https://code.claude.com/docs/en/legal-and-compliance#can-customers-offer-claude-code-in-their-products) envisage son lancement sans modification, avec les conditions commerciales applicables, toutes ses méthodes d'authentification intactes et une facturation individuelle. Le [paragraphe sur l'authentification](https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use) exclut toutefois une connexion Claude.ai proposée dans une application tierce et le relais des requêtes d'utilisateurs sur leurs abonnements individuels. Lancer le binaire par un sous-processus ne suffit pas à autoriser ce parcours intégré. Cette limite ne vise pas le lancement autonome de la CLI par son utilisateur. Aucune clé API de substitution. Adaptateur reporté.

Pour une future validation autorisée, [deux répertoires CLAUDE_CONFIG_DIR](https://code.claude.com/docs/en/authentication#log-in-with-multiple-accounts) distincts, auth login puis auth status sur chaque profil, auth logout sur A puis contrôle de B. Bash confiné exige [WSL2 sur Windows](https://code.claude.com/docs/en/sandboxing). Ne jamais assimiler le mode plan à une preuve de confinement.

# Fournisseurs · décision avant intégration 0.8

Cette section reprend la rc.1. Pour la rc.2, lire en priorité les compléments Gemini, OpenCode et Cursor en fin de page et Claude Code en tête. Sondes Linux avec Node 24, répertoire temporaire vierge, environnement minimal, paquets npm épinglés sans scripts, seulement `--version` et `--help`. Aucune connexion. Les trois versions citées ont répondu. Aucun minimum de compatibilité Roomify pour un outil non livré. Les constats contractuels concernent les parcours étudiés et ne constituent pas un avis juridique. Aucun droit de cumuler les quotas n'est présumé.

## Claude Code · non supporté, désactivé

- [Installation native](https://code.claude.com/docs/en/setup) Windows avec `winget install Anthropic.ClaudeCode`, mise à jour par `winget upgrade Anthropic.ClaudeCode`. Sonde du paquet natif 2.1.347.
- [Connexion](https://code.claude.com/docs/en/authentication) par `claude auth login`. Plusieurs comptes explicitement documentés avec un CLAUDE_CONFIG_DIR par compte. Fichier .credentials.json dans le profil Claude sous Windows. Les profils Console et les variables héritées nécessitent une analyse distincte. Séparation réelle non testée.
- [CLI](https://code.claude.com/docs/en/cli-reference) en mode -p, stream-json, --include-partial-messages, --model, --resume, permissions par mode, interruption par arrêt du processus à tester. [Bac à sable Bash](https://code.claude.com/docs/en/sandboxing) sous WSL2 sur Windows. Cette contrainte concerne le confinement Bash, la CLI démarre aussi nativement. Usage de tour via [SDK](https://code.claude.com/docs/en/agent-sdk/cost-tracking), quota restant non disponible ici.
- [Conditions, sections « Can customers offer Claude Code in their products? » et authentification](https://code.claude.com/docs/en/legal-and-compliance). Sauf accord contraire, exécuter Claude Code dans un produit requiert l'acceptation des conditions commerciales et une facturation propre à chaque utilisateur. Ce texte ne dit pas qu'un contrat sur mesure est toujours requis. Il exclut expressément de proposer une connexion Claude.ai dans une application tierce et de relayer pour ses utilisateurs des demandes via les abonnements individuels. [Conditions grand public](https://www.anthropic.com/legal/consumer-terms) sur l'accès automatisé hors moyens autorisés. Un consentement local ne lève pas ces restrictions. Aucun bouton d'activation. Toute future intégration admissible exigera une lecture des conditions et un consentement distinct.

## Gemini CLI · indisponible dans Roomify, étude entreprise en cours

- [Version 0.73.0](https://github.com/google-gemini/gemini-cli/tree/v0.73.0), installation et mise à jour Windows via npm install -g @google/gemini-cli@latest. Connexion Google via la CLI selon éligibilité Code Assist. [GEMINI_CLI_HOME](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/packages/core/src/utils/paths.ts) déplace le dossier. [OAuth](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/packages/core/src/code_assist/oauth2.ts) prévoit un fichier dans .gemini et un [stockage hybride](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/packages/core/src/code_assist/oauth-credential-storage.ts) avec service gemini-cli-oauth et entrée principale communs. Risque de mélange via le trousseau, séparation Windows non établie.
- [Headless](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/docs/cli/headless.md) -p, stream-json, statistiques de résultat, --model, --resume, --approval-mode. Arrêt du processus à vérifier. [Sandbox natif Windows](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/docs/cli/sandbox.md) par intégrité basse, non testé. Quota restant non disponible dans Roomify.
- [Avis de Google, paragraphes 1 et 2](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/docs/resources/tos-privacy.md) interdit l'accès direct aux services depuis des outils tiers via OAuth de la CLI. Cela ne tranche pas tout lancement de la CLI en sous-processus. [Conditions générales](https://policies.google.com/terms?hl=fr) et conditions selon offre, restrictions sur accès automatisé contraire aux instructions techniques. Pas de garantie trouvée pour plusieurs profils isolés. Le mode automatisé officiel seul ne suffit pas.

## OpenCode · non supporté

- [Installation Windows](https://opencode.ai/docs/) via npm install -g opencode-ai@latest, mise à niveau par opencode upgrade. Sonde 1.19.6. [CLI](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/web/src/content/docs/cli.mdx) auth login selon le fournisseur. OPENCODE_CONFIG_DIR ne sépare pas à lui seul [auth.json](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/auth/index.ts) qui dépend du [répertoire de données XDG](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/core/src/global.ts). Aucune garantie trouvée pour les trousseaux des extensions sous Windows.
- run --format json, --session, --model. [Serveur](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/web/src/content/docs/server.mdx) avec SSE, abort et réponses aux demandes de permission. [Permissions](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/web/src/content/docs/permissions.mdx) logicielles, confinement Windows non établi. Statistiques locales via stats, quota restant non disponible ici.
- [Go](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/web/src/content/docs/go.mdx) et [Zen](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/web/src/content/docs/zen.mdx) demandent une clé après connexion console. Aucun parcours par compte seul vérifié pour ces offres. [Conditions, lignes 131 à 185](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/console/app/src/routes/legal/terms-of-service/index.tsx#L131-L185) usage interne, interdiction du service pour le compte de tiers, des comptes en masse ou multiples pour contourner les limites et de la collecte automatisée. Automatisation via la CLI documentée, conditions propres aux modèles tiers. Aucune réutilisation d'abonnement déduite.

## Cursor · non supporté

- [Point d'entrée CLI](https://cursor.com/docs/cli/overview) redirigé vers [Grok Build](https://docs.grok.com/build/overview). Pas de binaire Cursor testé. Installation Windows, mise à jour, connexion, répertoire isolé, trousseau ou fichier, multi-comptes, flux, arrêt, reprise, permissions, confinement, modèle et usage non vérifiés pour Cursor. Quota non disponible. Aucune substitution par une CLI différente.
- [Conditions Cursor §1.5](https://cursor.com/terms-of-service) interdisent notamment location, revente et rétro-ingénierie. Aucun passage identifié permettant de garantir la réutilisation automatisée d'un abonnement dans Roomify ou la séparation des comptes. L'absence de preuve de compatibilité suffit à reporter cet adaptateur.

## Validation 2 · événements et permissions Codex

[Windows officiel](https://developers.openai.com/codex/windows/) recommande MXC sur une machine compatible. [Schéma 0.177.4](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/core/config.schema.json), WindowsSandboxModeToml et AskForApproval. [Repli Windows](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/config/src/config_toml.rs#L870-L887) en lecture seule quand le sandbox est inactif. Les [sondes sur 0.173.0, 0.177.3 et 0.177.4](https://github.com/Alln13k/Roomify/actions/runs/49355990798) indiquent notConfigured et readOnly sur profil vierge, y compris avec confiance du projet. Avec `-c windows.sandbox="mxc"` sur app-server, ready et workspaceWrite, aucun changement du config.toml. Cette substitution explicite vaut pour chaque processus d’écriture Roomify. Aucun réglage persistant. En cas d’incompatibilité, refus avant turn/start, brouillon conservé. La sonde ne prouve ni l’exécution d’une commande ni la cause exacte sur un autre PC.

Plan demande read-only. Build garde les approbations untrusted ou on-request. Accès complet dans le projet demande never, réseau du bac à sable désactivé et aucune racine supplémentaire. [Sonde de politique](https://github.com/Alln13k/Roomify/actions/runs/49356433492) sans comptes. Aucune escalade automatique, un besoin de permission supplémentaire fait échouer le tour. Tout mode reste soumis aux politiques de l’organisation. Le client vérifie les protections retournées. Les réglages de la machine peuvent rendre MXC indisponible.

[Protocole public](https://developers.openai.com/codex/app-server/) et [types v2](https://github.com/openai/codex/tree/rust-v0.177.4/codex-rs/app-server-protocol/src/protocol/v2). Utilisation de item/started, item/completed, turn/plan/updated, item/commandExecution/outputDelta et turn/diff/updated. Pas de contenu reasoning. Seuls les objectifs opérationnels et compteurs signalés sont utilisables. commandExecution donne parfois aggregatedOutput, exitCode, durationMs et commandActions. L’heure de départ est celle de réception. Lecture demandée ne signifie pas lecture intégrale. Pas de flux stderr autonome ni d’attribution certaine des changements à une commande.

Fichiers signalés par fileChange, comparaison SHA-256 avant et après quand les deux observations sont disponibles. Fichiers réguliers jusqu’à 8 Mio sous le projet, sans parcours récursif du disque. État inconnu signalé sinon. Un changement simultané par un autre programme reste possible. Diff fourni par Codex, jamais appliqué par Roomify. Images issues de savedPath ou des fichiers signalés, réouvertes par référence et empreinte. Deux images inline au maximum par tour, temporaires, selon la limite réseau locale de trame de 2 Mio. Pas de récupération par fileId distant. PNG, JPEG, GIF et WebP décodés en raster, dimensions plafonnées à 8192 par axe et allocation limitée à 96 Mio. Les pièces jointes volontaires conservent leurs contrôles distincts.

Historique limité à 64 événements et 96 Kio par réponse. Sorties regroupées, 400 lignes, 16 Kio par défaut et 64 Kio maximum. Diff historique global limité à 16 Kio, extraits par fichier à 8 Kio. Filtre de motifs avant archivage. Les références sensibles ne gardent que les catégories d’activité. La détection ne garantit pas l’absence de secrets arbitraires. Ne jamais utiliser un dossier de secrets.

## Profil personnalisé V2

Fermer Roomify, placer [cet exemple](provider.codex.json) dans %LOCALAPPDATA%\Roomify\provider.json, relancer et approuver le binaire officiel dans le catalogue. Un profil local supplémentaire, plusieurs comptes indépendants. Identifiant custom.* stable et nom modifiables. Seul le triplet codex.exe, CODEX_HOME, app-server a un adaptateur validable. Les trois valeurs choisissent ce contrat fixe. Aucun argument additionnel, script, variable libre, shell ou chemin choisi par la WebView. Fichier invalide ignoré. Une modification du binaire impose une nouvelle approbation. La mise à jour passe par l’outil d’origine. Ce profil reste du Codex, pas un deuxième service indépendant.

# Matrice de validation 0.4.0 · 14 décembre 2026

Versions npm latest observées ce jour. Une version examinée ne constitue pas un minimum compatible. Pour un outil exclu, aucun minimum ni installation automatique Roomify. Les vérifications contractuelles ci-dessous ne sont pas un avis juridique. Plusieurs profils ne donnent aucun droit de contourner un plafond. Aucun consentement contractuel donné par Roomify.

### Codex CLI · support partiel Windows

[Installation et mise à jour](https://developers.openai.com/codex/cli/) via npm install -g @openai/codex@latest. Stable observée 0.177.4, plancher conversation 0.173.0 sur la base des sondes ci-dessous. [Authentification](https://developers.openai.com/codex/auth/) ChatGPT par CLI, trousseau officiel imposé avec CODEX_HOME distinct par compte. Clé facultative via le trousseau de Roomify. [App-server](https://developers.openai.com/codex/app-server/) pour clients tiers, thread/start et resume, turn/start et interrupt, événements, approbations humaines, sandbox vérifié, model/list et account/rateLimits/read. [Conditions Europe](https://openai.com/policies/eu-terms-of-use/) et [générales](https://openai.com/policies/terms-of-use/) interdisent partage des comptes et contournement des limites. [ChatGPT documente le changement de compte sur le web et sur mobile](https://help.openai.com/en/articles/20001068-using-multiple-chatgpt-accounts-on-web-and-mobile) avec des abonnements séparés. Aucune autorisation de cumuler les quotas identifiée. Préparation locale uniquement, envoi volontaire. Deux profils à revalider.

### Claude Code · non supporté pour l’instant

2.1.346. [Windows](https://code.claude.com/docs/en/setup) avec winget install Anthropic.ClaudeCode puis winget upgrade Anthropic.ClaudeCode. Connexions personnelles et professionnelles séparables par CLAUDE_CONFIG_DIR. Voir analyse et sondes ci-dessous. --model, --resume, flux -p, arrêt du processus, usage non intégré. [Confinement](https://code.claude.com/docs/en/sandboxing) Bash Windows natif non établi. [Produit tiers](https://code.claude.com/docs/en/legal-and-compliance) soumis à conditions commerciales et [automatisation](https://www.anthropic.com/legal/consumer-terms) encadrée. Aucun accès activé.

### Gemini CLI · indisponible dans Roomify, étude entreprise en cours pour l’instant

[0.73.0](https://github.com/google-gemini/gemini-cli/tree/v0.73.0), npm install -g @google/gemini-cli@latest pour installer ou mettre à niveau. Compte Google Code Assist éligible requis, restrictions individuelles détaillées plus bas. [Stockage](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/packages/core/src/code_assist/oauth-credential-storage.ts) avec service gemini-cli-oauth commun et ancien fichier sous .gemini. Isolation complète du trousseau non démontrée. [CLI](https://github.com/google-gemini/gemini-cli/tree/v0.73.0/docs/cli) -p, stream-json, --resume, --model, --approval-mode, --sandbox. Interruption, permissions et confinement Windows non validés, quota non disponible ici. [Conditions Google](https://policies.google.com/terms?hl=fr) encadrent les accès automatisés, [conditions par offre](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/docs/resources/tos-privacy.md). Google interdit explicitement l’accès direct aux services sous-jacents depuis un logiciel tiers, notamment via OAuth de la CLI. [GEMINI_CLI_HOME](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/packages/core/src/utils/paths.ts) déplace le dossier, sans démontrer la séparation du trousseau. Aucun droit général de rotation établi.

### Cursor · non supporté pour l’instant

[Documentation CLI](https://cursor.com/docs/cli/overview) redirigée vers Grok Build lors du contrôle. Impossible d’attester la dernière version Cursor, son installation et sa mise à niveau Windows, la connexion, le stockage isolé, le flux, la reprise, l’arrêt, le modèle, les permissions, le confinement ou les quotas pour un compte Cursor. Ne pas substituer un autre outil. [Conditions](https://cursor.com/terms-of-service) avec restrictions dont extraction de données. Aucune permission générale de rotation ou d’automatisation tierce établie.

### OpenCode · non supporté pour l’instant

[Installation](https://opencode.ai/docs/) et mise à niveau npm install -g opencode-ai@latest. [Sources 1.19.6](https://github.com/anomalyco/opencode/tree/v1.19.6/packages/opencode/src), auth login selon le fournisseur choisi, stockage [sous Global.Path.data](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/auth/index.ts). [Le code des chemins](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/core/src/global.ts) distingue OPENCODE_CONFIG_DIR et les dossiers XDG de données, cache et état. Changer la configuration seule ne sépare donc pas les identifiants. [run --format json, --session, --model](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/cli/cmd/run.ts), [permissions](https://opencode.ai/docs/permissions/). Pas de preuve de confinement Windows, d’interruption propre ou d’isolation de tous les modules OAuth. Quota non disponible ici. [Conditions des services hébergés](https://opencode.ai/legal/terms-of-service) restreignent la mise à disposition de comptes à des tiers et imposent les droits sur les modèles. Distinguer ces services de la CLI libre. Les conditions interdisent explicitement les comptes multiples destinés à contourner les limites, restrictions ou obligations de facturation. Pas de droit universel d’automatisation déduit.

# Ajouter un fournisseur

## RC6 · diagnostic du profil Codex

Le module Rust providers/build_profile.rs limite la lecture à la confiance locale et au mode Windows du compte. build_assistant.rs valide les identifiants et le chemin, épingle le profil et délègue à la CLI officielle les changements explicitement confirmés. Nouveau fil sans substitution cwd pour éviter la confiance implicite. Le répertoire du processus est validé, puis comparé au dossier renvoyé avant tout tour. [Sources, limites et tests](test-0.4.0-rc.6.md).

## Intégration

Pour le comportement actuel, consulter le [contrat 0.4.0-rc.3](#contrat-040-rc3). Les sections des versions antérieures sont historiques.

## Contrat de la version 0.2.0

Le registre Rust dans `src-tauri/src/providers/mod.rs` associe un identifiant stable à un adaptateur partagé. Les descripteurs déclarent disponibilité, version d’intégration, icône, documentation et capacités. Les entrées prévues restent inactives. La WebView appelle les commandes via `frontend/src/features/accounts/service.ts`. Zustand garde les états de vérification en mémoire. Après redémarrage, utiliser Vérifier. Les projets et les conversations ne sont pas inclus.

1. Déclarer une entrée dans `builtins`, puis une fabrique et une détection dans `providers/tooling.rs`. Ne jamais accepter un exécutable fourni par la WebView. Associer une documentation officielle autorisée.
2. Implémenter `Provider`. Les méthodes disponibles sont descriptor, detect, login, login_with_api_key, status, verify, logout et cancel. Par défaut les opérations renvoient Unsupported. Annoncer uniquement les capacités implémentées. Étendre le contrat lors de l’ajout des sessions.
3. Utiliser `environment::account_home` et le superviseur `process.rs`. Lancer le binaire directement avec un environnement limité, des flux bornés à 64 Kio chacun et une échéance. Le registre de handles Windows cible les enfants directs lors de la fermeture normale. Aucun arrêt global par nom de processus. Les descendants indépendants et les arrêts brutaux restent à vérifier.
4. Tester les erreurs, le refus des versions inconnues, la sortie inattendue, les annulations et deux comptes indépendants. Distinguer une session locale et une vérification réseau. Voir les [sources Codex](codex-research.md) et le [protocole Windows](test-0.2.0.md).

## Stockage et cycle de vie

Les migrations 001 à 003 utilisent SQLite user_version en transaction. Au premier lancement, si la nouvelle base est absente, Roomify copie l’ancienne par sauvegarde SQLite dans un fichier temporaire, le migre puis crée le lien final sans écraser un fichier existant. La base initiale reste en place. Emplacement actuel sous Windows, `%LOCALAPPDATA%/Roomify/roomify.sqlite3`. La base contient les préférences, l’identité approuvée de l’outil et les métadonnées des comptes.

Le catalogue ouvre un assistant commun. Le compteur rejoint le groupe concerné. Chaque groupe accepte plusieurs profils, avec ordre relatif et noms suggérés distincts. Chaque profil utilise `providers/<fournisseur>/accounts/<uuid>` sous ce même répertoire. Codex reçoit ce chemin via CODEX_HOME. La détection inspecte le PATH, %APPDATA%\npm, NPM_CONFIG_PREFIX, les paquets npm natifs x64 (bin ou codex), .local/bin, .codex/bin et .codex/packages/standalone (bin, current/bin, releases/*/bin) du profil Windows sans exécuter les candidats. Les scripts ne sont pas exécutés. Le chemin canonique local est conservé tel quel, y compris le préfixe Windows étendu. La CI sonde un vrai binaire 0.173.0 dans un chemin Unicode. Après approbation, --version dispose de 8 secondes et de 64 Kio par flux. Les diagnostics donnent le chemin, la version analysable, le code disponible et une catégorie de stderr sans contenu brut. Voir [seuil 0.57.0](codex-research.md). L’approbation déclenche le contrôle de version. L’empreinte SHA-256 est comparée avant réutilisation. Elle détecte un changement après approbation sans certifier la provenance initiale.

La commande login ouvre la connexion officielle. L’option secondaire login --with-api-key reçoit la clé via stdin. Roomify utilise le trousseau Windows par UUID et ne renvoie pas la clé au frontend. Codex gère son propre trousseau. Une clé enregistrée ne prouve pas sa validité. La vérification ChatGPT utilise app-server et ne montre aucun quota estimé. Une erreur de vérification peut rester indéterminée.

Une création interrompue laisse un profil pending à reprendre ou supprimer. Le succès active le profil. La déconnexion conserve les métadonnées et la clé personnelle Roomify. La suppression passe par cleanup_required, logout, retrait du secret Roomify, effacement facultatif du dossier puis retrait des métadonnées. En cas d’échec, rétablir l’outil et répéter la suppression. Le dossier conservé volontairement ne sera plus associé à un compte.

## Déclarations personnalisées

`Registry::register_metadata` accepte les octets JSON de [cet exemple](provider.example.json), limités à 16 Kio. Schéma 1, identifiant custom.*, icône locale, capacités toutes désactivées. Les champs inconnus, commandes, doublons et capacités actives sont refusés. Aucun chargement automatique de fichiers ni écran d’import dans cette version.

## Déclarer un outil sans recompilation au jalon 7

Format proposé pour un fichier JSON dans le répertoire utilisateur de Roomify, sous `providers/`. Exemple fictif à adapter à la documentation de l’outil.

```json
{
  "schemaVersion": 1,
  "id": "example",
  "name": "Exemple",
  "icon": "terminal",
  "accent": "#EAEAEA",
  "executable": "C:\\Tools\\Example\\example.exe",
  "configDirEnv": "EXAMPLE_HOME",
  "args": {
    "detect": ["--version"],
    "login": ["login"],
    "status": ["status"],
    "logout": ["logout"],
    "session": ["run", "--stdin"]
  },
  "auth": ["account"],
  "capabilities": { "streaming": true },
  "installationUrl": "https://example.org/install"
}
```

Un fichier qui désigne un exécutable autorise du code local. Afficher le chemin résolu et les arguments avant activation explicite, y compris avant la sonde. Redemander après modification. Refuser les définitions de projet, les chemins relatifs ou réseau, les interpréteurs de commandes, les variables sensibles comme PATH et les identifiants en double. Exécuter directement avec des arguments séparés et envoyer les messages sur stdin. Ne pas interpréter de script ni télécharger d’icône distante. Une déclaration ne peut activer que les capacités prises en charge par son protocole vérifié. Pour un protocole particulier, écrire un adaptateur.

## Ordre de validation

- Jalon 3 — Codex avec compte ChatGPT, registre, catalogue et connexion par compte prioritaire.
- Jalon 6 — Claude Code avec compte Claude et reprise entre fournisseurs.
- Jalon 7 — Fournisseur personnalisé, Gemini avec compte Google et Cursor avec compte Cursor, sous réserve de mécanismes officiels compatibles et d’isolation vérifiée sur Windows. Documenter toute limite constatée.

Phase A de 0.3.0 — projects contient le chemin canonique, les dates, le compte par défaut et les instructions. conversations conserve des références relatives, messages le texte local. Le retrait cascade uniquement dans SQLite. Le sélecteur Windows est appelé côté Rust. Les liens, jonctions, racines protégées et traversées sont refusés. Contexte limité à 32 fichiers UTF-8 et 64 Kio. Les filtres de secrets usuels ne peuvent reconnaître toute chaîne confidentielle. Ne joindre que des données destinées au fournisseur.

## Phase B — app-server v2

Sources consultées le 12 décembre 2026 : [protocole officiel](https://developers.openai.com/codex/app-server/), [sandbox Windows](https://developers.openai.com/codex/windows/windows-sandbox/), [types 0.57.0](https://github.com/openai/codex/blob/rust-v0.57.0/codex-rs/app-server-protocol/src/protocol/v2.rs), [méthodes 0.173.0](https://github.com/openai/codex/blob/rust-v0.173.0/codex-rs/app-server-protocol/src/protocol/common.rs) et schémas générés par la CLI officielle 0.173.0.

Sous Linux sans compte, 0.57.0 accepte thread/start avec readOnly et unlessTrusted et reprend le fil vide. Sa réponse ne permet pas de confirmer le modèle et les protections. Les comptes restent accessibles dès 0.57.0. Pour les conversations Roomify exige au minimum 0.173.0, première version vérifiée ici avec réponse complète. Elle accepte read-only ou workspace-write avec untrusted. La reprise d’un fil vide sans historique a renvoyé une erreur. La compatibilité des versions suivantes dépend de leurs réponses.

Après vérification en ligne du compte ChatGPT, Roomify démarre la CLI approuvée avec le CODEX_HOME du compte et le trousseau. initialize, initialized puis thread/start ou thread/resume transmettent cwd et developerInstructions sans écrire AGENTS.md. L’identifiant du fil et le compte sont liés à la conversation au premier turn/start accepté. Un échec de reprise conserve les messages locaux et exige une nouvelle conversation si le fil Codex n’existe plus. Les fichiers sont relus et transmis comme texte joint à chaque demande. Les instructions et le contexte sont envoyés à Codex. L’historique propre à Roomify reste dans SQLite. Codex gère séparément ses sessions.

Le modèle et les protections sont contrôlés avant envoi. Lecture seule par défaut, écriture sur choix explicite. La politique untrusted autorise certaines commandes de confiance sans dialogue. Le réviseur est user. Les demandes item/commandExecution/requestApproval et item/fileChange/requestApproval reçoivent accept ou decline uniquement pour l’action, item/permissions/requestApproval une réponse limitée au tour. Refuser toute extension non souhaitée. Les requêtes non prises en charge arrêtent le traitement. Aucun shell libre.

item/agentMessage/delta alimente le flux, turn/diff/updated le diff en lecture seule (256 Kio max), item/commandExecution/outputDelta la sortie temporaire (64 Kio, au plus une actualisation toutes les 150 ms et une à la fin). turn/interrupt demande l’arrêt. À la fin du tour, Roomify ferme le processus et son Job Object Windows. Une conversation active par compte et trois au total. Trames limitées à 2 Mio et réponse à 512 Kio. Les diagnostics n’exposent pas les trames brutes. Les messages suspects sont refusés avant stockage. La détection de secrets par motifs reste partielle, garder les données confidentielles hors des échanges et du contexte.

## Investigation rc.3 — approbations Windows

La politique du fil et le backend Windows sont deux contrôles distincts. La réponse thread/start ne certifie pas le backend natif. Les [sources 0.173.0 de configuration](https://github.com/openai/codex/blob/rust-v0.173.0/codex-rs/core/src/config/windows_sandbox_config.rs) autorisent notamment une sélection SandboxType::None. Cela ne démontre pas la configuration du PC d’Allan.

La politique untrusted utilisée par Roomify peut demander un accord même pour une commande de lecture. Un motif absent ne prouve aucune désactivation du sandbox. La cause exacte de la demande de listage observée n’a pas été reproduite.

Dans [sandbox_override_for_first_attempt](https://github.com/openai/codex/blob/rust-v0.173.0/codex-rs/core/src/tools/sandboxing.rs), une escalade peut choisir BypassSandboxFirstAttempt si la politique permet l’exécution sans sandbox. Des restrictions de lecture peuvent imposer EscalatedSandboxWithRestrictions. Accepter n’implique donc pas systématiquement une exécution sous les restrictions initiales. L’effet exact reste à tester sur Windows. La rc.2 ne rend pas suffisamment cette distinction visible.

Roomify répond actuellement accept ou decline, sans acceptForSession ni modification persistante de règles. Une autorisation de permissions a une portée turn. Aucun nouveau comportement n’est livré par cette investigation. Voir [étude](ETUDE_CODEX_0.173.0.md) et [passation](HANDOVER.md).

## Rc.3

Les vérifications des comptes activés utilisent les mêmes lectures officielles que Vérifier. Le contexte passe par défaut à 128 fichiers et 512 Kio pour permettre plusieurs petits modules. Les plafonds Rust de 512 fichiers et 2 Mio bornent les lectures et la mémoire. L’estimation approximative des fichiers seuls divise les octets par quatre et arrondit au supérieur. Elle ne prédit pas la facturation. Confirmation initiale au-delà de 16 384 jetons estimés. Rust recalcule une empreinte sur les noms et contenus avant envoi et refuse un accord absent ou périmé au-dessus du seuil.

La fenêtre montre la politique et le mode transmis. Elle avertit du risque de sortie de la lecture seule. La cause du listage et le backend effectif restent non prouvés. [Test manuel d’Allan](test-0.3.0.md).

## Correctif 0.3.1-rc.1

Le [guide officiel app-server](https://developers.openai.com/codex/app-server/) décrit model/list pour alimenter un sélecteur. Voir les types versionnés [0.173.0](https://github.com/openai/codex/tree/rust-v0.173.0/codex-rs/app-server-protocol/src/protocol/v2) et [0.177.4](https://github.com/openai/codex/tree/rust-v0.177.4/codex-rs/app-server-protocol/src/protocol/v2). Le 13 décembre 2026, les schémas générés par les deux binaires Linux officiels exposent model sur thread/start, thread/resume et turn/start. Sans compte, les deux serveurs ont renvoyé dix modèles et nextCursor pour une page de dix, puis confirmé le modèle demandé dans thread/start. Aucun tour authentifié effectué.

Roomify pagine lors de la vérification ChatGPT, sans modèles masqués. La sélection locale est indexée par compte et conversation. Sans choix explicite, Codex décide. Rust revérifie le catalogue et refuse un choix absent ou une réponse de fil avec un autre modèle avant turn/start. Un catalogue indisponible ne doit pas faire inventer de modèles. Le catalogue ne garantit pas les droits de génération. Vérifier actualise les informations.

account/rateLimits/read fournit rateLimits. Roomify affiche les fenêtres primary et secondary avec un usedPercent entier valide, sous forme de 100 moins usedPercent. Durée et date de réinitialisation sont facultatives. Aucun nombre de messages déduit. Les valeurs sont un instantané en mémoire. Sans données utilisables, Non disponible.

Les anciens réglages de fichiers et octets sont ignorés. Les plafonds de protection du backend restent à 512 fichiers et 2 Mio. La confirmation en Rust au-delà du seuil de jetons estimés et les vérifications de chemins et de contenu restent actives. Politique et sandbox inchangées.

## Jalon 6 · étude du 13 décembre 2026

Les développements mentionnés dans cette section concernent uniquement la branche feat/jalon-6-reprise.

### Limites et changement de compte

Les [conditions OpenAI](https://openai.com/policies/terms-of-use/) interdisent de contourner les limites de débit et restrictions. La possibilité de se connecter à plusieurs profils ne constitue pas un droit de cumuler les quotas. Les [conditions grand public Anthropic](https://www.anthropic.com/legal/consumer-terms) encadrent les accès automatisés, sauf autorisation explicite. La [gestion officielle de plusieurs comptes](https://code.claude.com/docs/en/authentication) cite l’exemple travail et personnel. Aucune de ces sources ne donne une autorisation générale pour une rotation automatique à épuisement. Aucun automatisme, aucune relance automatique d’action. Ne pas utiliser la reprise pour contourner une restriction.

Codex utilise [account/rateLimits/read](https://developers.openai.com/codex/app-server/). Le bandeau indique uniquement une fenêtre à zéro lors de la dernière vérification, avec date de réinitialisation si connue. Ce n’est pas un abonnement temps réel. Les erreurs de protocole doivent encore être distinguées des autres erreurs de service avant une publication de 0.5.0.

### Claude Code

- [Référence CLI](https://code.claude.com/docs/en/cli-reference) et [exécution sans interaction](https://code.claude.com/docs/en/headless). auth login, auth status, auth logout, -p, --output-format stream-json --verbose --include-partial-messages. Les demandes de permission requièrent un hôte Agent SDK ou un outil MCP de permission. L’option --permission-prompts none refuse des demandes, elle ne fournit pas de dialogue interactif.
- [Authentification](https://code.claude.com/docs/en/authentication) et [configuration](https://code.claude.com/docs/en/settings). Sous Windows la CLI gère .credentials.json dans le répertoire de configuration sous les droits du profil. CLAUDE_CONFIG_DIR peut séparer des comptes Claude. D’autres méthodes, notamment les profils Anthropic, ont leur propre emplacement et priorité. Deux dossiers distincts ne prouvent pas à eux seuls l’isolation de tous les modes. Roomify ne lit ni ne déplace ces fichiers.
- [Modes de permission](https://code.claude.com/docs/en/permission-modes) et [bac à sable](https://code.claude.com/docs/en/sandboxing). Le mode plan peut exécuter des commandes qui écrivent. Le bac à sable des commandes est documenté pour macOS, Linux et WSL2. Sous Windows Anthropic demande WSL2. Le mode restricted supprime des outils de commande. Il ne couvre donc pas la demande complète de sortie des commandes sous protection. Le Job Object de Roomify gère la durée de vie des processus, sans imposer de confinement des écritures. Pas de repli sur une exécution Windows non confinée.
- [Offre de Claude Code dans un produit et authentification](https://code.claude.com/docs/en/legal-and-compliance) et [conditions commerciales](https://www.anthropic.com/legal/commercial-terms). Sauf accord contraire, Anthropic exige l’acceptation des conditions commerciales pour exécuter Claude Code dans un produit. Binaire non modifié, méthodes intégrées préservées, facturation propre à chaque utilisateur. La connexion personnelle via le binaire officiel reste distincte d’une connexion Claude.ai proposée par une application tierce. Aucun accord accepté pour le compte du propriétaire. Ne pas proposer une connexion intégrée à Claude.ai ni relayer des identifiants.
- Paquet npm officiel @anthropic-ai/claude-code-linux-x64 2.1.346, sans scripts d’installation. --version, --help et auth status dans deux répertoires temporaires neufs avec environnement nettoyé. Résultat dans chaque cas, loggedIn false, authMethod none, répertoire attendu et code 1. Aucun compte réel, aucune lecture des fichiers d’authentification, aucun tour de génération. Cette sonde ne démontre ni l’isolation après connexion ni une intégration dans Roomify.

Schéma v2 ErrorNotification de Codex CLI 0.173.0, champ error.codexErrorInfo. Les variantes usageLimitExceeded et rateLimitExceeded sont reconnues dans les erreurs et fins de tour. Un texte libre contenant « quota » ou « 429 », une surcharge et une fenêtre de contexte pleine ne prouvent pas cette situation. Voir [types officiels](https://github.com/openai/codex/tree/rust-v0.173.0/codex-rs/app-server-protocol/src/protocol/v2). Aucun essai de saturation réelle.

La migration additive 006 conserve jusqu’à 512 noms relatifs filtrés issus des en-têtes diff --git, sans ouvrir de fichier à partir de ces noms. L’historique antérieur, les chemins cités ou ambigus et les changements non signalés par Codex peuvent manquer. Le transfert ne contient ni diff complet ni sortie de commande. Les pièces jointes choisies explicitement sont relues et leur texte figure dans l’aperçu.

La sonde Windows de la branche a confirmé le 13 décembre 2026 la version 2.1.346 du paquet @anthropic-ai/claude-code-win32-x64, avec deux répertoires CLAUDE_CONFIG_DIR vierges distincts. Pour chacun auth status a renvoyé le répertoire attendu, loggedIn false, authMethod none et le code 1. Pas de connexion réelle.

## Repérage documentaire pour le rapport · jalon 7 non démarré

- [État officiel de Gemini CLI](https://github.com/google-gemini/gemini-cli/blob/2ecf9dce45c43d3277b417a482ec70965cc66203/README.md), [authentification](https://github.com/google-gemini/gemini-cli/blob/2ecf9dce45c43d3277b417a482ec70965cc66203/docs/get-started/authentication.mdx) et [flux](https://github.com/google-gemini/gemini-cli/blob/2ecf9dce45c43d3277b417a482ec70965cc66203/docs/cli/headless.md). Google documente la connexion Google et le mode sans terminal avec authentification en cache et JSON en flux. L’avis du dépôt réserve désormais la CLI à Code Assist professionnel et renvoie les offres individuelles vers Antigravity CLI depuis le 18 juin 2026. La [couche OAuth](https://github.com/google-gemini/gemini-cli/blob/2ecf9dce45c43d3277b417a482ec70965cc66203/packages/core/src/code_assist/oauth-credential-storage.ts) nomme un service de trousseau et une entrée principale communs. L’isolation de comptes Windows ne se déduit donc pas de deux dossiers. Aucune CLI Google testée.
- [Ancienne adresse Cursor CLI](https://cursor.com/docs/cli/overview) redirigée lors de la consultation vers [Grok Build](https://docs.grok.com/build/overview). La [référence de script](https://docs.grok.com/build/cli/headless-scripting.md) décrit la commande grok. Ce n’est pas une preuve de compatibilité des comptes Cursor ni de leur isolation Windows. Aucune substitution ou simulation de fournisseur. Aucune CLI Cursor testée.

## Candidate 0.4.0-rc.2 · catalogue et contexte

Sondes réelles sans compte dans deux profils temporaires via les paquets officiels. [Protocole](https://developers.openai.com/codex/app-server/), schémas produits par `codex app-server generate-json-schema` et [sources 0.173.0](https://github.com/openai/codex/tree/rust-v0.173.0/codex-rs/app-server-protocol) et [0.177.4](https://github.com/openai/codex/tree/rust-v0.177.4/codex-rs/app-server-protocol). Après initialize et initialized, pagination model/list par 10 jusqu’à épuisement, puis nouvelle passe avec includeHidden. Respectivement 11/14 et 12/15 entrées. gpt-6.3-astra absent même masqué en 0.173.0, premier visible en 0.177.4. Différence de catalogue reproductible, sans garantie du minimum exact ni des droits du compte. Roomify utilise seulement les entrées visibles, supportedReasoningEfforts, defaultReasoningEffort et inputModalities. Le choix du modèle passe par thread/start ou resume, l’effort par turn/start.effort et les images par input image avec URL data. Pas de génération réelle testée.

Références persistantes du projet revalidées à chaque envoi, seuls les noms relatifs sont transmis. Les lectures éventuelles de Codex consomment du contexte. Le trombone, le dépôt natif et le collage ajoutent au prochain envoi du texte intégral ou l’image originale. Les aperçus et tickets sont temporaires. [Dépôt Tauri 2](https://docs.rs/tauri/latest/tauri/enum.DragDropEvent.html), activé par défaut. Autorisations ajoutées limitées à écouter et retirer l’écoute. Les noms sensibles déclenchent un accord natif, les réserves d’authentification restent interdites. Ne jamais transmettre de secrets, Codex peut conserver son historique. Pour un envoi sensible la réponse est remplacée dans SQLite par un avis. Plafonds techniques indépendants de 4096 fichiers et 32 Mio pour les références vérifiées et pour les pièces temporaires. Aucun seuil utilisateur. Estimation texte à 4 octets par jeton hors historique, images et lectures ultérieures. Aucun nombre de jetons précis garanti par model/list.

La base active est `<FOLDERID_LocalAppData>\Roomify\roomify.sqlite3` (habituellement `%LOCALAPPDATA%\Roomify\roomify.sqlite3`). main.rs utilise local_data_dir, [Tauri](https://docs.rs/tauri/latest/tauri/path/struct.PathResolver.html#method.local_data_dir) délègue à dirs::data_local_dir puis au dossier connu Windows. database.rs ajoute le nom. Le sous-dossier com.alln13k.roomify de app_local_data_dir est uniquement la source historique de migration.

## Maintenance des outils du compte

### RC5 · maintenance par fournisseur

Le registre Rust ne déclare que Codex. Automatique par défaut en l’absence de préférence enregistrée. Les politiques déjà enregistrées sont conservées. Proposer vérifie sans installer, Manuel attend une demande. Vérification au lancement après les comptes, toutes les six heures et sur demande. Installation différée si une conversation est ouverte, verrou exclusif Rust partagé avec les tours et approbations. Pas d’arrêt de CLI externe.

| Installation                                   | Méthode officielle et décision Roomify                                                                                                                                                                   |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| npm global standard                            | npm install global de la stable exacte, sans interaction, dans un préfixe Roomify séparé. Le PATH et le binaire externe restent intacts. Node sous Program Files, npm sous APPDATA, puis préfixes gérés. |
| Standalone Windows                             | Le lanceur officiel prévoit CODEX_NON_INTERACTIVE mais emploie une dérogation à la politique PowerShell et un script distant. Proposition seule, aucune écriture dans le dossier d’identifiants.         |
| bun, pnpm, vp, Homebrew, Unix, chemin atypique | Gestionnaire d’origine ou installateur dédié. Aucune garantie de détection et de retour arrière sur ce poste. Proposition seule.                                                                         |

[Implémentation amont](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/tui/src/update_action.rs), [npm install et prefix](https://docs.npmjs.com/cli/commands/npm-install), [dernière stable OpenAI](https://api.github.com/repos/openai/codex/releases/latest). Deux paquets npm officiels en cache privé, scripts ignorés, installation hors ligne. Le SHA-256 du codex.exe extrait de la distribution npm Windows 0.177.4 correspond au digest GitHub a7e945068d6eee4c2f6ffbaf0e7532fb1f2fbee787f87c967c0303d81a19b03b. Seuls les tags stables et les empreintes exactes sont admis. La 0.177.3 est exclue préventivement de l’installation intégrée suite au signalement historique, sans conclure à une régression Build.

Contrôle avant activation de l’empreinte, version, account/rateLimits/read sur un compte ChatGPT actif, thread/start éphémère en lecture seule dans un dossier temporaire avec approbations et réseau coupé, puis model/list. Aucun turn/start. Le candidat rejeté est abandonné et l’ancien outil reste actif. Journal limité aux 20 derniers résultats dans settings. Les préfixes activés antérieurs restent sur disque. Retour arrière et installation Windows avec compte réel à confirmer, voir [procédure](test-0.4.0-rc.5.md).

### Quotas et Build

Le [schéma officiel](https://developers.openai.com/codex/app-server/) expose result.rateLimits.primary et secondary, parfois null, avec usedPercent, windowDurationMins et resetsAt (secondes Unix). Sur le poste, observation rapportée de 100 % sur 5 h et 50 % sur 7 j. Aucune trame authentifiée collectée. Le rond sélectionne 300 ou 10080 minutes, jamais la position. La fenêtre absente, invalide ou dupliquée reste indisponible. Alerte hebdomadaire à 10 % ou moins. La sonde de démarrage, le diagnostic limité aux champs autorisés et les hypothèses figurent dans la procédure ci-dessus.

Après changement externe, une sélection explicite est requise. Si le binaire remplace une empreinte et qu’un compte ChatGPT actif existe, Roomify exige une vérification officielle complète d’au moins un compte actif avant remplacement. Au premier équipement ou sans compte actif, aucune vérification authentifiée n’est possible, chaque envoi reste soumis à la vérification du compte. Après approbation, les catalogues des comptes actifs sont relus.

## Contrat 0.4.0-rc.3

Sources officielles [app-server](https://developers.openai.com/codex/app-server/), [Windows](https://developers.openai.com/codex/windows/), [protocole](https://github.com/openai/codex/tree/rust-v0.173.0/codex-rs/app-server-protocol). Schémas générés par les CLI 0.173.0 et 0.177.4 avec `app-server generate-json-schema --experimental`. Aucun essai de génération authentifiée dans cet environnement.

Dans TurnStartParams, collaborationMode expérimental prend le modèle confirmé, le niveau de réflexion et developer_instructions null pour choisir les instructions natives. Plan utilise plan et read-only. Une élévation peut autoriser des modifications au-delà du bac à sable, Roomify impose donc le refus en Plan. Seul l’élément plan terminé fait foi. Build utilise default et workspace-write, sans racine supplémentaire, avec exclusion des répertoires temporaires au démarrage du tour. La politique untrusted ou on-request est indépendante, avec révision humaine. Le choix Automatique peut autoriser des opérations sans question dans le bac à sable.

La connexion est vérifiée au lancement, sur Vérifier ou après erreur d’authentification ciblée. Le catalogue peut être relu seul par model/list. Les fenêtres officielles proviennent de account/rateLimits/read et account/rateLimits/updated. La jauge résume la fenêtre dont le pourcentage restant est le plus faible. Une absence de données reste explicite.

### Références et fichiers externes

Le schéma de SandboxPolicy permet writableRoots en Build. Ce paramètre ajouterait un droit de modification. Le [profil Windows](https://developers.openai.com/codex/windows/) et les permissions du système déterminent les lectures autorisées. Roomify transmet un chemin comme donnée non fiable à explorer avec les outils de Codex. Si l’accès externe échoue, l’aperçu permet de créer une copie persistante dans un nouveau dossier roomify-pieces-… du projet après accord natif. Elle peut être suivie par Git. Retirer la pièce jointe ne supprime pas cette copie.

Sélection, dépôt et collage produisent des identifiants liés au fil. Les fichiers sont traités hors interface, par blocs de 64 Kio, avec empreinte SHA-256, annulation et progression en octets après inventaire. Les miniatures ont un budget de décodage séparé, sans limiter les références. Les images collées sont temporaires et passent par localImage. Les chemins sont des références vivantes et non des instantanés. Les contrôles de noms et de contenu ne garantissent pas la détection de tous les secrets. Les magasins d’identifiants, les liens, les jonctions et les dossiers système restent interdits. Une pièce détectée comme sensible nécessite une confirmation. Les réponses aux dossiers et références persistantes ne sont pas enregistrées localement par précaution.

Le coût indiqué estime le texte saisi et les chemins, hors historique, images et lectures ultérieures. Le catalogue model/list ne donne pas une capacité résiduelle avant le premier tour. Les erreurs de dépassement signalées par le serveur offrent la possibilité de réduire le message ou de passer une référence. Aucune garantie qu’un modèle lise intégralement un grand fichier.

La notification thread/tokenUsage/updated peut fournir modelContextWindow pour le modèle actif. Cette valeur décrit la capacité totale. Une référence ne permet pas de prédire le volume que Codex choisira de lire. Les dossiers et chemins persistants sont vivants. Roomify demande un nouvel accord à l’envoi, contrôle l’arborescence et garde la réponse uniquement à l’écran jusqu’au prochain envoi ou à la fermeture du fil. Seule une mention de non-conservation remplace cette réponse dans SQLite. Cette protection locale ne contrôle pas les historiques propres à Codex.

## Interface publique Roomify texte v1 · fournisseur personnalisé v3

Contrat pour les éditeurs qui proposent leur propre programme de confiance. [Déclaration d'exemple](provider.text.json) sans code ni secret. Aucun service, programme compatible ou compte de démonstration fourni. Codex, Claude, Gemini, Cursor et OpenCode ne parlent pas ce protocole. Leur appliquer cet exemple ne les connecte pas.

1. Choisir des fichiers locaux hors des dossiers protégés et sans lien ni jonction. Le dialogue natif sélectionne le JSON (4 Kio maximum, quatre champs exacts, identifiant custom.text.* unique) puis un .exe local. Le chemin, les arguments fixes, le risque et le SHA-256 sont présentés avant enregistrement. L'import n'exécute rien. Autorisation native également avant chaque lancement. Un fichier modifié est refusé. Un nouveau binaire doit avoir un nouvel identifiant de profil et de nouveaux comptes.
2. Environnement vidé. ROOMIFY_HOME, HOME, USERPROFILE, LOCALAPPDATA, APPDATA, TEMP, TMP et répertoire de travail pointent vers le profil UUID de ce compte. SystemRoot est hérité sur Windows. Le programme doit gérer sa propre connexion officielle dans ce seul profil et ne jamais renvoyer de secret à Roomify. Aucun partage d'un trousseau commun sans séparation par profil. L'environnement ne confine pas le programme. Un exécutable malveillant pourrait lire les fichiers de l'utilisateur. Ne jamais approuver un programme inconnu. Roomify ne lui ouvre aucun outil ni accès de projet par protocole.
3. Deux arguments littéraux, --roomify-text-v1 puis login, status, logout ou chat. Les trois premières opérations terminent avec le code 0 et une seule ligne connected ou disconnected selon l'état effectif. Le programme gère le navigateur officiel lui-même. Délai de 180 secondes pour login et 20 pour les autres opérations de compte. Sortie bornée à 64 octets.
4. chat reçoit une ligne JSON UTF-8 sur stdin avec message, instructions et thread (null au premier tour, sinon UUID du même compte). Le programme répond par lignes JSON sur stdout. Première ligne de type started avec thread UUID, puis delta avec text, puis done. Exemple de forme pour un fragment, `{"type":"delta","text":"…"}`. Les types limit et disconnected signalent exclusivement des états officiels. Une fin de flux avant done est une erreur. Maximum 64 Kio par ligne, 32 768 lignes, 1 Mio de réponse et dix minutes. L'arrêt met fin au processus du tour. Job Windows à fermeture collective. Le programme doit accepter l'interruption sans invalider son profil.
5. Les modèles, quota, outils, Build, pièces jointes et résumé automatique sont indisponibles pour ce contrat. La reprise manuelle utilise le résumé visible et les instructions relues. La CLI doit gérer ses propres fils, sans accès aux sessions des autres comptes.

[Sondes Windows](https://github.com/Alln13k/Roomify/actions/runs/49558633617) réussies pour les mêmes trois versions examinées sous Linux, avec --version et --help seulement. Aucune preuve d'isolation de comptes réels.

## Gemini CLI 0.73.0 · correction du diagnostic de stockage rc.1

[Google réserve cette CLI aux offres éligibles](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/README.md). Les offres individuelles gratuites, Pro et Ultra ont migré vers Antigravity CLI. Aucune substitution automatique. [Connexion Google et réemploi headless](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/docs/get-started/authentication.mdx) possibles pour les comptes éligibles.

Il existe bien une voie à tester pour isoler les profils. Fixer GEMINI_CLI_HOME distinct avant toute connexion, [GEMINI_FORCE_ENCRYPTED_FILE_STORAGE=true](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/packages/core/src/mcp/token-storage/index.ts) pour la [branche OAuth chiffrée](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/packages/core/src/code_assist/oauth2.ts) et [GEMINI_FORCE_FILE_STORAGE=true](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/packages/core/src/services/keychainService.ts) pour écarter le trousseau commun. [FileKeychain](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/packages/core/src/services/fileKeychain.ts) construit .gemini/gemini-credentials.json sous [homedir](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/packages/core/src/utils/paths.ts). Ces options du code publié ne sont pas un engagement de stabilité.

[Politique du client](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/packages/cli/src/config/config.ts#L839-L890) avec repli du mode demandé si le dossier n'est pas approuvé et refus des demandes interactives en headless. Examiner ACP pour les autorisations. L'intégration entreprise reste à développer et tester. Elle ne doit pas être déclarée impossible pour simple cause de trousseau. Compte individuel non disponible dans ce parcours.

## OpenCode 1.19.6 · contrôles à poursuivre

La [CLI](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/web/src/content/docs/cli.mdx) peut aussi lire la configuration du projet et son environnement. OPENCODE_CONFIG_DIR seul est insuffisant. Tester des racines XDG_DATA_HOME, XDG_CONFIG_HOME, XDG_STATE_HOME et XDG_CACHE_HOME distinctes dans un dossier neutre. L'authentification OAuth d'un serveur MCP ne constitue pas une connexion au service de modèles. Pour Go et Zen, le parcours documenté avec clé reste hors périmètre. Aucun minimum Roomify annoncé.

## Cursor · vérification rc.2

Le contrôle HTTP de [l'adresse officielle](https://cursor.com/docs/cli/overview) aboutit encore à [Grok Build](https://docs.grok.com/build/overview). Aucun support de compte Cursor par cette autre CLI déduit de la redirection. Version Windows et mécanisme de séparation des profils non établis. Ne pas lancer un binaire au nom approchant.

OpenCode propose également un [gestionnaire de comptes Console](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/cli/cmd/account.ts) par navigateur. La commande est marquée describe false et absente du --help 1.19.6 observé. L'accès à la Console ne démontre pas une authentification des modèles via ce compte. Ne pas invoquer cette commande non documentée dans l'adaptateur.

### Gemini ACP

Le [guide du protocole pour clients externes](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/packages/cli/src/acp/README.md) et le [répartiteur](https://github.com/google-gemini/gemini-cli/blob/v0.73.0/packages/cli/src/acp/acpRpcDispatcher.ts) exposent initialize, authenticate, reprise et annulation. Le script scripts/gemini-probe.mjs vérifie uniquement initialize sur trois dossiers temporaires avec le vrai paquet 0.73.0. Aucun appel à authenticate, session/new ou prompt. Une annonce de capacité ne garantit pas la connexion. Le changement de modèle y est marqué instable.

### OpenCode ACP 1.19.6

Trois lancements Linux sans compte de la [commande officielle opencode acp](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/web/src/content/docs/cli.mdx#L523-L531) annoncent le protocole 1, loadSession et opencode-login. [Initialisation et authentification](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/acp/service.ts#L95-L146) orientent vers opencode auth login en terminal. authenticate valide le nom de méthode et retourne un objet vide. Aucun état de compte ne peut être déduit de ce seul succès. Ne jamais déclarer une connexion sur cette base.

## Cursor · vérification du 15 décembre 2026

[Documentation historique](https://cursor.com/docs/cli/overview) redirigée vers [Grok Build](https://docs.grok.com/build/overview). Le [script historique](https://cursor.com/install) installe agent et cursor-agent sur Linux et macOS. Exécution du paquet officiel Linux 2026.12.14-b001b4d dans un HOME vide. L’aide expose login (NO_OPEN_BROWSER), status ou whoami, logout, -p --output-format stream-json --stream-partial-output, --resume, --model et --sandbox enabled. Ne jamais transmettre de clé via CURSOR_API_KEY. Aucun argument de profil ou ACP constaté dans l’aide générale. Aucune conclusion sur le trousseau Windows depuis Linux.

[Page produit](https://cursor.com/cli) « Cursor is now Grok Build ». Le [script Windows actuel](https://x.ai/cli/unified/install.ps1) distribue agent-host sous le nom agent.exe. GROK_HOME concerne cet outil. Le nom du fichier ne prouve aucune compatibilité des comptes Cursor. Sonde Windows séparée avec empreinte et signature, sans installation globale. Conserver un seul profil au maximum tant que l’isolation reste inconnue. Vérification du statut de compte, confinement, approbations, arrêt de l’arbre et reprise à établir avant activation. Quota indisponible faute de source vérifiée. [Conditions §1.5](https://cursor.com/terms-of-service) « reverse engineer, disassemble, decompile, decode » parmi les activités restreintes. Seuls l’aide publique et les installateurs publiés sont utilisés.

## OpenCode 1.19.6 · statut du terminal

La [CLI officielle](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/web/src/content/docs/cli.mdx#L142-L180) décrit auth list ainsi — « Lists all the authenticated providers as stored in the credentials file. » Trois lancements réels Linux sans identifiants, dans trois racines XDG distinctes, retournent tous 0. Reproduire avec node scripts/opencode-status.mjs suivi du chemin absolu du binaire. Aucune sortie du terminal collectée. Un succès indique donc que la liste a pu être établie, sans garantir une session valide. auth login et auth logout sont interactifs. L’outil gère lui-même auth.json dans son répertoire de données. Ne jamais le lire. La [restriction](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/console/app/src/routes/legal/terms-of-service/index.tsx#L158-L160) vise notamment « uses multiple accounts to circumvent usage limits ». Aucune rotation.

Piste officielle pour une offre précise — sélectionner le fournisseur dans le terminal, puis trouver une commande de vérification dédiée à ce fournisseur. L’annonce ACP seule et le statut global de liste sont insuffisants. Pas de compte déclaré connecté sur cette base. Modèles, annulation ACP, reprise, permissions et confinement à vérifier après cette étape. Quota non disponible.

## Google · Antigravity CLI 1.5.31

[Migration depuis Gemini CLI](https://antigravity.google/docs/cli/gcli-migration/), [installation Windows](https://antigravity.google/cli/install.ps1), [authentification](https://antigravity.google/docs/install/), [flux](https://antigravity.google/docs/cli/headless/), [ACP](https://antigravity.google/docs/cli/acp/), [bac à sable](https://antigravity.google/docs/sandbox/). Binaire Linux téléchargé selon le manifeste Google, SHA-512 vérifié. --version, --help et login --help réussis. login --status retourne 1 sur profil vierge. La documentation précise « exits 0 if signed in, 1 otherwise ». Connexion par agy login et déconnexion par agy logout. Windows Credential Manager partagé, un seul compte au maximum et déconnexion susceptible d’affecter la CLI indépendante. Ne jamais effacer les identifiants en supprimant simplement la fiche locale.

Le mode non interactif accepte --input-format stream-json --output-format stream-json et --sandbox. Refuser toute auto-approbation. Vérifier les demandes d’écriture, le confinement effectif, l’arrêt de l’arbre et la reprise avant livraison. Sélection --model. Quota non disponible sans interface automatique validée. Gemini CLI historique reste une piste entreprise distincte.

## Terminal officiel · état de travail du 15 décembre 2026

[Sondes Windows](https://github.com/Alln13k/Roomify/actions/runs/49588185404) sans identifiants. Le agent.exe distribué par x.ai annonce Grok 2.0.21, pas Cursor dans --version. --help mentionne Cursor, login, logout et stream-json, sans status ni ACP dans cette aide générale. Aucun échange avec un compte Cursor établi. OpenCode auth list réussit même sur trois profils Windows vides. Les versions et aides de Claude Code 2.1.347, Gemini CLI 0.73.0, Antigravity CLI 1.5.31 et OpenCode 1.19.6 ont été contrôlées.

### Claude Code · rectification du verdict

[Conditions](https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use) « Anthropic does not permit third-party developers to offer Claude.ai login into their own applications, or to route requests through Free, Pro, Max, or Ultra plan credentials on behalf of their users. » La même section précise « Nor does it prevent an end user from signing in to the unmodified Claude Code binary with their own Claude subscription, including where a platform hosts Claude Code as described under Can customers offer Claude Code in their products? above. »

La section consacrée aux produits précise « requires agreeing to our Commercial Terms of Service and complying with the conditions below ». L’utilisateur doit se connecter et être facturé directement. Aucune intégration d’un écran de connexion Claude.ai, aucune facturation déléguée. La case Roomify ne constitue ni une licence commerciale ni un accord Anthropic.

[Authentification officielle](https://code.claude.com/docs/en/authentication#log-in-with-multiple-accounts) « To stay signed in to multiple accounts at once, such as work and personal accounts, give each account its own configuration directory. » Sous Windows « If you've set the CLAUDE_CONFIG_DIR environment variable, Claude Code keeps the .credentials.json file under that directory instead ». Un dossier profile par compte Roomify. Aucun accès de Roomify à ce fichier. Vérifier deux connexions réelles.

Installer le binaire Windows x64 officiel 2.1.347 ([distribution npm](https://www.npmjs.com/package/@anthropic-ai/claude-code-win32-x64/v/2.1.347)). [Référence](https://code.claude.com/docs/en/cli-reference) auth login en console visible, auth status par code de retour, auth logout suivi du statut. Conversation -p stream-json avec messages partiels, safe-mode, outils désactivés et MCP strict. Pas de Bash ni Build natif, pas de mode sans approbations. Le [confinement Bash](https://code.claude.com/docs/en/sandboxing) requiert WSL2. Persistance du fil CLI désactivée.

### Antigravity et contrôles communs

[Conditions Google](https://antigravity.google/terms/) « If you do not agree to all Agreement terms, do not use the Service. » Vérifier les conditions du modèle et de l’offre. Pas de garantie d’autorisation générale. Windows x64 1.5.31. Un compte partagé, Plan avec --sandbox, sans projet Roomify comme répertoire courant. La déconnexion peut déconnecter la CLI indépendante. Éviter les essais sur un profil Windows de production.

Les deux adaptateurs demandent le consentement avant approbation de l’exécutable. Révocation dans Paramètres par suppression de la confiance mémorisée. Avant lancement, empreinte SHA-256 exacte et verrou sur le binaire. Les empreintes proviennent du paquet npm Anthropic et du binaire Windows Google contrôlé contre le SHA-512 de son manifeste. Ne pas substituer une autre version sans nouvelle vérification. Pas de copie du terminal de connexion. Arrêt via contrôle de conversation et job Windows. Aucun rattachement à une session externe. Un identifiant de continuité local associe les messages dans Roomify. Chaque tour est indépendant. Modèle par défaut de la CLI, quota non disponible, aucun sélecteur ni reprise native activés. Aucun échange authentifié testé.

Détection locale sans lancement via PATH, emplacement utilisateur de Claude et dossiers npm Windows, LOCALAPPDATA/agy/bin pour Google. Le catalogue distingue fichier absent, binaire repéré à vérifier, outil approuvé à connecter et outil déjà configuré. Seul le contrôle explicite du binaire peut créer l’entrée de confiance. Au démarrage, les comptes actifs approuvés utilisent le statut officiel, sans sollicitation de modèle. Les fournisseurs texte personnalisés restent à vérification manuelle.

### Cursor · complément de la sonde de statut

Les [installateurs Windows](https://x.ai/cli/unified/install.ps1) (fonction Get-CursorConfigDir) et [Unix](https://x.ai/cli/unified/install.sh) décrivent « CURSOR_CONFIG_DIR, else $XDG_CONFIG_HOME/cursor, else ~/.cursor ». C’est une voie officielle de configuration de la CLI historique. L’installateur la consulte pour le changement de distribution. Son effet sur le stockage des identifiants Windows reste inconnu.

Deux essais de agent status --format json sur des HOME et CURSOR_CONFIG_DIR distincts et vierges avec la version Linux 2026.12.14-b001b4d ont renvoyé 0. Un troisième a confirmé isAuthenticated à false. Un futur adaptateur devrait utiliser ce booléen plutôt que le code de sortie. La [référence Windows actuelle](https://docs.grok.com/build/cli/reference.md) décrit grok login et le [mode automatisé](https://docs.grok.com/build/cli/headless-scripting.md) décrit ACP. Le binaire Windows testé annonce Grok. Ni la compatibilité des comptes Cursor ni celle du statut JSON historique ne sont établies. Ne pas substituer d’office un compte Grok. Piste à instruire séparément pour les utilisateurs de la CLI Cursor sous WSL, dont il faut vérifier le confinement, la confiance et l’arrêt de l’arbre de processus.
