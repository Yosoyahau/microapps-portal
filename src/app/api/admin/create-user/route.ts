import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createClient as createLocalClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const supabase = await createLocalClient();
    let { data: { user: currentUser } } = await supabase.auth.getUser();

    if (!currentUser) {
      const authHeader = request.headers.get('Authorization');
      if (authHeader?.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        const { data: { user: jwtUser } } = await supabase.auth.getUser(token);
        if (jwtUser) {
          currentUser = jwtUser;
        }
      }
    }

    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    );

    const { data: profile } = await supabaseAdmin.from('users').select('role').eq('id', currentUser.id).single();
    if (profile?.role !== 'admin') {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { email, password, firstName, lastName, planId, language: userLang } = await request.json();

    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { 
        first_name: firstName, 
        last_name: lastName,
        language: userLang || 'es'
      }
    });

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    if (planId && authData.user) {
      const updateData = planId === '__trial__'
        ? { plan_id: null, plan_source: 'trial', plan_assigned_at: new Date().toISOString() }
        : { plan_id: planId, plan_assigned_at: new Date().toISOString(), plan_source: 'manual' };

      const { error: updateError } = await supabaseAdmin
        .from('users')
        .update(updateData)
        .eq('id', authData.user.id);

      if (updateError) {
        console.error("Failed to assign plan:", updateError);
      }
    }

    return NextResponse.json({ success: true, user: authData.user });
  } catch (err) {
    const error = err as Error;
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
