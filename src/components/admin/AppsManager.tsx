"use client";

import { useState } from "react";
import { useTranslation } from "@/hooks/useTranslation";
import { LayoutGrid, Loader2, Star, Shield, Clock } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import { useRouter } from "next/navigation";

interface App {
  id: string;
  slug: string;
  name_en: string;
  name_es: string;
  icon: string;
  access_tier: string;
}

export function AppsManager({ apps }: { apps: App[] }) {
  const { language } = useTranslation();
  const { toast } = useToast();
  const router = useRouter();
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleTierChange = async (id: string, tier: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/admin/update-app-tier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, tier })
      });
      if (!res.ok) throw new Error("Failed to update tier");
      
      toast({ 
        title: language === 'en' ? 'App updated successfully' : 'App actualizada exitosamente', 
        type: "success" 
      });
      router.refresh();
    } catch (err) {
      const error = err as Error;
      toast({ title: error.message, type: "error" });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold bg-linear-to-r from-white to-white/60 bg-clip-text text-transparent">
          {language === 'en' ? 'Apps Management' : 'Gestión de Apps'}
        </h1>
        <p className="text-white/60 mt-1">
          {language === 'en' ? 'Manage micro-apps and access tiers (Trial, Premium, VIP)' : 'Administra las micro-apps y sus niveles de acceso (Trial, Premium, VIP)'}
        </p>
      </div>

      <div className="bg-[#0f0a1c] border border-white/10 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-white/70">
            <thead className="text-xs uppercase bg-black/40 text-white/50 border-b border-white/10">
              <tr>
                <th className="px-6 py-4 font-medium">App</th>
                <th className="px-6 py-4 font-medium">Slug</th>
                <th className="px-6 py-4 font-medium">Access Tier</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {apps.map(app => {
                const name = language === 'en' ? app.name_en : app.name_es;
                return (
                  <tr key={app.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                          <LayoutGrid className="w-4 h-4 text-primary" />
                        </div>
                        <span className="font-medium text-white">{name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-white/50">
                      {app.slug}
                    </td>
                    <td className="px-6 py-4">
                      {app.access_tier === 'trial_eligible' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <Clock className="w-3.5 h-3.5" /> Trial Eligible
                        </span>
                      )}
                      {app.access_tier === 'standard' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-white/10 text-white/70 border border-white/10">
                          <Shield className="w-3.5 h-3.5" /> Standard / Premium
                        </span>
                      )}
                      {app.access_tier === 'vip' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          <Star className="w-3.5 h-3.5" /> VIP Exclusive
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {updatingId === app.id && <Loader2 className="w-4 h-4 animate-spin text-primary" />}
                        <select
                          value={app.access_tier}
                          onChange={(e) => handleTierChange(app.id, e.target.value)}
                          disabled={updatingId === app.id}
                          className="bg-black/40 border border-white/10 text-white text-xs rounded-lg px-3 py-1.5 outline-none focus:border-primary/50 transition-colors appearance-none pr-8 cursor-pointer disabled:opacity-50"
                          style={{
                            backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                            backgroundPosition: 'right 0.25rem center',
                            backgroundRepeat: 'no-repeat',
                            backgroundSize: '1.5em 1.5em'
                          }}
                        >
                          <option value="standard">Standard</option>
                          <option value="trial_eligible">Trial Eligible</option>
                          <option value="vip">VIP</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
