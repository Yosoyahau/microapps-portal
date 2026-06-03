import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
  try {
    const { userId, planId } = await request.json();
    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    );

    let planSlug = '';
    if (planId) {
      const { data: planData } = await supabaseAdmin
        .from('plans')
        .select('slug')
        .eq('id', planId)
        .single();
      planSlug = planData?.slug || '';
    }

    const updateData = planId 
      ? { plan_id: planId, plan_assigned_at: new Date().toISOString(), plan_source: 'manual' }
      : { plan_id: null, plan_assigned_at: null, plan_source: null };

    const { error: updateError } = await supabaseAdmin
      .from('users')
      .update(updateData)
      .eq('id', userId);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 400 });
    }

    if (!planId || planSlug !== 'basic') {
      // Clear overrides on plan reset or if updating to a non-basic plan
      const { error: overrideError } = await supabaseAdmin
        .from('user_app_overrides')
        .delete()
        .eq('user_id', userId);
        
      if (overrideError) {
        console.error("Failed to delete user overrides:", overrideError);
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const error = err as Error;
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
