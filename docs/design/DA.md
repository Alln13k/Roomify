# Continuité visuelle de la stable 0.4.0

Allan a demandé pendant le développement de garder l’interface de la release 0.4. Le prototype de refonte a été écarté avant publication. Aucun visuel externe fourni. Conserver la navigation centrée, le ciel, les panneaux arrondis, l’orbe de réflexion et les thèmes, y compris Windows et Personnalisé. La priorité est de pouvoir lire les libellés, vérifier les modes et agir au clavier.

Les valeurs de référence restent celles de tokens.css. Nuit bleu #141e30, Ciel blanc et Black #080808, Inter locale en 14, 16 ou 18 px et JetBrains Mono pour le code. Gouttières de 8 ou 16 px, marges de 16 ou 24 px, coins de 24 px, ombre douce, verre flouté de 20 px. Focus de 2 px. Lucide avec libellés accessibles. Les options tiennent sur une ligne avec ellipse et le nom complet au survol.

Button, Clip, Toast et Modal sont dans ui.tsx. Choice gère la navigation, la recherche après vingt options et le repositionnement. Tabs, Vertical et Toggle pilotent navigation et réglages. Manager groupe les comptes. Inspector regroupe les panneaux, Conversation les messages, le code, la séparation de sessions et le bandeau permanent. Activity regroupe commandes et images, Diff les ajouts et suppressions. Les dialogues gardent leur fermeture et les confirmations existantes.
