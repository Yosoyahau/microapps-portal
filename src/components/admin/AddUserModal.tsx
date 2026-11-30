"use client";

import { useState } from "react";
import { useTranslation } from "@/hooks/useTranslation";
import { X, Zap, RefreshCw, Loader2, AlertTriangle } from "lucide-react";
import { GlowButton } from "@/components/ui/GlowButton";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/ToastProvider";
import { useRouter } from "next/navigation";

interface Plan {
  id: string;
  name_en: string;
  name_es: string;
  sort_order: number;
}

interface AddUserModalProps {
  onClose: () => void;
  plans: Plan[];
}

const FIRST_NAMES = ["Carlos", "Ana", "Luis", "María", "Pedro", "Sofía", "Jorge", "Laura", "Andrés", "Valentina"];
const LAST_NAMES = ["García", "López", "Martínez", "Rodríguez", "Hernández", "Pérez", "González", "Sánchez", "Torres", "Ramírez"];

export function AddUserModal({ onClose, plans }: AddUserModalProps) {
  const { language } = useTranslation();
  const { toast } = useToast();
  const router = useRouter();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [planId, setPlanId] = useState("");
  const [userLanguage, setUserLanguage] = useState("es");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  const generatePassword = () => {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghjkmnpqrstuvwxyz';
    const numbers = '23456789';
    const symbols = '!@#$%';
    const all = upper + lower + numbers + symbols;
    // Guarantee at least one from each category
    const pick = (str: string) => str[Math.floor(Math.random() * str.length)];
    const rest = Array.from({ length: 6 }, () => pick(all));
    const pwd = [pick(upper), pick(lower), pick(numbers), pick(symbols), ...rest];
    // Shuffle
    return pwd.sort(() => Math.random() - 0.5).join('');
  };

  const handleQuickGenerate = () => {
    const randomFirst = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
    const randomLast = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
    const randomEmail = `demo_${Math.random().toString(36).slice(-5)}@gmail.com`;
    
    setFirstName(randomFirst);
    setLastName(randomLast);
    setEmail(randomEmail);
    setPassword(generatePassword());
    setUserLanguage(Math.random() > 0.5 ? 'en' : 'es');

    if (plans.length > 0) {
      // Cycle through paid plans only (skip __trial__ which is handled separately)
      const paidPlans = plans.filter(p => p.id !== '__trial__');
      const currentIndex = paidPlans.findIndex(p => p.id === planId);
      const nextIndex = (currentIndex + 1) % paidPlans.length;
      setPlanId(paidPlans[nextIndex]?.id || '');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSessionExpired(false);

    try {
      const res = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          firstName,
          lastName,
          planId: planId || null,
          language: userLanguage,
        }),
      });

      const data = await res.json();

      if (res.status === 401 || res.status === 403) {
        setSessionExpired(true);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || `Error ${res.status}: Failed to create user`);
      }

      toast({
        title: language === 'en'
          ? `✅ User created! Email: ${email} | Pass: ${password}`
          : `✅ ¡Usuario creado! Email: ${email} | Contraseña: ${password}`,
        type: 'success'
      });
      
      // Explicitly clear all fields
      setFirstName("");
      setLastName("");
      setEmail("");
      setPassword("");
      setPlanId("");
      setUserLanguage("es");
      
      router.refresh();
      onClose();
    } catch (err) {
      const error = err as Error;
      console.error('[AddUserModal] create-user error:', error);
      toast({
        title: error.message || "An error occurred",
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-[#0f0a1c] border border-white/10 rounded-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <h2 className="text-xl font-bold text-white">
            {language === 'en' ? 'Add User' : 'Agregar Usuario'}
          </h2>
          <button onClick={onClose} className="p-2 text-white/50 hover:text-white hover:bg-white/5 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto">
          {sessionExpired && (
            <div className="flex items-start gap-3 p-3 mb-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <span className="font-semibold block">
                  {language === 'en' ? 'Session expired' : 'Sesión expirada'}
                </span>
                <a href="/login" className="underline hover:text-red-200 transition-colors">
                  {language === 'en' ? 'Click here to log in again' : 'Haz clic aquí para iniciar sesión de nuevo'}
                </a>
              </div>
            </div>
          )}
          <button 
            type="button" 
            onClick={handleQuickGenerate}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30 rounded-xl font-semibold transition-colors mb-6"
          >
            <Zap className="w-4 h-4" />
            {language === 'en' ? '⚡ Quick Generate' : '⚡ Generar Demo'}
          </button>

          <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-white/60">
                  {language === 'en' ? 'First Name' : 'Nombre'}
                </label>
                <Input 
                  value={firstName} 
                  onChange={(e) => setFirstName(e.target.value)} 
                  required 
                  autoComplete="off"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-white/60">
                  {language === 'en' ? 'Last Name' : 'Apellido'}
                </label>
                <Input 
                  value={lastName} 
                  onChange={(e) => setLastName(e.target.value)} 
                  required 
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-white/60">
                Email
              </label>
              <Input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required 
                autoComplete="off"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-white/60">
                {language === 'en' ? 'Password' : 'Contraseña'}
              </label>
              <div className="flex gap-2">
                <Input 
                  type="text" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  required 
                  className="font-mono"
                  autoComplete="new-password"
                />
                <button 
                  type="button"
                  onClick={() => setPassword(generatePassword())}
                  className="px-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white/70 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-white/60">
                  {language === 'en' ? 'Plan' : 'Plan'}
                </label>
                <select 
                  value={planId} 
                  onChange={(e) => setPlanId(e.target.value)}
                  className="w-full bg-[#150f28] border border-white/10 text-white text-sm rounded-xl px-4 py-3 outline-none focus:border-primary/50 transition-colors appearance-none"
                >
                  <option value="">{language === 'en' ? 'No Plan' : 'Sin Plan'}</option>
                  <option value="__trial__">⏱ {language === 'en' ? '7-Day Free Trial' : 'Prueba Gratuita 7 Días'}</option>
                  {plans.map(p => (
                    <option key={p.id} value={p.id}>
                      {language === 'en' ? p.name_en : p.name_es}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-white/60">
                  {language === 'en' ? 'Language' : 'Idioma'}
                </label>
                <select 
                  value={userLanguage} 
                  onChange={(e) => setUserLanguage(e.target.value)}
                  className="w-full bg-[#150f28] border border-white/10 text-white text-sm rounded-xl px-4 py-3 outline-none focus:border-primary/50 transition-colors appearance-none"
                >
                  <option value="es">{language === 'en' ? 'Spanish' : 'Español'}</option>
                  <option value="en">{language === 'en' ? 'English' : 'Inglés'}</option>
                </select>
              </div>
            </div>

            <div className="pt-4">
              <GlowButton type="submit" disabled={isSubmitting} className="w-full py-3">
                {isSubmitting ? (
                  <Loader2 className="w-5 h-5 animate-spin mx-auto" />
                ) : (
                  language === 'en' ? 'Create User' : 'Crear Usuario'
                )}
              </GlowButton>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
