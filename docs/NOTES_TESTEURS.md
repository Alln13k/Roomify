# Développement 1.0

Aucune candidate V1 distribuée. L’[archive de validation 9264ddf](https://github.com/Alln13k/Roomify/actions/runs/49678225770/artifacts/16945520670) est réservée à un environnement Windows jetable. Elle n’est pas signée pour les mises à jour. Comparer les [empreintes du second build](performance.md) avant toute installation, sans toucher au profil stable. Le numéro temporaire est supérieur à la stable actuelle. Ne pas tester une migration automatique vers ce paquet. [Essais des fournisseurs](test-1.0.0.md) et [revue en équipe](test-room.md). Les captures de la Room utilisent des données fictives et un transport IPC de test dans Chromium. Elles ne constituent pas une démonstration de compte authentifié. Ne pas coller de secret dans les consignes, le journal ou un rapport. Les notes suivantes sont historiques.

# Test Windows 0.5.0-rc.1

Réservé à Allan avant [rotation de clé](rotation-cle.md). Windows x64, WebView2, [protocole détaillé](test-0.5.0.md), [captures simulées](design/captures). La version stable reste 0.4.0. Télécharger uniquement le NSIS de la publication officielle après vérification de son empreinte. SmartScreen peut avertir en l’absence de signature Authenticode. Au moindre doute, arrêter.

[Publication officielle](https://github.com/Alln13k/Roomify/releases/tag/v0.5.0-rc.1) · Roomify_0.5.0-rc.1_x64-setup.exe (6 297 380 octets) et Roomify_0.5.0-rc.1_x64-setup.exe.sig (448 octets). Signature Tauri vérifiée après téléchargement avec la clé intégrée inchangée. SHA-256 du programme vérifié le 14 décembre 2026, `8cb61afa1fb72a3b84dedb57a8297ec6fd1a896be06c836e31a735159ccfb10a`.

**Accès complet autorise les commandes et les suppressions dans le projet sans demande individuelle.** Utilisez un dossier jetable. Revenez en Build ou fermez Roomify pour désactiver ce mode.

Vérifiez surtout la reprise A → B, le brouillon, les messages d’origine, les confirmations et la déconnexion indépendante. Aucun transfert de jetons ni d’état interne. Aucune télémétrie Roomify. Les CLI ont leurs propres conditions et pratiques. Le texte approuvé, les références et le projet peuvent être accessibles au compte choisi. Le filtre de secrets est imparfait. Utilisez des données jetables.

Limites connues : seule la famille Codex est active. La préparation automatique ne soumet aucune demande. Build peut rester en Plan sous Windows. Les réponses aux pièces sensibles peuvent rester temporaires. Ne contournez pas les limites de vos comptes.

Pour signaler un problème, utilisez « Copier le diagnostic » dans À propos, relisez-le puis ouvrez [les issues](https://github.com/Alln13k/Roomify/issues/new/choose). Ne joignez ni identifiants, ni base, ni traces brutes.
