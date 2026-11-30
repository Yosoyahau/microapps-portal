import { createClient } from '@/lib/supabase/server';
import { getUserAccessibleApps } from '@/lib/access';
import { redirect } from 'next/navigation';
import { AppsGrid } from '@/components/apps/AppsGrid';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AppsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const accessibleSlugs = await getUserAccessibleApps(user.id);
  
  // Fetch user's current plan slug
  const { data: userData } = await supabase
    .from('users')
    .select('plan_id, plan_source, plans(slug)')
    .eq('id', user.id)
    .single();

  const planObj = userData?.plans as unknown as { slug: string } | { slug: string }[] | null;
  const userPlanSlug = Array.isArray(planObj) ? planObj[0]?.slug : planObj?.slug || '';
  // hasPlan blocks the trial selection section:
  //  - plan_id set = paid plan
  //  - plan_source='none' = admin removed plan, no self-serve trial allowed
  const hasPlan = !!userData?.plan_id || userData?.plan_source === 'none';

  const { data: apps } = await supabase
    .from('micro_apps')
    .select('id, slug, name_en, name_es, description_en, description_es, icon, access_tier')
    .order('created_at', { ascending: true });

  return <AppsGrid apps={apps || []} accessibleSlugs={accessibleSlugs} userPlanSlug={userPlanSlug} hasPlan={hasPlan} />;
}
