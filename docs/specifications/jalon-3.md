# ROOMIFY — JALON 3 — VERSION 0.2.0

# ARCHITECTURE MULTI-FOURNISSEURS ET GESTION DES COMPTES

Nous allons maintenant commencer le jalon 3 du développement de Roomify.

Je te confirme que j'ai personnellement testé le système de mise à jour intégré sous Windows, de la version 0.1.0 vers la version 0.1.1, et que celui-ci fonctionne correctement.

Le jalon 2 est donc validé.

Tu dois désormais poursuivre le développement du projet existant, sans repartir de zéro et sans dégrader les fonctionnalités déjà opérationnelles.

Dépôt GitHub :
https://github.com/Alln13k/Roomify

Branche principale :
main

Version actuelle :
0.1.1

Version cible :
0.2.0

==================================================

1. OBJECTIF GÉNÉRAL DE ROOMIFY
   \==================================================

Roomify est une application desktop Windows qui doit devenir un véritable environnement de développement assisté par intelligence artificielle, indépendant des fournisseurs.

L'objectif final est de pouvoir connecter plusieurs fournisseurs d'intelligence artificielle dans une seule application, notamment :

- OpenAI Codex ;
- Anthropic Claude Code ;
- Google Gemini ;
- Cursor ;
- d'autres fournisseurs à l'avenir ;
- des fournisseurs personnalisés.

Roomify doit permettre de connecter plusieurs comptes pour un même fournisseur, de les gérer indépendamment et, dans les prochains jalons, de poursuivre un projet avec un autre compte ou fournisseur lorsque cela est nécessaire et autorisé.

Roomify ne doit pas être un simple wrapper de Codex.

Codex est uniquement le premier fournisseur que nous allons intégrer à une architecture générique.

L'architecture doit permettre d'ajouter un nouveau fournisseur sans devoir réécrire le cœur de Roomify, la base de données ou l'ensemble de l'interface.

La connexion officielle par compte utilisateur est prioritaire.

Les clés API constituent une méthode de connexion secondaire, lorsqu'elles sont officiellement prises en charge.

Il ne faut jamais obliger l'utilisateur à utiliser une clé API lorsqu'une connexion officielle par compte est disponible.

================================================== 2. MÉTHODE DE TRAVAIL ET ANALYSE PRÉALABLE
==================================================

Avant de modifier le code :

1. Analyse intégralement le dépôt existant.
2. Lis le README.
3. Lis le CHANGELOG.
4. Lis toute la documentation d'architecture.
5. Analyse les jalons précédents.
6. Analyse la structure du frontend.
7. Analyse la structure du backend Rust.
8. Analyse les commandes Tauri existantes.
9. Analyse la configuration SQLite.
10. Analyse les migrations existantes.
11. Analyse les stores Zustand.
12. Analyse les composants graphiques existants.
13. Analyse les workflows GitHub Actions.
14. Analyse le fonctionnement du système de mise à jour.
15. Vérifie l'état réel du dépôt, de la branche main et des releases.
16. Identifie les éventuelles dettes techniques qui pourraient bloquer ce jalon.

Utilise les skills, plugins et outils de développement pertinents qui sont disponibles dans ton environnement.

Si Graphify est disponible, utilise-le pour comprendre les dépendances, organiser le travail et identifier les conséquences des modifications.

Utilise également les skills pertinents concernant :

- l'architecture logicielle ;
- Rust ;
- Tauri ;
- React ;
- TypeScript ;
- la sécurité ;
- les interfaces graphiques ;
- les tests ;
- la gestion des processus ;
- la documentation.

Ces skills sont des outils de travail pour toi. Ils ne doivent pas devenir des dépendances de Roomify.

Après ton analyse, établis un plan d'implémentation interne cohérent, puis réalise-le.

Ne t'arrête pas après avoir uniquement produit un plan.

Je veux une implémentation réelle, complète et testée du jalon 3.

Ne me pose une question que lorsqu'une décision importante est réellement bloquante ou lorsqu'une action nécessite obligatoirement mon intervention.

Ne devine pas une information technique que tu peux vérifier.

================================================== 3. STACK TECHNIQUE À CONSERVER
==================================================

Conserve la stack actuelle du projet :

- Tauri 2 ;
- Rust pour le backend natif ;
- React ;
- TypeScript ;
- Vite ;
- Zustand ;
- Motion ;
- SQLite avec rusqlite ;
- keyring pour le stockage sécurisé ;
- tracing pour les journaux ;
- window-vibrancy ;
- i18next ;
- NSIS pour l'installateur Windows ;
- tauri-plugin-updater ;
- GitHub Actions pour la CI et les releases.

Three.js reste disponible pour les futurs effets graphiques, mais il n'est pas nécessaire d'introduire de nouvelles scènes 3D pendant ce jalon.

Plateformes cibles :

- Windows 10 récent, 64 bits ;
- Windows 11, 64 bits.

Les données locales de Roomify doivent rester dans :

%LOCALAPPDATA%\Roomify\

Respecte les conventions et la structure déjà présentes dans le dépôt.

Les noms de fichiers, modules et structures proposés dans ce prompt sont des orientations architecturales. Adapte-les à l'existant lorsque cela est plus cohérent, en documentant les décisions importantes.

Ne remplace pas une technologie existante sans justification technique solide.

N'ajoute pas de dépendances lourdes ou inutiles.

================================================== 4. PÉRIMÈTRE EXACT DU JALON 3
==================================================

Ce jalon doit implémenter :

- une architecture générique de fournisseurs ;
- un registre des fournisseurs ;
- un catalogue des fournisseurs ;
- un système de déclaration des capacités ;
- un système de détection des outils installés ;
- une assistance à l'installation des outils manquants ;
- un gestionnaire de comptes ;
- un assistant d'ajout de compte ;
- l'intégration officielle de Codex ;
- la connexion par compte ChatGPT ;
- la connexion par clé API en option, si officiellement prise en charge ;
- l'isolation des comptes ;
- la persistance des comptes ;
- la gestion des processus d'authentification ;
- la gestion des erreurs ;
- le stockage sécurisé des secrets ;
- les fondations des fournisseurs personnalisés ;
- les interfaces nécessaires ;
- les tests ;
- la documentation ;
- la publication de la version 0.2.0.

Ce jalon ne doit PAS implémenter intégralement :

- la gestion complète des projets ;
- les conversations avec les IA ;
- le streaming des réponses ;
- le terminal de développement intégré ;
- les diffs de fichiers ;
- le changement de compte pendant une conversation ;
- le basculement automatique entre comptes ;
- l'intégration complète de Claude Code ;
- l'intégration complète de Gemini ;
- l'intégration complète de Cursor ;
- la refonte graphique générale ;
- les effets 3D avancés.

Ces fonctionnalités appartiennent aux prochains jalons.

Prépare uniquement les fondations nécessaires à leur future intégration.

Ne transforme pas ce jalon en une accumulation de fonctionnalités hors périmètre.

================================================== 5. ARCHITECTURE GÉNÉRIQUE DES FOURNISSEURS
==================================================

Le cœur de Roomify ne doit pas dépendre directement du fonctionnement de Codex.

Crée ou complète une abstraction générique de fournisseur dans le backend Rust.

Utilise un trait Provider, ou une abstraction équivalente cohérente avec l'architecture existante.

Cette abstraction doit définir les opérations communes aux fournisseurs.

Elle doit notamment permettre de représenter :

- l'identité du fournisseur ;
- son nom ;
- sa description ;
- sa version d'intégration ;
- son type d'intégration ;
- ses capacités ;
- ses méthodes d'authentification ;
- la détection de son installation ;
- la récupération de sa version ;
- son état de disponibilité ;
- la création d'un environnement de compte ;
- le lancement d'une authentification ;
- l'annulation d'une authentification ;
- la vérification d'une authentification ;
- la déconnexion ;
- les diagnostics ;
- la récupération des informations officiellement disponibles.

Prépare des interfaces extensibles pour les futurs besoins :

- création de session ;
- reprise de session ;
- envoi de messages ;
- streaming ;
- annulation de génération ;
- gestion des modèles ;
- gestion des outils ;
- récupération des informations d'utilisation ;
- gestion des permissions ;
- détection des limites.

Attention : ces opérations futures ne doivent pas être présentées comme fonctionnelles si elles ne sont pas encore implémentées.

Utilise des types explicites pour représenter les fonctionnalités non prises en charge.

Évite les méthodes factices qui retournent systématiquement un succès.

L'objectif est que le backend puisse manipuler un fournisseur de manière générique.

Exemple conceptuel :

Provider
├── CodexProvider
├── ClaudeProvider (futur)
├── GeminiProvider (futur)
├── CursorProvider (futur)
└── CustomProvider

Toute la logique spécifique à Codex doit être contenue dans son propre adaptateur.

