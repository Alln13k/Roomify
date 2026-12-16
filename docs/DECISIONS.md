## Interface 1.5 · mesures séparées

Captures avec données de test hors du bundle, échantillonnage contrôlé à 16 ms et mesure en temps réel sur un passage distinct. Préserver les contrats natifs. Avant toute nouvelle Room multi-compte, traiter la contradiction entre routage automatique existant et confirmation obligatoire décrite dans [l’audit](ui-v1.5/00-audit.md).

## v1/provider-tools · séparation des capacités

La présence d’une CLI indépendante ne vaut ni authentification ni accès aux fichiers. Un agent tiers passe par un moteur Codex approuvé, une destination fixe et une activation explicite. Le fournisseur doit confirmer la route et les permissions attendues avant le premier message. Les fichiers d’environnement sont bloqués au transfert même quand ils ont déjà un ticket local. L’interface embarque les logos sans accepter d’URL de fournisseur.

## V1 · revue Plan isolée

Une seule revue à la fois et un tour par rôle, sans accès au projet. La réaffectation est bornée aux profils de l'équipe sélectionnée, avant toute réponse, en cas de limite ou de perte de connexion. Aucun contournement d'un refus ou d'une approbation. Les conversations ordinaires restent manuelles. Aucun parcours Codex par clé sur stdin ni modification des trousseaux existants.

Le paquet de test sur v1/hardening est volontairement distinct d'une RC. Ne jamais exposer les clés de signature à ce job.

## V1 · sources de confiance

La stable 0.8.1 remplace le point de départ historique 0.5.0. Une seule série de candidates 1.0, aucune stable automatique. Un catalogue public ne valide jamais à lui seul un compte. Pour OpenRouter, interroger aussi /key. Pour les serveurs locaux sans authentification, un profil par port fixe, aucune clé ni redirection. Les déclarations importées ne choisissent pas d'origine réseau.

## 0.8.0 · distribution

La demande finale d’Allan autorise la stable après les contrôles des quatre architectures. Conserver la rc.2 existante sans manifeste. Gemini utilise le repli texte REST sans CLI ni accès aux fichiers. Les consentements Windows pour les terminaux restent obligatoires.

## Compatibilité permanente · Windows x64, Mac Intel et Linux x64

Allan demande le maintien de la compatibilité dans toutes les sessions. [Contrat permanent](PLATFORMS.md). Les cibles retenues pour les premiers essais sont macOS 13+ Intel (CI macOS 15) et Ubuntu 24.04 amd64 (DEB). Choix techniques du portage : CI native par système, publication séparée des tests, client Codex seul sur Unix, aucune permission de mise à jour Windows sur Unix. La CI commune est réutilisée par le workflow Release. Les binaires Unix restent des artefacts de test sans mise à jour intégrée.

## Décision de travail · consoles officielles

Consentement lié au binaire approuvé et révocable. Claude Code sans outils par profil, Antigravity Plan sur un seul compte en raison du trousseau partagé. Les fils distants ne sont pas repris. Le consentement ne remplace pas les conditions commerciales.

## Ordre rc.2

Allan a confirmé la poursuite avec les autres fournisseurs et l’interface quand une intégration centrale est bloquée. Conserver la séparation des branches et une seule candidate de validation. Les contrôles par processus ne valent pas validation par compte réel.

## Fournisseurs avant skills

Phase sur feat/providers issue de main, indépendante de feat/v0.7.0. Contrat texte strict sans chemin ni argument en JSON, confirmation native à chaque lancement, pas de vérification automatique pour ces programmes. Le contrat impose un client de confiance compatible. Les quatre outils étudiés sont reportés pour les motifs détaillés dans providers.md.

## Phase B · travail intermédiaire

Format portable v1 en clair plafonné à 128 Mio et 1 000 projets. Noms, titres, épingles, dates de discussion et messages uniquement. Exclure chemins, instructions, références, réglages, activités, sessions et comptes. Le texte libre peut contenir des informations privées malgré le filtre. Choix des dossiers via le dialogue natif, import additif et atomique. Un conflit annule tout. Ce format ne restaure ni les fichiers du projet ni le fil fournisseur.

Réutiliser l’index by_conversation et un curseur exclusif sur l’identifiant du message. Garder la hauteur des articles hors champ et les commandes qui ont le focus. Une copie de migration locale conserve les liens de comptes et doit rester privée. Elle ne sert pas de format d’échange. En l’absence de décisions nouvelles explicites, maintenir les restrictions des phases D et F.

Différer les écrans et textes secondaires sans toucher aux contrôles de lancement. Conserver les préférences et la version de base tant qu’aucune candidate n’est prête. Distinguer taille du module initial et taille totale. Utiliser uniquement les compteurs officiels pour une future comparaison authentifiée, soumise à accord sur le budget. Aucune estimation convertie en consommation.

## Phase A · promotion autorisée

Allan déclare oralement « tout passe » sur 0.5.0-rc.1 sous Windows. Conserver les sources et la clé. L’essai de mise à niveau reste distinct. Le [plan](V1_PLAN.md) remplace les anciennes mentions de refonte et de 0.5.1. Répartir les animations en B et la traduction exhaustive en E. Conserver les anciens rapports comme historique.

## 0.5.0 · continuité visuelle

La consigne d’Allan de conserver l’interface de la release 0.4 remplace la demande initiale de refonte. [Principes](design/DA.md). Conserver le schéma 007, les règles de consentement, les protocoles et la clé publique. Valider un seul binaire candidat issu du workflow manuel Windows et attendre l’accord explicite pour la stable.

