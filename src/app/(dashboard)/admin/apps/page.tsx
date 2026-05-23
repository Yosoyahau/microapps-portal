import { createClient } from '@supabase/supabase-js';
import { AppsManager } from '@/components/admin/AppsManager';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AdminAppsPage() {
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!
  );

  const { data: apps } = await supabaseAdmin
    .from('micro_apps')
    .select('id, slug, name_en, name_es, icon, access_tier')
    .order('created_at', { ascending: true });

  return (
    <AppsManager apps={apps || []} />
  );
}
