# V1 · Room en développement

[Captures de test](design/captures/room) sous Chromium Linux. Profil de mouvement réduit, données de test et IPC simulé. Le pied de page reprend le numéro de la base de travail 0.8.1. La Room n'est pas distribuée dans cette stable. Contrôler les largeurs de la barre supérieure, du panneau et des cartes ainsi que les intersections entre nœuds avec `scripts/test-room.mjs` après compilation web et prévisualisation Vite sur localhost:4215.

La première revue du thème Black à 1220 px a montré un nom tronqué pour le chef de projet. La largeur des nœuds à trois membres a été augmentée. Les noms très longs restent abrégés, disponibles par infobulle et dans le panneau. Le choix de la grille dépend de la largeur réelle du panneau. La validation de la note par écran, du lecteur d'écran et du contraste AA reste ouverte.

# Phase B · revue de 0.6.0-rc.1

Linux x64, Chromium 156.0.8078.79, données et appels Tauri simulés, mouvement réduit. Après `npm run build`, lancer `npx vite preview --host 127.0.0.1 --port 4173 --strictPort`. Définir CHROMIUM et un dossier CAPTURES temporaire hors dépôt. Rejouer avec Node les trois scripts suivants.

- `scripts/layout-audit.mjs` sur les sources applicatives e91ea56 avant changement de numéro. 270 contrôles réussis, trois onglets, cinq thèmes, FR et EN, 960 × 600, 1220 × 900 et 1920 × 1080, densités Chromium 1, 1,25 et 1,5. Aucun dépassement horizontal supérieur à 2 px dans les conteneurs surveillés. Ce contrôle géométrique ne détecte pas toute superposition. L’onglet initial affiche l’état vide.
- `scripts/studio.mjs` sur 5d0e018. Douze combinaisons de quatre thèmes et trois largeurs (840, 1220, 2000). Conversation active, autorisations, inspecteur, reprise, comptes, erreurs, paramètres et catalogue. Contraste minimal des paires testées de 6,81 sur Ciel. Pas de certification AA de toutes les surfaces.
- `scripts/menus.mjs` sur 5d0e018. Neuf combinaisons de trois thèmes et trois largeurs. Vérification des listes, jauges et fermeture au clavier. Inspection manuelle des captures Nuit 840 des trois écrans principaux.

| Écran        | Appréciation provisoire | Point à revoir sur poste réel                                                                                           |
| ------------ | ----------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Conversation | 8/10                    | Champ et commandes séparés, titres longs abrégés. Vérifier la stabilité aux changements de hauteur pendant le flux.     |
| Comptes      | 8/10                    | Actions sur une seconde ligne en vue étroite. Vérifier le détail des quotas et des noms tronqués avec lecteurs d’écran. |
| Paramètres   | 8/10                    | Sections alignées, certains liens passent sur deux lignes. Vérifier les dialogues natifs de sauvegarde et le zoom.      |

Notes de lisibilité éditoriales et limitées à l’échantillon. WebView2, mise à l’échelle réelle Windows, thèmes personnalisés arbitraires, GPU, sons et lecteur d’écran restent à valider. Les captures de test ne constituent pas des captures utilisateur.

# Revue visuelle · 0.4.0-rc.3

**Chromium Linux, commandes et données simulées.** Les captures ne prouvent ni le rendu Windows dans WebView2, ni une authentification, ni un taux de rafraîchissement matériel. La référence Cirrus a été décrite par écrit. Aucune ressource de cette application n’est utilisée. [Revue précédente](design-review-rc2.md).

## Galerie

La même page de réglages sert de repère entre les deux versions. Les captures avant proviennent de la campagne rc.2, les captures de l’interface animée rc.3 sont en 1 280 × 720 et les dialogues de la matrice en 1 280 × 800. Les différences de contenu viennent du jeu d’essai.

