"use client";

import React, { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { useTranslation } from "@/hooks/useTranslation";
import { X, Sparkles, Rocket, BarChart3, ShieldCheck, PenTool, Mail, Briefcase, Share2, Video, LayoutGrid, FileText, MessageSquare, Zap, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  PenTool, Mail, Briefcase, Share2, Video, LayoutGrid, Sparkles, FileText, MessageSquare, Zap
};

interface OnboardingApp {
  id: string;
  slug: string;
  name_en: string;
  name_es: string;
  description_en?: string;
  description_es?: string;
  icon?: string;
}

const fireConfetti = () => {
  const duration = 4000;
  const animationEnd = Date.now() + duration;
  const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 999999 };

  function randomInRange(min: number, max: number) {
    return Math.random() * (max - min) + min;
  }

  let starShape: confetti.Shape | null = null;
  try {
    const confettiWithShapes = confetti as unknown as {
      shapeFromPath?: (opts: { path: string }) => confetti.Shape;
    };
    if (confettiWithShapes.shapeFromPath) {
      starShape = confettiWithShapes.shapeFromPath({
        path: 'M 12,2 15,9 22,9 17,14 19,21 12,17 5,21 7,14 2,9 9,9 Z'
      });
    }
  } catch {
    // Fallback if not supported
  }

  const interval = setInterval(function() {
    const timeLeft = animationEnd - Date.now();

    if (timeLeft <= 0) {
      return clearInterval(interval);
    }

    const particleCount = 50 * (timeLeft / duration);
    
    // Golden Star confetti from left and right
    confetti({
      ...defaults,
      particleCount,
      origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
      colors: ['#FFE400', '#FFBD00', '#E89400', '#FFCA6C', '#FDFFB8'],
      shapes: starShape ? [starShape] : ['circle', 'square']
    });
    confetti({
      ...defaults,
      particleCount,
      origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
      colors: ['#FFE400', '#FFBD00', '#E89400', '#FFCA6C', '#FDFFB8'],
      shapes: starShape ? [starShape] : ['circle', 'square']
    });
  }, 250);
};