Il ne doit pas y avoir de conditions spécifiques à Codex dispersées dans l'ensemble du cœur de Roomify.

Évite notamment de multiplier des conditions de ce genre :

if provider == "codex" {
...
}

dans les composants génériques.

Une condition spécifique peut être justifiée dans une fabrique, un registre ou un adaptateur, mais pas dans toute la logique métier.

================================================== 6. REGISTRE DES FOURNISSEURS
==================================================

Implémente un Provider Registry centralisé.

Ce registre doit être responsable de :

- l'enregistrement des fournisseurs ;
- la récupération d'un fournisseur par identifiant ;
- la liste des fournisseurs connus ;
- la récupération de leurs métadonnées ;
- la récupération de leurs capacités ;
- la vérification de leur disponibilité ;
- la résolution de l'adaptateur associé à un compte ;
- la gestion des fournisseurs personnalisés.

Chaque fournisseur doit posséder un identifiant stable.

Exemples :

- openai.codex
- anthropic.claude-code
- google.gemini
- cursor.agent
- custom.<identifiant>

Les identifiants ne doivent pas dépendre du nom affiché à l'utilisateur.

Ils doivent rester stables si un fournisseur est renommé.

Le registre doit éviter :

- les identifiants en double ;
- les collisions entre fournisseurs ;
- les fournisseurs invalides ;
- les configurations incohérentes ;
- les références à des fournisseurs inconnus.

Documente clairement comment enregistrer un nouveau fournisseur.

================================================== 7. SYSTÈME DE CAPACITÉS
==================================================

Tous les fournisseurs ne proposent pas les mêmes fonctionnalités.

Il faut donc un système de capacités déclaratives.

Un fournisseur doit pouvoir déclarer, lorsque cela est pertinent :

- connexion par compte ;
- connexion par clé API ;
- authentification dans un navigateur ;
- authentification par code d'appareil ;
- authentification interactive ;
- vérification de connexion ;
- déconnexion ;
- isolation des configurations ;
- prise en charge de plusieurs comptes ;
- récupération de l'identité du compte ;
- récupération de l'adresse e-mail ;
- récupération du type d'abonnement ;
- récupération des modèles ;
- récupération des quotas ;
- récupération de la consommation ;
- streaming ;
- reprise de session ;
- outils de développement ;
- modification de fichiers ;
- terminal ;
- permissions ;
- annulation de tâches.

Le frontend doit adapter son comportement aux capacités déclarées.

Exemple :

Si un fournisseur ne permet pas de récupérer officiellement les quotas, Roomify ne doit pas afficher une fausse barre de consommation.

Il doit afficher, si nécessaire :

"Informations non disponibles pour ce fournisseur."

Si un fournisseur ne permet pas la connexion par compte, Roomify ne doit pas afficher un bouton de connexion par compte qui ne fonctionne pas.

Les capacités doivent être fondées sur les fonctionnalités réellement prises en charge par l'intégration et par la version installée de l'outil.

Une capacité prévue pour un futur jalon ne doit pas être annoncée comme disponible aujourd'hui.

================================================== 8. VÉRIFICATION OFFICIELLE DE CODEX
==================================================

Avant d'implémenter l'adaptateur Codex, vérifie les mécanismes actuellement documentés et officiellement pris en charge par OpenAI.

Consulte notamment :

- la documentation officielle de Codex ;
- la documentation de Codex CLI ;
- le dépôt officiel de Codex ;
- les commandes d'aide de la version installée ;
- les méthodes officielles d'authentification ;
- les mécanismes officiels de configuration ;
- les mécanismes officiels de vérification de connexion ;
- les mécanismes officiels de déconnexion.

Ne te fie pas uniquement à tes connaissances préexistantes.

Les commandes et les mécanismes d'authentification peuvent évoluer.

Vérifie notamment :

- comment connecter un compte ChatGPT ;
- comment vérifier l'état de connexion ;
- comment déconnecter un compte ;
- comment définir un environnement de configuration indépendant ;
- si l'isolation de plusieurs comptes est officiellement possible ;
- si une connexion par clé API est prise en charge ;
- quelles informations sur le compte sont officiellement accessibles.

Utilise les commandes officielles correspondant à la version réellement prise en charge.

Ne suppose pas qu'une variable d'environnement ou une commande existe simplement parce qu'elle semble plausible.

Documente les sources officielles consultées et les versions testées.

Si une fonctionnalité n'est pas officiellement prise en charge, ne la contourne pas.

Explique la limitation et adapte l'interface.

================================================== 9. RÈGLES ABSOLUES D'AUTHENTIFICATION
==================================================

Roomify ne doit JAMAIS :

- extraire les jetons internes de Codex ;
- lire les jetons OAuth pour les réutiliser ;
- copier les fichiers d'authentification entre comptes ;
- modifier manuellement les jetons d'authentification ;
- intercepter les identifiants ChatGPT ;
- demander le mot de passe ChatGPT dans une interface Roomify ;
- reproduire une fausse page de connexion ChatGPT ;
- imiter une API privée ;
- automatiser une connexion par des mécanismes non autorisés ;
- contourner les restrictions d'authentification ;
- contourner les quotas des fournisseurs ;
- exposer les secrets dans les journaux ;
- envoyer les secrets vers un serveur externe.

L'authentification doit être réalisée par l'outil officiel.

Roomify doit uniquement orchestrer les mécanismes officiellement prévus.

Si une authentification nécessite l'ouverture d'un navigateur, utilise le navigateur par défaut de Windows.

N'intègre pas une page de connexion tierce dans une WebView si cette méthode n'est pas officiellement autorisée.

Si l'outil officiel utilise un dossier de configuration contenant ses propres informations d'authentification, laisse l'outil officiel gérer ce dossier.

Roomify peut gérer le cycle de vie du dossier et son isolation, mais ne doit pas inspecter ou manipuler les jetons qu'il contient.

Si plusieurs comptes ne peuvent pas être isolés proprement avec les mécanismes officiels, ne prétends pas que la fonctionnalité fonctionne.

Présente-moi alors la limitation exacte, les preuves documentaires et les solutions officiellement disponibles.

================================================== 10. DÉTECTION DES OUTILS INSTALLÉS
==================================================

Crée un système générique de détection des outils nécessaires aux fournisseurs.

Ce système doit pouvoir déterminer :

- si l'outil est installé ;
- si l'exécutable est accessible ;
- son chemin résolu ;
- sa version ;
- si la version est compatible ;
- si l'outil répond correctement ;
- si l'installation est endommagée ;
- si l'outil est introuvable ;
- si l'outil est présent mais non accessible depuis Roomify.

Pour Codex, utilise les mécanismes de détection adaptés à son installation officielle sous Windows.

Prends en compte :

- les exécutables natifs ;
- les installations accessibles via PATH ;
- les installations officielles qui utilisent un gestionnaire de paquets ;
- les chemins contenant des espaces ;
- les chemins contenant des caractères Unicode ;
- les particularités de résolution des commandes sous Windows.

Ne lance pas arbitrairement des commandes trouvées dans des répertoires non fiables.

Utilise des chemins résolus et des arguments contrôlés.

Évite l'injection de commandes.

Ne concatène pas directement des entrées utilisateur dans une commande shell.

Prévois un timeout pour les commandes de détection.

Une commande qui ne répond pas ne doit pas bloquer l'interface.

La détection doit être asynchrone.

Elle doit pouvoir être relancée manuellement.

Prévois également un cache de détection raisonnable afin de ne pas lancer inutilement les mêmes processus à chaque changement de page.

================================================== 11. ASSISTANCE À L'INSTALLATION DES OUTILS
==================================================

Lorsqu'un fournisseur nécessite un outil qui n'est pas installé, Roomify doit guider l'utilisateur.

Exemple pour Codex :

"Codex n'est pas installé sur cet ordinateur."

L'interface doit proposer, selon les méthodes officiellement disponibles :

- consulter les instructions d'installation ;
- ouvrir la documentation officielle ;
- copier une commande d'installation ;
- détecter à nouveau l'installation ;
- éventuellement lancer une installation assistée.

Si une installation assistée est proposée :

- elle doit être explicitement confirmée ;
- elle doit utiliser une méthode officielle ;
- elle doit vérifier les prérequis ;
- elle doit afficher les étapes réelles ;
- elle doit afficher les erreurs ;
- elle doit permettre d'annuler lorsque cela est possible ;
- elle doit vérifier l'installation après son exécution.

N'installe pas silencieusement des outils ou des dépendances sans consentement.

Ne télécharge pas d'exécutables depuis des sources non vérifiées.

Ne désactive pas les protections Windows.

Ne modifie pas arbitrairement le PATH global.

Ne demande pas de privilèges administrateur si cela n'est pas nécessaire.

