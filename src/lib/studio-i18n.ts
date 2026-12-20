"use client";

import { useEffect, useState } from "react";
import { translateStudioText } from "./studio-i18n-phrases";

export { translateStudioText };

export type StudioLang = "en" | "es" | "pt";

export const STUDIO_LANGUAGES: { id: StudioLang; label: string; flag: string }[] = [
  { id: "en", label: "English (US)", flag: "🇺🇸" },
  { id: "es", label: "Español (ES / LATAM)", flag: "🇪🇸" },
  { id: "pt", label: "Português (BR)", flag: "🇧🇷" },
];

const LANG_KEY = "dl_studio_lang";
const LANG_EVENT = "dl-studio-lang-change";

const DICT: Record<
  StudioLang,
  {
    searchPlaceholder: string;
    searchModalPlaceholder: string;
    pages: string;
    quickActions: string;
    account: string;
    overview: string;
    analytics: string;
    badges: string;
    settings: string;
    customize: string;
    profileLayout: string;
    colorsGlass: string;
    backgroundFx: string;
    musicPlayer: string;
    links: string;
    needHelp: string;
    help: string;
    discord: string;
    checkOutPage: string;
    myPage: string;
    preview: string;
    shareProfile: string;
    unsavedChanges: string;
    reset: string;
    saveChanges: string;
    saving: string;
    accountSettings: string;
    generalInfo: string;
    languageSettings: string;
    languageHint: string;
    discordSettings: string;
    securitySettings: string;
    connections: string;
    mediaStorage: string;
    accountActions: string;
    profileWidget: string;
    enabled: string;
    disabled: string;
    cancel: string;
    apply: string;
  }
> = {
  en: {
    searchPlaceholder: "Search",
    searchModalPlaceholder: "Search pages and actions",
    pages: "PAGES",
    quickActions: "QUICK ACTIONS",
    account: "Account",
    overview: "Overview",
    analytics: "Analytics",
    badges: "Badges",
    settings: "Settings",
    customize: "Customize",
    profileLayout: "Custom",
    colorsGlass: "Custom",
    backgroundFx: "Background & FX",
    musicPlayer: "Music Player",
    links: "Links",
    needHelp: "Have a question or need support?",
    help: "Help",
    discord: "Discord",
    checkOutPage: "Check out your page",
    myPage: "My page",
    preview: "Preview",
    shareProfile: "Share your profile",
    unsavedChanges: "You have unsaved changes",
    reset: "Reset",
    saveChanges: "Save changes",
    saving: "Saving...",
    accountSettings: "Account Settings",
    generalInfo: "General Information",
    languageSettings: "Language Settings",
    languageHint: "Choose the language you want to use on deathlog.lol.",
    discordSettings: "Discord Settings",
    securitySettings: "Security Settings",
    connections: "Connections",
    mediaStorage: "Media Storage",
    accountActions: "Account Actions",
    profileWidget: "Profile Widget",
    enabled: "Enabled",
    disabled: "Disabled",
    cancel: "Cancel",
    apply: "Apply",
  },
  es: {
    searchPlaceholder: "Buscar",
    searchModalPlaceholder: "Buscar páginas y acciones",
    pages: "PÁGINAS",
    quickActions: "ACCIONES RÁPIDAS",
    account: "Cuenta",
    overview: "Resumen",
    analytics: "Estadísticas",
    badges: "Insignias",
    settings: "Configuración",
    customize: "Personalizar",
    profileLayout: "Personalizar",
    colorsGlass: "Personalizar",
    backgroundFx: "Fondo y Efectos",
    musicPlayer: "Música",
    links: "Enlaces",
    needHelp: "¿Tienes dudas o necesitas ayuda?",
    help: "Ayuda",
    discord: "Discord",
    checkOutPage: "Mira tu página",
    myPage: "Mi página",
    preview: "Vista previa",
    shareProfile: "Compartir perfil",
    unsavedChanges: "Tienes cambios sin guardar",
    reset: "Restablecer",
    saveChanges: "Guardar cambios",
    saving: "Guardando...",
    accountSettings: "Configuración de Cuenta",
    generalInfo: "Información General",
    languageSettings: "Idioma",
    languageHint: "Elige el idioma que quieres usar en deathlog.lol.",
    discordSettings: "Configuración de Discord",
    securitySettings: "Seguridad",
    connections: "Conexiones",
    mediaStorage: "Almacenamiento",
    accountActions: "Acciones de Cuenta",
    profileWidget: "Widget de Perfil",
    enabled: "Activado",
    disabled: "Desactivado",
    cancel: "Cancelar",
    apply: "Aplicar",
  },
  pt: {
    searchPlaceholder: "Pesquisar",
    searchModalPlaceholder: "Pesquisar páginas e ações",
    pages: "PÁGINAS",
    quickActions: "AÇÕES RÁPIDAS",
    account: "Conta",
    overview: "Visão Geral",
    analytics: "Estatísticas",
    badges: "Emblemas",
    settings: "Configurações",
    customize: "Personalizar",
    profileLayout: "Personalizar",
    colorsGlass: "Personalizar",
    backgroundFx: "Fundo e Efeitos",
    musicPlayer: "Música",
    links: "Links",
    needHelp: "Precisa de ajuda ou suporte?",
    help: "Ajuda",
    discord: "Discord",
    checkOutPage: "Veja sua página",
    myPage: "Minha página",
    preview: "Prévia",
    shareProfile: "Compartilhar perfil",
    unsavedChanges: "Você tem alterações não salvas",
    reset: "Redefinir",
    saveChanges: "Salvar alterações",
    saving: "Salvando...",
    accountSettings: "Configurações da Conta",
    generalInfo: "Informações Gerais",
    languageSettings: "Idioma",
    languageHint: "Escolha o idioma que deseja usar no deathlog.lol.",
    discordSettings: "Configurações do Discord",
    securitySettings: "Segurança",
    connections: "Conexões",
    mediaStorage: "Armazenamento",
    accountActions: "Ações da Conta",
    profileWidget: "Widget de Perfil",
    enabled: "Ativado",
    disabled: "Desativado",
    cancel: "Cancelar",
    apply: "Aplicar",
  },
};

export function setStudioLang(lang: StudioLang) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore storage quota errors
  }
  if (typeof document !== "undefined") {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : lang;
  }
  window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: lang }));
}

export function useStudioLang() {
  const [lang, setLangState] = useState<StudioLang>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANG_KEY);
      if (saved === "en" || saved === "es" || saved === "pt") {
        setLangState(saved);
        document.documentElement.lang = saved === "pt" ? "pt-BR" : saved;
      }
    } catch {
      // ignore
    }
    const handler = (e: Event) => {
      const next = (e as CustomEvent<StudioLang>).detail;
      if (next === "en" || next === "es" || next === "pt") {
        setLangState(next);
        document.documentElement.lang = next === "pt" ? "pt-BR" : next;
      }
    };
    window.addEventListener(LANG_EVENT, handler);
    return () => window.removeEventListener(LANG_EVENT, handler);
  }, []);

  return {
    lang,
    setLang: (next: StudioLang) => {
      setLangState(next);
      setStudioLang(next);
    },
    t: DICT[lang],
    tr: (text: string) => translateStudioText(lang, text),
  };
}
