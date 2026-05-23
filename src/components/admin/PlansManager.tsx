"use client";

import { useState } from "react";
import { useTranslation } from "@/hooks/useTranslation";
import { Plus, Edit2, Trash2, Check, X, Loader2, Save, LayoutGrid, User } from "lucide-react";
import { GlowButton } from "@/components/ui/GlowButton";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/ToastProvider";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface App {
  id: string;
  slug: string;
  name_en: string;
  name_es: string;
  icon: string;
}

interface PlanApp {
  app_id: string;
}

interface Plan {
  id: string;
  slug: string;
  name_en: string;
  name_es: string;
  price_monthly: number;
  items_en: string[];
  items_es: string[];
  sort_order: number;
  plan_apps: PlanApp[];
}

interface PlansManagerProps {
  plans: Plan[];
  apps: App[];
  userCounts: Record<string, number>;
}

export function PlansManager({ plans, apps, userCounts }: PlansManagerProps) {
  const { language } = useTranslation();
  const { toast } = useToast();
  const router = useRouter();

  const [editingPlan, setEditingPlan] = useState<Partial<Plan> | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const handleEdit = (plan: Plan) => {
    setEditingPlan({ ...plan });
  };

  const handleCreateNew = () => {
    setEditingPlan({
      id: "",
      name_en: "New Plan",
      name_es: "Nuevo Plan",
      price_monthly: 0,
      items_en: ["Item 1"],
      items_es: ["Elemento 1"],
      sort_order: plans.length + 1,
      plan_apps: [],
    });
  };

  const handleCancelEdit = () => {
    setEditingPlan(null);
  };

  const handleItemChange = (lang: 'en'|'es', index: number, val: string) => {
    if (!editingPlan) return;
    const key = lang === 'en' ? 'items_en' : 'items_es';
    const newItems = [...(editingPlan[key] || [])];
    newItems[index] = val;
    setEditingPlan({ ...editingPlan, [key]: newItems });
  };

  const handleAddItem = (lang: 'en'|'es') => {
    if (!editingPlan) return;
    const key = lang === 'en' ? 'items_en' : 'items_es';
    const newItems = [...(editingPlan[key] || []), ""];
    setEditingPlan({ ...editingPlan, [key]: newItems });
  };

  const handleRemoveItem = (lang: 'en'|'es', index: number) => {
    if (!editingPlan) return;
    const key = lang === 'en' ? 'items_en' : 'items_es';
    const newItems = [...(editingPlan[key] || [])];
    newItems.splice(index, 1);
    setEditingPlan({ ...editingPlan, [key]: newItems });
  };

  const handleSave = async () => {
    if (!editingPlan) return;
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/save-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingPlan),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save plan");
      }

      toast({
        title: language === 'en' ? 'Plan saved' : 'Plan guardado',
        type: 'success'
      });
      setEditingPlan(null);
      router.refresh();
    } catch (err) {
      const error = err as Error;
      toast({
        title: error.message,
        type: 'error'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(language === 'en' ? 'Are you sure you want to delete this plan?' : '¿Estás seguro de que quieres eliminar este plan?')) return;
    
    setIsDeleting(id);
    try {
      const res = await fetch("/api/admin/delete-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete plan");
      }

      toast({
        title: language === 'en' ? 'Plan deleted' : 'Plan eliminado',
        type: 'success'
      });
      router.refresh();
    } catch (err) {
      const error = err as Error;
      toast({
        title: error.message,
        type: 'error'
      });
    } finally {
      setIsDeleting(null);
    }
  };

  const toggleApp = async (planId: string, appId: string, currentlyHas: boolean) => {
    if (!planId) return; // Cannot toggle apps on an unsaved plan yet
    
    try {
      // Optimistic update in UI by replacing plan apps logic (since we just refresh we rely on router.refresh)
      const res = await fetch("/api/admin/toggle-plan-app", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, appId, action: currentlyHas ? 'remove' : 'add' }),
      });

      if (!res.ok) throw new Error("Failed to toggle app");
      
      router.refresh();
    } catch (err) {
      const error = err as Error;
      toast({
        title: error.message,
        type: 'error'
      });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-linear-to-r from-white to-white/60 bg-clip-text text-transparent">
            {language === 'en' ? 'Plans Management' : 'Gestión de Planes'}
          </h1>
          <p className="text-white/60 mt-1">
            {language === 'en' ? 'Manage subscription plans and app access' : 'Administra los planes de suscripción y el acceso a apps'}
          </p>
        </div>
        {!editingPlan && (
          <GlowButton onClick={handleCreateNew} className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            {language === 'en' ? 'Add New Plan' : 'Agregar Plan'}
          </GlowButton>
        )}
      </div>

      {editingPlan ? (
        <div className="bg-[#0f0a1c] border border-primary/30 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="text-xl font-bold text-white">
              {editingPlan.id ? (language === 'en' ? 'Edit Plan' : 'Editar Plan') : (language === 'en' ? 'New Plan' : 'Nuevo Plan')}
            </h2>
            <button onClick={handleCancelEdit} className="p-2 text-white/50 hover:text-white hover:bg-white/5 rounded-lg transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-white/60">Name (EN)</label>
                <Input value={editingPlan.name_en || ""} onChange={e => setEditingPlan({ ...editingPlan, name_en: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-white/60">Name (ES)</label>
                <Input value={editingPlan.name_es || ""} onChange={e => setEditingPlan({ ...editingPlan, name_es: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-white/60">Price (Monthly)</label>
                <Input type="number" step="0.01" value={editingPlan.price_monthly || 0} onChange={e => setEditingPlan({ ...editingPlan, price_monthly: parseFloat(e.target.value) || 0 })} />
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-white/60">Features (EN)</label>
                  <button onClick={() => handleAddItem('en')} className="text-xs text-primary hover:text-primary-focus flex items-center gap-1">
                    <Plus className="w-3 h-3" /> Add Item
                  </button>
                </div>
                {editingPlan.items_en?.map((item, i) => (
                  <div key={`en-${i}`} className="flex gap-2">
                    <Input value={item} onChange={e => handleItemChange('en', i, e.target.value)} className="flex-1" />
                    <button onClick={() => handleRemoveItem('en', i)} className="p-2 text-white/30 hover:text-red-400">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-white/60">Features (ES)</label>
                  <button onClick={() => handleAddItem('es')} className="text-xs text-primary hover:text-primary-focus flex items-center gap-1">
                    <Plus className="w-3 h-3" /> Agregar Elemento
                  </button>
                </div>
                {editingPlan.items_es?.map((item, i) => (
                  <div key={`es-${i}`} className="flex gap-2">
                    <Input value={item} onChange={e => handleItemChange('es', i, e.target.value)} className="flex-1" />
                    <button onClick={() => handleRemoveItem('es', i)} className="p-2 text-white/30 hover:text-red-400">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
            <button onClick={handleCancelEdit} className="px-4 py-2 text-white/60 hover:text-white transition-colors text-sm font-medium">
              {language === 'en' ? 'Cancel' : 'Cancelar'}
            </button>
            <GlowButton onClick={handleSave} disabled={isSaving} className="flex items-center gap-2">
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {language === 'en' ? 'Save Changes' : 'Guardar Cambios'}
            </GlowButton>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map(plan => {
            const userCount = userCounts[plan.id] || 0;
            const items = language === 'en' ? plan.items_en : plan.items_es;
            const name = language === 'en' ? plan.name_en : plan.name_es;

            return (
              <div key={plan.id} className="bg-[#0f0a1c] border border-white/10 rounded-2xl p-6 shadow-xl flex flex-col transition-all hover:border-white/20">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white">{name}</h3>
                    <div className="text-2xl font-black text-primary mt-1">${plan.price_monthly}<span className="text-sm text-white/40 font-normal">/mo</span></div>
                  </div>
                  <div className="bg-white/5 border border-white/10 px-3 py-1 rounded-full flex items-center gap-2 text-sm text-white/60">
                    <User className="w-3.5 h-3.5" />
                    <span className="font-medium text-white">{userCount}</span>
                  </div>
                </div>

                <div className="space-y-2 mb-6 flex-1">
                  {items.map((item, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-white/70">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-white/10 pt-4 mb-6">
                  <div className="text-xs font-medium text-white/40 uppercase mb-3">
                    {language === 'en' ? 'Included Apps' : 'Apps Incluidas'}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {apps.map(app => {
                      const isIncluded = plan.plan_apps.some(pa => pa.app_id === app.id);
                      return (
                        <button
                          key={app.id}
                          onClick={() => toggleApp(plan.id, app.id, isIncluded)}
                          className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer",
                            isIncluded 
                              ? "bg-primary/20 text-primary border-primary/30 hover:bg-primary/30 hover:border-primary/50" 
                              : "bg-white/5 text-white/30 border-white/10 hover:bg-white/10 hover:text-white/50 hover:border-white/20"
                          )}
                          title={language === 'en' ? app.name_en : app.name_es}
                        >
                          <LayoutGrid className="w-3 h-3" />
                          <span className="truncate max-w-[100px]">{language === 'en' ? app.name_en : app.name_es}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-4 border-t border-white/10 mt-auto">
                  <button 
                    onClick={() => handleEdit(plan)}
                    className="flex-1 flex items-center justify-center gap-2 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-colors text-sm font-medium"
                  >
                    <Edit2 className="w-4 h-4" />
                    {language === 'en' ? 'Edit Plan' : 'Editar'}
                  </button>
                  <button 
                    onClick={() => handleDelete(plan.id)}
                    disabled={userCount > 0 || isDeleting === plan.id}
                    title={userCount > 0 ? (language === 'en' ? `Cannot delete - ${userCount} users on this plan` : `No se puede eliminar - ${userCount} usuarios en este plan`) : ""}
                    className="p-2 bg-white/5 hover:bg-red-500/20 text-white/50 hover:text-red-400 rounded-lg transition-colors disabled:opacity-50 disabled:pointer-events-none disabled:hover:bg-white/5 disabled:hover:text-white/50"
                  >
                    {isDeleting === plan.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
