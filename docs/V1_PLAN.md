# Trajectoire de Roomify vers la 1.0

## Point de départ vérifié avant développement

Au départ de la mission, GitHub désigne v0.4.0 comme Latest. La [candidate Windows](https://github.com/Alln13k/Roomify/releases/tag/v0.5.0-rc.1) correspond à 35bcdcc. Les quatre fichiers modifiés dans main à 3ce70e3 depuis ce tag sont documentaires. Allan déclare oralement « tout passe » sur son PC Windows pour cette candidate. Aucun détail par scénario ni essai de mise à niveau de la stable ne peut en être déduit.

- Disponible dans la candidate · application Tauri 2 x64, comptes Codex isolés, projets et historique SQLite 007, sessions, streaming, contexte, reprise manuelle avec aperçu, modes Plan et Build, préférences et interface 0.4 conservée. Voir [architecture](ARCHITECTURE.md) et [protocole](providers.md). Le profil local Codex ne vaut pas prise en charge d’un autre fournisseur.
- Risques connus · compatibilité MXC selon le poste, filtrage des résumés non exhaustif, écriture et suppression possibles sans nouvelle confirmation en Accès complet. Dans providers/session.rs, workspace-write et politique never dans ce mode. Contrôler à nouveau les limites du confinement en E. Ne pas modifier ce comportement en A.
- Dette · animations héritées, traductions natives et de protocole incomplètes, contraste personnalisé, tests de longues conversations et de reprise, mesures sur matériel réel. Les [mesures](design/mesures.md) et captures Chromium simulées ne certifient ni WebView2 sur le PC d’Allan ni les comptes. Aucun nouveau bug précis signalé par Allan sur cette candidate.
- Divergences · les mentions de refonte dans Vision et Spécifications, les anciennes versions dites actuelles et le report à 0.5.1 sont historiques. Le présent plan conserve le design et répartit les reports entre B et E. Le mode expérimental proposé en F est distinct de la 1.0.

## Ordre et conditions de sortie

Une branche par phase. Tester et documenter les résultats et les échecs. Exiger une CI Windows verte au SHA exact avant avance rapide de main. Publier depuis main ou tag seulement. Après A, une candidate complète par phase puis corrections si nécessaire, NSIS et .sig sans manifeste. Aucun vrai compte en CI. Ne jamais modifier les protections pour faire passer un contrôle.

1. **A · 0.5.0 stable**. Versions et documentation uniquement. Comparer à la candidate, contrôler signature Tauri avec la clé déjà installée, URLs, SemVer et Latest. [Essai 0.4 → 0.5](test-0.5.0.md) séparé.
2. **B · 0.6.0-rc.1**. Mesurer avant et après sur environnement décrit. Viser fenêtre visible sous deux secondes. Profiler bundles différés, listes virtualisées, stabilité du flux, mémoire sur plusieurs heures et fin des processus. Vérifier WAL, index, transactions, pagination, sauvegarde avant migration et IPC borné. Tester interruption, veille, perte réseau, corruption, export sans identifiants, restauration vérifiée et diagnostic expurgé. Contrôles de comptes limités au lancement, action ou erreur ciblée. Quotas par durée, cinq heures par défaut et semaine secondaire. Mesurer les usages officiels à tâche identique avec et sans reprise, références et résumé visible. Publier performance.md, token-efficiency.md et revue des cinq thèmes de 960×600 à 1920×1080 aux trois échelles, FR/EN, notes motivées et lacunes sous 8/10.
3. **C · 0.7.0-rc.1**. Vérifier le contrat officiel des skills et les portées par version. Isoler les installations, examiner SKILL.md, scripts et empreinte avant accord pour dossier, archive ou GitHub. Aucune exécution à l’installation. Tester refus et isolation. Documenter et mesurer les skills originaux désactivables.
4. **D · 0.8.0-rc.1**. Import strict et versionné, aperçu, empreinte, environnement minimal, confiance explicite. Réexaminer Gemini et Cursor sur sources officielles. Aucun adaptateur Claude sans accord écrit et isolation. Aucune rotation automatique de comptes.
5. **E · 1.0.0-rc.N**. Audit sécurité, dépendances, licences, secrets et confidentialité. Revoir Accès complet et diagnostic Windows. Vérifier clavier, axe, lecteur d’écran, contraste AA, réduction des effets et langues. Tester installation, migrations depuis 0.4 à 0.7, désinstallation et retour arrière. Préparer rotation et Authenticode. Guides FR/EN et captures réelles fournies par Allan.
6. **F · 1.1.0-rc.N**. [Proposition expérimentale](roomify-mode.md). Concurrence et confinement à prouver avant activation. Aucune fusion automatique.

## Critères de fin de la 1.0

Exiger les preuves de stabilité et de non-régression, installateur et mises à jour signées testés depuis les versions précédentes, audits sécurité et accessibilité clos, FR/EN complets, documentation utilisateur, budgets mesurés et aucune commande factice. Archiver par phase tests, lint, compilation, artefacts et validation humaine séparément. La stable 1.0.0 exige encore le test puis l’ordre explicite d’Allan.
