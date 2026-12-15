# Instructions pour les assistants

**Règle permanente dès le portage de v0.8.0-rc.2** — Maintenir et compiler Windows x64, macOS Intel x86_64 et Linux x86_64 à chaque évolution. Lire le [contrat des plateformes](docs/PLATFORMS.md). Exiger les trois CI vertes sur le même commit avant fusion ou livraison. Les ports Mac et Linux restent expérimentaux jusqu’à validation réelle.

Les instructions explicites les plus récentes de l’utilisateur sont prioritaires. Avant de modifier le projet, lire [l’index](docs/README.md), [l’état](docs/PROJECT_STATUS.md), [la passation](docs/HANDOVER.md), [la roadmap](docs/ROADMAP.md), [les spécifications](docs/SPECIFICATIONS.md), [l’architecture](docs/ARCHITECTURE.md) et [les décisions](docs/DECISIONS.md). Vérifier `git status`, la branche, les commits et les releases réelles. Identifier le jalon en cours et réconcilier la documentation si la session précédente a été interrompue.

Ne pas repartir de zéro ni modifier une décision validée sans justification et autorisation. Attendre les instructions de l’utilisateur avant de commencer un nouveau jalon. Respecter les règles de [sécurité](docs/SECURITY.md), la licence MIT et l’identité Git configurée Alln13k <chaumetallan@gmail.com>. Aucun secret dans le dépôt ou les journaux.

Mettre à jour la documentation après toute modification importante, décision technique, correction importante ou modification de roadmap, avant la fin d’une session et avant chaque commit important, puis après chaque publication ou validation utilisateur. Tenir particulièrement à jour PROJECT_STATUS et HANDOVER. Distinguer travail développé, tests automatiques, compilation Windows, publication et validation réelle. Après un changement hors dépôt, vérifier et consigner son résultat sans inventer de validation.
