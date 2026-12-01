import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import enDict from './locales/en.json';
import neDict from './locales/ne.json';

export type I18nLocale = 'en' | 'ne';
export type I18nDict = typeof enDict;

export function resolveLocaleFromLanguage(language?: string): I18nLocale {
  if (!language) return 'en';
  const lower = language.toLowerCase();
  return lower.includes('नेपाली') || lower.includes('nepali') || lower === 'ne' ? 'ne' : 'en';
}

export function formatTemplate(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
    template
  );
}

interface I18nContextValue {
  locale: I18nLocale;
  isNe: boolean;
  language: string;
  dict: I18nDict;
  t: I18nDict;
  tf: (key: keyof I18nDict, vars?: Record<string, string | number>) => string;
  formatT: (template: string, vars: Record<string, string | number>) => string;
  setLocale: (next: I18nLocale) => void;
  setLanguage: (languageString: string) => void;
}

const DICTIONARIES: Record<I18nLocale, I18nDict> = {
  en: enDict,
  ne: neDict as I18nDict,
};

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{
  language?: string;
  onChangeLanguage?: (nextLanguage: string) => void;
  children: React.ReactNode;
}> = ({ language = 'English (Nepal)', onChangeLanguage, children }) => {
  const locale = resolveLocaleFromLanguage(language);
  const isNe = locale === 'ne';
  const dict = DICTIONARIES[locale];

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('lang', locale);
    }
  }, [locale]);

  const setLocale = useCallback(
    (next: I18nLocale) => {
      onChangeLanguage?.(next === 'ne' ? 'नेपाली (Nepali)' : 'English (Nepal)');
    },
    [onChangeLanguage]
  );

  const setLanguage = useCallback(
    (languageString: string) => {
      onChangeLanguage?.(languageString);
    },
    [onChangeLanguage]
  );

  const tf = useCallback(
    (key: keyof I18nDict, vars?: Record<string, string | number>): string => {
      const base = dict[key] ?? enDict[key] ?? String(key);
      return vars ? formatTemplate(base, vars) : base;
    },
    [dict]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      isNe,
      language,
      dict,
      t: dict,
      tf,
      formatT: formatTemplate,
      setLocale,
      setLanguage,
    }),
    [dict, isNe, language, locale, setLanguage, setLocale, tf]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    // Safe fallback if accessed outside provider
    return {
      locale: 'en',
      isNe: false,
      language: 'English (Nepal)',
      dict: enDict,
      t: enDict,
      tf: (key, vars) => (vars ? formatTemplate(enDict[key], vars) : enDict[key]),
      formatT: formatTemplate,
      setLocale: () => {},
      setLanguage: () => {},
    };
  }
  return ctx;
}

export const useTranslation = useI18n;
export { enDict, neDict };
