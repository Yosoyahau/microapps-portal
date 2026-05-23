"use client";

import { useState } from "react";
import { useTranslation } from "@/hooks/useTranslation";
import { X, Zap, RefreshCw, Loader2 } from "lucide-react";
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
  const [isSubmitting, setIsSubmitting] = useState(false);

  const generatePassword = () => {
    return Math.random().toString(36).slice(-8);
  };

  const handleQuickGenerate = () => {
    const randomFirst = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
    const randomLast = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
    const randomEmail = `demo_${Math.random().toString(36).slice(-5)}@gmail.com`;
    
    setFirstName(randomFirst);
    setLastName(randomLast);
    setEmail(randomEmail);
    setPassword(generatePassword());

    if (plans.length > 0) {
      // Find current index
      const currentIndex = plans.findIndex(p => p.id === planId);
      const nextIndex = (currentIndex + 1) % plans.length;
      setPlanId(plans[nextIndex].id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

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
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to create user");
      }

      toast({
        title: `User created! Email: ${email} | Pass: ${password}`,
        type: 'success'
      });
      
      router.refresh();
      onClose();
    } catch (err) {
      const error = err as Error;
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
          <button 
            type="button" 
            onClick={handleQuickGenerate}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30 rounded-xl font-semibold transition-colors mb-6"
          >
            <Zap className="w-4 h-4" />
            {language === 'en' ? '⚡ Quick Generate' : '⚡ Generar Demo'}
          </button>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-white/60">
                  {language === 'en' ? 'First Name' : 'Nombre'}
                </label>
                <Input 
                  value={firstName} 
                  onChange={(e) => setFirstName(e.target.value)} 
                  required 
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
                {plans.map(p => (
                  <option key={p.id} value={p.id}>
                    {language === 'en' ? p.name_en : p.name_es}
                  </option>
                ))}
              </select>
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