Si une installation automatisée fiable n'est pas possible, préfère une assistance manuelle bien conçue plutôt qu'une automatisation fragile.

================================================== 12. CATALOGUE DES FOURNISSEURS
==================================================

Ajoute un véritable catalogue de fournisseurs dans Roomify.

Le catalogue doit être accessible depuis le gestionnaire de comptes et depuis la barre latérale.

Il doit présenter les fournisseurs connus de Roomify.

Pour ce jalon :

1. OpenAI Codex
   - intégration fonctionnelle ;
   - connexion officielle ;
   - détection de l'installation ;
   - gestion de comptes.

2. Anthropic Claude Code
   - prévu pour un futur jalon ;
   - non connectable pour le moment.

3. Google Gemini
   - prévu pour un futur jalon ;
   - intégration à vérifier.

4. Cursor
   - prévu pour un futur jalon ;
   - intégration à vérifier.

5. Fournisseur personnalisé
   - fondations de configuration ;
   - fonctionnalités disponibles clairement indiquées.

Chaque carte de fournisseur doit pouvoir afficher :

- le nom ;
- une icône ;
- une description courte ;
- le type d'intégration ;
- son état ;
- les méthodes de connexion disponibles ;
- le nombre de comptes configurés ;
- l'état de l'outil associé ;
- une action principale adaptée.

États possibles :

- Disponible ;
- Installation requise ;
- Vérification en cours ;
- Version incompatible ;
- Bientôt disponible ;
- Configuration requise ;
- Indisponible ;
- Erreur.

Ne présente pas les futurs fournisseurs comme utilisables.

Il est acceptable de les afficher dans le catalogue avec un état "Bientôt disponible", mais leurs boutons ne doivent pas lancer de fausses connexions.

Utilise des icônes cohérentes et respecte les conditions d'utilisation des ressources graphiques tierces.

================================================== 13. MODÈLE DE DONNÉES DES COMPTES
==================================================

Chaque compte doit être une entité indépendante.

Un compte doit posséder un identifiant unique et stable, idéalement un UUID ou un identifiant équivalent.

Prévois notamment les informations suivantes :

- identifiant du compte ;
- identifiant du fournisseur ;
- nom personnalisé ;
- méthode d'authentification ;
- date de création ;
- date de modification ;
- dernière activité connue ;
- dernière vérification de connexion ;
- position dans l'ordre d'affichage ;
- état d'activation ;
- référence vers son environnement isolé ;
- métadonnées non sensibles ;
- référence éventuelle vers un secret sécurisé.

L'identité officielle du compte peut être enregistrée uniquement lorsqu'elle est obtenue par un mécanisme officiel et qu'elle est nécessaire.

Exemples :

- nom affiché ;
- adresse e-mail ;
- type d'abonnement.

Ces champs doivent être facultatifs.

Ne rends pas obligatoire une information que le fournisseur ne permet pas de récupérer.

L'utilisateur doit pouvoir nommer manuellement un compte.

Exemples :

- Codex personnel ;
- Codex travail ;
- Mon compte ChatGPT ;
- Compte principal.

Le nom personnalisé ne doit pas être utilisé comme identifiant de sécurité ou comme nom direct d'un dossier.

Deux comptes portant le même nom doivent rester indépendants.

================================================== 14. ISOLATION DES COMPTES
==================================================

L'isolation des comptes est l'un des critères les plus importants de ce jalon.

Chaque compte doit disposer d'un environnement indépendant.

Prévois une organisation conceptuelle similaire à :

%LOCALAPPDATA%\Roomify\
database\
providers\
openai.codex\
accounts\
<account-uuid-1>\
<account-uuid-2>\
logs\
cache\

Adapte cette structure à l'architecture existante.

Chaque compte doit utiliser :

- son propre identifiant ;
- son propre environnement de configuration ;
- son propre contexte d'exécution ;
- ses propres références de secrets ;
- ses propres processus d'authentification.

L'isolation doit reposer uniquement sur les mécanismes officiellement pris en charge par le fournisseur.

Ne copie pas les fichiers d'authentification d'une installation Codex existante.

Ne partage pas automatiquement le dossier de configuration global de l'utilisateur.

Ne modifie pas la configuration globale de Codex.

Ne change pas les variables d'environnement globales de Windows.

Les variables nécessaires à un compte doivent être appliquées uniquement au processus enfant concerné.

Si deux comptes sont utilisés simultanément, les environnements ne doivent pas se mélanger.

Une déconnexion du compte A ne doit pas déconnecter le compte B.

Une suppression du compte A ne doit pas supprimer les données du compte B.

Une erreur du compte A ne doit pas modifier l'état du compte B.

Une modification du nom du compte ne doit pas changer son dossier d'isolation.

Prends en compte les risques liés :

- aux chemins relatifs ;
- aux chemins absolus ;
- aux traversées de répertoires ;
- aux liens symboliques ;
- aux jonctions Windows ;
- aux collisions d'identifiants ;
- aux suppressions récursives ;
- aux opérations concurrentes.

Avant toute suppression de dossier, vérifie que le chemin correspond réellement à l'environnement du compte concerné et se trouve dans le répertoire autorisé de Roomify.

Ne supprime jamais un dossier arbitraire fourni par le frontend.

Vérifie dans la documentation officielle de Codex où les identifiants d'un compte sont stockés (fichier dans le dossier de configuration ou trousseau du système, et si cela est configurable). L'isolation de deux comptes doit être PROUVÉE par un test réel avec deux comptes sous Windows, pas seulement supposée parce que les dossiers sont différents. Si le trousseau du système est partagé entre les comptes et ne peut pas être isolé officiellement, dis-le-moi clairement et propose les solutions officielles possibles, sans contournement.

================================================== 15. PERSISTANCE SQLITE ET MIGRATIONS
==================================================

Utilise SQLite pour la persistance des métadonnées des comptes.

Analyse les migrations existantes avant d'en créer de nouvelles.

Prévois une migration propre depuis la version 0.1.1.

La migration doit :

- conserver les paramètres existants ;
- conserver les données existantes ;
- créer les structures nécessaires ;
- éviter les duplications ;
- préserver l'intégrité de la base ;
- être transactionnelle lorsque cela est possible ;
- gérer proprement les erreurs.

Utilise des contraintes adaptées :

- identifiants uniques ;
- clés étrangères lorsque cela est pertinent ;
- champs obligatoires ;
- valeurs par défaut ;
- index utiles.

Ne stocke pas de jetons d'authentification dans SQLite.

Ne stocke pas de clés API en clair dans SQLite.

Ne stocke pas de mots de passe dans SQLite.

La base doit uniquement contenir les métadonnées et les références nécessaires.

Après redémarrage de Roomify, les comptes doivent réapparaître avec :

- leur nom ;
- leur fournisseur ;
- leur ordre ;
- leur méthode de connexion ;
- leur environnement associé.

L'état réel de connexion doit être revérifié lorsque cela est nécessaire.

Un état "Connecté" enregistré dans la base ne constitue pas à lui seul une preuve que le compte est encore connecté.

================================================== 16. STOCKAGE SÉCURISÉ DES SECRETS
==================================================

Pour les clés API officiellement prises en charge, utilise le mécanisme keyring déjà prévu dans la stack.

Sous Windows, utilise le stockage sécurisé natif pris en charge par cette bibliothèque.

Les secrets doivent être associés à un identifiant de compte stable.

La base SQLite peut conserver une référence vers un secret, mais jamais sa valeur en clair.

Les secrets ne doivent pas apparaître dans :

- les stores Zustand persistants ;
- localStorage ;
- sessionStorage ;
- les journaux ;
- les rapports de diagnostic ;
- les messages d'erreur ;
- les commits ;
- les fichiers de configuration exportés ;
- les captures de tests ;
- les événements Tauri non nécessaires.

Lorsqu'une clé API est saisie :

- utilise un champ masqué ;
- prévois un bouton afficher/masquer ;
- ne la conserve pas inutilement dans le frontend ;
- transmets-la au backend uniquement lorsque nécessaire ;
- stocke-la de manière sécurisée ;
- efface les références temporaires lorsque possible.

Une fois la clé enregistrée, l'interface doit uniquement indiquer qu'une clé est configurée.

Ne renvoie pas sa valeur complète au frontend.

Si le stockage sécurisé Windows est indisponible, affiche une erreur claire.

Ne bascule pas silencieusement vers un stockage en clair.

Pour les connexions par compte, laisse les outils officiels gérer leurs propres informations d'authentification.

================================================== 17. GESTION DES ÉTATS DE CONNEXION
==================================================

Crée un modèle d'état explicite.

Exemples d'états :

