# V1 · salle de travail

Le fond sombre Black #080808, les surfaces fumées, le texte blanc cassé et les gris de tokens.css restent la base. Les couleurs good, warn et bad doublent un libellé et une icône. Les badges de fournisseur restent neutres sans source graphique officielle. Aucune animation de travail en l'absence d'événement.

Inter locale 14 à 18 px et JetBrains Mono pour les données techniques. Espacements 4, 8, 12, 16, 24 et 32 px. Cartes 16 px, panneau 24 px, bord de 1 px, ombre var(--shadow). Verre limité aux panneaux, flou 16 px maximum. Transition 240 ms cubic-bezier(.2,.8,.2,1) sur transform et opacity uniquement, désactivée en mode minimal ou réduit. Lucide, focus 2 px. Noms longs ellipsés avec texte accessible complet au clavier. Commandes essentielles visibles sans survol.

La roue emploie la grille si les nœuds ne tiennent pas ou si une équipe dépasse huit membres. Vue liste équivalente. Navigation fléchée, début et fin, activation par Entrée. Les impulsions suivent les livraisons réelles. Une demande de validation n'est jamais présentée comme une activité.

Les écrans historiques ci-dessous n'ont pas encore été reconstruits ni notés selon ces critères.

# Continuité visuelle de la stable 0.4.0

Allan a demandé pendant le développement de garder l’interface de la release 0.4. Le prototype de refonte a été écarté avant publication. Aucun visuel externe fourni. Conserver la navigation centrée, le ciel, les panneaux arrondis, l’orbe de réflexion et les thèmes, y compris Windows et Personnalisé. La priorité est de pouvoir lire les libellés, vérifier les modes et agir au clavier.

Les valeurs de référence restent celles de tokens.css. Nuit bleu #141e30, Ciel blanc et Black #080808, Inter locale en 14, 16 ou 18 px et JetBrains Mono pour le code. Gouttières de 8 ou 16 px, marges de 16 ou 24 px, coins de 24 px, ombre douce, verre flouté de 20 px. Focus de 2 px. Lucide avec libellés accessibles. Les options tiennent sur une ligne avec ellipse et le nom complet au survol.

Button, Clip, Toast et Modal sont dans ui.tsx. Choice gère la navigation, la recherche après vingt options et le repositionnement. Tabs, Vertical et Toggle pilotent navigation et réglages. Manager groupe les comptes. Inspector regroupe les panneaux, Conversation les messages, le code, la séparation de sessions et le bandeau permanent. Activity regroupe commandes et images, Diff les ajouts et suppressions. Les dialogues gardent leur fermeture et les confirmations existantes.

Les réglages d’accessibilité conservent leurs identifiants historiques. La langue choisie est appliquée au lancement suivant, afin de laisser intacts les brouillons, les boîtes de dialogue ouvertes et les réponses en cours. Les libellés de protocole et les comparaisons de sécurité ne dépendent pas de la langue. Les textes venant de Rust, du fournisseur, des licences et du journal restent dans leur langue d’origine. Le contrôle automatisé compare les clés et paramètres de traduction.

Les menus denses affichent sur une ligne le nom, les détails et le statut, avec infobulles pour les textes tronqués. Les transitions interactives privilégient translation et opacité sur 220 ms, courbe ease-out. L’orbe existant est importé à la demande. Les animations héritées de la 0.4 restent soumises aux préférences système et à la visibilité.

## Candidate rc.2 en cours

Tokens surface-border, surface-radius, surface-inset et subtle-accent dans tokens.css. Les cartes .tile du catalogue utilisent des pictogrammes Lucide et un état textuel distinct des actions. Les noms et les raisons longues reviennent à la ligne. Choice conserve une ligne avec infobulles et navigation clavier. Quota distingue 300 et 10 080 minutes et détaille les échéances locales. Le séparateur .dateRule suit le changement de session. Les actions et les avertissements de mode restent ceux de Conversation. Le composeur, le panneau et les groupes de préférences réutilisent les surfaces. GlassOrb se charge à la demande avec anneaux en perspective CSS, repli statique avec mouvement réduit, pause via data-idle. Aucun nouveau composant tiers.
