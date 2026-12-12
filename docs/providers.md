# Ajouter un fournisseur

Contrat d’architecture du jalon 3. La version 0.1.0 ne charge encore aucun fournisseur.

## Frontière entre Roomify et les outils

Le registre Rust assemble les adaptateurs intégrés et les déclarations locales validées. Il expose une liste de descripteurs à React. Le cœur ne branche jamais sur une marque. SQLite enregistre un identifiant opaque de fournisseur et un UUID de compte, sans colonne spécifique à un outil. Seul l’adaptateur connaît ses commandes, son format de sortie et ses erreurs.

Chaque descripteur contient un identifiant stable, un nom, une icône locale, un accent, les modes de connexion ordonnés, les instructions officielles d’installation et les capacités. Le registre distingue outil absent, version incompatible, outil disponible et état de connexion. Il sonde une version sans lancer de connexion.

La grille « Ajouter un compte » montre logo, nom, modes et disponibilité. Après sélection, l’assistant privilégie la connexion officielle par compte (navigateur ou code d’appareil). Si aucun parcours officiel par compte n’existe, l’assistant l’indique explicitement. Il propose une clé personnelle uniquement si elle est prise en charge et choisie. Roomify la conserve via keyring dans le trousseau Windows. Une clé ne figure jamais dans les arguments, le fichier de configuration, les journaux ou la base.

## Écrire un adaptateur intégré

1. Créer un module dans `src-tauri/src/providers/` et enregistrer sa fabrique dans le registre. Déclarer les métadonnées et les capacités de la version détectée. Toutes les capacités sont désactivées par défaut.
2. Implémenter le trait asynchrone `Provider` sur des types communs. Prévoir `descriptor`, `detect`, `login`, `logout`, `status`, `start_session`, `send_message`, `stream_events`, `detect_limit`, `cancel` et `shutdown`. Retourner une erreur typée pour une opération indisponible.
3. Déclarer séparément compte, clé, quota, usage, streaming, diff, approbation, annulation et détection de limite. L’interface désactive les actions impossibles et affiche « Non disponible » pour une information absente. Rust vérifie aussi chaque capacité.
4. Utiliser le superviseur de processus. Affecter à chaque compte un répertoire privé hors du projet, un environnement minimal et uniquement les options documentées de la CLI. Vérifier les éventuels trousseaux partagés et les variables héritées. Si l’isolation échoue, bloquer le mode concerné. Ne jamais lire, copier ou rejouer un jeton interne, ni appeler une API privée.
5. Normaliser les événements de texte, usage, diff, limite, fin et erreur. Une erreur réseau ne vaut pas une limite. Ne jamais déduire un quota d’un code ambigu. Le cœur conserve les instructions, le résumé, les messages utiles et les fichiers choisis. Pour changer de fournisseur, indiquer la destination et le contexte transmis, respecter la fenêtre du modèle et ouvrir une nouvelle session. Ne jamais réexécuter automatiquement un changement potentiellement déjà appliqué. Le basculement automatique est désactivé par défaut et conditionné aux règles des services et aux destinations autorisées.
6. Tester deux comptes simultanés, le redémarrage, la déconnexion indépendante, les versions inconnues, la sortie partielle, l’annulation, la limite et la reprise croisée. Utiliser des sorties synthétiques en CI. Valider ensuite avec les outils officiels sur Windows.

## Déclarer un outil sans recompilation au jalon 6

Format proposé pour un fichier JSON dans le répertoire utilisateur de Roomify, sous `providers/`. Exemple fictif à adapter à la documentation de l’outil.

```json
{
  "schemaVersion": 1,
  "id": "example",
  "name": "Exemple",
  "icon": "terminal",
  "accent": "#EAEAEA",
  "executable": "C:\\Tools\\Example\\example.exe",
  "configDirEnv": "EXAMPLE_HOME",
  "args": {
    "detect": ["--version"],
    "login": ["login"],
    "status": ["status"],
    "logout": ["logout"],
    "session": ["run", "--stdin"]
  },
  "auth": ["account"],
  "capabilities": { "streaming": true },
  "installationUrl": "https://example.org/install"
}
```

Un fichier qui désigne un exécutable autorise du code local. Afficher le chemin résolu et les arguments avant activation explicite, y compris avant la sonde. Redemander après modification. Refuser les définitions de projet, les chemins relatifs ou réseau, les interpréteurs de commandes, les variables sensibles comme PATH et les identifiants en double. Exécuter directement avec des arguments séparés et envoyer les messages sur stdin. Ne pas interpréter de script ni télécharger d’icône distante. Une déclaration ne peut activer que les capacités prises en charge par son protocole vérifié. Pour un protocole particulier, écrire un adaptateur.

## Ordre de validation

- Jalon 3 — Codex avec compte ChatGPT, registre, catalogue et connexion par compte prioritaire.
- Jalon 5 — Claude Code avec compte Claude et reprise entre fournisseurs.
- Jalon 6 — Fournisseur personnalisé, Gemini avec compte Google et Cursor avec compte Cursor, sous réserve de mécanismes officiels compatibles et d’isolation vérifiée sur Windows. Documenter toute limite constatée.
