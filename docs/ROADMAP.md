## 0.8.0 · quatre plateformes

Contrôler la même révision sur Windows, Linux et les deux architectures macOS. Report de Cursor (identité du binaire Windows incertaine), OpenCode (statut non discriminant), du mode agent Gemini, de la reprise native et des installateurs non vérifiés. Essais de comptes réels à effectuer selon le [guide](test-0.8.0.md).

## Compatibilité permanente · Windows x64, Mac Intel et Linux x64

[Contrat obligatoire](PLATFORMS.md) demandé par Allan. Première compilation macOS Intel obtenue à 20b0123 avec 98 tests Rust réussis, contrôle post-compilation en échec avant le DMG. Relance avec contrôle du démarrage et ajout du client Linux Ubuntu 24.04 amd64. Vérifier les trois jobs du même commit et les artefacts avant toute diffusion. Aucun essai humain ni publication de ces ports.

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
