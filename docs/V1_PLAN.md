# Roomify 1.0 · audit de départ

## Base observée sur GitHub

La base de travail est main à 1566639, après intégration du travail de feat/providers (83a1049), feat/mac-intel (78c9d7a) et feat/desktop-updater-081 (f9177f8). La branche providers n'est plus la base. Aucun tag 1.0 au départ.

- [26 publications](https://github.com/Alln13k/Roomify/releases), dont 8 stables et 18 pré-releases. Aucun brouillon retourné. Les 18 pré-releases ont deux fichiers chacune et aucun latest.json. [0.8.0-rc.2](https://github.com/Alln13k/Roomify/releases/tag/v0.8.0-rc.2) existe déjà.
- [Stable 0.8.1](https://github.com/Alln13k/Roomify/releases/tag/v0.8.1), 13 fichiers. Le [manifeste public](https://github.com/Alln13k/Roomify/releases/latest/download/latest.json) renvoie 0.8.1 pour Windows x64, macOS Intel et ARM, Linux AppImage et DEB x64. Ne jamais le rétrograder à 0.5.0. Allan rapporte un essai 0.4 → 0.5 uniquement.
- [CI de main](https://github.com/Alln13k/Roomify/actions/runs/49650200446) verte. Le dernier [build-test manuel](https://github.com/Alln13k/Roomify/actions/runs/49590221594) concerne f61b84e, artefact 16905431805. Ce workflow existe dans preview.yml et vérifie déjà installation silencieuse, version, signature et SHA-256 sans publier.
- Recontrôler avec `gh api 'repos/Alln13k/Roomify/releases?per_page=100' --paginate`, `git ls-remote --heads --tags origin` et le manifeste public avant tout tag.

## Écart fonctionnel

| Outil                      | Code à 1566639                                                     | Limite de validation                                              |
| -------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------- |
| Codex                      | App-server, comptes isolés, modèles, efforts, fenêtres de quota    | Revoir la rétrogradation Build sur chaque poste                   |
| Antigravity                | CLI Windows 1.5.31, un compte, modèles et flux                     | Session système partagée, tours indépendants, pas de quota validé |
| Gemini                     | API officielle texte, clés distinctes au trousseau, modèles, usage | Aucune session CLI ni accès aux fichiers                          |
| OpenCode                   | Sonde ACP 1.19.6                                                   | auth list réussit même à vide                                     |
| Cursor                     | Détection expérimentale                                            | Le binaire Windows sondé annonce Grok                             |
| Claude Code                | Terminal Windows 2.1.347, consentement, dossiers distincts         | Isolation réelle à deux comptes à valider                         |
| Freebuff                   | CLI publiée                                                        | Contrat de statut et confinement à vérifier                       |
| API compatibles et locales | Absentes                                                           | Tester origines fixes, absence de fuite et annulation             |
| Personnalisé               | roomify-text/1                                                     | Aucun outil projet implicite                                      |

Voir [sources et conditions](providers.md). Le plafond Antigravity est imposé dans accounts.rs et AccountsPage.tsx. Le dossier courant distinct ne démontre pas une isolation du trousseau Windows. Le préfixe provenait du rendu du mode interne text. La version actuelle le masque et appelle déjà agy models. Le quota n'est pas déduit de l'usage. À la base de l’audit, la vérification lançait la découverte des modèles après un statut déconnecté. Correction dans b7bfd70. Voir le [bilan des phases](V1_STATUS.md). Ne jamais assimiler une liste de modèles à une preuve d'authentification.

## Définition de terminé

1. **A · Fournisseurs**. Vérifier séparément statut, isolation, déconnexion, modèles, usage, annulation et fin de processus. Accepter uniquement des capacités effectives, des méthodes d'installation fermées et des origines officielles. Aucun compte réel en CI.
2. **B · Interface**. Nouveau système sombre, sélection clavier unique, trois modes, français et anglais. Contrôler contrastes, lecteur d'écran, libellés longs, cinq comptes et états aux largeurs 840, 1220 et 2000 dans chaque thème, avec captures et revue par écran ≥ 8/10.
3. **C · Room**. Priorité au parcours de trois agents indépendants, événements réels, roue et liste, détail, arrêt global. Ensuite équipes, plafonds, file par compte, coordination, reprise, rotation tracée, branches isolées et fusion sur accord final. Tester concurrence, blocages, nettoyage et charge à huit. Aucune activité inventée.
4. **D · Fonctions annexes**. Vérifier restauration, reprise, diagnostic, export, recherche, raccourcis, usage, notifications et mise à jour consentie. Skills en dernier uniquement.
5. **E · Livraison**. Audit de sécurité, migration 0.5 et 0.8.1, signatures, performances mesurées et essais natifs. Une branche par phase. Aucun test retiré. Toute phase incomplète reste hors livraison et figure comme reportée dans la passation, la roadmap et le journal.

Avant avance rapide de main, exiger les quatre CI natives vertes au même SHA. Depuis le tag de main, produire v1.0.0-rc.1 sous Windows avec NSIS et .sig uniquement. Vérifier les fichiers téléchargés et la signature, le classement SemVer et le manifeste stable inchangé. Une rc.2 au plus pour les corrections. Test d'Allan puis ordre distinct obligatoire pour une stable dont seules les versions et la documentation diffèrent. Aucune génération ni modification de clé.
