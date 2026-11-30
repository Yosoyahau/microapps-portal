"use client";

import { useTranslation } from "@/hooks/useTranslation";
import { Lock, PenTool, Mail, Briefcase, Share2, Video, LayoutGrid, Sparkles, FileText, MessageSquare, Zap, Loader2, Clock, Star } from "lucide-react";
import type { ComponentType } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/ToastProvider";
import { useRouter } from "next/navigation";
import { useState } from "react";

const ICON_MAP: Record<string, ComponentType<{ className?: string }>> = {
  PenTool, Mail, Briefcase, Share2, Video, LayoutGrid, Sparkles, FileText, MessageSquare, Zap
};

interface App {
  id: string;
  slug: string;
  name_en: string;
  name_es: string;
  description_en: string;
  description_es: string;
  icon: string;
  access_tier: string;
}

interface AppsGridProps {
  apps: App[];
  accessibleSlugs: string[];
  userPlanSlug?: string;
  hasPlan?: boolean;
}

export function AppsGrid({ apps, accessibleSlugs, userPlanSlug, hasPlan }: AppsGridProps) {
  const { language } = useTranslation();
  const { toast } = useToast();
  const router = useRouter();
  
  const [startingTrialId, setStartingTrialId] = useState<string | null>(null);
  
  const hasAccessToAny = accessibleSlugs.length > 0;
  const isBasicPlan = userPlanSlug === 'basic';

  const handleStartTrial = async (appId: string) => {
    setStartingTrialId(appId);
    try {
      const res = await fetch("/api/start-trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appId })
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to start trial");
      }
      
      toast({
        title: isBasicPlan
          ? (language === 'en' ? 'Application activated successfully!' : '¡Aplicación activada con éxito!')
          : (language === 'en' ? 'Trial started successfully! Enjoy your 7 days.' : '¡Prueba iniciada! Disfruta tus 7 días gratuitos.'),
        type: 'success'
      });
      router.refresh();
      
      const trialApp = apps.find(a => a.id === appId);
      if (trialApp) {
        window.location.assign(`/apps/${trialApp.slug}`);
      }
    } catch (err) {
      const error = err as Error;
      toast({
        title: error.message,
        type: 'error'
      });
    } finally {
      setStartingTrialId(null);
    }
  };

  const trialEligibleApps = apps.filter(app => !accessibleSlugs.includes(app.slug) && app.access_tier === 'trial_eligible');
  const showSelectionUI = !hasPlan && trialEligibleApps.length > 0;

  const accessibleApps = apps.filter(app => accessibleSlugs.includes(app.slug));
  const otherLockedApps = apps.filter(app => {
    if (accessibleSlugs.includes(app.slug)) return false;
    if (showSelectionUI && app.access_tier === 'trial_eligible') return false;
    return true;
  });

  return (
    <div className="space-y-12">
      {/* SECTION 1: Active / Accessible Apps */}
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold bg-linear-to-r from-white to-white/60 bg-clip-text text-transparent">
            {language === 'en' ? 'My Applications' : 'Mis Aplicaciones'}
          </h1>
          <p className="text-white/60 mt-2">
            {language === 'en' ? 'Explore the AI tools available in your plan' : 'Explora las herramientas de IA disponibles en tu plan'}
          </p>
        </div>

        {accessibleApps.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {accessibleApps.map((app) => {
              const name = language === 'en' ? app.name_en : app.name_es;
              const description = language === 'en' ? app.description_en : app.description_es;
              const AppIcon = ICON_MAP[app.icon] ?? Sparkles;
              return (
                <Link 
                  key={app.id} 
                  href={`/apps/${app.slug}`}
                  className="group flex flex-col bg-white/5 border border-white/10 rounded-2xl p-6 transition-all duration-300 hover:border-primary/50 hover:scale-[1.02]"
                >
                  <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center mb-4 group-hover:bg-primary/30 transition-colors">
                    <AppIcon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{name}</h3>
                  <p className="text-white/60 text-sm line-clamp-2 leading-relaxed">{description}</p>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="bg-white/2 border border-white/5 rounded-2xl p-8 text-center text-white/50">
            {language === 'en' 
              ? 'You do not have any active applications. Start your free trial or subscribe to a plan below.'
              : 'Aún no tienes aplicaciones activas. Inicia tu prueba gratuita o adquiere un plan abajo para empezar.'}
          </div>
        )}
      </div>

      {/* SECTION 2: Trial/App Selection
          - Show for users with NO plan assigned
          - Also show for Basic plan users who haven't chosen their included app yet */}
      {showSelectionUI && (
        <div className="space-y-6 pt-6 border-t border-white/5">
          <div className="bg-primary/10 border border-primary/20 rounded-2xl p-6">
            <h2 className="text-xl font-bold text-white mb-1">
              {isBasicPlan 
                ? (language === 'en' ? 'Choose Your Included Application' : 'Elige tu Aplicación Incluida')
                : (language === 'en' ? 'Start a 7-Day Free Trial' : 'Disfruta de 7 días de acceso gratuito')
              }
            </h2>
            <p className="text-white/70 text-sm">
              {isBasicPlan
                ? (language === 'en' 
                    ? 'Your Basic plan includes access to one AI application of your choice. Select one below to activate it.' 
                    : 'Tu plan Básico incluye el acceso a una aplicación de IA a elegir. Selecciona una a continuación para activarla.')
                : (language === 'en' 
                    ? 'Choose one of our trial apps below to get started for free. New apps added periodically!' 
                    : 'Elige una de las aplicaciones de prueba abajo para acceder gratis por 7 días. ¡Añadimos nuevas apps periódicamente!')
              }
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {trialEligibleApps.map((app) => {
              const name = language === 'en' ? app.name_en : app.name_es;
              const description = language === 'en' ? app.description_en : app.description_es;
              const AppIcon = ICON_MAP[app.icon] ?? Sparkles;
              return (
                <div 
                  key={app.id}
                  className="relative flex flex-col bg-primary/5 border border-primary/20 rounded-2xl p-6 transition-colors hover:bg-primary/10"
                >
                  <div className="absolute top-4 right-4 px-2 py-0.5 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30 text-[10px] font-bold text-emerald-400">
                    {isBasicPlan ? (language === 'en' ? 'INCLUDED' : 'INCLUIDO') : (language === 'en' ? '7 DAYS' : '7 DÍAS')}
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-4">
                    <AppIcon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{name}</h3>
                  <p className="text-white/60 text-sm line-clamp-2 mb-6 leading-relaxed">{description}</p>
                  
                  <div className="mt-auto">
                    <button 
                      onClick={() => handleStartTrial(app.id)}
                      disabled={startingTrialId === app.id}
                      className="w-full relative group/btn overflow-hidden rounded-xl p-[1px]"
                    >
                      <span className="absolute inset-0 bg-linear-to-r from-primary via-accent-pink to-primary rounded-xl opacity-70 group-hover/btn:opacity-100 animate-gradient-xy transition-opacity" />
                      <div className="relative flex items-center justify-center gap-2 px-4 py-2 bg-black/80 rounded-xl transition-all group-hover/btn:bg-black/60">
                        <span className="text-sm font-bold bg-linear-to-r from-white to-white/90 bg-clip-text text-transparent flex items-center gap-2">
                          {startingTrialId === app.id 
                            ? <Loader2 className="w-4 h-4 animate-spin text-white" /> 
                            : (isBasicPlan ? <Sparkles className="w-4 h-4 text-primary" /> : <Clock className="w-4 h-4 text-primary" />)
                          }
                          {isBasicPlan
                            ? (language === 'en' ? 'Select App' : 'Elegir Aplicación')
                            : (language === 'en' ? 'Start 7-Day Trial' : 'Elegir para Prueba')
                          }
                        </span>
                      </div>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2b: User has a non-basic plan but no apps configured yet (admin needs to set up plan_apps) */}
      {!hasAccessToAny && hasPlan && (
        <div className="pt-6 border-t border-white/5">
          <div className="bg-white/3 border border-white/10 rounded-2xl p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-lg font-bold text-white">
              {language === 'en' ? 'Your plan is being set up' : 'Tu plan está siendo configurado'}
            </h3>
            <p className="text-white/50 text-sm max-w-md mx-auto">
              {language === 'en'
                ? 'Your account has a plan assigned but no applications have been enabled yet. Please contact the administrator to configure your plan apps.'
                : 'Tu cuenta tiene un plan asignado pero aún no se han habilitado las aplicaciones. Contacta al administrador para que configure las apps de tu plan.'}
            </p>
          </div>
        </div>
      )}

      {/* SECTION 3: Locked Apps (Only show standard locked apps to upgrade) */}
      {otherLockedApps.length > 0 && (
        <div className="space-y-6 pt-6 border-t border-white/5">
          <div>
            <h2 className="text-2xl font-bold text-white/80">
              {language === 'en' ? 'Locked Applications' : 'Desbloquear más Aplicaciones'}
            </h2>
            <p className="text-white/50 text-sm mt-1">
              {language === 'en' 
                ? 'Upgrade your plan to get access to these advanced AI micro-apps' 
                : 'Mejora tu plan para obtener acceso a estas micro-apps avanzadas de IA'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {otherLockedApps.map((app) => {
              const name = language === 'en' ? app.name_en : app.name_es;
              const description = language === 'en' ? app.description_en : app.description_es;
              const AppIcon = ICON_MAP[app.icon] ?? Sparkles;
              const isVip = app.access_tier === 'vip';
              return (
                <div 
                  key={app.id}
                  className={cn(
                    "relative flex flex-col bg-white/2 border border-white/5 rounded-2xl p-6 transition-colors opacity-60 hover:opacity-80",
                    isVip ? "border-amber-500/20 bg-amber-500/5" : ""
                  )}
                >
                  {isVip ? (
                    <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center border border-amber-500/30">
                      <Star className="w-4 h-4 text-amber-400" />
                    </div>
                  ) : (
                    <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/40 flex items-center justify-center">
                      <Lock className="w-4 h-4 text-white/50" />
                    </div>
                  )}
                  <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-4">
                    <AppIcon className={cn("w-6 h-6", isVip ? "text-amber-400/50" : "text-white/30")} />
                  </div>
                  <h3 className={cn("text-lg font-bold mb-2", isVip ? "text-amber-400/70" : "text-white/50")}>
                    {name}
                  </h3>
                  <p className="text-white/40 text-sm line-clamp-2 mb-6 leading-relaxed">{description}</p>
                  
                  <div className="mt-auto">
                    <Link href="/plans" className="w-full flex items-center justify-center py-2 bg-white/5 hover:bg-white/10 text-white/50 hover:text-white rounded-lg transition-colors text-sm font-medium">
                      {isVip 
                        ? (language === 'en' ? 'Requires VIP Plan' : 'Requiere Plan VIP') 
                        : (language === 'en' ? 'Unlock App' : 'Desbloquear App')
                      }
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
