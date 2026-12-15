# Room · données de test

Les 120 images proviennent du frontend React compilé sur v1/room avec IPC et comptes simulés par scripts/test-room.mjs. Aucune conversation authentifiée. La version en pied de page correspond à la base de travail et n'indique pas la publication de la Room.

Cinq thèmes, largeurs 840, 1220 et 2000, hauteur 1000. États vide, 1, 3, 5, 8, attente, arrêt et erreur. Aucun chevauchement de nœuds ni débordement horizontal du conteneur détecté par le script. Les titres très longs sont ellipsés.

Reproduire avec `npm run build`, `npx vite preview --port 4215` et dans un second terminal `CHROMIUM=/usr/bin/chromium node scripts/test-room.mjs` sous Linux.
