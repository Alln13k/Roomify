# Étude officielle Codex — quota, modèles et contexte

Étude du 12 décembre 2026, sans implémentation produit. Binaire Linux officiel interrogé avec --version, résultat codex-cli 0.173.0. Les schémas déjà présents dans l’environnement ont été inspectés, avec les sources publiées sous le tag rust-v0.173.0. Aucun compte réel, quota réel ou choix de modèle authentifié n’a été testé dans cette reprise. La version minimale historique de chaque méthode n’a pas été établie. 0.173.0 est la version de référence, pas une affirmation de première apparition.

## Sources officielles

- [Guide app-server](https://developers.openai.com/codex/app-server/).
- [Protocole au tag 0.173.0](https://github.com/openai/codex/tree/rust-v0.173.0/codex-rs/app-server-protocol/src/protocol/v2).
- [Méthodes du protocole](https://github.com/openai/codex/blob/rust-v0.173.0/codex-rs/app-server-protocol/src/protocol/common.rs).
- [Sandbox Windows](https://learn.chatgpt.com/docs/windows/windows-sandbox).
- [Orchestration des commandes](https://github.com/openai/codex/blob/rust-v0.173.0/codex-rs/core/src/tools/orchestrator.rs).
- [Décisions de sandbox](https://github.com/openai/codex/blob/rust-v0.173.0/codex-rs/core/src/tools/sandboxing.rs).
- [Configuration Windows](https://github.com/openai/codex/blob/rust-v0.173.0/codex-rs/core/src/config/windows_sandbox_config.rs).

La documentation web évolue. Les comportements historiques doivent être vérifiés dans le tag et avec le binaire, sans extrapoler une page actuelle à toutes les anciennes versions.

## Quota par compte

Faisable officiellement, sous réserve de données renvoyées pour le compte. account/rateLimits/read retourne rateLimits et éventuellement rateLimitsByLimitId. Les fenêtres exposent usedPercent, windowDurationMins et resetsAt. Selon la réponse, informations de plan et crédits peuvent être présentes. Un champ absent demeure indisponible. Un pourcentage utilisé ne constitue pas un nombre exact de messages ou de jetons restants.

account/rateLimits/updated permet les mises à jour notifiées. Roomify ferme actuellement le processus de vérification, donc ne conserve pas cet abonnement. Aucune fréquence universelle de scrutation garantie n’a été établie. Proposition pour une future implémentation, lecture à l’ouverture, actualisation manuelle, notifications d’une session active et temporisation croissante après erreur. Éviter les boucles fréquentes et conserver la date de mesure.

Preuve locale dans src-tauri/src/providers/codex_rpc.rs, account_status appelle déjà account/rateLimits/read pour prouver un accès officiel. online_verified ne conserve que la présence de l’objet. Les données de quota sont jetées. Le message quota indisponible est une limite de Roomify, pas une absence de méthode officielle dans Codex 0.173.0.

Risques, valeurs périmées, plusieurs fenêtres ou limites, erreurs réseau et API-key sans quota ChatGPT. Effort estimé de deux à quatre jours, tests compris, à confirmer après essai authentifié. Jalon recommandé 5, sans basculement automatique implicite. Aucune demande de génération n’est nécessaire pour lire ces métadonnées. Cette observation ne garantit pas une disponibilité réseau illimitée.

## Modèles et raisonnement

Faisable officiellement. model/list fournit une liste paginée avec id, model, displayName, isDefault et supportedReasoningEfforts. thread/start accepte model. turn/start accepte model et effort pour le tour et les suivants. Limiter les options aux valeurs annoncées et afficher le modèle effectivement retourné par le serveur.

La liste ne garantit pas le succès d’une génération pour tous les comptes. Les autorisations finales appartiennent au serveur. Afficher l’erreur officielle de façon sûre, conserver le choix et laisser l’utilisateur en choisir un autre. Aucun remplacement silencieux. Le scénario de modèle refusé n’a pas été testé avec un compte réel ici.

Version de référence 0.173.0. Première version historique non établie. Risques, catalogue changeant, pagination et restrictions de compte. Effort estimé de deux à quatre jours. Jalon 5 recommandé, avec sélection explicite par conversation et conservation des préférences.

## Économie de jetons

Partiellement faisable officiellement. Les leviers sont disponibles, leur économie effective dépend des usages et n’a pas été mesurée.

- thread/resume conserve la continuité officielle. Il évite de reconstruire manuellement un fil, sans garantir une réduction de facturation ou de traitement interne.
- Les références locales Roomify ne transmettent pas automatiquement leur contenu au modèle. Actuellement, les fichiers sont relus puis intégrés au texte à chaque envoi. Un chemin seul n’est pas équivalent. Proposer une sélection visible des pièces jointes, le nombre d’octets et une estimation approximative des jetons. Toute stratégie d’envoi différentiel nécessite un contrôle du contenu encore disponible côté fournisseur.
- Le modèle et l’effort sont des leviers officiels. Leur effet sur coût, latence et qualité doit être mesuré, sans pourcentage inventé.
- thread/compact/start demande une compaction officielle. Prévenir que des détails peuvent être perdus et ne pas assimiler un résumé à une copie complète de l’état interne.
- skills/list et les entrées utilisateur de type skill constituent un mécanisme officiel. Les skills peuvent apporter des instructions et des outils, elles ne garantissent pas une économie. Afficher les skills sélectionnées et permettre leur désactivation. Ne jamais injecter une optimisation cachée à chaque tour.

Protocole de mesure proposé, jeux de projets publics et figés, mêmes tâches, modèle et effort fixés, nouveaux fils pour chaque variante, ordre alterné et plusieurs répétitions. Collecter uniquement les compteurs d’usage officiellement retournés, la latence et les résultats de tests. Comparer les envois complets, la sélection réduite et la reprise avec compaction explicite. Rapporter les échecs et la qualité avec les coûts, sans contenu privé. Ne jamais additionner naïvement des compteurs cumulatifs.

Risques, perte de contexte, instructions de skill non fiables et estimations imprécises. Effort estimé de trois à six jours pour instrumentation et première comparaison, hors fonctionnalités complètes. Jalon 5 recommandé pour cadrage et mesure. Cette étude ne modifie pas la feuille de route.
