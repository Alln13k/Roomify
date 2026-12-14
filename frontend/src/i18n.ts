import { english } from "./english";
import { labels } from "./labels";
import { glossary } from "./strings";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

void i18n.use(initReactI18next).init({
  lng: localStorage.getItem("roomify.language") === "en" ? "en" : "fr",
  fallbackLng: "fr",
  interpolation: { escapeValue: false },
  resources: {
    en: { translation: english },
    fr: {
      translation: {
        glossary,
        labels,
        conversation: {
          send: "Envoyer",
          retry: "Réessayer",
          stop: "Arrêter",
          approve: "Accepter",
          decline: "Refuser",
          wait: "Codex travaille…",
          authorization: "Autorisation demandée par Codex",
          message: "Message à Codex",
          history: "Historique indisponible.",
          offline: "Erreur de connexion. Réessayez.",
        },
        projects: {
          open: "Ouvrir un dossier",
          empty: "Aucun projet ouvert",
          failure: "Impossible de charger le projet. Réessayez.",
        },
        accounts: {
          title: "Comptes",
          search: "Rechercher un compte",
          states: "Tous les états",
          noMatch: "Aucun résultat",
          copyInstall: "Copier la commande",
          docs: "Documentation officielle",
          toolMissing: "Outil à vérifier",
          checking: "Vérification en cours…",
          keyring: "Clé absente ou trousseau Windows inaccessible.",
          cancelled: "Connexion annulée.",
          cleanup: "Nettoyage incomplet. Réessayez la suppression.",
          remove: "Supprimer",
          removeInfo:
            "Déconnecter ce compte et supprimer ses réglages, métadonnées et secrets Roomify. Le compte distant est conservé.",
          erase:
            "Effacer aussi définitivement les fichiers locaux de cet environnement isolé",
          details: "Détails",
          created: "Créé le",
          checked: "Dernière vérification",
          used: "Dernière utilisation",
          never: "Jamais",
          quota: "Quota",
          toolDetection: "Détection",
          accountLogin: "Connexion par compte",
          apiKey: "Clé API",
          status: "Vérification",
          logout: "Déconnexion",
          isolatedConfig: "Isolation",
          streaming: "Flux",
          description: "Gérez vos comptes et leurs fournisseurs.",
          add: "Ajouter un compte",
          empty: "Aucun compte configuré",
          emptyDescription:
            "Ajoutez un compte pour configurer vos assistants IA.",
          providers: "Fournisseurs",
          technical: "Détails techniques",
          copy: "Copier",
          copied: "Copié",
          unapproved:
            "Binaire non approuvé. Sélectionnez un chemin de confiance.",
          changedTool: "Vérifiez à nouveau l’outil dans le catalogue.",
          another: "{{total}} déjà configuré(s). Ajoutez un autre compte.",
          chatgpt: "Compte ChatGPT",
          choose: "Choisir",
          displayName: "Nom du compte",
          method: "Méthode de connexion",
          accountMethod: "Compte utilisateur",
          apiMethod: "Clé API personnelle",
          keyLabel: "Clé API",
          showKey: "Afficher la clé",
          hideKey: "Masquer la clé",
          prepare: "Continuer",
          signIn: "Se connecter",
          cancelSignIn: "Annuler la connexion",
          signInInfo: "La connexion officielle s’ouvre dans votre navigateur.",
          signingIn: "Connexion en cours…",
          pending: "Connexion à terminer",
          cleanup_required: "Nettoyage à terminer",
          active: "Statut à vérifier",
          connected: "Connecté",
          credentialsStored: "Identifiants enregistrés, validité non vérifiée",
          authenticationRequired: "Connexion requise",
          unknown: "État indéterminé",
          disconnected: "Déconnecté",
          disabled: "Désactivé",
          check: "Vérifier",
          reconnect: "Reconnecter",
          disconnect: "Déconnecter",
          rename: "Renommer",
          save: "Enregistrer",
          enable: "Activer",
          disable: "Désactiver",
          moveUp: "Monter",
          moveDown: "Descendre",
          operationError:
            "L’opération a échoué. Vérifiez l’outil puis réessayez.",
          invalidName: "Saisissez un nom de 1 à 100 caractères.",
          detect: "Chercher l’outil",
          detecting: "Recherche en cours…",
          confirmTool: "Vérifier cet outil",
          confirmWarning:
            "Vérifiez que cet exécutable provient de l’installation officielle. Roomify l’exécutera uniquement après votre confirmation.",
          noTool:
            "Outil introuvable. Consultez les instructions officielles, puis relancez la recherche.",
          toolError:
            "Opération impossible. Relancez la recherche ou consultez la documentation.",
          cancel: "Annuler",
          close: "Fermer",
          planned: "Bientôt disponible",
          inDevelopment: "En cours de développement",
          unavailable: "Indisponible",
          available: "Disponible",
          unavailableBrowser:
            "La gestion des comptes est disponible dans l’application Windows.",
          error: "Impossible de charger les comptes. Réessayez.",
          retry: "Réessayer",
          loading: "Chargement…",
          noAccount: "Aucun compte",
          count: "{{count}} compte",
          count_other: "{{count}} comptes",
          featuresUnavailable:
            "Informations non disponibles pour ce fournisseur.",
        },
      },
    },
  },
});
export default i18n;
export function uiText<K extends keyof typeof glossary>(key: K) {
  return i18n.t("glossary." + key, {
    defaultValue: glossary[key],
  }) as (typeof glossary)[K];
}
document.documentElement.lang = i18n.language;
export const labelText = (id: keyof typeof labels) => i18n.t("labels." + id);
export const locale = i18n.language === "en" ? "en-US" : "fr-FR";
