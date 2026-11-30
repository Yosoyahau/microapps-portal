"use client";

import { useState } from "react";
import { useTranslation } from "@/hooks/useTranslation";
import { Check, LayoutGrid, Loader2, Star, ArrowRight } from "lucide-react";
import { GlowButton } from "@/components/ui/GlowButton";
import { useToast } from "@/components/ui/ToastProvider";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface AppInfo {
  name_en: string;
  name_es: string;
  icon: string;
}

interface PlanApp {
  micro_apps: AppInfo;
}

interface Plan {
  id: string;
  name_en: string;
  name_es: string;
  price_monthly: number;
  items_en: string[];
  items_es: string[];
  plan_apps: PlanApp[];
}

interface PlansGridProps {
  plans: Plan[];
  userPlanId?: string | null;
}

export function PlansGrid({ plans, userPlanId }: PlansGridProps) {
  const { language } = useTranslation();
  const { toast } = useToast();
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);

  const handlePurchase = async (planId: string, planName: string, isFree: boolean) => {
    setLoadingPlanId(planId);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId })
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to initiate checkout");
      }
      
      const data = await res.json();
      
      if (data.isFree && data.redirectUrl) {
        toast({
          title: language === 'en' 
            ? 'Redirecting to choose your trial application...' 
            : 'Redirigiendo para elegir tu aplicación de prueba...',
          type: 'success'
        });
        setTimeout(() => {
          window.location.href = data.redirectUrl;
        }, 100);
        return;
      }
      
      if (data.url) {
        window.location.assign(data.url);
      }
    } catch (err) {
      // Ensure required Stripe keys are present
      if (!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
        console.warn('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is not set. Stripe checkout may not work in production.');
      }

    } finally {
      setLoadingPlanId(null);
    }
  };

  if (plans.length === 0) {
    return (
      <div className="space-y-12 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <h1 className="text-4xl lg:text-5xl font-bold bg-linear-to-r from-white to-white/60 bg-clip-text text-transparent">
            {language === 'en' ? 'Choose Your Power' : 'Elige tu Poder'}
          </h1>
          <p className="text-white/60 text-lg">
            {language === 'en' 
              ? 'Unlock the full potential of AI with a plan that scales with your needs.' 
              : 'Desbloquea todo el potencial de la IA con un plan que escala con tus necesidades.'}
          </p>
        </div>

        <div className="max-w-2xl mx-auto">
          <div className="relative flex flex-col items-center text-center bg-[#0f0a1c] border border-primary/30 shadow-[0_0_40px_rgba(124,58,237,0.2)] rounded-3xl p-8 md:p-12 space-y-6 overflow-hidden">
            <div className="absolute -inset-24 bg-primary/10 blur-3xl rounded-full opacity-50 pointer-events-none" />
            <div className="w-16 h-16 rounded-full bg-primary/20 text-primary flex items-center justify-center border border-primary/50 relative shadow-[0_0_20px_rgba(124,58,237,0.4)] animate-pulse">
              <Star className="w-8 h-8 text-primary" />
            </div>
            
            <h2 className="text-2xl md:text-3xl font-extrabold text-white">
              {language === 'en' ? 'You Have the Ultimate Power!' : '¡Ya tienes el Poder Máximo!'}
            </h2>
            
            <p className="text-white/70 max-w-md text-sm md:text-base leading-relaxed">
              {language === 'en'
                ? 'You are subscribed to our Professional plan. You have unlimited access to all AI micro-apps and advanced premium features!'
                : 'Estás suscrito a nuestro plan Profesional. ¡Tienes acceso ilimitado a todas las micro-apps de IA y funciones premium avanzadas!'}
            </p>
            
            <div className="pt-4">
              <Link href="/apps">
                <GlowButton variant="primary" className="py-3 px-8 text-base font-bold flex items-center justify-center gap-2">
                  {language === 'en' ? 'Go to my Apps' : 'Ir a mis Aplicaciones'}
                  <ArrowRight className="w-5 h-5" />
                </GlowButton>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12 max-w-7xl mx-auto">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <h1 className="text-4xl lg:text-5xl font-bold bg-linear-to-r from-white to-white/60 bg-clip-text text-transparent">
          {language === 'en' ? 'Choose Your Power' : 'Elige tu Poder'}
        </h1>
        <p className="text-white/60 text-lg">
          {language === 'en' 
            ? 'Unlock the full potential of AI with a plan that scales with your needs.' 
            : 'Desbloquea todo el potencial de la IA con un plan que escala con tus necesidades.'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {plans.map((plan) => {
          const isCurrentPlan = plan.id === userPlanId;
          const isPro = plan.price_monthly > 50;
          const name = language === 'en' ? plan.name_en : plan.name_es;
          const items = language === 'en' ? plan.items_en : plan.items_es;

          return (
            <div 
              key={plan.id}
              className={cn(
                "relative flex flex-col h-full bg-[#0f0a1c] border rounded-3xl p-8 transition-all duration-300 hover:scale-[1.02]",
                isPro ? "border-primary/50 shadow-[0_0_30px_rgba(124,58,237,0.15)]" : "border-white/10 hover:border-white/20"
              )}
            >
              {isPro && (
                <div className="absolute -top-4 left-0 right-0 flex justify-center">
                  <div className="bg-primary text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-[0_0_10px_rgba(124,58,237,0.5)]">
                    {language === 'en' ? 'Most Popular' : 'Más Popular'}
                  </div>
                </div>
              )}

              {isCurrentPlan && (
                <div className="absolute top-4 right-4 bg-white/10 border border-white/20 text-white text-xs font-medium px-2.5 py-1 rounded-full">
                  {language === 'en' ? 'Current Plan' : 'Plan Actual'}
                </div>
              )}

              <div className={cn("mb-6", isPro ? "pt-4" : "")}>
                <h3 className="text-xl font-bold text-white mb-2">{name}</h3>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-white">${plan.price_monthly}</span>
                  <span className="text-white/40">/mo</span>
                </div>
              </div>

              <div className="space-y-4 mb-8 flex-1">
                {items.map((item, i) => (
                  <div key={i} className="flex items-start gap-3 text-white/70">
                    <Check className="w-5 h-5 text-emerald-400 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="mb-8 pt-6 border-t border-white/10">
                <div className="text-xs font-medium text-white/40 uppercase tracking-wider mb-4">
                  {language === 'en' ? 'Included Apps' : 'Apps Incluidas'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {plan.plan_apps.slice(0, plan.price_monthly === 29 ? 3 : plan.plan_apps.length).map((pa, idx) => {
                    const appName = language === 'en' ? pa.micro_apps.name_en : pa.micro_apps.name_es;
                    return (
                      <div key={idx} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-white/70">
                        <LayoutGrid className="w-3.5 h-3.5 opacity-50" />
                        <span className="truncate max-w-[120px]">{appName}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <GlowButton 
                onClick={() => handlePurchase(plan.id, name, plan.price_monthly === 0)}
                disabled={isCurrentPlan || loadingPlanId !== null}
                className="w-full py-4 text-lg font-bold flex items-center justify-center gap-2"
              >
                {loadingPlanId === plan.id ? (
                  <Loader2 className="w-5.5 h-5.5 animate-spin text-white" />
                ) : isCurrentPlan ? (
                  (language === 'en' ? 'Current Plan' : 'Plan Actual')
                ) : (
                  (language === 'en' ? 'Instant Access' : 'Acceso Instantáneo')
                )}
              </GlowButton>
            </div>
          );
        })}
      </div>
    </div>
  );
}

