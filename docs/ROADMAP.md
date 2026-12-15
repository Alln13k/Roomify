## 1.0 · reprise bornée dans la Room Plan

Après le build de test 6ff0c8d, le moteur accepte une reprise avant le premier fragment de réponse en cas de limite ou de déconnexion signalée par le fournisseur. Les quotas déjà épuisés sont écartés. Le choix reste limité aux profils et modèles sélectionnés dans l'équipe et vérifiés au départ. Le rôle, l'objectif et les contributions filtrées sont conservés. Une erreur de permission, une réponse partielle ou l'absence de profil compatible ne déclenchent pas de nouvel essai. Le journal indique le profil de remplacement et le motif. Aucun changement de compte automatique dans la discussion ordinaire.

Validation par tests de moteur et d'interface uniquement. Pas de compte réel. La livraison de la Room complète reste reportée.

## 1.0 · phase E partielle, publication reportée

Le workflow manuel build-test accepte v1/hardening avec un travail Windows isolé, sans secret de signature, tag ou publication. La version 1.0.0-validation.1 identifie uniquement le paquet éphémère. Le dépôt et la stable restent en 0.8.1. Test de lancement, installation silencieuse, version et empreinte à contrôler dans Actions. Les chemins signés existants sont conservés.

La CI complète du dernier SHA, les essais natifs sur comptes réels, la validation des phases A à D et le test d'Allan manquent. Ne pas avancer main, publier de RC ni toucher au manifeste. La procédure de rotation des clés appartient à Allan.

## 1.0 · phase D partielle, livraison reportée

Export Markdown d'une conversation avec Ctrl+M, via la palette ou le menu du fil. Lecture SQLite ordonnée hors pagination, corps en blocs de texte inertes, refus des marqueurs sensibles connus, limite de 16 Mio et création sans écrasement par dialogue natif. Aucune métadonnée de compte, référence ou journal ajouté. Le contenu saisi reste à vérifier avant partage. Tests ciblés UI et rendu SQLite isolé réussis, dialogue natif à valider. Impression, raccourcis personnalisés, notifications, tableau d'usage et skills reportés.

## 1.0 · phase C expérimentale, livraison reportée

Sur v1/room, interface de revue Plan reliée au moteur 95f1660. Équipe, compte, rôle, modèle, effort, consignes, journal en mémoire, roue, liste et arrêt global. 91 tests web passés. 120 captures Chromium avec données de test, cinq thèmes et trois largeurs. Pas de compte réel. La livraison reste bloquée par les scénarios non réalisés de coordination autonome, rotation, approbations non bloquantes, reprise, Build isolé et fusion. Aucun tag et aucune modification du canal stable.

## 1.0 · phase B partielle, refonte globale reportée

Composant de visualisation des agents sur v1/interface, sans activation dans l'application à cette étape. Roue, grille, liste, navigation clavier et indication du quota partagé. Les écrans historiques ne sont pas reconstruits. Pas de validation des trois modes ni de captures exhaustives. La phase C doit relier le composant à de vrais événements.

## 1.0 en développement · phase A partielle, livraison reportée

Recherche et filtres du catalogue, capacités, contrôle des modèles, explications de quota, API compatibles et locales sur v1/providers. 84 tests frontend, lint, formatage, build web et Clippy Windows croisé réussis. Quatre tests isolés du transport Rust avec serveur local réussis. La CI native et les essais avec comptes réels restent distincts.

Reportés hors candidate faute de validation complète : ACP Gemini et OpenCode, Cursor, Freebuff, installation universelle, logos officiels, rotation autonome et refonte intégrale du registre. Pas d'activation de fournisseurs non vérifiés dans la stable. Aucun tag créé.

## V1 · audit initial

[Plan et preuves](V1_PLAN.md). Base main 1566639, stable publiée 0.8.1. Phase A à suivre. Aucune candidate 1.0 publiée. L'ancienne proposition de décaler la Room après la 1.0 est remplacée par la phase C.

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
