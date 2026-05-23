"use client";

import { useState } from "react";
import { useTranslation } from "@/hooks/useTranslation";
import { ArrowLeft, Shield, User, Loader2, Save, LayoutGrid, CheckCircle2, XCircle } from "lucide-react";
import Link from "next/link";
import { GlowButton } from "@/components/ui/GlowButton";
import { useToast } from "@/components/ui/ToastProvider";
import { useRouter } from "next/navigation";

interface Plan {
  id: string;
  name_en: string;
  name_es: string;
  price_monthly: number;
}

interface AppInfo {
  slug: string;
  name_en?: string;
  name_es?: string;
}

interface Execution {
  id: string;
  status: string;
  created_at: string;
  micro_apps?: AppInfo;
}

interface UserData {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  created_at: string;
  plan_id: string | null;
  plans?: Plan | null;
}

interface UserDetailClientProps {
  user: UserData;
  plans: Plan[];
  accessibleSlugs: string[];
  executions: Execution[];
}

export function UserDetailClient({ user, plans, accessibleSlugs, executions }: UserDetailClientProps) {
  const { language } = useTranslation();
  const { toast } = useToast();
  const router = useRouter();

  const [selectedPlanId, setSelectedPlanId] = useState(user.plan_id || "");
  const [isSaving, setIsSaving] = useState(false);

  const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase() || '?';

  const handleSavePlan = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/update-user-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, planId: selectedPlanId || null }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update plan");
      }

      toast({
        title: language === 'en' ? 'Plan updated successfully' : 'Plan actualizado exitosamente',
        type: 'success'
      });
      
      router.refresh();
    } catch (err) {
      const error = err as Error;
      toast({
        title: error.message || "An error occurred",
        type: 'error'
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <Link 
          href="/admin" 
          className="inline-flex items-center gap-2 text-white/50 hover:text-white transition-colors mb-4 text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          {language === 'en' ? 'Back to Users' : 'Volver a Usuarios'}
        </Link>
        <h1 className="text-3xl font-bold bg-linear-to-r from-white to-white/60 bg-clip-text text-transparent">
          {language === 'en' ? 'User Details' : 'Detalles de Usuario'}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-[#0f0a1c] border border-white/10 rounded-2xl p-6 shadow-xl">
            <div className="flex flex-col items-center text-center">
              <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center font-bold text-3xl text-primary border-4 border-primary/30 mb-4 shadow-[0_0_20px_rgba(124,58,237,0.2)]">
                {initials}
              </div>
              <h2 className="text-xl font-bold text-white mb-1">{user.first_name} {user.last_name}</h2>
              <p className="text-white/60 text-sm mb-4">{user.email}</p>
              
              <div className="flex gap-2">
                {user.role === 'admin' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    <Shield className="w-3.5 h-3.5" />
                    Admin
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-white/10 text-white/60 border border-white/10">
                    <User className="w-3.5 h-3.5" />
                    User
                  </span>
                )}
              </div>
            </div>
            
            <div className="mt-6 pt-6 border-t border-white/10 space-y-4">
              <div>
                <div className="text-xs font-medium text-white/40 uppercase mb-1">
                  {language === 'en' ? 'User ID' : 'ID de Usuario'}
                </div>
                <div className="text-sm text-white/80 font-mono truncate">{user.id}</div>
              </div>
              <div>
                <div className="text-xs font-medium text-white/40 uppercase mb-1">
                  {language === 'en' ? 'Joined' : 'Registrado'}
                </div>
                <div className="text-sm text-white/80">
                  {new Date(user.created_at).toLocaleDateString(language === 'en' ? 'en-US' : 'es-ES', { 
                    year: 'numeric', month: 'long', day: 'numeric' 
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#0f0a1c] border border-white/10 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="font-bold text-white text-lg">
              {language === 'en' ? 'Plan Assignment' : 'Asignación de Plan'}
            </h3>
            
            <div className="space-y-4">
              <select 
                value={selectedPlanId} 
                onChange={(e) => setSelectedPlanId(e.target.value)}
                className="w-full bg-black/20 border border-white/10 text-white text-sm rounded-xl px-4 py-3 outline-none focus:border-primary/50 transition-colors appearance-none"
              >
                <option value="">{language === 'en' ? 'No Plan' : 'Sin Plan'}</option>
                {plans.map(p => (
                  <option key={p.id} value={p.id}>
                    {language === 'en' ? p.name_en : p.name_es} (${p.price_monthly})
                  </option>
                ))}
              </select>

              <GlowButton 
                onClick={handleSavePlan} 
                disabled={isSaving || selectedPlanId === (user.plan_id || "")}
                className="w-full py-2.5 flex items-center justify-center gap-2"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    {language === 'en' ? 'Save Plan' : 'Guardar Plan'}
                  </>
                )}
              </GlowButton>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#0f0a1c] border border-white/10 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-white text-lg">
                {language === 'en' ? 'Accessible Apps' : 'Apps Accesibles'}
              </h3>
              <span className="text-xs font-medium bg-white/5 border border-white/10 px-3 py-1 rounded-full text-white/60">
                {accessibleSlugs.length} {language === 'en' ? 'accessible' : 'accesibles'}
              </span>
            </div>
            
            {accessibleSlugs.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {accessibleSlugs.map(slug => (
                  <span key={slug} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20">
                    <LayoutGrid className="w-3.5 h-3.5" />
                    {slug}
                  </span>
                ))}
              </div>
            ) : (
              <div className="p-4 bg-white/5 border border-white/10 rounded-xl text-center text-white/40 text-sm">
                {language === 'en' ? 'This user has no accessible apps.' : 'Este usuario no tiene apps accesibles.'}
              </div>
            )}
            
            <p className="text-xs text-white/30 mt-4 text-center">
              {language === 'en' ? '*Override management coming in Day 9' : '*La gestión de permisos individuales llegará en el Día 9'}
            </p>
          </div>

          <div className="bg-[#0f0a1c] border border-white/10 rounded-2xl p-0 shadow-xl overflow-hidden">
            <div className="p-6 border-b border-white/10">
              <h3 className="font-bold text-white text-lg">
                {language === 'en' ? 'Execution History' : 'Historial de Ejecuciones'}
              </h3>
              <p className="text-sm text-white/50">
                {language === 'en' ? 'Last 10 executions from this user.' : 'Últimas 10 ejecuciones de este usuario.'}
              </p>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-white/70">
                <thead className="text-xs uppercase bg-black/40 text-white/50 border-b border-white/10">
                  <tr>
                    <th className="px-6 py-3 font-medium">App</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {executions.length > 0 ? executions.map((ex) => {
                    const isSuccess = ex.status === 'completed';
                    const appName = ex.micro_apps 
                      ? (language === 'en' ? ex.micro_apps.name_en : ex.micro_apps.name_es) || ex.micro_apps.slug 
                      : 'Unknown App';

                    return (
                      <tr key={ex.id} className="hover:bg-white/5 transition-colors">
                        <td className="px-6 py-4 font-medium text-white">{appName}</td>
                        <td className="px-6 py-4">
                          {isSuccess ? (
                            <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Completed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">
                              <XCircle className="w-3.5 h-3.5" />
                              {ex.status}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-white/60">
                          {new Date(ex.created_at).toLocaleDateString(language === 'en' ? 'en-US' : 'es-ES', { 
                            year: 'numeric', month: 'short', day: 'numeric' 
                          })}
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr>
                      <td colSpan={3} className="px-6 py-12 text-center text-white/40">
                        {language === 'en' ? 'No executions found.' : 'No se encontraron ejecuciones.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
