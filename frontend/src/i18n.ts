import i18n from "i18next";
import { initReactI18next } from "react-i18next";

void i18n.use(initReactI18next).init({
  lng: "fr",
  fallbackLng: "fr",
  interpolation: { escapeValue: false },
  resources: {
    fr: {
      translation: {
        accounts: {
          title: "Comptes",
          description: "Gérez vos comptes et leurs fournisseurs.",
          add: "Ajouter un compte",
          empty: "Aucun compte configuré",
          emptyDescription:
            "Ajoutez un compte pour configurer vos assistants IA.",
          providers: "Fournisseurs",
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
