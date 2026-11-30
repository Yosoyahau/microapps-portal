"use client";

import { useEffect } from "react";
import confetti from "canvas-confetti";
import { useTranslation } from "@/hooks/useTranslation";
import { X, Sparkles, Award, Zap, Star, ShieldCheck } from "lucide-react";
import { GlowButton } from "@/components/ui/GlowButton";

interface ProCelebrationProps {
  isOpen: boolean;
  onClose: () => void;
}

const fireCelebrationConfetti = () => {
  const duration = 5000;
  const animationEnd = Date.now() + duration;
  const defaults = { startVelocity: 35, spread: 360, ticks: 80, zIndex: 999999 };

  const randomInRange = (min: number, max: number) => {
    return Math.random() * (max - min) + min;
  };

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

    const particleCount = 60 * (timeLeft / duration);
    
    // Confetti rain of golden stars from different angles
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
  }, 200);
};

export function ProCelebration({ isOpen, onClose }: ProCelebrationProps) {
  const { language } = useTranslation();

  useEffect(() => {
    if (isOpen) {
      // Fire the confetti star rain immediately
      const timer = setTimeout(() => {
        fireCelebrationConfetti();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 bg-black/75 backdrop-blur-xl flex items-center justify-center p-4"
        style={{ zIndex: 99999 }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="relative w-full max-w-xl p-8 md:p-10 rounded-3xl bg-linear-to-br from-[#1a103c] via-[#0b0624] to-[#050212] border border-primary/40 shadow-[0_0_80px_rgba(124,58,237,0.45)] flex flex-col items-center text-center animate-in zoom-in-95 duration-500 overflow-hidden">
          {/* Decorative background glow */}
          <div className="absolute top-[-20%] left-[-20%] w-[300px] h-[300px] bg-primary/20 rounded-full blur-[100px] pointer-events-none" />
          <div className="absolute bottom-[-20%] right-[-20%] w-[300px] h-[300px] bg-accent-pink/20 rounded-full blur-[100px] pointer-events-none" />

          {/* Close button */}
          <button 
            onClick={onClose} 
            className="absolute top-4 right-4 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          
          {/* Animated Gold Award Container */}
          <div className="w-24 h-24 rounded-full bg-linear-to-br from-amber-400 via-yellow-500 to-amber-600 flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(245,158,11,0.5)] relative animate-pulse">
            <Award className="w-12 h-12 text-white absolute" />
            <div className="absolute inset-0 rounded-full bg-white/20 animate-ping" />
          </div>
          
          <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-2 tracking-tight">
            {language === "en" ? "Ultimate Power Unlocked!" : "¡Poder Máximo Desbloqueado!"}
          </h2>
          
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/30 text-xs font-bold text-amber-400 uppercase tracking-wider mb-6">
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            {language === "en" ? "Professional Member" : "Miembro Profesional"}
          </div>

          <p className="text-white/80 text-base md:text-lg mb-8 max-w-md leading-relaxed">
            {language === "en" 
              ? "Your upgrade was successful! You now have unlimited, lifetime-tier access to all our AI micro-apps." 
              : "¡Tu actualización ha sido un éxito total! Ya tienes acceso ilimitado y de nivel profesional a todas nuestras herramientas de IA."}
          </p>

          {/* Feature List */}
          <div className="w-full space-y-3.5 mb-8 text-left max-w-sm">
            <div className="flex items-start gap-4 p-3 rounded-2xl bg-white/5 border border-white/5">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                <Star className="w-5 h-5 fill-amber-400" />
              </div>
              <div>
                <h4 className="text-white font-bold text-sm">
                  {language === "en" ? "Unlimited Generations" : "Generación sin Límites"}
                </h4>
                <p className="text-xs text-white/50 leading-relaxed mt-0.5">
                  {language === "en" ? "Produce as many articles, posts, and emails as you need." : "Produce tantos artículos, posts y correos como desees a máxima velocidad."}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-3 rounded-2xl bg-white/5 border border-white/5">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-primary/20 text-primary flex items-center justify-center">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-white font-bold text-sm">
                  {language === "en" ? "All Apps Unlocked" : "Acceso Total Desbloqueado"}
                </h4>
                <p className="text-xs text-white/50 leading-relaxed mt-0.5">
                  {language === "en" ? "Unlock article, email, hook, video generators, and VIP apps." : "Acceso completo a todos los generadores, herramientas VIP y futuras aplicaciones."}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-3 rounded-2xl bg-white/5 border border-white/5">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-accent-blue/20 text-accent-blue flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-white font-bold text-sm">
                  {language === "en" ? "Elite VIP Support" : "Soporte VIP y Onboarding"}
                </h4>
                <p className="text-xs text-white/50 leading-relaxed mt-0.5">
                  {language === "en" ? "Priority helpdesk and a personal onboarding call." : "Soporte de alta prioridad y llamada exclusiva de configuración."}
                </p>
              </div>
            </div>
          </div>

          <GlowButton 
            onClick={onClose}
            className="w-full py-4 text-base font-bold flex items-center justify-center gap-2"
          >
            {language === "en" ? "Awesome, let's create!" : "¡Estupendo, a crear!"}
            <Sparkles className="w-5 h-5" />
          </GlowButton>
        </div>
      </div>
    </>
  );
}
