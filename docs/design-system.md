# Ciel et Nuit · 0.4.0-rc.3

Le [brief](design-brief.md) fixe le parcours et le vocabulaire. La [revue](design-review.md) présente les relevés. Les [attributions](third-party-ui.md) accompagnent les composants dans le code et dans À propos.

## Espaces de travail

Une barre centrale donne accès à Conversation, Comptes et Paramètres. Le projet reste dans le fil d’Ariane. Le rail passe aux icônes sous 1 100 px. Le panneau des résultats se replie sous 1 200 px et sa largeur préférée se règle de 256 à 640 px, au clavier ou à la souris. L’historique, les résultats et les préférences ont leurs propres défilements. La saisie reste ancrée sous les messages. Les actions secondaires passent par des menus ou des boutons avec intitulé accessible.

## Palette et dimensions

Les variables de `frontend/src/tokens.css` distinguent encre, texte secondaire, fond, survol, rail, bord, alerte et accent. Fond principal blanc en Ciel, #141e30 en Nuit. Windows suit le système. Les anciennes préférences Givre, Graphite ou Minuit sont converties respectivement en Ciel, Nuit ou Nuit. Glacier, Jade, Lavande, Rose, Ambre et Lagune ont chacun deux valeurs de contraste. Le texte des documents reste sur fond opaque. Les couches flottantes emploient du verre et une ombre, le ciel reste en retrait.

Inter variable, JetBrains Mono pour le code et chiffres tabulaires. Corps de 14 px, annotations à 11–13 px, titres à 16, 20 ou 28 px. Grille de 4 et 8 px, panneaux de rayon 20 à 24 px, contrôles de 36 px ou 32 px en Compacte. Les libellés tronqués conservent leur intitulé, les blocs de code ont leur propre défilement et une option de retour à la ligne.

## Comportements

- Les textes de l’interface utilisent i18next et le glossaire français. Les identifiants de modèles et de niveaux sont ceux du catalogue. Les erreurs natives sont également traduites en français côté Rust.
- Plan ouvre la conversation. Le premier passage en Build se confirme par projet. La politique de sécurité est indépendante du mode. Le refus reste prioritaire.
- La jauge résume la fenêtre officielle la plus basse avec texte, icône et anneau. Seuils de vigilance à 30 % et 10 %. Le détail précise les fenêtres, les échéances disponibles et l’heure du relevé. Les pointillés indiquent une donnée absente.
- Les composants React préfixés rmx adaptent les extraits fournis. Le glisseur suit la taille réelle des onglets. Les options longues permettent recherche et navigation clavier. Les dialogues utilisent la modalité native avec présentation personnalisée. Les champs gardent le focus clavier.
- Les transitions courtes font varier surtout opacité et transformation. Le ciel SVG avec bruit fractal dérive sur 110 secondes, sans moteur 3D permanent. Le profil minimal et le mouvement réduit arrêtent les animations. Une fenêtre inactive conserve le dégradé. Les indicateurs continus dépendent du travail en cours et de leur visibilité.
- Un seul R animé indique l’attente puis le flux. Les cubes correspondent à l’historique, la toupie à la connexion, la pyramide à la préparation et la barre liquide aux téléchargements mesurés. Pour npm, deux paquets terminés donnent 0, 50 ou 100 % pendant la mise en cache. Ce pourcentage ne représente ni les octets ni l’installation. Le téléchargement de Roomify utilise le total d’octets lorsqu’il est connu.
- Web Audio synthétise les sons après un geste. Le volume général multiplie le niveau de chaque catégorie. Un même signal est espacé de 200 ms, les sons d’interface d’au moins 75 ms. Le flux ne joue aucun son par fragment.