export function WelcomeConfetti({ initialShow = false }: { initialShow?: boolean }) {
  const { language } = useTranslation();
  const [step, setStep] = useState<"hidden" | "confetti" | "onboarding">("hidden");
  const [apps, setApps] = useState<OnboardingApp[]>([]);
  const [loadingApps, setLoadingApps] = useState(true);


  useEffect(() => {
    if (step === "onboarding") {
      const supabase = createClient();
      supabase
        .from('micro_apps')
        .select('id, slug, name_en, name_es, description_en, description_es, icon')
        .order('created_at', { ascending: true })
        .then(({ data }) => {
          if (data) {
            setApps(data as OnboardingApp[]);
          }
          setLoadingApps(false);
        });
    }
  }, [step]);

  useEffect(() => {
    const checkAndTriggerWelcome = async () => {
      // 1. Check if new user via localStorage (fallback) or initialShow passed from server
      const isNew = localStorage.getItem("showWelcome") === "true";
      if (isNew || initialShow) {
        // Reset any stale session block since this is definitively a new signup!
        try {
          sessionStorage.removeItem("welcomeClosed");
        } catch {}

        // Clear immediately so it never runs again
        localStorage.removeItem("showWelcome");
        document.cookie = "showWelcome=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0";
        
        setStep("confetti");
        setTimeout(() => {
          fireConfetti();
        }, 150);
        return;
      }

      // 2. Check if already closed in this session (only for standard/older users)
      try {
        if (sessionStorage.getItem("welcomeClosed") === "true") {
          setStep("hidden");
          return;
        }
      } catch {
        // Ignore
      }

      // 3. Data-driven fallback: If the user was created in the last 15 minutes,
      // it means they just registered (perfect for email verification workflows!)
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: userData } = await supabase
            .from("users")
            .select("created_at")
            .eq("id", user.id)
            .single();

          if (userData?.created_at) {
            const createdTime = new Date(userData.created_at).getTime();
            const now = Date.now();
            const diffMinutes = (now - createdTime) / 1000 / 60;

            if (diffMinutes < 15) {
              // Show instantly
              setStep("confetti");
              setTimeout(() => {
                fireConfetti();
              }, 150);
            }
          }
        }
      } catch (err) {
        console.error("Error checking welcome status:", err);
      }
    };

    checkAndTriggerWelcome();
  }, [initialShow]);

  const handleClose = () => {
    try {
      sessionStorage.setItem("welcomeClosed", "true");
    } catch {
      // Ignore
    }
    localStorage.removeItem("showWelcome");
    document.cookie = "showWelcome=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0";
    setStep("hidden");
    // Redirect to apps page to choose their trial application
    window.location.href = "/apps";
  };

  if (step === "hidden") return null;

  return (
    <>
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4"
        style={{ zIndex: 99998 }}
        onClick={(e) => {
          if (e.target === e.currentTarget) handleClose();
        }}
      >
        
        {step === "confetti" && (
          <div className="relative w-full max-w-lg p-8 rounded-3xl bg-linear-to-br from-[#1a103c] to-[#0A0520] border border-white/20 shadow-[0_0_50px_rgba(124,58,237,0.3)] flex flex-col items-center text-center animate-in zoom-in-95 fade-in duration-500">
            <button 
              onClick={() => setStep("onboarding")} 
              className="absolute top-4 right-4 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="w-20 h-20 rounded-full bg-linear-to-br from-[#FFD700] to-[#FF8C00] flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(255,215,0,0.4)] relative">
              <Sparkles className="w-10 h-10 text-white absolute" />
              <div className="absolute inset-0 rounded-full bg-white/20 animate-ping" />
            </div>
            
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
              {language === "en" ? "Congratulations!" : "¡Felicidades!"}
            </h2>
            
            <p className="text-lg md:text-xl text-white/80 font-medium">
              {language === "en" 
                ? "This is the first step towards your success." 
                : "Este es el primer paso hacia tu éxito."}
            </p>
            
            <button 
              onClick={() => setStep("onboarding")}
              className="mt-8 px-8 py-3 rounded-full bg-white text-black font-semibold hover:bg-white/90 hover:scale-105 transition-all shadow-[0_0_20px_rgba(255,255,255,0.2)]"
            >
              {language === "en" ? "Let's Start" : "Comenzar"}
            </button>
          </div>
        )}

        {step === "onboarding" && (
          <div className="relative w-full max-w-xl p-8 rounded-3xl bg-linear-to-br from-[#1a103c] to-[#0A0520] border border-white/20 shadow-[0_0_50px_rgba(124,58,237,0.3)] flex flex-col animate-in slide-in-from-right-8 fade-in duration-500">
            <button 
              onClick={handleClose} 
              className="absolute top-4 right-4 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white mb-2">
                {language === "en" ? "Your Personal Command Center" : "Tu Centro de Mando Personal"}
              </h2>
              <p className="text-white/60">
                {language === "en" 
                  ? "Welcome to the Micro-Apps Portal. Here you will find all the tools you need gathered in one place." 
                  : "Bienvenido al Micro-Apps Portal. Aquí encontrarás todas las herramientas que necesitas reunidas en un solo lugar."}
              </p>
            </div>

            <div className="space-y-4 mb-8">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-primary mb-2">
                {language === "en" ? "Available AI Micro-Apps" : "Micro-Apps de IA Disponibles"}
              </h3>
              
              {loadingApps ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : (
                <div className="space-y-3 max-h-[280px] overflow-y-auto pr-2 custom-scrollbar">
                  {apps.map((app, idx) => {
                    const name = language === 'en' ? app.name_en : app.name_es;
                    const description = language === 'en' ? app.description_en : app.description_es;
                    const AppIcon = (app.icon && ICON_MAP[app.icon]) || Sparkles;
                    
                    return (
                      <div 
                        key={app.id || idx}
                        className="flex items-start gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-white/10 hover:bg-white/10 transition-all duration-300"
                      >
                        <div className="w-12 h-12 shrink-0 rounded-xl bg-primary/20 text-primary flex items-center justify-center">
                          <AppIcon className="w-6 h-6" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-white font-semibold mb-1 text-sm sm:text-base truncate">{name}</h4>
                          <p className="text-xs text-white/50 leading-relaxed line-clamp-2">{description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button 
              onClick={handleClose}
              className="w-full py-4 rounded-xl bg-linear-to-r from-primary to-accent-blue text-white font-semibold hover:opacity-90 transition-opacity shadow-[0_0_20px_rgba(124,58,237,0.4)]"
            >
              {language === "en" ? "Understood, let's go!" : "Entendido, ¡vamos allá!"}
            </button>
          </div>
        )}

      </div>
    </>
  );
}
