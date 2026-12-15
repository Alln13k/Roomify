# Transition de confiance avant diffusion

Aucune clé créée ni modifiée en phase A. Procédure réservée à Allan. Lire la [documentation Tauri](https://v2.tauri.app/plugin/updater/). Une version installée vérifie la signature avec sa propre clé intégrée.

1. Suspendre les publications. Vérifier la disponibilité et l’intégrité de l’ancienne clé. En cas de compromission suspectée, interrompre la transition automatique et organiser une redistribution vérifiée hors canal.
2. Sur un PC de confiance uniquement, Allan génère une paire avec la CLI Tauri dans un chemin neuf hors dépôt, selon la commande de [génération](rotation-cle.md). Sauvegarder la clé privée chiffrée hors ligne et son mot de passe séparément. Ne jamais les partager. Seule la clé publique peut être envoyée à un collaborateur.
3. Préparer une version de transition embarquant la nouvelle clé publique. Garder les secrets de signature actuels. Faire auditer au préalable le workflow dédié. Actuellement scripts/release.mjs vérifie avec la clé embarquée, ce qui rejetterait cette transition. Il faudra vérifier la signature avec la clé publique de la version précédente et vérifier séparément que la nouvelle clé est bien embarquée. Aucun contrôle ne doit être sauté.
4. Signer cette version avec **l’ancienne clé**. Tester sur une installation isolée de la version précédente, avec sauvegarde, puis maintenir l’accès à cette version intermédiaire pour les clients retardataires. Ne pas compter sur Latest pour imposer le passage intermédiaire.
5. Après migration contrôlée seulement, Allan remplace les secrets Actions de signature via les paramètres GitHub sécurisés. Signer la version suivante avec **la nouvelle clé**. Tester les deux sauts, le refus d’une signature étrangère et la restauration. Les postes restés sur l’ancienne clé doivent installer la transition vérifiée avant de poursuivre.

## Authenticode

Prévoir un certificat de signature de code et un dispositif de signature sécurisé sur Windows. Signer les binaires puis le NSIS avec horodatage avant de produire la signature Tauri du fichier final. Contrôler l’éditeur et la chaîne avec `Get-AuthenticodeSignature` et `signtool verify /pa /v`. Sans certificat, aucune signature Authenticode ne peut être assurée. Vérifier également les conditions de chaque fournisseur avant diffusion.
