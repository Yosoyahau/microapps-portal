"use client";

import React, { useEffect, useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { createClient } from '@/lib/supabase/client';
import { History, Loader2, AlertCircle, Trash2 } from 'lucide-react';

interface AppHistoryProps {
  appId: string;
  onSelect: (executionId: string) => void;
}

interface ExecutionRow {
  id: string;
  app_id: string;
  user_id: string;
  inputs: Record<string, string>;
  status: 'pending' | 'processing' | 'completed' | 'error';
  result?: { markdown: string };
  error_message?: string;
  created_at: string;
}

export function AppHistory({ appId, onSelect }: AppHistoryProps) {
  const { language } = useTranslation();
  const [history, setHistory] = useState<ExecutionRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();
  const deletingRef = React.useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!appId) return;

    const fetchHistory = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error: fetchError } = await supabase
          .from('app_executions')
          .select('*')
          .eq('app_id', appId)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (fetchError) throw fetchError;
        // Filter out any IDs that are currently being deleted (race condition guard)
        const rows = (data as ExecutionRow[]) || [];
        setHistory(rows.filter(r => !deletingRef.current.has(r.id)));
      } catch (err) {
        const errorObject = err as Error;
        setError(errorObject.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchHistory();

    const channel = supabase.channel(`history_${appId}`)
      .on('postgres_changes', {
        event: '*', 
        schema: 'public',
        table: 'app_executions',
        filter: `app_id=eq.${appId}`
      }, () => {
        // Refetch silently on any insert/update (guard against race with delete)
        fetchHistory();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [appId, supabase]);


  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm(language === 'en' ? 'Are you sure you want to delete this record?' : '¿Seguro que quieres eliminar este registro?')) return;
    
    // Track that we're deleting this ID to prevent realtime from re-adding it
    deletingRef.current.add(id);

    // Optimistic delete from local state
    setHistory(prev => prev.filter(h => h.id !== id));
    
    // Database delete (with user_id to satisfy RLS)
    const { data: { user } } = await supabase.auth.getUser();
    const { error: deleteError } = await supabase
      .from('app_executions')
      .delete()
      .eq('id', id)
      .eq('user_id', user?.id ?? '');
      
    deletingRef.current.delete(id);

    if (deleteError) {
      console.error('Error deleting:', deleteError);
      // Restore state by refetching since delete failed
      const { data: { user: u } } = await supabase.auth.getUser();
      if (u) {
        const { data } = await supabase
          .from('app_executions')
          .select('*')
          .eq('app_id', appId)
          .eq('user_id', u.id)
          .order('created_at', { ascending: false });
        if (data) setHistory(data as ExecutionRow[]);
      }
    }
  };

  const extractMainQuery = (inputs: Record<string, string>) => {
    // Intelligent extraction
    if (inputs.topic) return inputs.topic;
    if (inputs.query) return inputs.query;
    if (inputs.title) return inputs.title;
    
    // Find longest string
    let longest = '';
    for (const val of Object.values(inputs)) {
      if (typeof val === 'string' && val.length > longest.length && val !== 'true' && val !== 'false') {
        longest = val;
      }
    }
    return longest || (language === 'en' ? 'No details provided' : 'Sin detalles proporcionados');
  };

  const extractTitleFromMarkdown = (markdown?: string) => {
    if (!markdown) return null;
    const lines = markdown.split('\n');
    for (let line of lines) {
      line = line.trim();
      if (line) {
        if (line.startsWith('#')) {
          return line.replace(/^#+\s*/, '');
        }
        if (line.startsWith('|') || line.startsWith('-')) continue;
        return line;
      }
    }
    return null;
  };

  const getBadges = (inputs: Record<string, string>) => {
    const badges: string[] = [];
    
    // Look for specific key attributes
    const keysToShow = ['budget', 'tone', 'platform', 'audience_level', 'goal', 'duration', 'length'];
    for (const key of keysToShow) {
      if (inputs[key]) {
        let val = inputs[key];
        if (key === 'budget') {
          // Extract first word, e.g. "$0" or "Low" or "High" or "Bajo" or "Alto"
          val = val.split(' ')[0];
        } else if (key === 'audience_level') {
          // Extract first word: "Beginner", "Intermediate", "Expert", "Principiante", "Intermedio", "Experto"
          val = val.split(' ')[0];
        } else if (key === 'duration' || key === 'length') {
          // Extract first word: "Short", "Medium", "Long", "Corto", "Medio", "Largo"
          val = val.split(' ')[0];
        } else if (key === 'goal') {
          if (val.includes('/')) {
            val = val.split('/')[0];
          }
        }
        badges.push(val);
      }
    }
    return badges;
  };


  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-white/50">
        <Loader2 className="w-8 h-8 animate-spin mb-4" />
        <p>{language === 'en' ? 'Loading history...' : 'Cargando historial...'}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-red-400">
        <AlertCircle className="w-8 h-8 mb-4" />
        <p className="text-center">{error}</p>
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-white/50 text-center">
        <History className="w-12 h-12 mb-4 opacity-20" />
        <p>{language === 'en' ? 'No history yet.' : 'Aún no hay historial.'}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {history.map((exec) => {
        const generatedTitle = exec.status === 'completed' ? extractTitleFromMarkdown(exec.result?.markdown) : null;
        const mainQuery = generatedTitle || extractMainQuery(exec.inputs);
        const dateObj = new Date(exec.created_at);
        const rtf = new Intl.RelativeTimeFormat(language === 'en' ? 'en' : 'es', { numeric: 'auto' });
        const daysDifference = Math.round((dateObj.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
        
        let dateStr = '';
        if (Math.abs(daysDifference) < 1) {
          const hoursDiff = Math.round((dateObj.getTime() - new Date().getTime()) / (1000 * 60 * 60));
          if (Math.abs(hoursDiff) < 1) {
            const minDiff = Math.round((dateObj.getTime() - new Date().getTime()) / (1000 * 60));
            dateStr = rtf.format(minDiff, 'minute');
          } else {
            dateStr = rtf.format(hoursDiff, 'hour');
          }
        } else {
          dateStr = rtf.format(daysDifference, 'day');
        }

        const responseLanguage = exec.inputs.responseLanguage || exec.inputs.target_language || exec.inputs.language || exec.inputs.idioma;
        const extraBadges = getBadges(exec.inputs);

        return (
          <div
            key={exec.id}
            role="button"
            tabIndex={0}
            onClick={() => onSelect(exec.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                onSelect(exec.id);
              }
            }}
            className="flex flex-col text-left p-4 bg-white/5 border border-white/10 hover:bg-white/10 transition-colors rounded-xl gap-2 group relative cursor-pointer"
          >
            <div className="flex items-center justify-between w-full pr-8">
              <span className="text-xs text-white/40">{dateStr}</span>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {responseLanguage && (
                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-white/10 text-white/70 uppercase">
                    {responseLanguage}
                  </span>
                )}
                {extraBadges.map((badgeText, idx) => (
                  <span key={idx} className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-primary/20 text-primary-300 uppercase">
                    {badgeText}
                  </span>
                ))}
                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                  exec.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                  exec.status === 'error' ? 'bg-red-500/20 text-red-400' :
                  'bg-primary/20 text-primary-300'
                }`}>
                  {exec.status}
                </span>
              </div>
            </div>
            
            <button
              onClick={(e) => handleDelete(e, exec.id)}
              className="absolute top-3 right-3 p-1.5 text-white/20 hover:text-red-400 hover:bg-red-400/10 rounded-md transition-colors opacity-0 group-hover:opacity-100"
              title={language === 'en' ? 'Delete' : 'Eliminar'}
            >
              <Trash2 className="w-4 h-4" />
            </button>
            
            <p 
              className="text-sm text-white/90 line-clamp-2 leading-relaxed mt-1"
              title={mainQuery}
            >
              {mainQuery}
            </p>
          </div>
        );
      })}
    </div>
  );
}
