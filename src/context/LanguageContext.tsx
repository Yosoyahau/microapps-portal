"use client";

import React, { createContext, useState, useEffect, useTransition, ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";

type Language = "es" | "en";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
}

export const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("es");
  const [, startTransition] = useTransition();
  const supabase = createClient();

  useEffect(() => {
    // 1. Initial sync from localStorage AFTER hydration
    try {
      const stored = localStorage.getItem("language");
      if (stored === "en" || stored === "es") {
        startTransition(() => {
          setLanguageState(stored as Language);
        });
      }
    } catch {
      console.warn("localStorage is blocked");
    }

    // 2. Fetch authenticated user's metadata to sync language
    async function syncAuthLanguage() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.user_metadata?.language) {
          const userLang = user.user_metadata.language as Language;
          if (userLang === "es" || userLang === "en") {
            startTransition(() => {
              setLanguageState(userLang);
            });
            try {
              localStorage.setItem("language", userLang);
            } catch {}
          }
        }
      } catch (e) {
        console.warn("Failed to check authenticated user language:", e);
      }
    }
    syncAuthLanguage();
  }, [supabase]);

  const setLanguage = async (lang: Language) => {
    try {
      localStorage.setItem("language", lang);
    } catch {
      console.warn("localStorage is blocked");
    }
    
    startTransition(() => {
      setLanguageState(lang);
    });

    // 3. Update Supabase Auth user metadata if logged in
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.auth.updateUser({
          data: { language: lang }
        });
      }
    } catch (e) {
      console.error("Failed to update language in auth metadata:", e);
    }
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}
