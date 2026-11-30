"use client";

import { useState } from "react";
import { useTranslation } from "@/hooks/useTranslation";
import { ArrowLeft, Shield, User, Loader2, Save, LayoutGrid, CheckCircle2, XCircle, X, RefreshCw, Trash2, KeyRound, Eye } from "lucide-react";
import Link from "next/link";
import { GlowButton } from "@/components/ui/GlowButton";
import { useToast } from "@/components/ui/ToastProvider";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/Input";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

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
  inputs?: Record<string, unknown> | null;
  result?: { markdown?: string } | null;
  error_message?: string | null;
  micro_apps?: AppInfo;
}

interface UserData {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  created_at: string;
  language?: string | null;
  plan_id: string | null;
  plan_source?: string | null;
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

  const [selectedPlanId, setSelectedPlanId] = useState(
    user.plan_source === 'trial' ? '__trial__' : (user.plan_id || "")
  );
  const [isSaving, setIsSaving] = useState(false);

  // New admin states
  const [selectedRole, setSelectedRole] = useState(user.role);
  const [isSavingRole, setIsSavingRole] = useState(false);

  const [selectedLanguage, setSelectedLanguage] = useState(user.language || "es");
  const [isSavingLanguage, setIsSavingLanguage] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [selectedExecution, setSelectedExecution] = useState<Execution | null>(null);

  const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase() || '?';