## Validation 2 · portée des permissions

Allan confirme le fonctionnement de Build avec MXC sur son poste. Sa nouvelle consigne remplace le choix temporaire de RC6. Le processus d’écriture demande explicitement MXC. Aucune modification du profil, aucun choix de backend à effectuer. Le contrôle de configuration avancé reste distinct du flux normal. Le bouton de diagnostic historique est remplacé par un état technique replié uniquement en cas de repli.

Accès complet signifie autonomie dans le projet, jamais accès sans bac à sable à la machine. Double confirmation, consentement natif en mémoire lié à la discussion et au compte, bandeau rouge et retour en Build. L’application refuse les demandes supplémentaires au lieu de les approuver. Aucun passage automatique vers ce mode. L’activité concerne des événements publics et exclut le raisonnement privé. [Détails et limites](providers.md).

## Décision de continuité · 0.4.0

Remplace les décisions antérieures de verrouillage permanent. Une discussion possède plusieurs sessions. Le verrou de génération couvre le changement. À la confirmation du nouveau tour, une transaction clôt le fil précédent et enregistre le nouveau, le modèle et le mode confirmé. Les anciens messages gardent leur session. Un changement vers le compte initial repart lui aussi sur un fil neuf. Aucune réutilisation d’état du fournisseur. Réponses temporaires sensibles toujours exclues. Aucune tentative de contourner les limites. Au plus deux propositions automatiques par heure glissante par discussion, jamais d’envoi automatique.

Résumé local des 40 messages les plus récents, ordre chronologique. Les six derniers restent entiers dans la limite totale de 64 Kio, les précédents sont réduits à un préfixe UTF-8 de 240 octets chacun. Priorité au plus récent. Les motifs suspects font masquer le message entier. Filtre non exhaustif. Instructions et liste des références en plus. Estimation textuelle à quatre octets par jeton, hors contenu que les outils peuvent lire ensuite. Seuil 16 384 réglable dans Paramètres. Le résumé IA explicite utilise un fil Plan séparé avec le texte affiché, sans pièces ni approbation automatique. Le fournisseur peut conserver cet échange. La reprise n’envoie rien avant l’action de l’utilisateur.

# Décisions

- Windows x64 d’abord, Tauri 2/Rust et React/TypeScript/Vite ; garder la possibilité d’un portage. La licence demeure MIT, copyright 2026 Alln13k.
- Connexion officielle par compte prioritaire, clé API facultative, capacités par fournisseur, isolation par profil ; pas de manipulation des jetons internes. Sources et compromis dans [providers.md](providers.md).
- Le jalon 5 remplace la présentation monochrome par Ciel et Nuit, avec suivi du thème Windows.
- La 0.2.0-rc.2 a été essayée avec deux comptes réels avant la stable 0.2.0. La stable actuelle reste 0.3.0.
- L’intégration du jalon 3 acceptait Codex CLI stable dès 0.57.0 avec la 0.2.0-rc.2, choix de compatibilité à réévaluer avec tests. Le statut local des identifiants ne prouve pas une connexion réseau. Aucun quota inventé.
- Clé publique de mise à jour inchangée pour préserver la chaîne de confiance des versions installées. Toute rotation future doit prévoir une migration ; voir [sécurité](SECURITY.md).
- Commits sous Alln13k <chaumetallan@gmail.com>, identité vérifiée sur GitHub pour `83b4122` ; les instructions explicites récentes de l’utilisateur prévalent.

Le jalon 4 se déroule en deux pré-releases manuelles. Aucun accès global de la WebView au disque. La migration 004 ajoute les tables sans réécrire les comptes.

Conversations Codex à partir de 0.173.0 avec protections contrôlées avant envoi. Au jalon 4, lecture seule initiale, approbations humaines du protocole et diff sans restauration automatique. Voir [fournisseurs](providers.md).

## Refonte 0.4.0

- L’ordre de la mission de nuit remplace celui de la feuille initiale. La stable 0.3.0 et la candidate 0.3.1-rc.1 n’ont pas fait l’objet d’une validation utilisateur complète.
- Le sélecteur propose le compte par défaut dans la fiche projet. Enregistrer reste obligatoire et les fils déjà liés restent isolés. La reprise entre comptes appartient au jalon 6.
- Depuis la 0.4.0-rc.3, Plan est initial. Une confirmation par projet remplace la garde globale pour Build. La politique de sécurité reste distincte. Les références externes ne donnent aucune racine supplémentaire.
- Pas de migration supplémentaire. Afficher la date déjà stockée par SQLite. Préférences visuelles et audio locales sans contenu de conversation. Repli visuel en cas de réduction de mouvement ou de GPU lent.
- Transitions par transformation et opacité. Le flou du verre reste statique pour éviter un recalcul animé du filtre. Voir [système visuel](design-system.md).

## Jalon 6 · décisions sur branche

Reprise manuelle exclusivement, avec un nouveau message et un nouveau fil fournisseur. La synthèse extractive locale évite de transmettre le contenu pour produire un résumé avant consentement. Aucun transfert d’identifiant de fil ni de jeton. L’accord porte sur les textes transmis, le destinataire, le dossier et le mode. Aucune relance d’une commande interrompue. Le bandeau à zéro est informatif. L’automatisation pour contourner un plafond n’est pas proposée. Ne pas lancer Claude sous Windows sans confinement ni accepter de conditions commerciales au nom du propriétaire. Voir [étude](providers.md).
