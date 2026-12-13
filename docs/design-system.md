# Interface graphite

Les valeurs communes de couleur, contraste, corps, espacements, rayons et temps sont dans frontend/src/tokens.css. Graphite utilise #101115, #16181d et #1e2128. Minuit et Givre redéfinissent les surfaces sémantiques. Accent glacier pour le choix et l’action principale. Les états ont aussi du texte ou des signes. Boutons de 32 px, 28 dans la barre d’état. Les variantes dépendent de .btn, .primary et .danger. Clip tronque avec titre complet. Toast annonce un état. Modal utilise dialog.showModal pour la modalité et le focus, avec data-initial pour le refus. Le verre est limité aux surfaces flottantes. Graphite.test.tsx vérifie le gris secondaire sur la composition la plus claire du fond et du reflet du verre, pas le rendu de chaque pixel.

Inter Variable et JetBrains Mono Variable sont chargées depuis les paquets Fontsource locaux, sous SIL OFL 1.1. Voir [Inter](licenses/Inter.txt) et [JetBrains Mono](licenses/JetBrainsMono.txt). Icônes Lucide. Pas de chargement distant de ressources graphiques. Markdown sans HTML, images ou navigation externe. Shiki et la scène Three.js sont fractionnés à la compilation.

La fenêtre démarre à 1280 × 800, minimum 960 × 600. Grille à rail de 244 ou 60 px. L’inspecteur mémorise sa largeur de 256 à 640 px, plafonnée à 42 % de l’espace central. Repli sous 1200 px, réouverture manuelle possible. Les messages, le rail, les sorties et les réglages défilent séparément. Ctrl+K recherche les commandes par sous-séquence. Ctrl+/ affiche les raccourcis. Ctrl+Entrée envoie le message. Les flèches sur la séparation règlent la largeur.

Entrées de 180 ms, pression de 140 ms, parallaxe et inclinaison de 180 à 240 ms, uniquement opacité et transformation. Réduction système prioritaire. Automatique utilise les processeurs logiques annoncés par la WebView, minimale à deux ou moins, élevée à huit ou plus, équilibrée sinon. Ce choix n’est pas une mesure du GPU. Le cristal utilise react-three-fiber, une matière transmissive, une résolution limitée à 1,5 et un repli statique. La scène est démontée hors champ ou sans focus. Après vingt images de chauffe, plus de 2,5 s pour soixante images entraîne le repli. Cible 60 images par seconde non mesurée sous Windows.

Le mélangeur Web Audio est ouvert après interaction. Notes sinusoïdales filtrées, attaque de 9 ms puis décroissance, durée totale de 42 à 321 ms. Volume maître initial 26 %, multiplié par le volume de la catégorie. Intervalle de 200 ms pour une même signature, 75 ms entre sons d’interface. Fenêtre masquée, seules les alertes sont admises. Aucun fichier audio.

## Contrôle visuel

Après npm run build, lancer npx vite preview --host 127.0.0.1. Avec Chromium Playwright installé ou CHROMIUM pointant vers l’exécutable, lancer node scripts/visual.mjs. CAPTURES choisit le dossier de sortie. Données exclusivement simulées dans le navigateur de test, tailles logiques et facteurs de pixels de Chromium. Le script compare les largeurs et les rectangles des enfants des principaux conteneurs. Il ne valide ni le DPI de Windows ni toutes les combinaisons possibles.

## Candidate 2

Échelle 11, 12, 13, 14, 16, 20, 28 px et nombres tabulaires. Pas de 4 et 8 px. Plan de travail opaque, cartes légèrement élevées, saisie et fenêtres flottantes utilisent les niveaux 0 à 3. Reflet, texture CSS, flou et ombre sur les couches flottantes. Les teintes Glacier, Jade, Lavande, Rose, Ambre et Lagune ont une variante claire et sombre. Préférences locales dans roomify.surface.1. La densité compacte réduit les marges, sans réduire la taille des cibles.

Choice remplace les listes natives. Popover dans la couche supérieure, option sélectionnée, Entrée, Échap, flèches, Début et Fin, recherche au-delà de six options. Les formulaires conservent les entrées HTML accessibles avec apparence personnalisée. Rail et dialogues ont des règles séparées. La carte de saisie affiche les puces en grille et grandit avec le texte. Les notifications ont une rangée dédiée. Les blocs de code ont un fond sombre indépendant du thème. Les actions de message sont visibles au survol et au focus clavier. Réessayer reprend le texte en brouillon pour éviter une seconde génération involontaire.

Motion anime la position des fils. Le verre Three.js utilise RoomEnvironment procédural, réfraction 1,45, transmission 0,72 et dispersion 0,12. Respiration, rotation accélérée pendant le flux, pulsation ou secousse de résultat. Les boutons utilisent la palette commune, sans son par fragment. Voir aussi scripts/dialogs.mjs et scripts/surfaces.mjs.