- NotConfigured ;
- Checking ;
- AuthenticationRequired ;
- Authenticating ;
- Connected ;
- Disconnected ;
- Expired ;
- Cancelled ;
- ToolMissing ;
- ToolIncompatible ;
- Unavailable ;
- Error ;
- Unknown.

Adapte les noms à l'architecture existante.

Évite de représenter l'ensemble du cycle de vie avec un simple booléen isConnected.

L'état doit permettre au frontend de comprendre précisément ce qui se passe.

Exemples d'affichage :

"Vérification de la connexion..."

"Connexion en cours..."

"Connecté"

"Une nouvelle authentification est nécessaire"

"Codex est introuvable"

"Impossible de vérifier la connexion"

"Connexion annulée"

Distingue :

- une absence de connexion ;
- une impossibilité de vérifier la connexion ;
- une erreur de l'outil ;
- une erreur réseau ;
- une version incompatible ;
- une authentification annulée ;
- une authentification expirée.

Ne considère pas automatiquement un compte comme déconnecté à cause d'une erreur réseau temporaire.

Prévois une gestion cohérente des transitions entre états.

Empêche les opérations concurrentes incompatibles sur un même compte.

================================================== 18. ASSISTANT D'AJOUT DE COMPTE
==================================================

Crée un assistant d'ajout de compte moderne, cohérent et réellement fonctionnel.

L'assistant doit être accessible depuis :

- la barre latérale ;
- la page Comptes ;
- le catalogue des fournisseurs ;
- les états vides pertinents.

Parcours proposé :

ÉTAPE 1 — Choisir un fournisseur

Afficher les fournisseurs disponibles et ceux prévus pour plus tard.

ÉTAPE 2 — Vérifier les prérequis

Vérifier que l'outil officiel est installé et compatible.

Si nécessaire, proposer une assistance à l'installation.

ÉTAPE 3 — Choisir une méthode de connexion

Pour Codex, afficher en priorité la connexion officielle avec un compte ChatGPT.

Afficher la clé API comme option secondaire uniquement si elle est officiellement prise en charge.

ÉTAPE 4 — Personnaliser le compte

Permettre de saisir un nom personnalisé.

Proposer un nom par défaut cohérent.

Ne pas demander d'informations inutiles.

ÉTAPE 5 — Connexion

Créer l'environnement isolé nécessaire.

Lancer le mécanisme officiel d'authentification.

Afficher les instructions adaptées au mécanisme utilisé.

Si un navigateur doit s'ouvrir, informer clairement l'utilisateur.

ÉTAPE 6 — Vérification

Vérifier officiellement que la connexion a réussi.

Ne pas se contenter du fait que le navigateur s'est ouvert.

Ne pas se contenter d'un délai écoulé.

ÉTAPE 7 — Finalisation

Afficher un récapitulatif :

- fournisseur ;
- nom du compte ;
- méthode de connexion ;
- état réel ;
- informations supplémentaires disponibles.

Ajouter le compte au gestionnaire.

Permettre de revenir à la page Comptes.

L'assistant doit gérer correctement :

- le retour à l'étape précédente ;
- l'annulation ;
- la fermeture ;
- les erreurs ;
- les tentatives répétées ;
- les interruptions ;
- les timeouts ;
- les connexions abandonnées.

Si un environnement temporaire a été créé pour une connexion annulée, nettoie-le uniquement lorsqu'il est sûr de le faire.

Évite les comptes fantômes ou les dossiers orphelins.

================================================== 19. CONNEXION OFFICIELLE À CODEX
==================================================

Implémente réellement l'intégration Codex.

Le parcours attendu est le suivant :

1. L'utilisateur ouvre Roomify.
2. Il clique sur "Ajouter un compte".
3. Il sélectionne OpenAI Codex.
4. Roomify vérifie les prérequis.
5. Il sélectionne la connexion avec ChatGPT.
6. Roomify crée un environnement isolé.
7. Roomify lance l'authentification officielle.
8. L'utilisateur effectue sa connexion via le mécanisme officiel.
9. Roomify vérifie le résultat.
10. Le compte apparaît dans Roomify.
11. Le compte reste disponible après redémarrage.

La connexion ne doit pas nécessiter de manipuler manuellement les fichiers d'authentification.

Elle ne doit pas nécessiter de copier un jeton.

Elle ne doit pas nécessiter de fournir une clé API lorsque la connexion officielle par compte fonctionne.

Si le mécanisme officiel nécessite une intervention manuelle, présente des instructions claires dans Roomify.

Ne fais pas semblant d'avoir automatisé une étape qui nécessite une action utilisateur.

================================================== 20. GESTIONNAIRE DE PROCESSUS
==================================================

Crée ou complète un gestionnaire générique des processus enfants.

Ce gestionnaire doit pouvoir :

- lancer un processus ;
- associer un processus à un compte ;
- associer un processus à un fournisseur ;
- définir son environnement ;
- récupérer son code de sortie ;
- gérer les timeouts ;
- gérer les annulations ;
- suivre son état ;
- récupérer les sorties nécessaires ;
- nettoyer les ressources.

Prends en compte les particularités de Windows.

Évite l'apparition de consoles noires inutiles derrière Roomify.

Cependant, si un mécanisme officiel exige réellement un terminal interactif, ne le masque pas au détriment de son fonctionnement.

Utilise un mode adapté à chaque opération.

Le gestionnaire doit éviter :

- les processus orphelins ;
- les processus bloqués ;
- les lancements multiples involontaires ;
- les conflits entre comptes ;
- les fuites de handles ;
- les accumulations de mémoire ;
- les sorties non bornées.

Lors de la fermeture de Roomify, traite proprement les processus dont Roomify est propriétaire.

Ne termine pas arbitrairement tous les processus Codex présents sur l'ordinateur.

L'utilisateur peut utiliser Codex indépendamment de Roomify.

Seuls les processus appartenant à Roomify et concernés par l'opération doivent être manipulés.

Prévois des mécanismes adaptés aux futures sessions longues, sans implémenter les conversations de ce jalon.

================================================== 21. PAGE DE GESTION DES COMPTES
==================================================

Crée une véritable page "Comptes".

Elle doit être accessible depuis la navigation principale.

Cette page doit permettre de consulter et gérer tous les comptes configurés.

Prévois :

- un titre clair ;
- une description courte ;
- un bouton "Ajouter un compte" ;
- une recherche ;
- un filtre par fournisseur ;
- un filtre par état ;
- une liste ou grille cohérente ;
- un état vide ;
- des états de chargement ;
- des états d'erreur.

Chaque compte doit pouvoir afficher :

- l'icône du fournisseur ;
- le nom personnalisé ;
- le nom du fournisseur ;
- la méthode de connexion ;
- l'état actuel ;
- la dernière vérification ;
- la dernière activité si disponible ;
- les informations officielles disponibles ;
- un menu d'actions.

Actions possibles :

- Renommer ;
- Vérifier la connexion ;
- Reconnecter ;
- Déconnecter ;
- Activer ou désactiver ;
- Réorganiser ;
- Afficher les détails ;
- Supprimer.

Les actions doivent être adaptées à l'état du compte.

Exemple :

Un compte déjà déconnecté ne doit pas proposer une déconnexion inutile.

Un compte dont l'outil est introuvable doit proposer une action adaptée.

Un compte en cours d'authentification doit proposer une annulation lorsque celle-ci est possible.

Les actions indisponibles doivent être clairement identifiées.

Ne crée pas de boutons purement décoratifs qui semblent fonctionnels.

================================================== 22. DÉTAILS D'UN COMPTE
==================================================

Prévois une vue détaillée pour chaque compte.

Cette vue peut être une page, un panneau latéral ou une fenêtre modale, selon ce qui s'intègre le mieux à l'interface existante.

Elle doit pouvoir afficher :

- nom personnalisé ;
- fournisseur ;
- identifiant local ;
- méthode d'authentification ;
- état de connexion ;
- date d'ajout ;
- dernière vérification ;
- dernière activité ;
- version de l'outil ;
- état de disponibilité ;
- capacités prises en charge ;
- informations officielles supplémentaires ;
- diagnostics non sensibles.

Prévois éventuellement une action permettant d'ouvrir le dossier de configuration du compte dans l'explorateur Windows.

Cette action doit être clairement identifiée et ne doit pas afficher le contenu des fichiers d'authentification dans Roomify.

Aucun jeton, mot de passe ou secret ne doit être visible.

Si certaines informations sont indisponibles, affiche un état honnête.

Ne génère pas de fausses informations de compte.

================================================== 23. RENOMMAGE ET RÉORGANISATION
==================================================

L'utilisateur doit pouvoir renommer un compte.

Le renommage doit :

- modifier uniquement son nom affiché ;
- conserver son identifiant ;
- conserver son environnement ;
- conserver son authentification ;
- conserver ses références de secrets.

Valide la saisie.

