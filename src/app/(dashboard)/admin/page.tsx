import { createClient } from '@supabase/supabase-js';
import { UsersTable } from '@/components/admin/UsersTable';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AdminPage() {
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

  const { data: users } = await supabaseAdmin
    .from('users')
    .select('id, email, first_name, last_name, role, created_at, plan_id, plan_source, plans(id, name_en, name_es, slug, sort_order)')
    .order('created_at', { ascending: false });

  const { data: { users: authUsers } } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
  const authUserMap = new Map((authUsers || []).map(u => [u.id, u]));

  const { data: plans } = await supabaseAdmin
    .from('plans')
    .select('id, name_en, name_es, slug, sort_order')
    .eq('is_active', true)
    .gt('price_monthly', 0)
    .order('sort_order', { ascending: true });

  const normalizedUsers = (users || []).map((u) => {
    const userObj = u as {
      id: string;
      email: string;
      first_name: string;
      last_name: string;
      role: string;
      created_at: string;
      plans: unknown;
      plan_id?: string | null;
      plan_source?: string | null;
    };
    const authUser = authUserMap.get(userObj.id);
    const userLanguage = authUser?.user_metadata?.language || 'es';

    return {
      ...userObj,
      language: userLanguage,
      plans: Array.isArray(userObj.plans) ? userObj.plans[0] : userObj.plans
    };
  });

  return <UsersTable users={normalizedUsers} plans={plans || []} />;
}
