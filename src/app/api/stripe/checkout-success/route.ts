import { NextResponse } from 'next/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_dummy_key_for_build_purposes', {
  apiVersion: '2025-02-24-preview' as any,
});

export async function GET(request: Request) {
  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('Stripe API Key is not configured on the server.');
    }

    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('session_id');

    if (!sessionId) {
      return NextResponse.json({ error: 'Session ID is required' }, { status: 400 });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    
    // Check payment status or session status
    if (session.payment_status !== 'paid' && session.status !== 'complete') {
      return NextResponse.json({ error: 'Payment not completed' }, { status: 400 });
    }

    const userId = session.metadata?.userId;
    const planId = session.metadata?.planId;

    if (!userId || !planId) {
      return NextResponse.json({ error: 'Session metadata missing' }, { status: 400 });
    }

    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    );

    // Update user plan
    const { error: userError } = await supabaseAdmin
      .from('users')
      .update({
        plan_id: planId,
        plan_source: 'stripe',
        plan_assigned_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (userError) {
      throw new Error(`Failed to update user plan: ${userError.message}`);
    }

    // Fetch the plan slug to pass to the client for immediate celebration
    const { data: planData } = await supabaseAdmin
      .from('plans')
      .select('slug')
      .eq('id', planId)
      .single();
    
    const planSlug = session.metadata?.planSlug || planData?.slug || '';

    // Clean up past trial overrides to prevent override collisions,
    // BUT keep them if the user upgraded to basic since basic relies on overrides for their chosen app.
    if (planSlug !== 'basic') {
      await supabaseAdmin
        .from('user_app_overrides')
        .delete()
        .eq('user_id', userId);
    }

    const origin = new URL(request.url).origin;
    
    // Redirect to dashboard with success query parameter + plan slug
    return NextResponse.redirect(`${origin}/dashboard?payment=success&plan=${encodeURIComponent(planSlug)}`);
  } catch (err) {
    const error = err as Error;
    const origin = new URL(request.url).origin;
    return NextResponse.redirect(`${origin}/plans?error=${encodeURIComponent(error.message)}`);
  }
}