Empêche les noms vides ou excessivement longs.

Gère correctement les caractères Unicode.

Permets également de réorganiser les comptes.

Tu peux utiliser un système de glisser-déposer si celui-ci est fiable et accessible.

Prévois une alternative utilisable au clavier ou via des actions explicites.

L'ordre doit être sauvegardé dans SQLite.

Il doit être conservé après redémarrage.

================================================== 24. DÉCONNEXION D'UN COMPTE
==================================================

La déconnexion doit utiliser le mécanisme officiel du fournisseur.

Elle doit cibler uniquement le compte sélectionné.

Elle ne doit pas supprimer automatiquement le compte de Roomify.

Après déconnexion :

- le compte reste visible ;
- son état est mis à jour ;
- son nom est conservé ;
- ses métadonnées sont conservées ;
- l'utilisateur peut le reconnecter.

La déconnexion doit être distinguée de la suppression.

Si une déconnexion officielle n'est pas disponible pour une méthode d'authentification, documente la limitation et propose uniquement un comportement sûr et officiellement compatible.

================================================== 25. SUPPRESSION D'UN COMPTE
==================================================

La suppression doit nécessiter une confirmation explicite.

Le dialogue doit expliquer ce qui sera supprimé :

- la configuration locale du compte dans Roomify ;
- ses métadonnées ;
- son environnement isolé lorsque demandé ;
- ses références de secrets ;
- ses secrets stockés par Roomify.

Ne supprime pas le compte ChatGPT lui-même.

Ne supprime pas le compte OpenAI distant.

Ne supprime pas les configurations globales d'autres outils.

Ne supprime pas les données des autres comptes.

Si une suppression complète de l'environnement local est proposée, indique clairement ses conséquences.

Gère les erreurs partielles.

Si une opération échoue, ne présente pas automatiquement la suppression comme réussie.

Évite de laisser un compte actif dans la base alors que son environnement a été supprimé sans possibilité de récupération.

Prévois une stratégie de nettoyage et de récupération cohérente.

================================================== 26. INTÉGRATION À LA BARRE LATÉRALE
==================================================

La barre latérale actuelle doit évoluer pour afficher les comptes configurés.

Prévois une section "Comptes".

Elle doit pouvoir afficher :

- les comptes disponibles ;
- leurs icônes ;
- leurs noms ;
- un indicateur d'état discret ;
- un bouton d'ajout ;
- un accès au gestionnaire complet.

Lorsque plusieurs comptes sont configurés, l'affichage doit rester lisible.

Prévois le défilement lorsque nécessaire.

Gère les noms longs avec une troncature propre et un moyen d'afficher le nom complet.

Évite de transformer la barre latérale en tableau de bord surchargé.

Le sélectionneur de compte destiné aux futures conversations peut être préparé visuellement ou architecturalement, mais ne doit pas laisser croire que les conversations fonctionnent déjà.

Ne rends pas le champ de conversation actif artificiellement.

================================================== 27. TABLEAU DE BORD ET INFORMATIONS DISPONIBLES
==================================================

Le gestionnaire de comptes doit donner une vue d'ensemble utile.

Tu peux afficher des indicateurs réels tels que :

- nombre total de comptes ;
- nombre de comptes connectés ;
- nombre de fournisseurs configurés ;
- nombre de comptes nécessitant une intervention.

Ces valeurs doivent provenir des données réelles.

N'affiche pas de fausses statistiques.

N'affiche pas de consommation fictive.

N'affiche pas de pourcentage de quota inventé.

N'affiche pas de type d'abonnement supposé.

Si les informations de consommation ou de limites ne sont pas officiellement accessibles, indique qu'elles ne sont pas disponibles.

La détection des limites pendant une conversation et le basculement de compte appartiennent au jalon 5.

================================================== 28. FOURNISSEURS PERSONNALISÉS
==================================================

Prépare les fondations du système de fournisseurs personnalisés.

L'objectif est de pouvoir définir un fournisseur supplémentaire à partir d'un fichier de configuration validé.

Prévois un format versionné, documenté et extensible.

Il doit pouvoir représenter, selon les fonctionnalités effectivement prises en charge :

- la version du schéma ;
- l'identifiant ;
- le nom ;
- la description ;
- le type d'intégration ;
- les capacités ;
- les méthodes d'authentification ;
- les prérequis ;
- les métadonnées nécessaires.

Utilise un schéma strict.

Rejette les configurations invalides.

Prévois des messages d'erreur compréhensibles.

Un fichier de configuration ne doit pas pouvoir exécuter automatiquement du code arbitraire à son importation.

Ne considère pas un fichier de configuration comme une source de confiance.

N'autorise pas une configuration importée à :

- lire arbitrairement les fichiers de l'utilisateur ;
- accéder aux secrets des autres fournisseurs ;
- modifier les permissions Tauri ;
- exécuter silencieusement des scripts ;
- supprimer des fichiers ;
- lancer automatiquement des commandes dangereuses.

Si une future intégration personnalisée nécessite de lancer un exécutable, elle devra disposer d'un mécanisme explicite de confiance et d'autorisation.

Pour ce jalon, implémente au minimum :

- le modèle de configuration ;
- sa validation ;
- le registre associé ;
- la documentation ;
- un exemple non sensible ;
- les tests de validation.

L'intégration complète et la démonstration opérationnelle pourront être finalisées au jalon 6.

Ne présente pas un fournisseur personnalisé comme entièrement fonctionnel si seules ses fondations sont présentes.

================================================== 29. DESIGN ET QUALITÉ DE L'INTERFACE
==================================================

Même si la refonte graphique complète est prévue au jalon 7, je veux que les nouvelles interfaces soient propres, modernes et agréables à utiliser.

Conserve pour le moment la direction artistique actuelle de Roomify :

- thème sombre ;
- noir ;
- anthracite ;
- gris ;
- blanc ;
- verre fumé ;
- transparence maîtrisée ;
- typographie cohérente ;
- animations fluides ;
- interface desktop moderne.

Je ne veux pas d'une interface qui ressemble à un site web administratif générique.

Je ne veux pas non plus d'une accumulation de cartes énormes, de badges colorés, de dégradés inutiles et d'effets visuels incohérents.

Privilégie :

- une hiérarchie visuelle claire ;
- des espacements cohérents ;
- des composants réutilisables ;
- des bordures discrètes ;
- des transitions courtes ;
- des états de survol propres ;
- des menus contextuels soignés ;
- des dialogues modernes ;
- des icônes homogènes ;
- une densité d'information adaptée à un logiciel desktop.

Utilise les composants et les tokens existants lorsqu'ils sont adaptés.

Si tu dois créer de nouveaux composants, rends-les réutilisables.

Ne crée pas un design différent pour chaque écran.

================================================== 30. CHAMPS DE SAISIE ET COMPOSANTS
==================================================

Porte une attention particulière aux composants interactifs.

Je ne veux pas de champs HTML bruts qui cassent complètement le design.

Les éléments suivants doivent être cohérents avec l'application :

- inputs ;
- champs de recherche ;
- champs de mots de passe ;
- sélecteurs ;
- menus déroulants ;
- boutons ;
- interrupteurs ;
- cases à cocher ;
- menus contextuels ;
- dialogues de confirmation ;
- infobulles ;
- notifications ;
- barres de progression ;
- indicateurs de chargement.

Chaque composant doit gérer :

- l'état normal ;
- le survol ;
- le focus ;
- l'état actif ;
- l'état désactivé ;
- l'état d'erreur ;
- l'état de chargement lorsque nécessaire.

Les contours de focus doivent être visibles et cohérents.

Ne sacrifie pas l'accessibilité au profit de l'esthétique.

Ne supprime pas les comportements clavier natifs sans fournir une alternative.

================================================== 31. ANIMATIONS ET MICRO-INTERACTIONS
==================================================

Utilise Motion lorsque cela apporte une réelle amélioration.

Exemples :

- ouverture de l'assistant ;
- transition entre les étapes ;
- apparition d'un compte ;
- ouverture d'un menu ;
- changement d'état ;
- ouverture d'un panneau ;
- affichage d'une notification ;
- réorganisation des comptes.

Les animations doivent être :

- rapides ;
- fluides ;
- discrètes ;
- cohérentes ;
- non bloquantes.

Évite les animations excessives.

Évite les rebonds permanents.

Évite les effets 3D inutiles pour ce jalon.

Respecte les préférences de réduction des animations lorsque l'infrastructure actuelle le permet.

L'objectif reste une application réactive et agréable.

================================================== 32. ÉTATS VIDES, CHARGEMENTS ET ERREURS
==================================================

Chaque nouvelle page doit disposer d'états adaptés.

Exemple d'état vide :

"Aucun compte connecté"

"Ajoutez un compte pour commencer à configurer vos assistants IA."

