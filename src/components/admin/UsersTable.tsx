"use client";

import { useState } from "react";
import { useTranslation } from "@/hooks/useTranslation";
import { Search, Plus, Shield, User, ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { GlowButton } from "@/components/ui/GlowButton";
import { AddUserModal } from "./AddUserModal";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface Plan {
  id: string;
  name_en: string;
  name_es: string;
  slug: string;
  sort_order: number;
}

interface UserData {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  created_at: string;
  language?: string | null;
  plan_id?: string | null;
  plan_source?: string | null;
  plans?: Plan | null;
}

interface UsersTableProps {
  users: UserData[];
  plans: Plan[];
}

export function UsersTable({ users, plans }: UsersTableProps) {
  const { language } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filteredUsers = users.filter((u) => {
    const term = searchTerm.toLowerCase();
    const fullName = `${u.first_name} ${u.last_name}`.toLowerCase();
    return fullName.includes(term) || u.email.toLowerCase().includes(term);
  });

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE) || 1;
  const paginatedUsers = filteredUsers.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-linear-to-r from-white to-white/60 bg-clip-text text-transparent">
            {language === 'en' ? 'User Management' : 'Gestión de Usuarios'}
          </h1>
          <p className="text-white/60 mt-1">
            {language === 'en' ? 'Manage registered portal users' : 'Administra los usuarios registrados en el portal'}
          </p>
        </div>
        <GlowButton onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 px-4 py-2">
          <Plus className="w-4 h-4" />
          {language === 'en' ? 'Add User' : 'Agregar Usuario'}
        </GlowButton>
      </div>

      <div className="bg-[#0f0a1c] border border-white/10 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-white/10 bg-white/5">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              placeholder={language === 'en' ? 'Search users...' : 'Buscar usuarios...'}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              className="w-full bg-black/20 border border-white/10 text-white text-sm rounded-xl pl-10 pr-4 py-2 outline-none focus:border-primary/50 transition-colors"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-white/70">
            <thead className="text-xs uppercase bg-black/40 text-white/50 border-b border-white/10">
              <tr>
                <th className="px-6 py-4 font-medium">{language === 'en' ? 'User' : 'Usuario'}</th>
                <th className="px-6 py-4 font-medium">{language === 'en' ? 'Role' : 'Rol'}</th>
                <th className="px-6 py-4 font-medium">{language === 'en' ? 'Language' : 'Idioma'}</th>
                <th className="px-6 py-4 font-medium">{language === 'en' ? 'Plan' : 'Plan'}</th>
                <th className="px-6 py-4 font-medium">{language === 'en' ? 'Joined' : 'Registro'}</th>
                <th className="px-6 py-4 font-medium text-right">{language === 'en' ? 'Actions' : 'Acciones'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 bg-[#0f0a1c]">
              {paginatedUsers.map((u) => {
                const initials = `${u.first_name?.[0] || ''}${u.last_name?.[0] || ''}`.toUpperCase() || '?';
                let planName = language === 'en' ? 'No Plan' : 'Sin Plan';
                if (u.plans) {
                  planName = language === 'en' ? u.plans.name_en : u.plans.name_es;
                } else if (u.plan_source === 'trial') {
                  planName = language === 'en' ? '⏱ 7-Day Free Trial' : '⏱ Prueba 7 Días';
                }
                
                return (
                  <tr key={u.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary border border-primary/30 shrink-0">
                          {initials}
                        </div>
                        <div>
                          <div className="font-semibold text-white">{u.first_name} {u.last_name}</div>
                          <div className="text-xs text-white/50">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {u.role === 'admin' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          <Shield className="w-3 h-3" />
                          Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-white/10 text-white/60 border border-white/10">
                          <User className="w-3 h-3" />
                          User
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "text-xs font-medium px-2.5 py-1 rounded-full border",
                        u.language === 'en'
                          ? "bg-sky-500/10 text-sky-400 border-sky-500/20"
                          : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                      )}>
                        {u.language === 'en' ? '🇬🇧 EN' : '🇪🇸 ES'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "text-xs font-medium px-2.5 py-1 rounded-full border",
                        u.plans 
                          ? "bg-primary/10 text-primary border-primary/20" 
                          : u.plan_source === 'trial'
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : "bg-white/5 text-white/40 border-white/10"
                      )}>
                        {planName}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-white/60">
                      {new Date(u.created_at).toLocaleDateString(language === 'en' ? 'en-US' : 'es-ES', { 
                        year: 'numeric', month: 'short', day: 'numeric' 
                      })}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link 
                        href={`/admin/users/${u.id}`}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white transition-colors text-xs font-medium"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {language === 'en' ? 'View' : 'Ver'}
                      </Link>
                    </td>
                  </tr>
                );
              })}
              
              {paginatedUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-white/40">
                    {language === 'en' ? 'No users found.' : 'No se encontraron usuarios.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-white/10 flex items-center justify-between text-sm text-white/60 bg-black/20">
          <div>
            {language === 'en' ? 'Showing ' : 'Mostrando '}
            <span className="text-white font-medium">
              {filteredUsers.length === 0 ? 0 : (page - 1) * ITEMS_PER_PAGE + 1}
            </span>
            {language === 'en' ? ' to ' : ' a '}
            <span className="text-white font-medium">
              {Math.min(page * ITEMS_PER_PAGE, filteredUsers.length)}
            </span>
            {language === 'en' ? ' of ' : ' de '}
            <span className="text-white font-medium">{filteredUsers.length}</span>
            {language === 'en' ? ' users' : ' usuarios'}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-50 disabled:pointer-events-none transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-50 disabled:pointer-events-none transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <AddUserModal 
          onClose={() => setIsModalOpen(false)} 
          plans={plans}
        />
      )}
    </div>
  );
}
