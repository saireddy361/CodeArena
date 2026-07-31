import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en/common.json";
import hi from "./locales/hi/common.json";
import te from "./locales/te/common.json";
import ta from "./locales/ta/common.json";
import kn from "./locales/kn/common.json";
import ml from "./locales/ml/common.json";

const savedLang = localStorage.getItem("i18nextLng") || "en";

i18n.use(initReactI18next).init({
  resources: {
    en: { common: en },
    hi: { common: hi },
    te: { common: te },
    ta: { common: ta },
    kn: { common: kn },
    ml: { common: ml },
  },
  lng: savedLang,
  fallbackLng: "en",
  ns: ["common"],
  defaultNS: "common",
  interpolation: { escapeValue: false },
  detection: { order: ["localStorage"], caches: ["localStorage"] },
});

i18n.on("languageChanged", (lng) => {
  localStorage.setItem("i18nextLng", lng);
  document.documentElement.lang = lng;
});

// Set initial document language
document.documentElement.lang = savedLang;

export default i18n;