Bouton :

"Ajouter un compte"

Lors d'une vérification, utilise un indicateur de chargement adapté.

Évite de bloquer toute l'application pour une opération qui concerne un seul compte.

Lors d'une erreur, affiche :

- ce qui s'est passé ;
- ce que l'utilisateur peut faire ;
- une action de réessai lorsque pertinente ;
- éventuellement des détails techniques accessibles séparément.

Ne présente pas les erreurs brutes de Rust, Tauri ou d'une CLI directement comme seul message utilisateur.

Prévois des messages compréhensibles en français.

Les détails techniques peuvent être disponibles dans une section de diagnostic non sensible.

================================================== 33. ARCHITECTURE FRONTEND
==================================================

Organise les nouvelles fonctionnalités dans des modules cohérents.

Sépare :

- les composants graphiques ;
- les pages ;
- les types ;
- les stores ;
- les services Tauri ;
- les hooks ;
- les fonctions utilitaires ;
- les traductions.

Utilise Zustand pour l'état applicatif lorsque cela est pertinent.

Ne duplique pas inutilement les données du backend.

SQLite doit rester la source de vérité pour les métadonnées persistantes.

Le frontend doit utiliser des types explicites.

Évite :

- les any inutiles ;
- les objets non typés ;
- les chaînes d'état dispersées ;
- les appels Tauri dupliqués partout ;
- les composants gigantesques ;
- la logique métier complexe directement dans les composants.

Centralise les appels au backend.

Les types échangés entre Rust et TypeScript doivent rester cohérents.

Utilise une stratégie claire pour les événements asynchrones.

Si une opération est terminée dans le backend, le frontend doit pouvoir actualiser son état correctement.

Évite les abonnements d'événements qui ne sont jamais nettoyés.

================================================== 34. COMMANDES TAURI ET COMMUNICATION BACKEND
==================================================

Prévois des commandes Tauri génériques pour les opérations nécessaires.

Exemples conceptuels :

- list_providers
- get_provider_details
- detect_provider_tool
- list_accounts
- get_account
- create_account
- rename_account
- reorder_accounts
- begin_authentication
- cancel_authentication
- check_account_status
- reconnect_account
- disconnect_account
- remove_account
- get_account_diagnostics
- validate_custom_provider

Adapte les noms aux conventions existantes.

Toutes les commandes doivent :

- valider leurs entrées ;
- vérifier les identifiants ;
- vérifier l'existence des ressources ;
- retourner des erreurs structurées ;
- respecter les permissions ;
- éviter les blocages ;
- éviter les fuites de secrets.

Le frontend ne doit pas pouvoir demander au backend d'exécuter n'importe quelle commande système.

Évite les interfaces génériques dangereuses du type :

execute_arbitrary_command(command)

Les opérations système doivent être limitées à des actions contrôlées.

Le backend doit résoudre lui-même les chemins et les arguments sensibles.

================================================== 35. SÉCURITÉ TAURI
==================================================

Analyse les permissions Tauri existantes.

Applique le principe du moindre privilège.

N'accorde pas au frontend un accès global :

- au système de fichiers ;
- au shell ;
- aux processus ;
- aux secrets ;
- aux commandes système.

Les nouvelles permissions doivent être strictement nécessaires.

Ne désactive pas les protections de sécurité pour faciliter le développement.

Ne rends pas la Content Security Policy inutilement permissive.

Vérifie les risques liés :

- aux entrées utilisateur ;
- aux chemins ;
- aux fichiers importés ;
- aux événements ;
- aux commandes IPC ;
- aux sorties des processus ;
- aux liens externes.

Les sorties d'une CLI doivent être traitées comme des données non fiables.

Elles ne doivent pas être interprétées comme du HTML ou du code exécutable.

================================================== 36. JOURNAUX ET DIAGNOSTICS
==================================================

Utilise tracing pour les journaux techniques.

Prévois des événements utiles concernant :

- la détection d'un fournisseur ;
- la création d'un compte ;
- le lancement d'une authentification ;
- l'annulation ;
- la vérification ;
- les erreurs ;
- les changements d'état ;
- la suppression ;
- les migrations.

Les journaux doivent permettre de comprendre un problème sans exposer de secrets.

Ne journalise pas intégralement les sorties d'une commande d'authentification.

Ne journalise pas les variables d'environnement sensibles.

Ne journalise pas les clés API.

Ne journalise pas les jetons.

Ne journalise pas les codes d'authentification temporaires.

Prévois une stratégie de masquage des informations sensibles.

Les diagnostics exportables, s'ils existent, doivent être nettoyés.

Les journaux doivent avoir une taille raisonnable.

Ne laisse pas les fichiers de logs grossir indéfiniment.

================================================== 37. CORRECTIONS DU SYSTÈME DE MISE À JOUR
==================================================

Le système de mise à jour de la version 0.1.1 fonctionne réellement sur mon PC.

Cependant, ton précédent compte rendu a identifié une faiblesse :

Certaines erreurs de réponse du serveur peuvent être interprétées comme :

"Aucune mise à jour disponible"

Corrige ce comportement pendant ce jalon.

Distingue clairement :

- aucune nouvelle version disponible ;
- absence de connexion Internet ;
- serveur inaccessible ;
- réponse HTTP invalide ;
- manifeste invalide ;
- signature invalide ;
- téléchargement interrompu ;
- erreur d'installation ;
- autre erreur technique.

Utilise des erreurs structurées lorsque les API disponibles le permettent.

Évite de dépendre uniquement d'une comparaison fragile du texte des erreurs.

Si le plugin Tauri ne fournit pas toutes les informations nécessaires, documente les limites et utilise une stratégie compatible avec ses API officielles.

Ne modifie pas inutilement un système de mise à jour déjà fonctionnel.

Conserve :

- la vérification au lancement ;
- la vérification périodique ;
- la vérification manuelle ;
- la confirmation ;
- la progression ;
- la vérification de signature ;
- le redémarrage après installation.

Teste les régressions.

================================================== 38. CLÉ PRIVÉE DE SIGNATURE
==================================================

Un point de sécurité reste ouvert depuis les précédents jalons.

Tu as précédemment généré une paire de clés pour signer les mises à jour Tauri.

La clé privée est actuellement configurée dans les secrets GitHub.

Tu avais également mentionné une copie temporaire dans ton environnement de développement cloud.

Je veux que tu vérifies, dans la limite des accès réellement disponibles :

- si une copie temporaire existe encore ;
- si son mot de passe est encore présent dans un fichier temporaire ;
- si une clé privée apparaît dans le dépôt ;
- si une clé privée apparaît dans l'historique Git ;
- si une clé privée apparaît dans les fichiers de configuration ;
- si des journaux accessibles contiennent des informations sensibles.

Supprime les copies temporaires dont tu as la maîtrise lorsqu'elles ne sont plus nécessaires.

Ne supprime pas les secrets GitHub nécessaires aux releases.

Ne change pas la clé publique de l'application pendant ce jalon.

Ne régénère pas une nouvelle paire sans mon autorisation.

Ne fais jamais apparaître la valeur de la clé ou du mot de passe dans ton compte rendu.

Si tu n'as pas accès à l'ancien environnement cloud, dis-le clairement.

Ne prétends pas avoir supprimé une copie à laquelle tu n'as pas accès.

Rappelle-moi que je dois générer et sauvegarder moi-même une nouvelle paire de clés avant la diffusion large de Roomify.

================================================== 39. CONDITIONS D'UTILISATION DES FOURNISSEURS
==================================================

Roomify doit respecter les mécanismes et conditions d'utilisation des fournisseurs.

L'architecture multi-comptes ne doit pas être conçue comme un mécanisme de contournement des quotas.

Elle doit permettre de gérer des comptes légitimement utilisés, dans la mesure autorisée par les fournisseurs.

Vérifie les éventuelles restrictions documentées concernant :

- la connexion de plusieurs comptes ;
- l'utilisation d'une CLI depuis une application tierce ;
- l'automatisation ;
- la redistribution ;
- l'utilisation des abonnements ;
- les limites d'utilisation.

Si une restriction importante existe, signale-la.

Ne mets pas en place de contournement technique.

Le basculement automatique reste désactivé par défaut dans la conception générale de Roomify et ne doit pas être implémenté dans ce jalon.

================================================== 40. INTERNATIONALISATION
==================================================

Conserve le système i18next existant.

Toutes les nouvelles chaînes utilisateur doivent être intégrées proprement aux traductions.

Le français reste la langue principale.

Évite de disperser des textes en dur dans les composants.

Prépare les clés de traduction de manière cohérente pour permettre l'ajout ou la finalisation de l'anglais.

Ne mélange pas inutilement des termes anglais et français dans l'interface.

Les noms officiels des fournisseurs et des outils peuvent évidemment rester dans leur forme originale.

