# Revue visuelle · 0.4.0-rc.2

Chromium, données et commandes simulées uniquement. Ces captures ne prouvent ni le rendu Windows, ni les réponses d’un vrai compte. Base de comparaison construite depuis le tag rc.1. scripts/dialogs.mjs parcourt 960×600, 1024×640, 1280×800, 1600×900 et 1920×1080 en pixels logiques, chacun à 1, 1,25 et 1,5 de facteur de pixels. 30 états avant et 39 après, soit 450 + 585 JPEG. Les menus partagés sont capturés une fois par format. Contrôles de dimensions, largeur nulle des titres, hauteur, bords des libellés, erreurs JavaScript. scripts/visual.mjs couvre 200 éléments, textes longs, code très large et rectangles frères principaux. Les dialogues natifs système et toutes les permutations de données ne sont pas couverts.

## Audit de départ et corrections

Gravité haute si une action ou une information essentielle est inaccessible, moyenne pour la lisibilité ou la navigation, basse pour la finition.

| N°  | Zone rc.1          | Gravité | Observation et intervention                                                                                                  |
| --- | ------------------ | ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1   | Modification       | Haute   | Titre 0 × 384, croix large de 496. Exclure les descendants de dialog des règles du rail et réserver une colonne automatique. |
| 2   | Retrait            | Haute   | Le titre occupe 360 px en hauteur. Même grille de titre.                                                                     |
| 3   | Nouveau fil        | Haute   | 480 px pour le titre seul. Bouton de fermeture compact.                                                                      |
| 4   | Choix du projet    | Haute   | Liste repoussée sous le pli par le titre vertical. Largeur libérée.                                                          |
| 5   | Aide               | Moyenne | Raccourcis précédés de 240 px de titre. En-tête commun.                                                                      |
| 6   | Palette            | Haute   | Recherche au milieu du dialogue au lieu du haut. Titre horizontal.                                                           |
| 7   | Renommer           | Moyenne | Titre haut de 192 px. Limitation à la grille commune.                                                                        |
| 8   | Suppression de fil | Haute   | 552 px de titre au minimum de fenêtre. Le formulaire retrouve sa place.                                                      |
| 9   | Formulaires        | Moyenne | Enregistrer étiré par le rail. Alignement à droite avec largeur minimale.                                                    |
| 10  | Projet             | Haute   | Garde globale présentée comme locale. Déplacement dans Sécurité.                                                             |
| 11  | Vide               | Moyenne | Aucune séquence de démarrage. Étapes masquables.                                                                             |
| 12  | Vide               | Basse   | Silhouette polygonale du repli sans reflet courbe. Orbe CSS sphérique.                                                       |
| 13  | Rail               | Moyenne | Absence de nombre de fils. Compteur non sécable.                                                                             |
| 14  | Arbre              | Moyenne | Fils épinglés identifiables seulement par pictogramme. Sections distinctes.                                                  |
| 15  | Arbre              | Moyenne | Épinglage obligeant à ouvrir le fil. Action au survol et focus.                                                              |
| 16  | Compte actif       | Moyenne | Quota éloigné du compte. Valeur officielle en pied de rail.                                                                  |
| 17  | Titre              | Basse   | Barre centrale vide malgré le projet ouvert. Fil d’Ariane et compte.                                                         |
| 18  | Conversation       | Moyenne | Le modèle natif se confond avec le fond. Puce et liste flottante.                                                            |
| 19  | Saisie             | Haute   | Compte accessible uniquement par modification du projet. Sélection directe.                                                  |
| 20  | Mode               | Haute   | Lecture seule en texte statique. Sélecteur et confirmation locale.                                                           |
| 21  | Contexte           | Moyenne | La taille ne distingue pas références et contenu. Résumé explicite.                                                          |
| 22  | Saisie             | Moyenne | Hauteur fixe et raccourci caché. Croissance bornée et indication.                                                            |
| 23  | Messages           | Moyenne | Le bloc utilisateur court prend presque toute la largeur. Bloc ajusté teinté.                                                |
| 24  | Historique         | Moyenne | Dates répétées sans regroupement. Séparateurs locaux.                                                                        |
| 25  | Auteur             | Moyenne | Réponse attribuée seulement à Codex. Nom du compte et pictogramme.                                                           |
| 26  | Code               | Moyenne | Longues lignes uniquement horizontales. Retour optionnel.                                                                    |
| 27  | Diff               | Basse   | Lignes distinguées uniquement par couleur et préfixe. Fond et bord d’état.                                                   |
| 28  | Inspecteur         | Moyenne | Liste native des fichiers. Choix clavier avec recherche.                                                                     |
| 29  | Comptes            | Moyenne | Filtres au style système. Composant commun avec sélection.                                                                   |
| 30  | Connexion          | Moyenne | Méthode sous forme de liste brute. Même contrôle que les filtres.                                                            |
| 31  | Catalogue          | Basse   | Carte unique sur une demi-grille. Pleine largeur si seule.                                                                   |
| 32  | Paramètres         | Moyenne | Défilement sans index. Navigation latérale et recherche communes.                                                            |
| 33  | Apparence          | Moyenne | Pas de prévisualisation. Trois miniatures et six accents.                                                                    |
| 34  | Préférences        | Basse   | Cases et curseurs système non harmonisés. Pistes et interrupteurs personnalisés.                                             |
| 35  | Notifications      | Moyenne | Résultat noyé en fin de section. Pile sur rangée réservée.                                                                   |
| 36  | Lecture            | Moyenne | Pas de reprise d’une question dans le brouillon. Action clavier et souris.                                                   |

