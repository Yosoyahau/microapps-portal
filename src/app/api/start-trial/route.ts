import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
  try {
    const { appId } = await request.json();
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    );

    const { data: userData } = await supabaseAdmin.from('users').select('*').eq('id', user.id).single();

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

    const { data: appData } = await supabaseAdmin.from('micro_apps').select('access_tier').eq('id', appId).single();
    if (!appData || appData.access_tier !== 'trial_eligible') {
      return NextResponse.json({ error: 'App is not eligible for trial.' }, { status: 400 });
    }

    const { error: userError } = await supabaseAdmin.from('users').update({
      plan_source: 'trial',
      plan_assigned_at: new Date().toISOString(),
      plan_id: null // Reset plan_id just in case
    }).eq('id', user.id);

    if (userError) throw new Error("Failed to update user: " + userError.message);

    const { error: overrideError } = await supabaseAdmin.from('user_app_overrides').upsert({
      user_id: user.id,
      app_id: appId
    }, { onConflict: 'user_id,app_id' });

    if (overrideError) throw new Error("Failed to insert override: " + overrideError.message);

    return NextResponse.json({ success: true });
  } catch (err) {
    const error = err as Error;
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
