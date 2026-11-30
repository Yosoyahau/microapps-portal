import { createClient } from '@supabase/supabase-js';
import { PlansManager } from '@/components/admin/PlansManager';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AdminPlansPage() {
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    {
      auth: { persistSession: false },
      global: {
        fetch: (url, init) => fetch(url, { ...init, cache: 'no-store' })
      }
    }
  );

  const { data: plans } = await supabaseAdmin
    .from('plans')
    .select('*, plan_apps(app_id)')
    .order('sort_order', { ascending: true });

  const { data: apps } = await supabaseAdmin
    .from('micro_apps')
    .select('id, slug, name_en, name_es, icon')
    .order('created_at', { ascending: true });

  const { data: users } = await supabaseAdmin
    .from('users')
    .select('plan_id')
    .not('plan_id', 'is', null);

  const userCounts = (users || []).reduce((acc: Record<string, number>, user) => {
    if (user.plan_id) {
      acc[user.plan_id] = (acc[user.plan_id] || 0) + 1;
    }
    return acc;
  }, {});

  return (
    <PlansManager 
      plans={plans || []} 
      apps={apps || []} 
      userCounts={userCounts} 
    />
  );
}
