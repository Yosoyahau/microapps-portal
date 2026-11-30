"use client";

import { useTranslation } from "@/hooks/useTranslation";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlowButton } from "@/components/ui/GlowButton";
import { Sparkles, CheckCircle2, ArrowRight, LayoutDashboard, LogOut, LogIn } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useRef } from "react";

interface Plan {
  id: string;
  slug: string;
  name_en: string;
  name_es: string;
  description_en: string;
  description_es: string;
  price_monthly: number;
  items_en: string[];
  items_es: string[];
  sort_order: number;
  is_highlighted?: boolean;
  badge_en?: string | null;
  badge_es?: string | null;
}

export default function LandingPage() {
  const { language, setLanguage } = useTranslation();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const supabase = createClient();
  const menuRef = useRef<HTMLDivElement>(null);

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

  // Fetch plans from database
  useEffect(() => {
    async function fetchPlans() {
      const { data, error } = await supabase
        .from('plans')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (!error && data) {
        setPlans(data as Plan[]);
      }
      setPlansLoading(false);
    }
    fetchPlans();
  }, [supabase]);

  // Close user menu on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    setUserMenuOpen(false);
  }

  const t = {
    heroTitle: language === 'en' ? 'The Ultimate AI Micro-Apps Portal' : 'El Portal Definitivo de Micro-Apps con IA',
    heroSubtitle: language === 'en' ? 'Generate articles, viral posts, email sequences, and more in seconds. Your personal AI powerhouse.' : 'Genera artículos, posts virales, secuencias de email y más en segundos. Tu central de IA personal.',
    ctaMain: language === 'en' ? 'Start 7-Day Free Trial' : 'Empieza tu Prueba de 7 Días Gratis',
    ctaDashboard: language === 'en' ? 'Go to Dashboard' : 'Ir al Panel de Control',
    pricingTitle: language === 'en' ? 'Simple, Transparent Pricing' : 'Precios Simples y Transparentes',
    login: language === 'en' ? 'Login' : 'Iniciar Sesión',
    dashboard: language === 'en' ? 'Dashboard' : 'Panel de Control',
    logout: language === 'en' ? 'Logout' : 'Cerrar Sesión',
    subscribe: language === 'en' ? 'Subscribe' : 'Suscribirse',
    startFree: language === 'en' ? 'Start Free' : 'Empezar Gratis',
    perMonth: language === 'en' ? '/mo' : '/mes',
  };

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

          {isAuthenticated ? (
            /* Authenticated: show Dashboard + user menu */
            <div className="flex items-center gap-3">
              <Link href="/dashboard">
                <button className="flex items-center gap-1.5 text-sm font-medium hover:text-primary transition-colors">
                  <LayoutDashboard className="w-4 h-4" />
                  {t.dashboard}
                </button>
              </Link>
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setUserMenuOpen(v => !v)}
                  className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center hover:bg-primary/30 transition-colors"
                  aria-label="User menu"
                >
                  <span className="text-xs font-bold text-primary">U</span>
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 top-10 min-w-[140px] bg-base-100/95 border border-white/10 rounded-xl shadow-2xl backdrop-blur-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                    <Link href="/dashboard" onClick={() => setUserMenuOpen(false)}>
                      <div className="flex items-center gap-2 px-4 py-3 text-sm hover:bg-white/5 transition-colors cursor-pointer">
                        <LayoutDashboard className="w-4 h-4 text-primary" />
                        {t.dashboard}
                      </div>
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-4 py-3 text-sm hover:bg-white/5 transition-colors text-red-400"
                    >
                      <LogOut className="w-4 h-4" />
                      {t.logout}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Not authenticated: show Login */
            <Link href="/login">
              <button className="flex items-center gap-1.5 text-sm font-medium hover:text-primary transition-colors">
                <LogIn className="w-4 h-4" />
                {t.login}
              </button>
            </Link>
          )}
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
              {isAuthenticated ? t.ctaDashboard : t.ctaMain} <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
          {!isAuthenticated && (
            <Link href="/login">
              <button className="px-8 py-4 text-lg rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors font-medium flex items-center gap-2">
                {t.login} <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
          )}
        </div>

        {/* Pricing Section */}
        <div className="w-full mt-32 mb-20" id="pricing">
          <h2 className="text-3xl font-bold mb-12 text-center">{t.pricingTitle}</h2>

          {plansLoading ? (
            /* Skeleton while loading */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-80 rounded-2xl bg-white/5 border border-white/10 animate-pulse" />
              ))}
            </div>
          ) : plans.length === 0 ? (
            <p className="text-white/40 text-center py-12">
              {language === 'en' ? 'No plans available at the moment.' : 'No hay planes disponibles en este momento.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {plans.map((plan, idx) => {
                const name = language === 'en' ? plan.name_en : plan.name_es;
                const desc = language === 'en' ? plan.description_en : plan.description_es;
                const features: string[] = language === 'en'
                  ? (Array.isArray(plan.items_en) ? plan.items_en : [])
                  : (Array.isArray(plan.items_es) ? plan.items_es : []);
                const badge = language === 'en' ? plan.badge_en : plan.badge_es;
                const isFree = plan.price_monthly === 0;
                const isHighlighted = !!plan.is_highlighted;

                return (
                  <GlassCard
                    key={plan.id}
                    overflowVisible={true}
                    className={`p-6 flex flex-col h-full relative group transition-all ${
                      isHighlighted ? 'border-primary/50 hover:border-primary shadow-[0_0_30px_rgba(124,58,237,0.15)]' : 'hover:border-white/30'
                    }`}
                  >
                    {badge && (
                      <div className="absolute -top-3 left-0 right-0 flex justify-center z-10">
                        <span className="bg-primary text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-[0_0_10px_rgba(124,58,237,0.5)]">
                          {badge}
                        </span>
                      </div>
                    )}
                    {isHighlighted && (
                      <div className="absolute -inset-24 bg-primary/10 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                    <div className={`mb-6 relative ${badge ? 'pt-4' : ''}`}>
                      <h3 className="text-lg font-bold text-white/80 mb-2">{name}</h3>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-extrabold">
                          {isFree ? language === 'en' ? 'Free' : 'Gratis' : `$${plan.price_monthly}`}
                        </span>
                        {!isFree && (
                          <span className="text-white/40 text-sm">{t.perMonth}</span>
                        )}
                      </div>
                      <p className="text-white/50 text-sm mt-3">{desc}</p>
                    </div>
                    <ul className="space-y-3 mb-6 flex-1 relative">
                      {features.map((f, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm text-white/70">
                          <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <Link
                      href={
                        isAuthenticated
                          ? (isFree ? "/dashboard" : "/plans")
                          : (isFree ? "/signup" : "/signup?redirect=/plans")
                      }
                      className="mt-auto relative"
                    >
                      {isHighlighted ? (
                        <GlowButton variant="primary" className="w-full py-3">
                          {t.subscribe}
                        </GlowButton>
                      ) : isFree ? (
                        <button className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors font-medium">
                          {t.startFree}
                        </button>
                      ) : (
                        <button className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors font-medium">
                          {t.subscribe}
                        </button>
                      )}
                    </Link>
                  </GlassCard>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
