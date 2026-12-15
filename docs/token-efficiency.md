# Consommation · protocole de mesure en attente

Schémas officiels consultés pour [0.173.0](https://github.com/openai/codex/blob/rust-v0.173.0/codex-rs/app-server-protocol/schema/json/v2/ThreadTokenUsageUpdatedNotification.json) et [0.177.4](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/app-server-protocol/schema/json/v2/ThreadTokenUsageUpdatedNotification.json). Lecture de schémas, sans essai authentifié. La notification thread/tokenUsage/updated distingue last, total et modelContextWindow. La capacité du modèle ne mesure pas la consommation. La 0.5 ne remonte ici que la capacité. Aucun chiffre d’économie disponible.

La reprise officielle thread/resume est déjà utilisée. Vérifier chaque changement de session séparément. Prévoir un relevé borné des compteurs officiels, par fil puis par conversation. Ne jamais additionner des totaux cumulatifs successifs. Détecter les compteurs absents ou réinitialisés, afficher une couverture partielle en cas de trou. Ne pas additionner au total les sous-catégories de cache et de raisonnement.

1. Utiliser uniquement un projet synthétique sans secret, un modèle, un effort et une version CLI fixes. Définir un budget et demander l’accord d’Allan avant toute consommation réelle sur son poste. Aucun compte en CI.
2. Comparer à tâche identique les paires reprise et historique explicite, référence et texte inclus, résumé relu et contexte intégral. Présenter chaque contenu avant envoi. Ne varier qu’un facteur. Inclure les tours de résumé et de lecture des fichiers.
3. Alterner l’ordre sur plusieurs répétitions consenties. Relever les différences de compteurs cumulés sur chaque fil, les données de cache, les sorties et la réussite fonctionnelle. Distinguer quota et jetons. Ne conserver que des nombres agrégés, sans requête, identifiant ni journal brut.
4. Rapporter médianes et dispersion avec la taille de l’échantillon. Aucune extrapolation si les compteurs manquent ou si les résultats fonctionnels divergent.

La jauge de quota existante utilise 300 et 10080 minutes indépendamment du champ primary. Cinq heures par défaut, semaine dans le détail et alerte hebdomadaire. Les choix persistés permettent aussi la semaine seule et la fenêtre la plus restrictive. Voir Rc5.test.tsx. Aucun changement de compte automatique.
