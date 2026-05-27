"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, User, Loader2 } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { createClient } from "@/lib/supabase/client";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlowButton } from "@/components/ui/GlowButton";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/ToastProvider";

function SignUpForm() {
  const { language } = useTranslation();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const getDeviceFingerprint = () => {
    if (typeof window === 'undefined') return 'unknown';
    const ua = navigator.userAgent;
    const screen = `${window.screen.width}x${window.screen.height}x${window.screen.colorDepth}`;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const str = `${ua}|${screen}|${tz}`;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16);
  };

  const DISPOSABLE_DOMAINS = [
    "mailinator.com", "10minutemail.com", "guerrillamail.com", 
    "temp-mail.org", "yopmail.com", "throwawaymail.com", "tempmail.com"
  ];

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const domain = email.split('@')[1]?.toLowerCase();
    if (domain && DISPOSABLE_DOMAINS.includes(domain)) {
      toast({
        title: language === "en" ? "Please use a valid email address." : "Por favor usa un correo válido.",
        type: "error",
      });
      return;
    }

    setLoading(true);

    const origin = window.location.origin;
    const fingerprint = getDeviceFingerprint();

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${origin}/login?verified=true`,
        data: {
          first_name: firstName,
          last_name: lastName,
          device_fingerprint: fingerprint,
        },
      },
    });

    setLoading(false);

    if (error) {
      toast({
        title: error.message,
        type: "error",
      });
    } else {
      try {
        sessionStorage.removeItem("welcomeClosed");
      } catch (e) {}
      localStorage.setItem("showWelcome", "true");
      document.cookie = "showWelcome=true; path=/; max-age=60";
      
      const redirectUrl = searchParams.get("redirect") || "/dashboard";
      
      if (data?.session) {
        router.push(redirectUrl);
      } else {
        toast({
          title: language === "en" ? "Check your email to verify your account." : "Revisa tu correo para verificar tu cuenta.",
          type: "success",
        });
        router.push(`/login?verified=true&redirect=${encodeURIComponent(redirectUrl)}`);
      }
    }
  };

  const redirectUrl = searchParams.get("redirect") || "/dashboard";
  const loginLink = `/login${searchParams.get("redirect") ? `?redirect=${encodeURIComponent(redirectUrl)}` : ''}`;

  return (
    <GlassCard className="w-full">
      <div className="flex flex-col items-center mb-8">
        <div className="w-12 h-12 rounded-xl bg-linear-to-br from-primary to-accent-pink flex items-center justify-center mb-4 shadow-[0_0_20px_rgba(124,58,237,0.5)]">
          <span className="text-white text-2xl font-bold">M</span>
        </div>
        <h1 
          className="text-2xl font-bold bg-linear-to-r from-primary via-accent-pink to-accent-warm bg-clip-text text-transparent text-center"
          style={{ color: "transparent", WebkitTextFillColor: "transparent" }}
        >
          Micro-Apps Portal
        </h1>
      </div>

      <form onSubmit={handleSignUp} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Input
            type="text"
            placeholder={language === "en" ? "First Name" : "Nombre"}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
            icon={<User className="w-5 h-5" />}
          />
          <Input
            type="text"
            placeholder={language === "en" ? "Last Name" : "Apellido"}
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
          />
        </div>
        <Input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          icon={<Mail className="w-5 h-5" />}
        />
        <Input
          type="password"
          placeholder={language === "en" ? "Password" : "Contraseña"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          icon={<Lock className="w-5 h-5" />}
        />
        
        <GlowButton type="submit" disabled={loading} className="mt-6">
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            language === "en" ? "Create Account" : "Crear Cuenta"
          )}
        </GlowButton>

        <div className="text-center mt-6">
          <Link 
            href={loginLink} 
            className="text-sm text-white/60 hover:text-white transition-colors"
          >
            {language === "en" ? "Already have an account? Sign in" : "¿Ya tienes cuenta? Inicia sesión"}
          </Link>
        </div>
      </form>
    </GlassCard>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={
      <GlassCard className="w-full flex items-center justify-center min-h-[450px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </GlassCard>
    }>
      <SignUpForm />
    </Suspense>
  );
}
