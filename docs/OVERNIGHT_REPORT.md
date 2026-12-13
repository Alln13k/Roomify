# Rapport de nuit Roomify

## Périmètre et état

Départ sur 41209d9. La stable 0.3.0 et la pré-release 0.3.1-rc.1 restent disponibles et attendent un essai utilisateur complet. Aucune nouvelle publication stable. Aucun changement de clé publique, de secrets GitHub, de CSP ou de permissions IPC. Contrôle de motifs de secrets sur les lignes ajoutées sans détection, non exhaustif.

## Jalon 5 · 0.4.0

Développement sur feat/jalon-5-refonte, [d0b6546](https://github.com/Alln13k/Roomify/commit/d0b6546) puis [ee94954](https://github.com/Alln13k/Roomify/commit/ee94954). La [première CI](https://github.com/Alln13k/Roomify/actions/runs/49042440105) a échoué sur no-unexpected-multiline. L’appel aux commandes de fenêtre utilise désormais une variable intermédiaire. Aucun test retiré ni assoupli. [CI Windows de branche](https://github.com/Alln13k/Roomify/actions/runs/49042537972) réussie. Intégration par avance rapide.

L’interface graphite remplace la précédente. Arborescence et recherche, palette, catalogue et assistant, conversation et inspecteur, autorisations, préférences, son et cristal. Choix du compte par défaut avec validation dans la fiche projet. Les fils liés gardent leur propriétaire. Date des messages lue dans la base existante. Voir [choix et raisons](DECISIONS.md) et [système visuel](design-system.md).

### Contrôles

- npm run version:check, npm run format, npm run lint, npm test (30 réussis), npm run build (TypeScript et Vite) réussis. Avertissement de taille pour des modules dont la scène différée de 931 ko avant compression.
- Dans src-tauri, cargo fmt --check, cargo clippy --locked --all-targets -- -D warnings et cargo test --locked réussis. 52 tests Linux et 44 Windows, dont la réouverture au schéma 5 avec données de 0.3.1. Aucune nouvelle migration.
- node scripts/visual.mjs sur le frontend compilé, Chromium Linux, données et IPC simulés. Six états, cinq tailles et trois facteurs de pixels, soit 90 contrôles réussis sur les rectangles ciblés. Noms longs, 200 comptes, projets et fils, code très large. Un essai Chromium complémentaire avec doublure a vérifié le focus de refus, l’absence de réponse avant décision, le refus par Échap, le menu du compte et l’assistant. Ce n’est pas une exécution réelle de Codex.
- Restent à tester sur Windows le rendu et le DPI natifs, le son perçu, WebGL et la fluidité réelle, les comptes et quotas réels, la fin des processus et la conservation des données après installation. Aucun jugement utilisateur déduit des tests automatiques.

### Publication vérifiée

[CI main](https://github.com/Alln13k/Roomify/actions/runs/49043057132) et [compilation Windows NSIS signée](https://github.com/Alln13k/Roomify/actions/runs/49043055488) réussies. [Pré-release publique](https://github.com/Alln13k/Roomify/releases/tag/v0.4.0-rc.1) · [tag](https://github.com/Alln13k/Roomify/tree/v0.4.0-rc.1) sur ee94954.

- Roomify_0.4.0-rc.1_x64-setup.exe
- Roomify_0.4.0-rc.1_x64-setup.exe.sig

SHA-256 de l’installateur `75128c36eabc884f9ee8202d4fc2e96332bae4524731806a0eb6110afe193326`. Deux téléchargements HTTP 200, signature vérifiée par scripts/verify-signature.mjs avec la clé intégrée inchangée. Inventaire GitHub des sept pré-releases sans latest.json. API releases/latest sur v0.3.0, [manifeste](https://github.com/Alln13k/Roomify/releases/latest/download/latest.json) HTTP 200, version 0.3.0.

### Essais manuels dans l’ordre

1. Fermer Roomify et sauvegarder en privé la base locale et ses éventuels fichiers WAL et SHM. Ne pas toucher aux identifiants. Installer manuellement la candidate signée sous le même utilisateur. Ne jamais rétrograder une base migrée.
2. Vérifier version, comptes, modèles, projets, historique et contexte. Tester la vérification au démarrage puis le catalogue et l’ajout d’un profil autorisé. Annuler une connexion.
3. Vérifier la barre de titre, double-clic, déplacement, réduction, fermeture et les cinq tailles de 960 × 600 à 1920 × 1080 aux échelles Windows 100, 125 et 150 %. Examiner les noms longs.
4. Essayer Ctrl+K, Ctrl+/, la navigation au clavier, le rail réduit, l’ouverture d’un dossier jetable et la modification du compte par défaut. Un fil déjà lié doit rester inchangé.
5. Ouvrir un fil, choisir un modèle disponible et joindre un texte témoin non sensible. Baisser le seuil de confirmation, contrôler le refus sans accord, puis confirmer et demander le mot témoin. Tester la reprise du fil.
6. Pendant une réponse longue, remonter puis revenir en bas. Copier du code. Arrêter la génération, puis tester une erreur et la restauration du brouillon.
7. En lecture seule, examiner une demande de commande et la refuser. Vérifier le fichier témoin. Un accord peut sortir des restrictions initiales. Dans un dossier jetable uniquement, tester l’écriture explicite, le diff par fichier et la sortie. Restaurer la lecture seule.
8. Redimensionner et replier le panneau, vérifier la mémorisation. Comparer les profils, la réduction des animations de Windows, le cristal et le repli statique. Tester les sons, leur volume, le mode muet et le retour après réduction.
9. Garder une CLI indépendante ouverte. Fermer Roomify pendant un échange et vérifier dans le gestionnaire des tâches que seuls ses propres processus disparaissent. Rouvrir et vérifier les données.
10. Vérifier la recherche de mises à jour depuis une installation stable distincte. Aucune candidate ne doit être proposée. Signaler les anomalies sans identifiant ni donnée privée.

## Jalon 6 · 0.5.0 partiel et non publié

[Branche de travail](https://github.com/Alln13k/Roomify/tree/feat/jalon-6-reprise), [e84dec1](https://github.com/Alln13k/Roomify/commit/e84dec1) et [3498552](https://github.com/Alln13k/Roomify/commit/3498552). Aucune de ces modifications applicatives n’est incluse dans main ou 0.4.0-rc.1.

- Développé sur branche, reprise Codex volontaire, synthèse par extraits, aperçu de la demande, instructions, noms issus des diffs et contenu des pièces. Nouvelle vérification côté Rust avant création du fil. Historique Roomify conservé, aucun transfert du fil privé. Migration transactionnelle 006. Une ancienne base ne contient pas les noms antérieurs. Fenêtres à zéro et erreurs structurées Codex. Pas de rotation automatique, de relance implicite ni de bascule pour contourner une restriction.
- Tests locaux, npm run lint, npm test (32 réussis), npm run build, cargo fmt, cargo clippy et cargo test --locked (54 réussis). L’import du store nécessitait isTauri dans les doublures. Un test Rust a identifié la perte du traitement de l’erreur 401. Correction sans retrait d’assertion.
- Les [conditions et limites officielles](providers.md) expliquent le blocage. Claude Code 2.1.346 a reconnu deux dossiers de configuration Linux vierges, sans compte. Sous Windows natif, le mode plan ne garantit pas la lecture seule et le bac à sable des commandes requiert WSL2. L’exécution de Claude Code dans un produit est soumise aux conditions commerciales sauf accord contraire. Aucun accord pris au nom du propriétaire. Adaptateur Claude inactif, aucune validation de deux connexions réelles. Ne pas lancer un binaire issu de cette branche sur la base de production.
- Avant reprise, vérifier le cadre applicable avec Anthropic et choisir un environnement WSL2 de test si la prise en charge des commandes est maintenue. Prouver le confinement du dossier et du réseau, l’isolement des profils et l’arrêt des processus avant d’intégrer le flux et les approbations. Aucun nouvel installateur tant que le jalon est incomplet.

[Première CI Windows](https://github.com/Alln13k/Roomify/actions/runs/49043998216) et [CI Windows sur 3498552](https://github.com/Alln13k/Roomify/actions/runs/49044199492) réussies. Sur le dernier commit applicatif, 46 tests Rust Windows et 32 frontend réussis. Sonde du paquet officiel @anthropic-ai/claude-code-win32-x64 2.1.346 réussie, deux dossiers de configuration vierges, version attendue, état déconnecté et répertoire attendu pour chacun. Aucun compte réel ni génération. Compilation de test Windows uniquement, aucun installateur du jalon 6.

## Jalons 7 et 8 · non commencés

Leur développement attend la pré-release complète du jalon 6. Aucun fournisseur de remplacement ni nouvel installateur. Le [repérage documentaire](providers.md) indique la transition des offres individuelles Gemini CLI, la redirection de Cursor CLI vers Grok Build et les incertitudes d’isolation sous Windows. Les thèmes, la traduction complète et les mesures de performances natives restent à faire.

## Avant diffusion externe

Générer et sauvegarder personnellement une nouvelle paire de signature, avec un plan de transition pour les clients existants. Tester sur une installation stable isolée la future mise à niveau signée et la conservation des données. Revoir les conditions de chaque fournisseur avant diffusion.