  const handleSaveLanguage = async () => {
    setIsSavingLanguage(true);
    try {
      const res = await fetch("/api/admin/update-user-language", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, language: selectedLanguage }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update language");

      toast({
        title: language === 'en' ? 'User language updated successfully' : 'Idioma de usuario actualizado exitosamente',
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
      setIsSavingLanguage(false);
    }
  };

  const generatePassword = () => {
    return Math.random().toString(36).slice(-8);
  };

  const handleSaveRole = async () => {
    setIsSavingRole(true);
    try {
      const res = await fetch("/api/admin/update-user-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, role: selectedRole }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update role");

      toast({
        title: language === 'en' ? 'User role updated successfully' : 'Rol de usuario actualizado exitosamente',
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
      setIsSavingRole(false);
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      toast({
        title: language === 'en' ? 'Password must be at least 6 characters' : 'La contraseña debe tener al menos 6 caracteres',
        type: 'error'
      });
      return;
    }
    setIsSavingPassword(true);
    try {
      const res = await fetch("/api/admin/reset-user-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, password: newPassword }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reset password");

      toast({
        title: language === 'en' ? 'Password updated successfully' : 'Contraseña actualizada exitosamente',
        type: 'success'
      });
      setNewPassword("");
    } catch (err) {
      const error = err as Error;
      toast({
        title: error.message || "An error occurred",
        type: 'error'
      });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleDeleteUser = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch("/api/admin/delete-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete user");

      toast({
        title: language === 'en' ? 'User deleted successfully' : 'Usuario eliminado exitosamente',
        type: 'success'
      });
      router.push("/admin");
      router.refresh();
    } catch (err) {
      const error = err as Error;
      toast({
        title: error.message || "An error occurred",
        type: 'error'
      });
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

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
                <option value="__trial__">⏱ {language === 'en' ? '7-Day Free Trial' : 'Prueba Gratuita 7 Días'}</option>
                {plans.map(p => (
                  <option key={p.id} value={p.id}>
                    {language === 'en' ? p.name_en : p.name_es} (${p.price_monthly})
                  </option>
                ))}
              </select>

              <GlowButton 
                onClick={handleSavePlan} 
                disabled={isSaving || selectedPlanId === (user.plan_source === 'trial' ? '__trial__' : (user.plan_id || ""))}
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

          {/* Account Control Card */}
          <div className="bg-[#0f0a1c] border border-white/10 rounded-2xl p-6 shadow-xl space-y-6">
            <h3 className="font-bold text-white text-lg flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-primary" />
              {language === 'en' ? 'Account Control' : 'Control de Cuenta'}
            </h3>

            {/* Role Control */}
            <div className="space-y-3 pt-2 border-t border-white/5">
              <label className="text-xs font-semibold text-white/50 uppercase tracking-wider block">
                {language === 'en' ? 'User Role' : 'Rol de Usuario'}
              </label>
              <div className="flex gap-2">
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="flex-1 bg-[#150f28] border border-white/10 text-white text-sm rounded-xl px-3 py-2 outline-none focus:border-primary/50 transition-colors"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
                <GlowButton
                  onClick={handleSaveRole}
                  disabled={isSavingRole || selectedRole === user.role}
                  className="px-4 py-2 flex items-center justify-center"
                >
                  {isSavingRole ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                </GlowButton>
              </div>
            </div>

            {/* Language Control */}
            <div className="space-y-3 pt-4 border-t border-white/5">
              <label className="text-xs font-semibold text-white/50 uppercase tracking-wider block">
                {language === 'en' ? 'Preferred Language' : 'Idioma Preferido'}
              </label>
              <div className="flex gap-2">
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="flex-1 bg-[#150f28] border border-white/10 text-white text-sm rounded-xl px-3 py-2 outline-none focus:border-primary/50 transition-colors"
                >
                  <option value="es">{language === 'en' ? 'Spanish' : 'Español'}</option>
                  <option value="en">{language === 'en' ? 'English' : 'Inglés'}</option>
                </select>
                <GlowButton
                  onClick={handleSaveLanguage}
                  disabled={isSavingLanguage || selectedLanguage === (user.language || 'es')}
                  className="px-4 py-2 flex items-center justify-center"
                >
                  {isSavingLanguage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                </GlowButton>
              </div>
            </div>

            {/* Password Reset */}
            <div className="space-y-3 pt-4 border-t border-white/5">
              <label className="text-xs font-semibold text-white/50 uppercase tracking-wider block">
                {language === 'en' ? 'Reset Password' : 'Restablecer Contraseña'}
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={language === 'en' ? 'New password...' : 'Nueva contraseña...'}
                    className="pr-10 font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setNewPassword(generatePassword())}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
                <GlowButton
                  onClick={handleResetPassword}
                  disabled={isSavingPassword || !newPassword}
                  className="px-4 py-2 flex items-center justify-center"
                >
                  {isSavingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                </GlowButton>
              </div>
            </div>

            {/* Danger Zone / Delete Account */}
            <div className="space-y-3 pt-4 border-t border-white/5">
              <label className="text-xs font-semibold text-red-400 uppercase tracking-wider block">
                {language === 'en' ? 'Danger Zone' : 'Zona de Peligro'}
              </label>
              {showDeleteConfirm ? (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 space-y-3">
                  <p className="text-xs text-red-300">
                    {language === 'en' 
                      ? 'Are you sure? This action is permanent and deletes all execution history.' 
                      : '¿Estás seguro? Esta acción es permanente y eliminará todo el historial.'}
                  </p>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="px-3 py-1.5 text-xs text-white/60 hover:text-white hover:bg-white/5 rounded-lg border border-white/10 transition-colors"
                    >
                      {language === 'en' ? 'Cancel' : 'Cancelar'}
                    </button>
                    <button
                      onClick={handleDeleteUser}
                      disabled={isDeleting}
                      className="px-3 py-1.5 text-xs bg-red-650 hover:bg-red-700 text-white rounded-lg flex items-center gap-1 transition-colors"
                    >
                      {isDeleting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      {language === 'en' ? 'Confirm Delete' : 'Confirmar Borrado'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-sm font-semibold transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  {language === 'en' ? 'Delete User' : 'Eliminar Usuario'}
                </button>
              )}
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
                    <th className="px-6 py-3 font-medium">{language === 'en' ? 'App' : 'App'}</th>
                    <th className="px-6 py-3 font-medium">{language === 'en' ? 'Status' : 'Estado'}</th>
                    <th className="px-6 py-3 font-medium">{language === 'en' ? 'Date' : 'Fecha'}</th>
                    <th className="px-6 py-3 font-medium text-right">{language === 'en' ? 'Action' : 'Acción'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {executions.length > 0 ? executions.map((ex) => {
                    const isSuccess = ex.status === 'completed';
                    const appName = ex.micro_apps 
                      ? (language === 'en' ? ex.micro_apps.name_en : ex.micro_apps.name_es) || ex.micro_apps.slug 
                      : 'Unknown App';

                    return (
                      <tr 
                        key={ex.id} 
                        className="hover:bg-white/5 transition-colors cursor-pointer group"
                        onClick={() => setSelectedExecution(ex)}
                      >
                        <td className="px-6 py-4 font-medium text-white">{appName}</td>
                        <td className="px-6 py-4">
                          {isSuccess ? (
                            <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {language === 'en' ? 'Completed' : 'Completado'}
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
                        <td className="px-6 py-4 text-right">
                          <span className="inline-flex items-center gap-1 text-xs text-white/40 group-hover:text-primary transition-colors">
                            <Eye className="w-3.5 h-3.5" />
                            {language === 'en' ? 'View' : 'Ver'}
                          </span>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-white/40">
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

      {/* Execution Detail Modal */}
      {selectedExecution && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedExecution(null); }}
        >
          <div className="bg-[#0f0a1c] border border-white/10 rounded-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[85vh] shadow-[0_0_50px_rgba(124,58,237,0.15)]">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/10 bg-white/5">
              <div>
                <span className="text-xs text-primary font-mono uppercase tracking-widest block mb-1">
                  {selectedExecution.micro_apps?.slug || (language === 'en' ? 'Execution Details' : 'Detalles de Ejecución')}
                </span>
                <h2 className="text-xl font-bold text-white flex items-center gap-3">
                  {selectedExecution.micro_apps 
                    ? (language === 'en' ? selectedExecution.micro_apps.name_en : selectedExecution.micro_apps.name_es) || selectedExecution.micro_apps.slug
                    : 'Unknown App'}
                  
                  {selectedExecution.status === 'completed' ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {language === 'en' ? 'Completed' : 'Completado'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">
                      <XCircle className="w-3.5 h-3.5" />
                      {selectedExecution.status}
                    </span>
                  )}
                </h2>
              </div>
              <button 
                onClick={() => setSelectedExecution(null)} 
                className="p-2 text-white/50 hover:text-white hover:bg-white/5 rounded-lg transition-colors border border-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* Inputs */}
              <div>
                <h3 className="text-sm font-semibold text-white/50 uppercase tracking-wider mb-2 font-mono">
                  {language === 'en' ? 'Inputs / Prompt Parameters' : 'Parámetros / Entradas'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 bg-white/5 border border-white/5 rounded-xl">
                  {selectedExecution.inputs && Object.keys(selectedExecution.inputs).length > 0 ? (
                    Object.entries(selectedExecution.inputs).map(([key, val]) => (
                      <div key={key} className="text-sm">
                        <span className="text-white/40 font-mono text-xs uppercase block">{key}</span>
                        <span className="text-white/90 font-medium block mt-0.5 bg-black/20 px-2 py-1 rounded border border-white/5 break-words">
                          {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-white/40 italic text-sm col-span-2">
                      {language === 'en' ? 'No input parameters recorded.' : 'No se registraron parámetros de entrada.'}
                    </div>
                  )}
                </div>
              </div>

              {/* Outputs / Results */}
              <div>
                <h3 className="text-sm font-semibold text-white/50 uppercase tracking-wider mb-2 font-mono">
                  {language === 'en' ? 'AI Generated Result' : 'Resultado Generado por IA'}
                </h3>
                <div className="p-5 bg-black/40 border border-white/5 rounded-xl text-white/80 overflow-y-auto max-h-[40vh] break-words prose prose-invert prose-sm max-w-none shadow-inner">
                  {selectedExecution.result?.markdown ? (
                    <div className="markdown-body">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {selectedExecution.result.markdown}
                      </ReactMarkdown>
                    </div>
                  ) : selectedExecution.error_message ? (
                    <div className="text-red-400 font-mono text-xs border border-red-500/20 bg-red-500/5 p-4 rounded-lg">
                      <div className="font-semibold uppercase mb-1">{language === 'en' ? 'Execution Error' : 'Error de Ejecución'}</div>
                      {selectedExecution.error_message}
                    </div>
                  ) : (
                    <div className="text-white/40 italic text-sm">
                      {language === 'en' ? 'No output content generated.' : 'No se generó contenido de salida.'}
                    </div>
                  )}
                </div>
              </div>

              {/* Timestamp */}
              <div className="text-right text-xs text-white/30 font-mono">
                {language === 'en' ? 'Execution Date: ' : 'Fecha de Ejecución: '}
                {new Date(selectedExecution.created_at).toLocaleString()}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end p-4 border-t border-white/10 bg-white/5">
              <button
                onClick={() => setSelectedExecution(null)}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white text-sm font-semibold transition-colors"
              >
                {language === 'en' ? 'Close' : 'Cerrar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
