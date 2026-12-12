# Développement

Prérequis Windows : Node.js 24, Rust stable MSVC, outils C++ Visual Studio, SDK Windows et WebView2. Depuis la racine :

```powershell
npm ci
npm run tauri -- dev
```

`npm run dev` lance uniquement le frontend. Les commandes de contrôle figurent dans [TESTING](TESTING.md). Le cœur Windows natif doit aussi être vérifié sur un runner Windows. Les migrations sont ajoutées en fin de liste sans modifier une migration publiée. Conserver les changements non liés et vérifier l’état Git avant intervention. Utiliser des commits Conventional Commits et l’identité Alln13k configurée. Mettre à jour la documentation selon [AGENTS.md](../AGENTS.md).
