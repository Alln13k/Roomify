# Sécurité

Utiliser uniquement les CLI et mécanismes officiels, avec répertoires isolés par compte. Ne jamais extraire, lire, copier ou rejouer les jetons internes, ni utiliser d’API privées. Les clés API fournies à Roomify vont dans le trousseau Windows via keyring, par UUID, sans stockage en base ni journaux. Contrôler les chemins et les suppressions ; garder les erreurs explicites. Le fournisseur reçoit uniquement l’environnement nécessaire. Les capacités et la CSP Tauri restent minimales. Voir [providers.md](providers.md).

Le 12 décembre 2026, la copie temporaire de clé privée de signature accessible dans l’environnement de cette session a été supprimée ; la clé publique est restée inchangée. Un contrôle des 177 blobs Git et de journaux accessibles n’a trouvé aucun motif de clé privée ou de secret recherché. Ce contrôle par motifs n’est pas une preuve exhaustive et ne couvre pas d’autres environnements ni les valeurs illisibles des secrets GitHub. Les secrets GitHub nécessaires aux releases n’ont pas été supprimés.

Avant diffusion large, l’utilisateur doit générer et sauvegarder lui-même une nouvelle paire et son mot de passe, avec un plan de transition pour les clients qui font confiance à la clé publique actuelle. Ne pas changer cette clé sans autorisation et stratégie de migration. Les secrets ne vont jamais dans Git, les comptes rendus ou les captures.
