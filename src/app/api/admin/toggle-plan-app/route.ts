import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
  try {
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
