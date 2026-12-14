# Roomify pour Windows 10 et 11 x64

[Pré-release de validation](https://github.com/Alln13k/Roomify/releases/tag/v0.4.0-validation.2) à installer manuellement. WebView2 requis. Sauvegardez la base application fermée selon [le protocole](test-0.4.0.md). Une ancienne version ne peut pas ouvrir le nouveau schéma.

Téléchargez uniquement le programme .exe depuis la publication officielle. Comparez son empreinte SHA-256 obtenue avec Get-FileHash avant de lancer le fichier. Empreinte vérifiée après téléchargement de Roomify_0.4.0-validation.2_x64-setup.exe : `1a295cb0d696db859f6338fc3bd31d2ea630981e89ac363c7eefd0c2cadf098e`. En l’absence de certificat Authenticode, SmartScreen peut avertir. Si la provenance et l’empreinte sont vérifiées et que vos règles locales l’autorisent, choisissez « Informations complémentaires » puis « Exécuter quand même ». Au moindre doute, arrêtez.

**Accès complet autorise les commandes et les suppressions dans le projet sans demande individuelle.** Utilisez un dossier jetable. Revenez en Build ou fermez Roomify pour désactiver ce mode.

Vérifiez surtout la reprise A → B, le brouillon, les messages d’origine, les confirmations et la déconnexion indépendante. Aucun transfert de jetons ni d’état interne. Aucune télémétrie Roomify. Les CLI ont leurs propres conditions et pratiques. Le texte approuvé, les références et le projet peuvent être accessibles au compte choisi. Le filtre de secrets est imparfait. Utilisez des données jetables.

Limites connues : seule la famille Codex est active. La préparation automatique ne soumet aucune demande. Build peut rester en Plan sous Windows. Les réponses aux pièces sensibles peuvent rester temporaires. Ne contournez pas les limites de vos comptes.

Pour signaler un problème, utilisez « Copier le diagnostic » dans À propos, relisez-le puis ouvrez [les issues](https://github.com/Alln13k/Roomify/issues/new/choose). Ne joignez ni identifiants, ni base, ni traces brutes.
