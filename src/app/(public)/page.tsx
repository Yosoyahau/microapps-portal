"use client";

import { useTranslation } from "@/hooks/useTranslation";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlowButton } from "@/components/ui/GlowButton";
import { Sparkles, CheckCircle2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";

export default function LandingPage() {
  const { language, setLanguage } = useTranslation();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAuthenticated(!!session);
    });

    // Listen to changes (e.g. login, logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setIsAuthenticated(!!session);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase]);

  const t = {
    heroTitle: language === 'en' ? 'The Ultimate AI Micro-Apps Portal' : 'El Portal Definitivo de Micro-Apps con IA',
    heroSubtitle: language === 'en' ? 'Generate articles, viral posts, email sequences, and more in seconds. Your personal AI powerhouse.' : 'Genera artículos, posts virales, secuencias de email y más en segundos. Tu central de IA personal.',
    ctaMain: language === 'en' ? 'Start 7-Day Free Trial' : 'Empieza tu Prueba de 7 Días Gratis',
    ctaDashboard: language === 'en' ? 'Go to Dashboard' : 'Ir al Panel de Control',
    pricingTitle: language === 'en' ? 'Simple, Transparent Pricing' : 'Precios Simples y Transparentes',
  };

  const plans = [
    {
      name: language === 'en' ? '7-Day Trial' : 'Prueba 7 días',
      price: 0,
      period: language === 'en' ? '/ 7 days' : '/ 7 días',
      desc: language === 'en' ? 'Perfect to test the tools.' : 'Perfecto para probar las herramientas.',
      features: language === 'en'
        ? ['Access to 1 AI app (to choose between:)', '- Article Generator', '- Email Sequence', '- Marketing Ideas', 'Up to 50 generations/month', 'Email support']
        : ['Acceso a 1 app de IA a elegir entre:', '- Generador de Artículos', '- Secuencias de Email', '- Ideas de Marketing', 'Hasta 50 generaciones/mes', 'Soporte por email'],
      highlight: false,
      badge: null,
      accentColor: 'primary',
    },
    {
      name: language === 'en' ? 'Basic' : 'Básico',
      price: 29,
      period: '/mo',
      desc: language === 'en' ? 'Access to 1 AI app of your choice.' : 'Acceso a 1 app de IA a elegir.',
      features: language === 'en'
        ? ['Access to 1 AI app (to choose between:)', '- Article Generator', '- Email Sequence', '- Marketing Ideas', 'Up to 50 generations/month', 'Email support']
        : ['Acceso a 1 app de IA a elegir entre:', '- Generador de Artículos', '- Secuencias de Email', '- Ideas de Marketing', 'Hasta 50 generaciones/mes', 'Soporte por email'],
      highlight: false,
      badge: null,
      accentColor: 'primary',
    },
    {
      name: language === 'en' ? 'Intermediate' : 'Intermedio',
      price: 49,
      period: '/mo',
      desc: language === 'en' ? 'Access to 3 AI apps.' : 'Acceso a 3 apps de IA.',
      features: language === 'en'
        ? ['Access to 3 AI apps', 'Up to 300 generations/month', 'Priority email support']
        : ['Acceso a 3 apps de IA', 'Hasta 300 generaciones/mes', 'Soporte prioritario por email'],
      highlight: false,
      badge: null,
      accentColor: 'primary',
    },
    {
      name: language === 'en' ? 'Professional' : 'Profesional',
      price: 97,
      period: '/mo',
      desc: language === 'en' ? 'Full access to all AI tools.' : 'Acceso total a todas las herramientas de IA.',
      features: language === 'en'
        ? ['Access to ALL AI apps', 'Unlimited generations', 'Priority support + onboarding call']
        : ['Acceso a TODAS las apps de IA', 'Generaciones ilimitadas', 'Soporte prioritario + llamada de onboarding'],
      highlight: true,
      badge: language === 'en' ? 'Most Popular' : 'Más Popular',
      accentColor: 'primary',
    },
  ];



  return (
    <div className="min-h-screen bg-base-100 flex flex-col items-center justify-center relative overflow-hidden text-base-content selection:bg-primary/30">
      {/* Background Orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden flex justify-center items-center z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-primary/20 rounded-full blur-[120px] mix-blend-screen" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-accent-pink/20 rounded-full blur-[120px] mix-blend-screen" />
      </div>

      {/* Header */}
      <header className="absolute top-0 left-0 w-full p-6 flex justify-between items-center z-20 max-w-7xl mx-auto right-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-primary" />
          <span className="font-bold text-xl tracking-wide">MicroApps</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setLanguage(language === 'en' ? 'es' : 'en')}
            className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-bold hover:bg-white/10 transition-colors"
          >
            {language === 'en' ? '🇪🇸 ES' : '🇺🇸 EN'}
          </button>
          <Link href="/login">
            <button className="text-sm font-medium hover:text-primary transition-colors">
              Login
            </button>
          </Link>
          <Link href={isAuthenticated ? "/dashboard" : "/signup"}>
            <button className="text-sm font-medium hover:text-primary transition-colors">
              {t.ctaDashboard}
            </button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="z-10 flex flex-col items-center text-center px-6 mt-32 max-w-4xl mx-auto w-full">

        <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight mb-6 leading-tight bg-gradient-to-br from-white to-white/40 bg-clip-text text-transparent">
          {t.heroTitle}
        </h1>
        <p className="text-lg sm:text-xl text-white/50 mb-10 max-w-2xl leading-relaxed">
          {t.heroSubtitle}
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4">
          <Link href={isAuthenticated ? "/dashboard" : "/signup"}>
            <button className="px-8 py-4 text-lg rounded-xl bg-primary text-white hover:bg-primary/80 transition-colors font-medium flex items-center gap-2">
              {t.ctaMain} <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
          <Link href={isAuthenticated ? "/dashboard" : "/signup"}>
            <button className="px-8 py-4 text-lg rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors font-medium flex items-center gap-2">
              {t.ctaDashboard} <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
        </div>

        {/* Pricing Section */}
        <div className="w-full mt-32 mb-20" id="pricing">
          <h2 className="text-3xl font-bold mb-12 text-center">{t.pricingTitle}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {plans.map((plan, idx) => (
              <GlassCard
                key={idx}
                overflowVisible={true}
                className={`p-6 flex flex-col h-full relative group transition-all ${
                  plan.highlight ? 'border-primary/50 hover:border-primary shadow-[0_0_30px_rgba(124,58,237,0.15)]' : 'hover:border-white/30'
                }`}
              >
                {plan.badge && (
                  <div className="absolute -top-3 left-0 right-0 flex justify-center z-10">
                    <span className="bg-primary text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-[0_0_10px_rgba(124,58,237,0.5)]">
                      {plan.badge}
                    </span>
                  </div>
                )}
                {plan.highlight && (
                  <div className="absolute -inset-24 bg-primary/10 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
                <div className={`mb-6 relative ${plan.badge ? 'pt-4' : ''}`}>
                  <h3 className="text-lg font-bold text-white/80 mb-2">{plan.name}</h3>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold">${plan.price}</span>
                    <span className="text-white/40 text-sm">{plan.period}</span>
                  </div>
                  <p className="text-white/50 text-sm mt-3">{plan.desc}</p>
                </div>
                <ul className="space-y-3 mb-6 flex-1 relative">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-white/70">
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link 
                  href={
                    isAuthenticated 
                      ? (plan.price === 0 ? "/dashboard" : "/plans") 
                      : (plan.price === 0 ? "/signup" : "/signup?redirect=/plans")
                  } 
                  className="mt-auto relative"
                >
                  {plan.highlight ? (
                    <GlowButton variant="primary" className="w-full py-3">
                      {language === 'en' ? 'Subscribe' : 'Suscribirse'}
                    </GlowButton>
                  ) : plan.price === 0 ? (
                    <button className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors font-medium">
                      {language === 'en' ? 'Start Free' : 'Empezar Gratis'}
                    </button>
                  ) : (
                    <button className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors font-medium">
                      {language === 'en' ? 'Subscribe' : 'Suscribirse'}
                    </button>
                  )}
                </Link>
              </GlassCard>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
