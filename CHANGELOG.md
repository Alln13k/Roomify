## v1/mac-performance · fluidité des discussions

Base Cursor 9b27022. En automatique sur Mac, profil minimal jusqu’à quatre processeurs logiques, équilibré au-delà. Réduction des effets lourds, conservation des préférences explicites. Historique mémorisé et affichage groupé du flux. 103 tests web réussis. Mesures Chromium de développement dans docs/performance.md. Vérifier la CI et le ressenti sur MacBook Intel et Apple Silicon avant livraison. Pas de publication.

## v1/cursor · essai Windows

Cursor Agent de cursor.com/install?win32=true, version 2026.12.15-99da7c2. Installation contrôlée, connexion terminal et Plan sur documents sélectionnés. Un profil. Aucun compte réel validé. Clippy Windows croisé réussi. Vérifier la CI et le parcours avec un vrai compte avant publication. Build, autres systèmes et multi-comptes Cursor reportés.

# 1.0 · en développement, hors distribution

Les changements suivants sont sur branches de travail. [Périmètre et tests](docs/V1_STATUS.md).

- 0 terminée. GitHub renvoie 26 publications dont 18 pré-releases sans latest.json. La stable est 0.8.1. La branche main reste à 1566639.
- A partielle, livraison reportée. Sur [v1/provider-tools](https://github.com/Alln13k/Roomify/tree/v1/provider-tools), le catalogue intègre 15 logos locaux et six installateurs Windows x64. OpenCode Console utilise une clé par profil. Huit fournisseurs proposent un agent de projet expérimental via Codex CLI sur les modèles compatibles Responses et outils. Voir les [capacités et limites](docs/providers.md). La connexion native Cursor, Freebuff et OpenCode, l’agent Gemini ACP et les installations intégrées hors Windows restent reportés.
- B partielle, refonte complète reportée. Roue, grille et liste testées sous Chromium. Reste à reconstruire les autres écrans, vérifier les trois modes, les langues, le clavier et le contraste.
- C expérimentale, livraison reportée. Revue Plan de deux à huit membres, file par compte, journal temporaire, arrêt et réaffectation bornée avant toute réponse. Aucun accès au projet. Worktrees, Build, approbations non bloquantes, reprise et fusion restent à développer.
- D partielle, livraison reportée. Export Markdown sans écrasement. Validation native et fonctions annexes restantes hors candidate.
- E partielle, publication reportée. SQLite corrigé, paquet Windows de validation sans signature, régression native et essais d'Allan à contrôler avant tout tag. Aucun changement de clé.

## Historique antérieur à la V1

## 0.8.1

- Mises à jour signées sur macOS Intel et Apple Silicon, Linux Debian et AppImage. Installation manuelle initiale depuis la 0.8.0 sur ces systèmes.
- Le manifeste sélectionne le bon paquet Linux et la bonne architecture Mac. Le contrôle automatique et le bouton dans Paramètres utilisent le même mécanisme.

## 0.8.0

- Comptes Gemini par clé AI Studio, liste des modèles et usage réel en texte seul.
- Windows, installation contrôlée de deux terminaux, sélection de modèle et correction du préfixe de mode texte.
- Paquets natifs macOS Intel, Apple Silicon et Linux amd64 expérimentaux en complément de Windows x64.

## 0.8.0-rc.2 · pré-release Windows publiée

- Adaptateurs de travail Claude Code et Antigravity CLI avec terminal officiel, consentement et flux sans reprise. Aucune validation de compte réel.
- Clarification du catalogue, états et profils, jauges détaillées et orbe en CSS 3D. Correction de la présentation des métadonnées à largeur réduite.
- Tests Vitest séquentiels et contrôle de trois profils texte de test.

## 0.8.0-rc.1 · pré-release publiée

- Recherche insensible à la casse Unicode des titres et messages.
- Import de déclarations v3 pour un programme externe compatible roomify-text/1. Dialogue texte, profils distincts, contrôle de l’empreinte et autorisation avant lancement.
- Reprise manuelle avec aperçu. Aucun client compatible inclus. Claude Code, Gemini CLI, Cursor et OpenCode reportés.

# Journal des changements

## 0.6.0-rc.1 · candidate Windows

Export et restauration des discussions sans liens de comptes ni chemins de projets. Les fichiers .roomify en clair restent privés. Réaffecter les dossiers et comptes à la restauration.

Historique paginé et virtualisé, journal WAL, copie vérifiée avant migration et politique Proposer si le choix de mise à jour de la CLI est absent.

Chargement différé des comptes et des documents intégrés. Conservation du retour à la ligne pendant le flux et nettoyage de la coloration syntaxique. Mesures du JavaScript dans docs/performance.md.

## 0.5.0 — stable

Promotion de la 0.5.0-rc.1 après le retour global d’Allan sous Windows. Même interface, sélecteurs, réglages de texte et de mouvement, français et anglais sur les écrans principaux. Aucun changement de comportement, de schéma ni de clé de mise à jour. Les animations héritées et traductions restantes suivent le plan v1.

## 0.5.0-rc.1 — validation Windows

- Interface de 0.4 conservée. Navigation dans les listes filtrées, libellés sur une ligne, ajustements du rail et des menus, texte réglable, orbe désactivable.
- Français et anglais pour les écrans principaux, changement au redémarrage. Journal et licences intégrés. Conservation du schéma, des comptes, du protocole et de la politique d’approbation.
- Reporté à 0.5.1 · conversion complète des animations héritées et traduction des retours natifs et libellés de protocole restants.

## 0.4.0 — publication stable le 14 décembre 2026

- Publication stable des fonctionnalités validées par la pré-release 0.4.0-validation.2.
- Build Windows, sessions multi-comptes, diagnostic du bac à sable et activité publique conservés sans changement de canal stable avant cette release.

## 0.4.0-validation.2 — pré-release Windows publiée le 14 décembre 2026

- Activité publique, commandes, sorties bornées, état des fichiers vérifié lorsque possible, diffs Codex et images raster. Migration 007 additive.
- MXC par défaut en écriture et Accès complet limité au projet avec avertissement permanent et double confirmation.
- Conservation du modèle et du mode effectif par message, motif du changement de compte, export technique sur demande. Canal stable inchangé.

## 0.4.0-validation.1 — pré-release des jalons 5 et 6 publiée le 14 décembre 2026

- Migration 006, sessions par compte et auteurs dans la discussion. Reprise avec résumé local éditable, seuil contrôlé côté Rust et option IA sur demande.
- Détection des limites structurées et préparation facultative sans envoi automatique. Profil local à commande strictement validée.
- Proposer sur une nouvelle installation, rappel des conditions, diagnostic de support et [notes testeurs](docs/NOTES_TESTEURS.md).

## 0.4.0-rc.6 — pré-release publiée le 14 décembre 2026

- Diagnostic Build lié au compte et au projet, lecture ciblée de la confiance et du mode Windows, explications de notConfigured, updateRequired et ready.
- Sonde éphémère sans envoi du brouillon. Confirmation native avant toute demande de réglage, contrôle temporaire de MXC et vérification après écriture.
- [Comparaison manuelle CLI et Roomify](docs/test-0.4.0-rc.6.md). Canal stable inchangé.

## 0.4.0-rc.5 — pré-release publiée le 14 décembre 2026

- Jauge par durée, choix du quota et avertissement hebdomadaire. Menus compacts communs, modèle connu et singulier corrigés.
- Diagnostic Windows copiable, retour en Plan sans perte de brouillon, MXC temporaire sur consentement.
- Maintenance Codex npm isolée avec empreinte, auto-test sans tour, retour automatique et journal. Autres installations sur proposition.
- [Essais Windows à effectuer](docs/test-0.4.0-rc.5.md). Stable 0.3.0 inchangée.

## 0.4.0-rc.4 — pré-release publiée

- Sélecteurs élargis et recherche réservée aux longues listes, interrupteurs centrés.
- Thème Black monochrome, animations et effets 3D harmonisés, palette personnalisée locale.
- Indicateur de réflexion sans R central, messages de diagnostic Codex plus précis. La cause exacte observée sous Windows reste à confirmer et Build peut rester indisponible.

## 0.4.0-rc.3 — pré-release publiée le 13 décembre 2026

- Vérification initiale des comptes actifs puis cache horodaté, action explicite ou erreur de connexion ciblée. Quota officiel par fenêtre et actualisation de fin de tour.
- Plan natif par défaut et Build confirmé par projet. Politique distincte dans Sécurité. Aucun élargissement automatique du bac à sable.
- Fichiers et dossiers par référence sans plafond de pièces imposé par Roomify. Traitement annulable en flux, empreinte, aperçus à la demande et copie externe facultative. Les documents sensibles demandent un accord. Les réponses aux références conservées, aux dossiers et aux pièces sensibles restent temporaires.
- Interface Ciel et Nuit, préférences Windows, navigation et recherche, indicateurs, panneaux, sons et 17 adaptations Uiverse MIT. Progression de mise en cache des deux paquets npm.
- Schéma SQLite 5 préservé. Aucun manifeste de mise à jour de la candidate. La stable 0.3.0 reste le canal public.

## 0.4.0-rc.2 — pré-release publiée le 13 décembre 2026

- Titres des dialogues corrigés, catalogue et effort Codex par fil, compte au premier envoi, garde d’écriture dans Sécurité.
- Références projet sans insertion du contenu, pièces temporaires par sélecteur, dépôt ou collage d’image, suppression du seuil configurable.
- Contrôle de version des outils et installation assistée pour npm global standard avec empreinte officielle et auto-test.
- Graphite, Minuit et Givre, six accents, densités, listes clavier, orbe et inspecteur. Aucune migration destructive ni modification du canal stable.

## 0.4.0-rc.1 — pré-release publiée le 13 décembre 2026

- Refonte graphite des écrans, arborescence, inspecteur, palette et raccourcis. Conversations avec heure locale, diff navigable et sortie copiable.
- Préférences de mouvement et de son, cristal chargé à la demande. Aucun changement de canal stable, de schéma SQLite ou de politique Codex.

## 0.3.1-rc.1 — pré-release

- Choix par conversation parmi les modèles renvoyés par Codex. Pourcentage restant par fenêtre officielle à la dernière vérification.
- Retrait des limites réglables de nombre et de taille. Confirmation par seuil de jetons estimés et protections Rust conservées.

## 0.3.0 — stable publiée le 12 décembre 2026

- Jalon 4 validé par Allan sur Windows avec la rc.3. Projets, historique SQLite, contexte et conversations Codex avec streaming, Markdown, approbations et arrêt. Code applicatif identique à la rc.3.

### 0.3.0-rc.3 — pré-release publiée le 12 décembre 2026

- Filtre stable pendant les vérifications, contrôles au lancement, erreurs précises, contexte configurable avec confirmation côté Rust, demandes lisibles, modèle mémorisé et version exacte.

### Pré-releases précédentes

- rc.2 — client Codex app-server, flux, reprise, arrêt, approbations, Markdown et code, diff et sorties. Test utilisateur requis.
- rc.1 — projets et historique SQLite, instructions, références de contexte et palette Ctrl+K. Envoi désactivé.

## 0.2.0 — stable

### Validé sur Windows

- Deux comptes Codex, persistance, renommage, réorganisation, déconnexion, reconnexion et suppression ciblée confirmés par l’utilisateur sur la rc.2.

### rc.2

- Assistant modal commun, groupes par fournisseur et noms distincts.
- Détection standalone et npm, minimum de protocole 0.57.0 et diagnostics copiables sans sortie brute.

### rc.1

- Catalogue de fournisseurs, détection et approbation explicite de Codex CLI 0.177.3.
- Profils isolés, connexion officielle, clé API facultative, déconnexion et nettoyage récupérable.
- Gestionnaire de comptes, recherche, filtres, réorganisation et barre latérale.
- Migration SQLite avec conservation du fichier initial. Diagnostics de mise à jour et contrôle cryptographique des installateurs.

## 0.1.1

- Lancement graphique sans console et gestion des processus enfants sous Windows.
- Espace de conversation, projets et comptes vides, préférences et mises à jour dans Paramètres.
- Détection périodique, notes, consentement, progression et reprise après erreur.

## 0.1.0

- Fenêtre Windows personnalisée, identité graphique monochrome, accueil et préférences visuelles.
- Migrations SQLite transactionnelles et vérification manuelle des mises à jour.
- Contrôles de qualité, configuration NSIS et workflow de publication signé.

## 0.8.0-rc.2

- Publication de la pré-release Windows avec les adaptateurs fournisseurs expérimentaux.
- Aucun `latest.json` n’est publié sur ce canal.

## Après 0.8.0-rc.2 · artefacts de test

- Portage initial de Codex sur macOS Intel et Linux amd64. Vérification du démarrage, des DMG et DEB et des empreintes SHA-256. [Résultats de la CI](docs/PLATFORMS.md).

# 1.0.0 · première release V1

- Logo Roomify intégré dans la barre supérieure.
- Fournisseurs, catalogue, comptes isolés, Cursor Agent et installation guidée des CLI.
- Optimisations de l’affichage des conversations et du rendu Mac.
