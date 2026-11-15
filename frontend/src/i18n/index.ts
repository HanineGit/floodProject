import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./en.json";
import fr from "./fr.json";

/** Langue d'affichage : préférence de confort conservée localement (aucune donnée sensible). */
function initialLanguage(): "fr" | "en" {
  try {
    return localStorage.getItem("fp-lang") === "en" ? "en" : "fr";
  } catch {
    return "fr";
  }
}

void i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, en: { translation: en } },
  lng: initialLanguage(),
  fallbackLng: "fr",
  interpolation: { escapeValue: false }, // React échappe déjà le texte : aucun HTML n'est injecté
});

export function setLanguage(lng: "fr" | "en"): void {
  void i18n.changeLanguage(lng);
  document.documentElement.lang = lng;
  try {
    localStorage.setItem("fp-lang", lng);
  } catch {
    /* stockage indisponible : la langue reste valable pour la session */
  }
}

export default i18n;
