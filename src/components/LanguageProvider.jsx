import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '@/components/translations';

const LanguageContext = createContext();

export const useLanguage = () => useContext(LanguageContext);

export default function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('app_language')
      ? JSON.parse(localStorage.getItem('app_language'))
      : 'en';
  });

  const t = (key) => translations[language]?.[key] ?? translations['en'][key] ?? key;
  const dir = translations[language]?.dir ?? 'ltr';

  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = language;
  }, [language, dir]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, dir }}>
      {children}
    </LanguageContext.Provider>
  );
}
