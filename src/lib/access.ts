import { createClient } from '@supabase/supabase-js';

interface PlanAppRow {
  micro_apps: { slug: string } | null;
}

export async function getUserAccessibleApps(userId: string): Promise<string[]> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    {
      auth: { persistSession: false },
      global: {
        fetch: (url, init) => fetch(url, { ...init, cache: 'no-store' })
      }
    }
  );

  const { data: user } = await supabase
    .from('users')
    .select('plan_id, plan_source, plan_assigned_at, role')
    .eq('id', userId)
    .single();

  // Admins get access to ALL micro-apps, no plan/trial check needed
  if (user?.role === 'admin') {
    const { data: allApps } = await supabase
      .from('micro_apps')
      .select('slug');
    return (allApps ?? []).map((a: { slug: string }) => a.slug);
  }

  if (user?.plan_source === 'trial' && user.plan_assigned_at) {
    const trialStart = new Date(user.plan_assigned_at);
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    if (Date.now() > trialStart.getTime() + sevenDays) {
      return []; // Trial expired
    }
  }

  const slugs = new Set<string>();

  if (user?.plan_id) {
    const { data: planApps } = await supabase
      .from('plan_apps')
      .select('micro_apps(slug)')
      .eq('plan_id', user.plan_id);

    (planApps as PlanAppRow[] | null)?.forEach((row: PlanAppRow) => {
      if (row.micro_apps?.slug) slugs.add(row.micro_apps.slug);
    });
  }

  const { data: overrides } = await supabase
    .from('user_app_overrides')
    .select('micro_apps(slug)')
    .eq('user_id', userId);

  (overrides as PlanAppRow[] | null)?.forEach((row: PlanAppRow) => {
    if (row.micro_apps?.slug) slugs.add(row.micro_apps.slug);
  });

  return Array.from(slugs);
}
