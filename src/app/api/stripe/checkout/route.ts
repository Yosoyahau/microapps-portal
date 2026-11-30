import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_dummy_key_for_build_purposes', {
  apiVersion: '2025-02-24-preview' as unknown as NonNullable<ConstructorParameters<typeof Stripe>[1]>['apiVersion'],
});

export async function POST(request: Request) {
  try {
    const { planId } = await request.json();
    if (!planId) {
      return NextResponse.json({ error: 'Plan ID is required' }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    );

    // Fetch the plan details
    const { data: plan, error: planError } = await supabaseAdmin
      .from('plans')
      .select('*')
      .eq('id', planId)
      .single();

    if (planError || !plan) {
      return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
    }

    // Free trial plan bypass: Should not go to Stripe
    if (Number(plan.price_monthly) === 0 || plan.slug === 'prueba-7-dias') {
      return NextResponse.json({ 
        success: true, 
        isFree: true,
        redirectUrl: '/apps?activateTrial=true' 
      });
    }

    if (!process.env.STRIPE_SECRET_KEY) {
      // If we are on localhost or local network, mock the payment so the user can test
      const host = request.headers.get('host') || '';
      const isLocalhost = host.includes('localhost') || host.includes('127.0.0.1') || host.includes('192.168.') || host.startsWith('10.') || host.startsWith('172.');
      if (isLocalhost) {
        // Direct DB update simulating successful payment
        const { error: userError } = await supabaseAdmin
          .from('users')
          .update({
            plan_id: plan.id,
            plan_source: 'stripe_mock',
            plan_assigned_at: new Date().toISOString(),
          })
          .eq('id', user.id);

        if (userError) {
          return NextResponse.json({ error: `Mock payment update failed: ${userError.message}` }, { status: 500 });
        }

        // Clean up past overrides (including trial overrides) when upgrading to any plan,
        // so Basic plan users can select their included app fresh.
        await supabaseAdmin
          .from('user_app_overrides')
          .delete()
          .eq('user_id', user.id);

        return NextResponse.json({ success: true, url: `/apps?payment=success&plan=${encodeURIComponent(plan.slug)}` });
      }

      return NextResponse.json({ error: 'Stripe API Key is not configured on the server.' }, { status: 500 });
    }

    const origin = request.headers.get('origin') || '';

    // Create Stripe checkout session using dynamic price_data
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: plan.name_es || plan.name_en || 'Plan de Suscripción',
              description: plan.description_es || plan.description_en || 'Acceso completo al portal',
            },
            unit_amount: Math.round(plan.price_monthly * 100),
            recurring: {
              interval: 'month',
            },
          },
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${origin}/api/stripe/checkout-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/plans`,
      metadata: {
        userId: user.id,
        planId: plan.id,
        planSlug: plan.slug,
      },
      customer_email: user.email,
    });

    return NextResponse.json({ success: true, url: session.url });
  } catch (err) {
    const error = err as Error;
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
