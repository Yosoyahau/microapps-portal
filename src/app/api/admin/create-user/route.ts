import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
  try {
    const { email, password, firstName, lastName, planId } = await request.json();

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    );

    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { first_name: firstName, last_name: lastName }
    });

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    if (planId && authData.user) {
      const { error: updateError } = await supabaseAdmin
        .from('users')
        .update({
          plan_id: planId,
          plan_assigned_at: new Date().toISOString(),
          plan_source: 'manual'
        })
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
