import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
  try {
    const { appId } = await request.json();
    const supabase = await createClient();
    let { data: { user } } = await supabase.auth.getUser();

    // Support Bearer Token auth for integration tests and automation
    if (!user) {
      const authHeader = request.headers.get('Authorization');
      if (authHeader?.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        const { data: { user: jwtUser } } = await supabase.auth.getUser(token);
        if (jwtUser) {
          user = jwtUser;
        }
      }
    }

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    );

    const { data: userData } = await supabaseAdmin.from('users').select('*').eq('id', user.id).single();

    const { data: appData } = await supabaseAdmin.from('micro_apps').select('access_tier').eq('id', appId).single();
    if (!appData || appData.access_tier !== 'trial_eligible') {
      return NextResponse.json({ error: 'App is not eligible for selection.' }, { status: 400 });
    }

    // Check if the user is already on a paid plan
    if (userData.plan_id) {
      const { data: planData } = await supabaseAdmin
        .from('plans')
        .select('slug')
        .eq('id', userData.plan_id)
        .single();
        
      const planSlug = planData?.slug || '';
      
      if (planSlug === 'basic') {
        // Basic plan users choose exactly 1 app. Check if they already have one override.
        const { data: existingOverrides } = await supabaseAdmin
          .from('user_app_overrides')
          .select('id')
          .eq('user_id', user.id);
          
        if (existingOverrides && existingOverrides.length > 0) {
          return NextResponse.json({ error: 'You have already chosen your Basic plan app.' }, { status: 400 });
        }
        
        // Add override without altering their basic plan status
        const { error: overrideError } = await supabaseAdmin.from('user_app_overrides').upsert({
          user_id: user.id,
          app_id: appId
        }, { onConflict: 'user_id,app_id' });

        if (overrideError) throw new Error("Failed to insert override: " + overrideError.message);

        return NextResponse.json({ success: true });
      } else {
        return NextResponse.json({ error: 'Your plan already includes access to all or specific apps.' }, { status: 400 });
      }
    }

    // Trial Flow (for users with no active plan)
    if (userData.plan_source === 'trial') {
      return NextResponse.json({ error: 'You have already used your trial.' }, { status: 400 });
    }
    
    const host = request.headers.get('host') || '';
    const isLocalhost = host.includes('localhost') || host.includes('127.0.0.1') || host.includes('192.168.') || host.startsWith('10.') || host.startsWith('172.');

    if (userData.device_fingerprint && process.env.NODE_ENV !== 'development' && !isLocalhost) {
      const { data: similarUsers } = await supabaseAdmin
        .from('users')
        .select('id')
        .eq('device_fingerprint', userData.device_fingerprint)
        .eq('plan_source', 'trial')
        .not('id', 'eq', user.id);
        
      if (similarUsers && similarUsers.length > 0) {
        return NextResponse.json({ error: 'A trial has already been claimed on this device.' }, { status: 403 });
      }
    }

    console.log(`[start-trial] Updating user ${user.id} to trial...`);
    const { error: userError } = await supabaseAdmin.from('users').update({
      plan_source: 'trial',
      plan_assigned_at: new Date().toISOString(),
      plan_id: null // Reset plan_id just in case
    }).eq('id', user.id);

    if (userError) throw new Error("Failed to update user: " + userError.message);

    console.log(`[start-trial] Upserting override for user ${user.id}, app ${appId}...`);
    const { data: upsertData, error: overrideError } = await supabaseAdmin.from('user_app_overrides').upsert({
      user_id: user.id,
      app_id: appId
    }, { onConflict: 'user_id,app_id' }).select();

    console.log(`[start-trial] Upsert completed. Result:`, upsertData, `Error:`, overrideError);
    if (overrideError) throw new Error("Failed to insert override: " + overrideError.message);

    return NextResponse.json({ success: true });
  } catch (err) {
    const error = err as Error;
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
