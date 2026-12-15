# Contrôles de sécurité V1

## Périmètre

Branche v1/hardening, après 405717c, avant publication. Contrôle du verrou npm et du verrou Cargo, revue ciblée du transport et du moteur de revue. Pas de compte personnel ni d'authentification machine. Ces contrôles ne constituent pas une certification.

| Vérification                                                      | Résultat observé                                                                                                                                                                     |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| npm audit, dépendances de développement comprises                 | 0 alerte                                                                                                                                                                             |
| cargo-audit 0.23.0, base RustSec e6a4960f4                        | [RUSTSEC-2026-0459](https://rustsec.org/advisories/RUSTSEC-2026-0459.html) dans libsqlite3-sys 0.35.0                                                                                |
| Nouveau verrou                                                    | rusqlite 0.41.1 et libsqlite3-sys 0.39.1, 0 vulnérabilité connue et 7 avertissements de maintenance sur chrono, zbus_names, zvariant et zvariant_derive, versions multiples incluses |
| Gitleaks 8.30.1, historique local toutes références avant 405717c | 181 commits, 0 alerte. Recherche complémentaire par motifs sur les fichiers suivis                                                                                                   |
| Harnais local Linux                                               | 17 tests réussis, dont réouverture, copie de la base, sauvegarde WAL, sélection isolée du fil exporté, refus de texte sensible, transport et arrêt des tâches                        |
| Compilation croisée                                               | Clippy Windows x64 GNU toutes cibles sans avertissement. Ne remplace pas un lancement Windows MSVC                                                                                   |

La mise à niveau conserve les conversions entières avec contrôle de dépassement et le schéma SQLite 007. Les exécutables d'audit Linux ont été contrôlés par SHA-256 contre les métadonnées des versions de leurs distributeurs. Reproduire avec `npm audit`, `cargo audit --file src-tauri/Cargo.lock`, `gitleaks git --redact=100 --log-opts=--all`. Examiner les avertissements transitifs avant publication, sans les ignorer dans la CI.

## Risques ouverts

- Une clé de signature a historiquement été présente dans un environnement temporaire. Ne pas confondre absence de détection dans Git et preuve de confidentialité de la clé. [Procédure réservée à Allan](key-rotation.md). Aucune intervention sur les clés dans cette phase.
- Le filtrage de texte est heuristique. Les sorties et consignes d'une revue sont partagées entre les profils sélectionnés. Aucun journal de la Room dans SQLite. Rejeter les réponses sensibles et les requêtes d'approbation. Pas de Build collectif, d'Accès complet ou de fusion.
- Un serveur local n'est pas nécessairement digne de confiance. Le client sans clé accepte exclusivement les deux adresses de boucle locale compilées, sans proxy ni redirection. Vérifier le propriétaire du service et l'absence de relais externe avant envoi.
- Le trousseau natif, les profils authentifiés, les arrêts complets sur les quatre systèmes, la migration depuis les distributions réelles, l'accessibilité et le redémarrage après mise à jour restent à valider. Aucune publication autorisée par cet audit.
