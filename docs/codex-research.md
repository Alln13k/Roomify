# Intégration Codex — recherches préalables

État des recherches, sans validation de deux comptes sous Windows.

- La [documentation OpenAI sur l’authentification](https://developers.openai.com/codex/auth/) décrit la connexion ChatGPT, la connexion par clé API et le code d’appareil. Ce dernier doit être autorisé dans les paramètres du compte ou par l’administrateur de l’espace de travail.
- La [référence de configuration](https://developers.openai.com/codex/config-reference/) décrit `cli_auth_credentials_store` et `CODEX_HOME`. Le mode `file` stocke les identifiants gérés par Codex dans son dossier. Le mode `keyring` utilise le trousseau du système et échoue s’il est indisponible. Des exigences administrateur peuvent imposer un mode.
- Le [code source officiel de Codex 0.177.3](https://github.com/openai/codex/blob/rust-v0.177.3/codex-rs/login/src/auth/storage.rs) calcule l’identifiant de l’entrée du trousseau à partir du chemin de `CODEX_HOME`. Cela constitue un élément technique en faveur de l’isolation, qui doit encore être validée par deux connexions réelles sous Windows. Aucune lecture des secrets ne doit être réalisée par Roomify.
- La commande locale `codex-cli 0.172.0-alpha.2` documente `login`, `login status`, `logout`, `login --device-auth` et `login --with-api-key`. Ce binaire Linux est utilisé uniquement pour examiner l’aide. Aucune connexion réelle ni validation de compatibilité Windows n’a été effectuée.
- La dernière version stable consultée est [0.177.3](https://github.com/openai/codex/releases/tag/rust-v0.177.3). La compatibilité avec cette version doit être vérifiée par des tests d’intégration avant activation.

Le dépôt initial ne contenait ni i18next ni keyring, malgré leur présence dans le cahier des charges. Ils doivent être ajoutés au moment où les fonctions correspondantes sont implémentées. Les modes de connexion et capacités ne doivent être exposés comme opérationnels qu’après leur implémentation et vérification.

Le binaire officiel Linux `codex-cli 0.177.3` téléchargé depuis npm a été exécuté pour vérifier `--version`. Un essai `login status` avec un dossier temporaire vide et le mode `keyring` a renvoyé une erreur de trousseau indisponible sur cet environnement Linux sans service de secrets. Ce cas doit rester un état inconnu, sans repli silencieux vers un fichier. Aucune connexion n’a été tentée.

La commande officielle `login status` confirme la présence locale d’une authentification. Elle ne constitue pas une vérification réseau de la validité courante du compte. L’état interne `CredentialsStored` le distingue donc d’une connexion vérifiée en ligne.
