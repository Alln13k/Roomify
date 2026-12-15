# Skills Codex · développement 0.7

## Contrat et limites

Une seconde sonde sur ces deux versions a vérifié la réactivation (effectiveEnabled vrai puis nouvelle lecture de la liste) et l’absence persistante du skill dans B. Aucun de ces profils temporaires n’était authentifié.

Un [skill Codex](https://developers.openai.com/codex/skills/) décrit une procédure dans SKILL.md, avec nom et description en en-tête YAML. Il peut inclure ressources et scripts. Codex peut le sélectionner par description ou sur demande. Vérifier tout le contenu avant de l’activer. Un skill ne reçoit aucun droit supplémentaire de Roomify. Les demandes d’outils restent soumises aux protections Codex et aux décisions de l’utilisateur. Refuser toute demande inattendue.

Vérifications Linux en profils temporaires sans connexion, CLI officielles 0.173.0 et 0.177.4. Un skill témoin dans le dossier skills du CODEX_HOME A apparaît dans skills/list (scope user, enabled true), puis skills/config/write avec le chemin du SKILL.md et enabled false le désactive. Une seconde lecture forceReload le confirme. Le profil B ne le voit pas. Aucun tour de modèle. Aucune conclusion sur le coût en jetons ou les comptes réels.

- Sources du chargeur [0.173.0](https://github.com/openai/codex/blob/rust-v0.173.0/codex-rs/ext/skills/src/host_roots.rs) et [0.177.4](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/ext/skills/src/host_roots.rs). Le chemin par CODEX_HOME reste pris en charge pour compatibilité, mais est déprécié. La portée utilisateur moderne sous HOME/.agents/skills peut être commune aux comptes. Ne jamais y installer automatiquement.
- [Liste](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/app-server-protocol/schema/json/v2/SkillsListResponse.json) et [configuration](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/app-server-protocol/schema/json/v2/SkillsConfigWriteParams.json). Les sources système et partagées sont informatives. La liste est demandée depuis un dossier temporaire, hors des dépôts. Pas de modification de la configuration d’un projet partagé.

## Revue

Dans Comptes, choisir Skills Codex, puis le compte. Examiner un dossier, une archive ZIP ou un dépôt GitHub public contenant un seul skill à la racine. Le téléchargement explicite utilise codeload.github.com, sans authentification ni redirection. Aucun compte GitHub requis. Le contenu téléchargé est celui de HEAD au moment de la revue. Aucun suivi automatique ultérieur.

Le format accepté est volontairement restreint. Texte UTF-8 uniquement, noms ASCII simples, SKILL.md à la racine avec nom et description sur une ligne chacun. Maximum 128 fichiers, 512 Kio par fichier, 4 Mio au total. Refus des liens, chemins ambigus et motifs sensibles. Le filtre ne prouve pas l’absence de secrets. Ne proposer que des contenus destinés à être lus par le compte choisi.

Examiner le texte et chaque fichier, y compris les scripts. Vérifier le compte et l’empreinte SHA-256 du dictionnaire JSON trié des chemins et textes. L’accord porte sur le contenu en mémoire et expire après quinze minutes. Aucun écrasement. Aucune exécution à l’installation. Les modèles Roomify suivent la même procédure. La désactivation utilise la configuration officielle de Codex.

## English

Open Accounts → Codex skills. Choose a profile. Review the manifest and every file, especially scripts. The review covers the displayed account and SHA-256 fingerprint for fifteen minutes. Installation never executes scripts or overwrites a folder. Only trust content you understand. Shared skills are read-only. Usage savings remain unmeasured.