| Zone         | Clair                                                          | Sombre                                                        |
| ------------ | -------------------------------------------------------------- | ------------------------------------------------------------- |
| Avant, rc.2  | ![Givre](screenshots/rc3/Givre.jpg)                            | ![Graphite](screenshots/rc3/Graphite.jpg)                     |
| Après, rc.3  | ![Après, rc.3 en Ciel](screenshots/rc3/light-reglages.jpg)     | ![Après, rc.3 en Nuit](screenshots/rc3/dark-reglages.jpg)     |
| Accueil      | ![Accueil en Ciel](screenshots/rc3/light-accueil.jpg)          | ![Accueil en Nuit](screenshots/rc3/dark-accueil.jpg)          |
| Conversation | ![Conversation en Ciel](screenshots/rc3/light-discussion.jpg)  | ![Conversation en Nuit](screenshots/rc3/dark-discussion.jpg)  |
| Comptes      | ![Comptes en Ciel](screenshots/rc3/light-profils.jpg)          | ![Comptes en Nuit](screenshots/rc3/dark-profils.jpg)          |
| Sélecteur    | ![Sélecteur en Ciel](screenshots/rc3/light-choix-compte.jpg)   | ![Sélecteur en Nuit](screenshots/rc3/dark-choix-compte.jpg)   |
| Approbation  | ![Approbation en Ciel](screenshots/rc3/light-autorisation.jpg) | ![Approbation en Nuit](screenshots/rc3/dark-autorisation.jpg) |
| Inspecteur   | ![Inspecteur en Ciel](screenshots/rc3/light-diff.jpg)          | ![Inspecteur en Nuit](screenshots/rc3/dark-diff.jpg)          |
| Aperçu       | ![Aperçu en Ciel](screenshots/rc3/light-apercu.jpg)            | ![Aperçu en Nuit](screenshots/rc3/dark-apercu.jpg)            |
| À propos     | ![À propos en Ciel](screenshots/rc3/light-credits.jpg)         | ![À propos en Nuit](screenshots/rc3/dark-credits.jpg)         |

## Appréciation personnelle

Chaque groupe donne, dans l’ordre, les notes sur 10 de hiérarchie, alignement, espacement, cohérence et finition. Il s’agit d’un jugement de conception sur échantillons, indépendant des mesures automatisées.

| Écran ou famille                    | Ciel      | Nuit      | Point à surveiller                                |
| ----------------------------------- | --------- | --------- | ------------------------------------------------- |
| Accueil et guide                    | 9/9/9/9/8 | 9/9/9/9/8 | Découverte du rail compact                        |
| Projets et conversations            | 9/8/8/9/8 | 9/8/8/9/8 | Titres de fils très longs                         |
| Lecture, code et saisie             | 9/9/8/9/8 | 9/9/8/9/8 | Faible hauteur disponible avec les pièces jointes |
| Fichiers, commandes et informations | 8/9/8/9/8 | 8/9/8/9/8 | Navigation horizontale dans les longs diffs       |
| Pièces jointes et aperçus           | 9/8/8/9/8 | 9/8/8/9/8 | Aperçus indisponibles pour certaines images       |
| Questions, approbations et Build    | 9/9/8/9/9 | 9/9/8/9/8 | Longues commandes à vérifier dans WebView2        |
| Palette, menus et sélecteurs        | 9/9/8/9/8 | 9/9/8/9/8 | Focus et touches de navigation Windows            |
| Comptes et détails du profil        | 9/8/8/9/8 | 9/8/8/9/8 | Dates et pluriels sur profil réel                 |
| Catalogue, outil et connexion       | 9/8/8/9/8 | 9/8/8/9/8 | Chemins d’installation inhabituels                |
| Préférences et sécurité             | 9/9/9/9/8 | 9/9/9/9/8 | Défilement entre les sections                     |
| Mises à jour et notifications       | 8/9/8/9/8 | 8/9/8/9/8 | Progression réelle sur réseau lent                |
| À propos et crédits                 | 9/9/9/9/8 | 9/9/9/9/8 | Défilement des 17 mentions                        |

## Vérifications reproductibles