================================================== 41. ACCESSIBILITÉ
==================================================

Les nouvelles interfaces doivent être utilisables au clavier.

Prévois :

- une navigation logique avec Tab ;
- des états de focus visibles ;
- des labels pour les champs ;
- des noms accessibles pour les boutons à icône ;
- une fermeture cohérente des dialogues ;
- une gestion correcte du focus dans les fenêtres modales ;
- des messages d'erreur associés aux champs concernés ;
- un contraste suffisant.

Les états ne doivent pas être représentés uniquement par une couleur.

Exemple :

Un compte connecté doit pouvoir afficher un indicateur visuel accompagné d'un texte ou d'un libellé accessible.

================================================== 42. PERFORMANCES ET STABILITÉ
==================================================

Roomify doit rester léger et réactif.

Ne lance pas de processus de vérification à chaque rendu React.

Ne lance pas une détection complète des outils à chaque changement de page.

Évite les boucles de vérification trop fréquentes.

Prévois une stratégie de rafraîchissement raisonnable :

- au lancement ;
- après une authentification ;
- après une déconnexion ;
- après une installation ;
- à la demande ;
- éventuellement lors d'une action nécessitant un état récent.

Utilise des limites de concurrence adaptées.

Si plusieurs comptes existent, ne lance pas un nombre illimité de processus simultanément.

Les opérations longues doivent rester asynchrones.

La fenêtre principale doit rester utilisable pendant :

- une détection ;
- une authentification ;
- une vérification ;
- une installation assistée ;
- une opération de nettoyage.

Évite les fuites mémoire et les processus orphelins.

================================================== 43. TESTS BACKEND
==================================================

Ajoute des tests Rust pertinents.

Les tests doivent notamment couvrir :

- l'enregistrement des fournisseurs ;
- la résolution d'un fournisseur ;
- les identifiants invalides ;
- les fournisseurs inconnus ;
- les capacités ;
- la création de comptes ;
- le renommage ;
- la réorganisation ;
- la suppression ;
- la persistance ;
- les migrations ;
- l'isolation des chemins ;
- les collisions ;
- les transitions d'état ;
- la validation des configurations personnalisées ;
- la gestion des erreurs ;
- les timeouts ;
- les annulations ;
- le masquage des secrets.

Utilise des adaptateurs simulés pour tester les comportements génériques sans nécessiter de vrais comptes.

Les simulations doivent être réservées aux tests.

Ne laisse pas un fournisseur simulé apparaître comme un vrai fournisseur connecté dans la version de production.

Les tests ne doivent pas nécessiter de vrais identifiants ChatGPT dans GitHub Actions.

Ne stocke aucun compte de test réel dans le dépôt.

================================================== 44. TESTS D'ISOLATION
==================================================

Ajoute des tests spécifiques à l'isolation des comptes.

Scénarios minimum :

TEST A

Créer deux comptes pour le même fournisseur.

Vérifier que leurs identifiants sont différents.

Vérifier que leurs environnements sont différents.

TEST B

Renommer le compte A.

Vérifier que le compte B n'est pas modifié.

TEST C

Modifier une métadonnée du compte A.

Vérifier que le compte B n'est pas modifié.

TEST D

Supprimer le compte A.

Vérifier que les données du compte B existent toujours.

TEST E

Simuler une authentification sur le compte A.

Vérifier que le processus reçoit uniquement l'environnement du compte A.

TEST F

Simuler deux authentifications concurrentes.

Vérifier l'absence de mélange entre les environnements.

TEST G

Simuler une déconnexion du compte A.

Vérifier que l'état du compte B reste inchangé.

TEST H

Fermer et rouvrir le stockage.

Vérifier la persistance des comptes et de leur ordre.

TEST I

Tenter d'utiliser un chemin invalide ou extérieur au répertoire autorisé.

Vérifier que l'opération est rejetée.

TEST J

Simuler un timeout ou une annulation.

Vérifier que les ressources sont correctement nettoyées.

Les tests simulés ne remplacent pas la validation réelle avec deux comptes Codex sous Windows.

Distingue clairement ces deux niveaux de validation.

================================================== 45. TESTS FRONTEND
==================================================

Ajoute des tests frontend pour les nouveaux comportements importants.

Teste notamment :

- l'affichage du catalogue ;
- les fournisseurs indisponibles ;
- l'état vide des comptes ;
- l'ajout d'un compte ;
- la navigation dans l'assistant ;
- la validation des champs ;
- l'annulation ;
- les erreurs ;
- les états de chargement ;
- les états de connexion ;
- le renommage ;
- la suppression avec confirmation ;
- les filtres ;
- la recherche ;
- l'affichage conditionnel des capacités ;
- la mise à jour de l'interface après une opération backend.

Teste également les régressions des fonctionnalités existantes.

Ne supprime pas les tests précédents simplement parce qu'ils deviennent gênants.

Adapte-les lorsque les changements sont légitimes.

================================================== 46. VALIDATION VISUELLE
==================================================

Inspecte visuellement les nouvelles interfaces.

Si ton environnement permet de lancer le frontend ou l'application, utilise les outils de capture et d'inspection disponibles.

Vérifie au minimum :

- la page Comptes ;
- le catalogue des fournisseurs ;
- l'assistant d'ajout ;
- les différents états de connexion ;
- les menus contextuels ;
- les dialogues de confirmation ;
- les champs de saisie ;
- les notifications ;
- les états vides ;
- les erreurs ;
- la barre latérale.

Teste plusieurs tailles de fenêtre.

Vérifie que :

- les éléments ne se chevauchent pas ;
- les textes ne débordent pas ;
- les boutons restent accessibles ;
- les dialogues ne dépassent pas la fenêtre ;
- les zones défilantes fonctionnent ;
- les noms longs sont correctement gérés.

Si tu ne peux inspecter que le frontend dans un navigateur, indique-le.

Une capture dans un navigateur ne prouve pas que le rendu natif Tauri sous Windows est identique.

N'annonce pas une validation visuelle Windows que tu n'as pas réellement effectuée.

================================================== 47. DOCUMENTATION
==================================================

Mets à jour la documentation du projet.

Documente :

- l'architecture multi-fournisseurs ;
- le trait ou l'abstraction Provider ;
- le registre ;
- les capacités ;
- les méthodes d'authentification ;
- l'intégration Codex ;
- l'isolation des comptes ;
- la structure des données locales ;
- le stockage sécurisé ;
- les migrations ;
- le système de détection ;
- le gestionnaire de processus ;
- les fournisseurs personnalisés ;
- les limitations connues ;
- les tests.

Prépare un document d'architecture adapté, par exemple :

docs/providers.md

ou complète la documentation existante si elle couvre déjà ces sujets.

Un futur développeur doit pouvoir comprendre comment ajouter un fournisseur sans devoir analyser l'ensemble du projet.

Ajoute les références vers la documentation officielle utilisée.

Mets à jour le README avec les fonctionnalités réellement disponibles dans la version 0.2.0.

Ne présente pas les fonctionnalités des prochains jalons comme déjà terminées.

================================================== 48. CRITÈRES D'ACCEPTATION FONCTIONNELS
==================================================

Le jalon 3 doit permettre le scénario suivant :

1. Installer Roomify v0.2.0.
2. Ouvrir Roomify.
3. Accéder à la page Comptes.
4. Cliquer sur "Ajouter un compte".
5. Sélectionner Codex.
6. Vérifier les prérequis.
7. Choisir la connexion officielle par compte.
8. Connecter un premier compte ChatGPT.
9. Vérifier son état.
10. Ajouter un second compte légitime, lorsque le fournisseur le permet.
11. Vérifier son état.
12. Constater que les deux comptes possèdent des environnements indépendants.
13. Renommer les comptes.
14. Réorganiser les comptes.
15. Fermer Roomify.
16. Relancer Roomify.
17. Retrouver les comptes.
18. Vérifier leur état réel.
19. Déconnecter un compte.
20. Vérifier que l'autre compte n'est pas affecté.
21. Reconnecter le compte déconnecté.
22. Supprimer un compte.
23. Vérifier que l'autre compte reste utilisable.

Ce scénario constitue le test utilisateur principal.

Si les mécanismes officiels de Codex empêchent une partie de ce scénario, ne contourne pas cette limitation.

Documente précisément ce qui est possible et ce qui ne l'est pas.

Le jalon ne doit pas être déclaré entièrement validé avant mon test réel sous Windows.

================================================== 49. CRITÈRES D'ACCEPTATION TECHNIQUES
==================================================

Avant publication, vérifie :

