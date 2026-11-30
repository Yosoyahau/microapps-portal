import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { PlansGrid } from '@/components/plans/PlansGrid';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function PlansPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    redirect('/login?redirect=/plans');
  }

  const { data: userData } = await supabase
    .from('users')
    .select('plan_id, plan_source')
    .eq('id', user.id)
    .single();

  const supabaseAdmin = createAdminClient(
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
    .select('*, plan_apps(micro_apps(name_en, name_es, icon))')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  // Normalize embedded select structure
  const normalizedPlans = (plans || []).map((plan) => {
    const planObj = plan as {
      id: string;
      slug: string;
      name_en: string;
      name_es: string;
      price_monthly: number;
      items_en: string[];
      items_es: string[];
      plan_apps: Array<{
        micro_apps: { name_en: string; name_es: string; icon: string } | Array<{ name_en: string; name_es: string; icon: string }>;
      }>;
    };
    return {
      ...planObj,
      plan_apps: (planObj.plan_apps || []).map((pa) => {
        const paObj = pa as {
          micro_apps: { name_en: string; name_es: string; icon: string } | Array<{ name_en: string; name_es: string; icon: string }>;
        };
        const microApp = Array.isArray(paObj.micro_apps) ? paObj.micro_apps[0] : paObj.micro_apps;
        return {
          micro_apps: microApp
        };
      })
    };
  });

  let currentPlanPrice = -1; // If no plan/trial at all, they see all plans (including trial, which is $0)
  if (userData?.plan_id) {
    const currentPlan = normalizedPlans.find(p => p.id === userData.plan_id);
    if (currentPlan) {
      currentPlanPrice = currentPlan.price_monthly;
    }
  } else if (userData?.plan_source === 'trial') {
    currentPlanPrice = 0; // If they have trial, they only see plans with price > 0
  }

  const filteredPlans = normalizedPlans.filter(p => p.price_monthly > currentPlanPrice);

  // Sort plans: "prueba-7-dias" first, then standard plans by price ascending
  const sortedPlans = [...filteredPlans].sort((a, b) => {
    if (a.slug === 'prueba-7-dias') return -1;
    if (b.slug === 'prueba-7-dias') return 1;
    return a.price_monthly - b.price_monthly;
  });

  return <PlansGrid plans={sortedPlans} userPlanId={userData?.plan_id} />;
}