Après npm ci et npm run build, servir dist avec Vite preview sur 127.0.0.1, port 4173. Lancer les scripts ci-dessous avec Node et CHROMIUM défini sur le binaire local, CAPTURES vers un répertoire temporaire.

- scripts/dialogs.mjs contrôle les titres, libellés, bords, boutons et erreurs JS. 42 passages par configuration, 40 images distinctes car le même menu est rouvert. Au total 1 260 contrôles de vues et 1 200 JPEG.
- scripts/visual.mjs examine les débordements et les intersections des zones principales avec listes vides, 200 éléments, noms, messages et lignes de code très longs. 180 PNG. Les deux séries utilisent Ciel et Nuit en mouvement réduit, 960 × 600, 1 024 × 640, 1 280 × 800, 1 600 × 900 et 1 920 × 1 080, aux facteurs de pixels 1, 1,25 et 1,5. Un facteur de pixels simulé ne reproduit pas tout le changement de DPI de Windows.
- scripts/surfaces.mjs contrôle les couples texte et fond des tokens avec six accents et le choix système. Minimum 5,99 en Ciel et 6,78 en Nuit, seuil AA 4,5. Il ne couvre pas tous les pixels d’une superposition translucide. Ciel animé présent sur 130 images à 1 280 × 800 et facteur 1,5. Après échauffement, 54 images/s en moyenne et 17 ms au 95e centile. Le budget de contrôle est inférieur à 50 ms au 95e centile. L’objectif de 60 images/s n’est donc pas assuré. Vérifier la réactivité sur GPU Windows.
- scripts/components.mjs monte les 17 composants séparément en mémoire avec Vite. Les 68 captures de 420 × 240 vérifient visibilité et dimensions dans les deux thèmes, animations actives puis réduites. Les six chargements continus démarrent effectivement, aucune animation en réduction. Controls.test.tsx vérifie séparément les comportements. Les données de démonstration sont confinées aux tests.

## Cadence des composants

Chaque cellule donne les images par seconde et la durée au 95e centile en millisecondes, sur 24 intervalles requestAnimationFrame par composant actif. Cette sonde courte mesure la cadence observable, sans isoler le coût CPU ou GPU du composant. Les contrôles à interaction sont mesurés au repos, sans maintenir un survol.

| Composant  | Ciel, i/s et ms | Nuit, i/s et ms | Animations CSS au repos en Ciel |
| ---------- | --------------- | --------------- | ------------------------------- |
| AI         | 60 / 17         | 60 / 17         | 8                               |
| Bell       | 60 / 17         | 60 / 17         | 0                               |
| CardMenu   | 60 / 17         | 60 / 17         | 0                               |
| Cubes      | 60 / 17         | 60 / 17         | 4                               |
| Generating | 60 / 17         | 60 / 17         | 10                              |
| Glass      | 60 / 17         | 51 / 33         | 0                               |
| Glow       | 60 / 17         | 60 / 17         | 0                               |
| Liquid     | 60 / 17         | 60 / 17         | 5                               |
| MessageBox | 60 / 17         | 60 / 17         | 0                               |
| Peg        | 60 / 17         | 60 / 17         | 3                               |
| Pyramid    | 60 / 17         | 58 / 17         | 1                               |
| Round      | 60 / 17         | 60 / 17         | 0                               |
| Square     | 60 / 17         | 60 / 17         | 0                               |
| Star       | 60 / 17         | 60 / 17         | 0                               |
| Tabs       | 60 / 17         | 58 / 17         | 1                               |
| Toggle     | 60 / 17         | 60 / 17         | 0                               |
| Vertical   | 60 / 17         | 60 / 17         | 0                               |

Les premiers essais ont révélé des largeurs de boutons excessives, un débordement des notifications et six indicateurs figés par des règles CSS imbriquées. Les icônes ont été séparées des boutons avec texte, les alertes bornées à leur surface et les animations nommées à la racine des feuilles isolées. Les contrôles vérifient désormais la présence des animations. Le travail de validation restant est décrit dans le [protocole Windows](test-0.4.0-rc.3.md).
