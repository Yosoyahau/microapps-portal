import { createClient } from '@supabase/supabase-js';
import { UserDetailClient } from '@/components/admin/UserDetailClient';
import { getUserAccessibleApps } from '@/lib/access';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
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

  const { data: user } = await supabaseAdmin
    .from('users')
    .select('id, email, first_name, last_name, role, created_at, plan_id, plan_source, plans(id, name_en, name_es, price_monthly)')
    .eq('id', id)
    .single();

  if (!user) {
    return <div>User not found</div>;
  }

  const { data: allPlans } = await supabaseAdmin
    .from('plans')
    .select('id, name_en, name_es, price_monthly')
    .eq('is_active', true)
    .gt('price_monthly', 0)  // Exclude free/trial plans — trial handled via __trial__ option
    .order('sort_order', { ascending: true });

  const { data: rawExecutions } = await supabaseAdmin
    .from('app_executions')
    .select('id, status, created_at, inputs, result, error_message, micro_apps(slug, name_en, name_es)')
    .eq('user_id', id)
    .order('created_at', { ascending: false })
    .limit(10);

  const { data: authUserResp } = await supabaseAdmin.auth.admin.getUserById(id);
  const authUser = authUserResp?.user;
  const userLanguage = authUser?.user_metadata?.language || 'es';

  const normalizedUser = {
    ...user,
    language: userLanguage,
    plans: Array.isArray(user.plans) ? user.plans[0] : user.plans
  };

  const normalizedExecutions = (rawExecutions || []).map((ex) => {
    const exObj = ex as {
      id: string;
      status: string;
      created_at: string;
      micro_apps: unknown;
    };
    return {
      ...exObj,
      micro_apps: Array.isArray(exObj.micro_apps) ? exObj.micro_apps[0] : exObj.micro_apps
    };
  });

  const accessibleSlugs = await getUserAccessibleApps(id);

  return (
    <UserDetailClient 
      key={`${normalizedUser.id}-${normalizedUser.plan_id}-${normalizedUser.plan_source}-${normalizedUser.role}-${normalizedUser.language}`}
      user={normalizedUser} 
      plans={allPlans || []} 
      accessibleSlugs={accessibleSlugs} 
      executions={normalizedExecutions}
    />
  );
}
