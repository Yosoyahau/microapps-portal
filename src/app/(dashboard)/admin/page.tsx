import { createClient } from '@supabase/supabase-js';
import { UsersTable } from '@/components/admin/UsersTable';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AdminPage() {
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!
  );

  const { data: users } = await supabaseAdmin
    .from('users')
    .select('id, email, first_name, last_name, role, created_at, plans(id, name_en, name_es, slug, sort_order)')
    .order('created_at', { ascending: false });

  const { data: plans } = await supabaseAdmin
    .from('plans')
    .select('id, name_en, name_es, slug, sort_order')
    .eq('is_active', true)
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
    };
    return {
      ...userObj,
      plans: Array.isArray(userObj.plans) ? userObj.plans[0] : userObj.plans
    };
  });

  return <UsersTable users={normalizedUsers} plans={plans || []} />;
}
