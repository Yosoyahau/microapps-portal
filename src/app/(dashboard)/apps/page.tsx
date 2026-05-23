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
  
  const { data: apps } = await supabase
    .from('micro_apps')
    .select('id, slug, name_en, name_es, description_en, description_es, icon, access_tier')
    .eq('is_active', true)
    .order('created_at', { ascending: true });

  return <AppsGrid apps={apps || []} accessibleSlugs={accessibleSlugs} />;
}
