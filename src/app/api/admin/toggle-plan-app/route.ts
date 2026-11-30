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

    const { planId, appId, action } = await request.json();

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    );

    let error;
    if (action === 'add') {
      const res = await supabaseAdmin.from('plan_apps').insert({ plan_id: planId, app_id: appId });
      error = res.error;
    } else if (action === 'remove') {
      const res = await supabaseAdmin.from('plan_apps').delete().match({ plan_id: planId, app_id: appId });
      error = res.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const error = err as Error;
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