- compilation frontend réussie ;
- vérification TypeScript réussie ;
- lint frontend réussi ;
- formatage Rust conforme ;
- compilation Rust réussie ;
- lint Rust réussi selon les règles du projet ;
- tests frontend réussis ;
- tests Rust réussis ;
- migrations testées ;
- isolation testée ;
- absence de secrets dans les fichiers modifiés ;
- permissions Tauri cohérentes ;
- documentation à jour ;
- versions synchronisées ;
- changelog à jour ;
- workflows GitHub Actions fonctionnels.

Ne masque pas les erreurs de compilation.

Ne désactive pas un lint pour éviter de corriger un problème.

Ne supprime pas un test pertinent pour obtenir artificiellement une CI verte.

Si un contrôle ne peut pas être exécuté dans ton environnement, explique pourquoi et indique comment il sera exécuté dans GitHub Actions.

================================================== 50. RÉGRESSIONS À ÉVITER
==================================================

La version 0.2.0 doit conserver les fonctionnalités opérationnelles de la version 0.1.1.

Vérifie notamment :

- le démarrage de l'application ;
- l'absence de console noire inutile ;
- la navigation ;
- les paramètres ;
- les préférences d'apparence ;
- la persistance existante ;
- la conservation des brouillons déjà prévue ;
- le système de mise à jour ;
- les notifications ;
- les informations de version ;
- l'installateur Windows.

La migration depuis la version 0.1.1 doit être propre.

L'utilisateur ne doit pas avoir à désinstaller Roomify ou supprimer ses données pour passer à la version 0.2.0.

================================================== 51. VERSION ET CHANGELOG
==================================================

La version cible est :

0.2.0

Synchronise tous les fichiers de version concernés.

Utilise les scripts existants de synchronisation lorsque cela est prévu.

Mets à jour le CHANGELOG.

Le changelog doit distinguer :

- Added ;
- Changed ;
- Fixed ;
- Security ;
- Known limitations ;

ou suivre les conventions déjà utilisées par le projet.

Ne mentionne pas des fonctionnalités non implémentées comme des nouveautés disponibles.

Les limitations officielles doivent être documentées.

================================================== 52. GIT ET COMMITS
==================================================

Conserve le dépôt GitHub existant.

Conserve la licence MIT.

Ne modifie pas inutilement les mentions de copyright existantes.

Respecte l'identité Git prévue pour le projet :

Alln13k <chaumetallan@gmail.com>

Vérifie la configuration Git avant de créer les commits.

Utilise des commits Conventional Commits.

Exemples :

feat(providers): add provider registry
feat(accounts): implement isolated account environments
feat(codex): integrate official authentication
feat(ui): add account management interface
fix(updater): distinguish update server errors
test(accounts): cover account isolation
docs(providers): document provider architecture

Adapte les commits au travail réellement réalisé.

Évite un historique composé de modifications incohérentes ou de commits vides.

Ne force-push pas la branche main.

Ne réécris pas l'historique existant sans autorisation.

Ne publie aucun secret.

================================================== 53. COMPILATION WINDOWS ET RELEASE
==================================================

Les releases officielles doivent être compilées par GitHub Actions sur un runner Windows.

Ne publie pas un installateur compilé depuis Linux comme installateur Windows officiel.

Utilise les workflows existants.

Vérifie :

- la compilation Windows ;
- la génération de l'installateur NSIS ;
- la signature Tauri ;
- la génération de latest.json ;
- la cohérence des versions ;
- les fichiers publiés.

La release cible est :

v0.2.0

Elle doit contenir au minimum les artefacts attendus par le système de mise à jour :

- installateur Windows .exe ;
- signature correspondante ;
- latest.json.

Vérifie que le manifeste référence les bons fichiers.

Vérifie que les URLs sont accessibles.

Vérifie que la version annoncée correspond à la version réelle.

Vérifie que la signature correspond à la clé publique actuellement intégrée dans Roomify.

Ne change pas cette clé publique pendant ce jalon.

Le système de mise à jour existant doit pouvoir proposer la version 0.2.0 aux utilisateurs de la version 0.1.1.

Ne considère pas la release comme publiée tant que GitHub ne confirme pas réellement sa publication.

Si le workflow est en cours, indique qu'il est en cours.

S'il échoue, analyse et corrige l'erreur.

Si tes permissions ne permettent pas de pousser, de créer un tag ou de publier une release, indique précisément ce qui bloque.

Ne simule pas une publication.

================================================== 54. COMPTE RENDU FINAL OBLIGATOIRE
==================================================

Lorsque tu as terminé, fournis-moi un compte rendu détaillé et structuré.

Il doit contenir les sections suivantes :

1. RÉSUMÉ

Explique ce qui a été réalisé.

2. ARCHITECTURE

Explique comment fonctionne le système multi-fournisseurs.

Explique comment ajouter un futur fournisseur.

Explique comment les comptes sont isolés.

3. INTÉGRATION CODEX

Explique les mécanismes officiels utilisés.

Indique les versions testées.

Indique les sources officielles consultées.

Indique les limitations éventuelles.

4. FONCTIONNALITÉS DISPONIBLES

Liste les fonctionnalités réellement opérationnelles.

5. FONCTIONNALITÉS NON IMPLÉMENTÉES

Liste ce qui reste prévu pour les futurs jalons.

6. INTERFACE

Décris les nouveaux écrans et parcours.

Fournis des captures si ton environnement le permet.

7. SÉCURITÉ

Explique le stockage des secrets.

Explique l'isolation.

Explique les permissions.

Indique le résultat de la vérification concernant la clé de signature temporaire.

8. TESTS

Indique les commandes réellement exécutées.

Indique les résultats.

Indique le nombre de tests réussis.

Distingue les tests simulés des tests réels.

9. GITHUB

Indique les commits créés.

Indique leur état de publication.

Indique le lien des workflows GitHub Actions.

Indique le lien du tag.

Indique le lien réel de la release.

Indique la liste exacte des artefacts publiés.

10. LIMITATIONS ET PROBLÈMES

Indique les problèmes connus.

Indique les fonctionnalités limitées par les fournisseurs.

Indique les opérations que tu n'as pas pu vérifier.

11. TESTS À EFFECTUER SUR MON PC

Donne-moi une procédure simple, précise et numérotée.

Je dois notamment pouvoir tester :

- la mise à jour 0.1.1 vers 0.2.0 ;
- la détection de Codex ;
- l'installation assistée si nécessaire ;
- la connexion d'un premier compte ;
- la connexion d'un second compte ;
- la persistance ;
- le renommage ;
- la réorganisation ;
- la déconnexion ;
- la reconnexion ;
- la suppression ;
- l'isolation réelle.

12. ÉTAT DU JALON

Distingue explicitement :

- Développé ;
- Testé automatiquement ;
- Compilé sous Windows ;
- Publié ;
- Validé réellement par l'utilisateur.

Ne déclare pas le jalon entièrement validé avant que j'aie effectué les tests réels sur mon PC.

================================================== 55. RÈGLES PERMANENTES
==================================================

Respecte impérativement les règles suivantes :

- Ne repars pas de zéro.
- Ne transforme pas Roomify en wrapper exclusivement dédié à Codex.
- Conserve l'architecture multi-fournisseurs.
- Priorise la connexion officielle par compte.
- Les clés API restent une option secondaire.
- N'utilise aucune API privée.
- Ne manipule aucun jeton interne.
- Ne contourne aucune restriction de fournisseur.
- N'expose aucun secret.
- Ne crée aucune fonctionnalité factice.
- N'invente aucune statistique.
- Ne présente pas une simulation comme une intégration réelle.
- Ne casse pas les fonctionnalités existantes.
- Conserve la licence MIT.
- Respecte mon identité Git.
- Compile les releases officielles sur Windows.
- Vérifie réellement l'état des releases.
- Utilise les skills pertinents disponibles.
- Ne rajoute pas de fonctionnalités hors périmètre sans justification.
- Ne me pose une question que si une décision est réellement bloquante.
- Documente les décisions techniques importantes.
- Sois transparent sur les limites de ton environnement.
- Distingue toujours ce qui est développé, testé et réellement validé.

================================================== 56. INSTRUCTION FINALE
==================================================

Travaille par étapes avec des commits intermédiaires (architecture et base de données, puis intégration Codex, puis interface), et vérifie en fin de parcours que chaque section de ce prompt a bien été traitée, en me listant celles que tu n'as pas pu terminer.

Tu peux maintenant commencer le jalon 3.

Analyse le projet existant, organise ton travail, implémente les fonctionnalités, teste-les, corrige les problèmes rencontrés, documente les changements et prépare la publication officielle de Roomify v0.2.0.

Prends le temps nécessaire pour produire une architecture solide.

Je préfère une implémentation propre, maintenable et sécurisée à une implémentation rapide qui nécessitera une réécriture lors des prochains jalons.

Ce jalon doit constituer la véritable fondation du système multi-fournisseurs de Roomify.

Commence maintenant.
