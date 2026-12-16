## v1/cursor · essai Windows

Cursor Agent de cursor.com/install?win32=true, version 2026.12.15-99da7c2. Installation contrôlée, connexion terminal et Plan sur documents sélectionnés. Un profil. Aucun compte réel validé. Clippy Windows croisé réussi. Vérifier la CI et le parcours avec un vrai compte avant publication. Build, autres systèmes et multi-comptes Cursor reportés.

# 1.0 · étapes ouvertes

Suivre le [plan V1](V1_PLAN.md) et les [résultats par fournisseur](V1_STATUS.md). La première candidate devra être compilée sur Windows après avance rapide de main, avec NSIS et .sig uniquement. Une seconde candidate est réservée aux corrections après essai. La stable demande un ordre explicite ultérieur d'Allan.

- 0 terminée. GitHub renvoie 26 publications dont 18 pré-releases sans latest.json. La stable est 0.8.1. La branche main reste à 1566639.
- A partielle, livraison reportée. Sur [v1/provider-tools](https://github.com/Alln13k/Roomify/tree/v1/provider-tools), le catalogue intègre 15 logos locaux et six installateurs Windows x64. OpenCode Console utilise une clé par profil. Huit fournisseurs proposent un agent de projet expérimental via Codex CLI sur les modèles compatibles Responses et outils. Voir les [capacités et limites](providers.md). La connexion native Cursor, Freebuff et OpenCode, l’agent Gemini ACP et les installations intégrées hors Windows restent reportés.
- B partielle, refonte complète reportée. Roue, grille et liste testées sous Chromium. Reste à reconstruire les autres écrans, vérifier les trois modes, les langues, le clavier et le contraste.
- C expérimentale, livraison reportée. Revue Plan de deux à huit membres, file par compte, journal temporaire, arrêt et réaffectation bornée avant toute réponse. Aucun accès au projet. Worktrees, Build, approbations non bloquantes, reprise et fusion restent à développer.
- D partielle, livraison reportée. Export Markdown sans écrasement. Validation native et fonctions annexes restantes hors candidate.
- E partielle, publication reportée. SQLite corrigé, paquet Windows de validation sans signature, régression native et essais d'Allan à contrôler avant tout tag. Aucun changement de clé.

## Historique antérieur à la V1

## 0.8.0 · quatre plateformes

Contrôler la même révision sur Windows, Linux et les deux architectures macOS. Report de Cursor (identité du binaire Windows incertaine), OpenCode (statut non discriminant), du mode agent Gemini, de la reprise native et des installateurs non vérifiés. Essais de comptes réels à effectuer selon le [guide](test-0.8.0.md).

## Compatibilité permanente · Windows x64, Mac Intel et Linux x64

[Contrat permanent](PLATFORMS.md). Les trois constructions natives sont obligatoires pour les versions à venir. Première CI commune réussie. Prochaine validation sur machines réelles avec comptes, avant diffusion des ports expérimentaux.

## Validation des adaptateurs natifs

Valider Claude Code et Antigravity par terminal sur Windows. Établir le statut des profils OpenCode et la compatibilité des comptes Cursor séparément.

## Préparation de la rc.2

Priorité aux parcours de comptes officiels et à la lisibilité. Aucune promotion avant intégrations vérifiées et audit de tous les écrans.

## Priorité actuelle · 0.8.0-rc.1 publiée en pré-release

Fournisseurs avant la reprise des skills 0.7. Étude et contrat texte indépendant de Codex. Reportés de 0.6 hors de cette candidate, la récupération après corruption de base, la passe animations et les mesures comparatives de jetons réels. Pas de nouvelle stable sans ordre d’Allan.

# Roadmap

Préparation de 0.6.0-rc.1 sur perf/v0.6.0. [Procédure Windows](test-0.6.0.md), [performances](performance.md), [revue](design-review.md). La 0.5.0 conserve le canal stable.

Mesure des gains de consommation sur comptes réels encore à faire selon le [protocole](token-efficiency.md). Ne pas déduire d’économie de jetons des mesures de défilement.

[0.5.0 stable publiée](https://github.com/Alln13k/Roomify/releases/tag/v0.5.0) · [prochaine étape B](V1_PLAN.md)

| Jalon  | Version cible | Objectif et critère principal                                                                                                                                                                  |
| ------ | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1      | 0.1.0         | Fondations, CI et installateur Windows publiés.                                                                                                                                                |
| 2      | 0.1.1         | Corrections et mises à jour ; passage 0.1.0 → 0.1.1 confirmé par l’utilisateur.                                                                                                                |
| 3      | 0.2.0         | Fournisseurs génériques et Codex, tests automatiques, compilation Windows et test réel de deux comptes avant publication stable. Validé par le test utilisateur sous Windows ; stable publiée. |
| 4      | 0.3.0         | Projets et conversations. Stable publiée. Tests complets de la stable et du correctif 0.3.1-rc.1 encore attendus.                                                                              |
| 5 et 6 | 0.4.0         | Interface, comptes, Codex, continuité et étude des autres services réunis. Basculement manuel, préparation locale avec accord.                                                                 |
| 7 et 8 | 0.5.0         | Finitions de l’interface 0.4 conservée à la demande d’Allan, accessibilité, langues, mesures et validation.                                                                                    |

Allan déclare oralement la candidate 0.5.0-rc.1 concluante et autorise la promotion 0.5.0. [Plan actuel](V1_PLAN.md) · optimisation 0.6, skills 0.7, fournisseurs 0.8, audit 1.0, expérimentation 1.1. Après 0.5, uniquement des pré-releases sur cette mission.
