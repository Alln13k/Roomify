# Décisions

- Windows x64 d’abord, Tauri 2/Rust et React/TypeScript/Vite ; garder la possibilité d’un portage. La licence demeure MIT, copyright 2026 Alln13k.
- Connexion officielle par compte prioritaire, clé API facultative, capacités par fournisseur, isolation par profil ; pas de manipulation des jetons internes. Sources et compromis dans [providers.md](providers.md).
- Thème courant sombre monochrome ; ne pas polir la conception actuelle avant la refonte convenue du jalon 5. Les thèmes supplémentaires viennent au jalon 8.
- La rc.2 a été validée avec deux comptes réels ; la stable 0.2.0 est publiée et `latest` pointe vers elle.
- L’intégration actuelle accepte Codex CLI stable dès 0.57.0 avec la rc.2, choix de compatibilité à réévaluer avec tests. Le statut local des identifiants ne prouve pas une connexion réseau. Aucun quota inventé.
- Clé publique de mise à jour inchangée pour préserver la chaîne de confiance des versions installées. Toute rotation future doit prévoir une migration ; voir [sécurité](SECURITY.md).
- Commits sous Alln13k <chaumetallan@gmail.com>, identité vérifiée sur GitHub pour `83b4122` ; les instructions explicites récentes de l’utilisateur prévalent.

Le jalon 4 se déroule en deux pré-releases manuelles. Aucun accès global de la WebView au disque. La migration 004 ajoute les tables sans réécrire les comptes.

Conversations Codex à partir de 0.173.0 avec protections contrôlées avant envoi. Lecture seule initiale, approbations humaines du protocole et diff sans restauration automatique. Voir [fournisseurs](providers.md).

## Refonte 0.4.0

- L’ordre de la mission de nuit remplace celui de la feuille initiale. La stable 0.3.0 et la candidate 0.3.1-rc.1 n’ont pas fait l’objet d’une validation utilisateur complète.
- Le sélecteur propose le compte par défaut dans la fiche projet. Enregistrer reste obligatoire et les fils déjà liés restent isolés. La reprise entre comptes appartient au jalon 6.
- Le mode d’écriture est global comme dans 0.3.1. La fiche du projet le précise pour éviter de suggérer une portée plus limitée.
- Pas de migration supplémentaire. Afficher la date déjà stockée par SQLite. Préférences visuelles et audio locales sans contenu de conversation. Repli visuel en cas de réduction de mouvement ou de GPU lent.
- Transitions par transformation et opacité. Le flou du verre reste statique pour éviter un recalcul animé du filtre. Voir [système visuel](design-system.md).

## Jalon 6 · décisions sur branche

Reprise manuelle exclusivement, avec un nouveau message et un nouveau fil fournisseur. La synthèse extractive locale évite de transmettre le contenu pour produire un résumé avant consentement. Aucun transfert d’identifiant de fil ni de jeton. L’accord porte sur les textes transmis, le destinataire, le dossier et le mode. Aucune relance d’une commande interrompue. Le bandeau à zéro est informatif. L’automatisation pour contourner un plafond n’est pas proposée. Ne pas lancer Claude sous Windows sans confinement ni accepter de conditions commerciales au nom du propriétaire. Voir [étude](providers.md).
