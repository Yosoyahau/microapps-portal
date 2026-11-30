import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createClient as createLocalClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const supabase = await createLocalClient();
    const { data: { user: currentUser } } = await supabase.auth.getUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { data: profile } = await supabase.from('users').select('role').eq('id', currentUser.id).single();
    if (profile?.role !== 'admin') {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { userId, planId } = await request.json();
    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    );

    let planSlug = '';
    if (planId && planId !== '__trial__') {
      const { data: planData } = await supabaseAdmin
        .from('plans')
        .select('slug')
        .eq('id', planId)
        .single();
      planSlug = planData?.slug || '';
    }

    const updateData = planId === '__trial__'
      ? { plan_id: null, plan_source: 'trial', plan_assigned_at: new Date().toISOString() }
      : planId
        ? { plan_id: planId, plan_assigned_at: new Date().toISOString(), plan_source: 'manual' }
        // 'none' = admin explicitly removed plan — prevents user from self-starting a trial
        : { plan_id: null, plan_assigned_at: null, plan_source: 'none' };

    const { error: updateError } = await supabaseAdmin
      .from('users')
      .update(updateData)
      .eq('id', userId);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 400 });
    }

    // Clear overrides on plan update/reset so they can choose fresh
    const { error: overrideError } = await supabaseAdmin
      .from('user_app_overrides')
      .delete()
      .eq('user_id', userId);
      
    if (overrideError) {
      console.error("Failed to delete user overrides:", overrideError);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const error = err as Error;
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
