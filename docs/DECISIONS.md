# Décisions

- Windows x64 d’abord, Tauri 2/Rust et React/TypeScript/Vite ; garder la possibilité d’un portage. La licence demeure MIT, copyright 2026 Alln13k.
- Connexion officielle par compte prioritaire, clé API facultative, capacités par fournisseur, isolation par profil ; pas de manipulation des jetons internes. Sources et compromis dans [providers.md](providers.md).
- Thème courant sombre monochrome ; ne pas polir la conception actuelle avant la refonte convenue du jalon 7. Les thèmes supplémentaires viennent au jalon 8.
- La rc.2 a été validée avec deux comptes réels ; la stable 0.2.0 est publiée et `latest` pointe vers elle.
- L’intégration actuelle accepte Codex CLI stable dès 0.57.0 avec la rc.2, choix de compatibilité à réévaluer avec tests. Le statut local des identifiants ne prouve pas une connexion réseau. Aucun quota inventé.
- Clé publique de mise à jour inchangée pour préserver la chaîne de confiance des versions installées. Toute rotation future doit prévoir une migration ; voir [sécurité](SECURITY.md).
- Commits sous Alln13k <chaumetallan@gmail.com>, identité vérifiée sur GitHub pour `83b4122` ; les instructions explicites récentes de l’utilisateur prévalent.

Le jalon 4 se déroule en deux pré-releases manuelles. Aucun accès global de la WebView au disque. La migration 004 ajoute les tables sans réécrire les comptes.

Conversations Codex à partir de 0.173.0 avec protections contrôlées avant envoi. Lecture seule initiale, approbations humaines du protocole et diff sans restauration automatique. Voir [fournisseurs](providers.md).
