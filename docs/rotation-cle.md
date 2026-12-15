## Avant diffusion de la 0.5

Clé publique inchangée depuis 0.4. Suivre la [procédure de transition](key-rotation.md) avant toute diffusion. Les notes ci-dessous concernent uniquement une rupture volontaire de confiance avec réinstallation manuelle. Ne pas les appliquer pour une transition automatique.

# Rotation de la clé Tauri · action d’Allan requise

Aucune clé générée ou remplacée pendant cette validation. Avant diffusion large, sur votre propre PC de confiance uniquement, depuis le dépôt avec npm ci effectué, lancer dans PowerShell la commande suivante. Choisir un chemin neuf hors du dépôt et un mot de passe unique dans l’invite interactive.

```powershell
npm run tauri -- signer generate -w "$HOME\.tauri\roomify-next.key"
```

Sauvegarder la clé privée chiffrée hors ligne et son mot de passe dans un gestionnaire distinct. Ne jamais les envoyer au support, dans un chat ou dans Git. Conserver les anciens éléments de confiance nécessaires au retour arrière.

Suspendre les publications pendant le changement. Dans GitHub → Alln13k/Roomify → Settings → Secrets and variables → Actions → Repository secrets, remplacer TAURI_SIGNING_PRIVATE_KEY par le contenu intégral de roomify-next.key et TAURI_SIGNING_PRIVATE_KEY_PASSWORD par son mot de passe. Ne jamais les passer en arguments ou dans des logs.

Copier uniquement le contenu public du fichier roomify-next.key.pub dans plugins.updater.pubkey de src-tauri/tauri.conf.json. Faire relire le diff, vérifier la CI puis tester une pré-release signée. Conserver le même endpoint. Contrôler la signature de l’installateur avec la nouvelle clé publique.

Les installations qui font confiance à l’ancienne clé refuseront les mises à jour signées par la nouvelle. Allan et les autres utilisateurs concernés devront réinstaller manuellement une fois après sauvegarde, avec un installateur vérifié de version compatible ou supérieure. Cette opération est distincte d’Authenticode et ne supprime pas les avertissements SmartScreen.