## Itérations et mesures

Les essais à 960 px avec 200 éléments ont révélé un débordement des actions de message de 9 px et un compteur sur trois lignes. Groupe non compressible et retour du titre à la ligne. Le toast fixe recouvrait les préférences, la grille réserve désormais une ligne. Les 15 configurations ont ensuite réussi le parcours de charge.

scripts/surfaces.mjs contrôle les paires de couleurs sémantiques de texte et de surface avec la luminance WCAG, minimum 5,64:1 sur 432 combinaisons. Ce contrôle ne certifie pas tous les pixels de verre, gradients ou couleurs de syntaxe. Un passage Chromium à 1280×800, DPR 1,5 a donné 29 images/s pour requestAnimationFrame, 95e centile 52 ms, canevas présent sur 84 des 130 observations. Cible 60 non démontrée. La mesure inclut le repli, ne mesure pas directement le GPU et n’est pas un benchmark natif. Contrôler fluidité et bruit du ventilateur sur la machine cible.

## Grille après corrections

Appréciation interne sur dix, dans l’ordre hiérarchie, alignement, espacement, cohérence et finition. Une ligne regroupe les variantes utilisant le même composant. La note de finition de la scène reste limitée par les performances observées.

| Écran ou variantes           | Hiérarchie | Alignement | Espacement | Cohérence | Finition |
| ---------------------------- | ---------: | ---------: | ---------: | --------: | -------: |
| Vide et projet               |          9 |          9 |          8 |         9 |        7 |
| Conversation et pièces       |          8 |          9 |          8 |         9 |        8 |
| Inspecteur, diff et sortie   |          8 |          8 |          8 |         9 |        8 |
| Comptes et profils           |          8 |          9 |          8 |         9 |        8 |
| Catalogue et assistant       |          8 |          8 |          8 |         9 |        8 |
| Préférences et thèmes        |          9 |          9 |          8 |         9 |        8 |
| Mises à jour et toasts       |          8 |          8 |          8 |         9 |        8 |
| Palette et menus             |          8 |          9 |          8 |         9 |        8 |
| Formulaires et confirmations |          9 |          9 |          8 |         9 |        8 |
| Autorisations                |          9 |          8 |          8 |         9 |        8 |

## Galerie Chromium · 960 × 600

| État       | rc.1                                           | rc.2                                           |
| ---------- | ---------------------------------------------- | ---------------------------------------------- |
| modifier   | ![Avant](screenshots/rc2/modifier-avant.jpg)   | ![Après](screenshots/rc2/modifier-apres.jpg)   |
| palette    | ![Avant](screenshots/rc2/palette-avant.jpg)    | ![Après](screenshots/rc2/palette-apres.jpg)    |
| vide       | ![Avant](screenshots/rc2/vide-avant.jpg)       | ![Après](screenshots/rc2/vide-apres.jpg)       |
| fil        | ![Avant](screenshots/rc2/fil-avant.jpg)        | ![Après](screenshots/rc2/fil-apres.jpg)        |
| comptes    | ![Avant](screenshots/rc2/comptes-avant.jpg)    | ![Après](screenshots/rc2/comptes-apres.jpg)    |
| parametres | ![Avant](screenshots/rc2/parametres-avant.jpg) | ![Après](screenshots/rc2/parametres-apres.jpg) |
