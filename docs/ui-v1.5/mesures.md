# Référence avant refonte

Node 24.22.3, Linux x64, Chromium sans fenêtre. Le point d’entrée Vite pèse 778 978 octets bruts, 258 462 gzip. Aucun module préchargé dans le HTML de cette mesure. Le budget de 600 000 octets gzip inclut les futurs liens modulepreload. Les imports dynamiques sont exclus.

Après npm ci, installer Chromium Playwright ou définir CHROMIUM vers son exécutable. Lancer `npm run ui:verify`. Les PNG individuels restent hors du bundle dans ui-results. Les captures n'impliquent aucune connexion. Les mesures de la Room injectent six transmissions simultanées depuis un agent vers six autres, sans appliquer les limites de concurrence du moteur. Ce scénario vérifie le rendu uniquement. Voir [intervalles](motion/room.json), [séquence](motion/room.png) et [Comptes](verification.md). La trace inclut le montage. Le décompte Paint mesure les événements Chromium, pas les images physiques.

## À valider par Allan sur Windows

1. Utiliser un profil de test séparé, noter Windows, WebView2, GPU, fréquence et échelle.
2. Chronométrer trois démarrages à froid jusqu'à la première fenêtre puis à la première action possible.
3. Relever les processus Roomify et WebView2 au repos après une minute.
4. Passer de Discussion à Comptes dix fois avec une trace Performance.
5. Ouvrir puis fermer un sélecteur au clavier, vérifier la restitution du focus.
6. Quand la démonstration étiquetée sera disponible, ouvrir la Room de huit agents. Ne pas lancer de mission facturable pour ce test.
7. Comparer les trois profils sur une même séquence de livraisons.
8. Activer la réduction du mouvement et vérifier que tous les états restent lisibles.
9. Masquer la fenêtre une minute et relever la consommation GPU du groupe de processus.
10. Relever mémoire et processus après dix et trente minutes de navigation, puis vérifier leur arrêt à la fermeture.

Pas encore mesurés ici : endurance, WebView2, GPU physique, flux de 2 000 messages, plafonds de flou. Ces vérifications restent nécessaires avant diffusion.
