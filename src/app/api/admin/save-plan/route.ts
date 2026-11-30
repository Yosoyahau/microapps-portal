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

    const data = await request.json();
    const { id, name_en, name_es, price_monthly, items_en, items_es, sort_order } = data;

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    );

    let res;
    if (id) {
      // Update
      res = await supabaseAdmin
        .from('plans')
        .update({ name_en, name_es, price_monthly, items_en, items_es })
        .eq('id', id);
    } else {
      // Create new
      const slug = name_en.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      res = await supabaseAdmin
        .from('plans')
        .insert({ 
          slug, 
          name_en, 
          name_es, 
          price_monthly, 
          items_en, 
          items_es, 
          sort_order: sort_order || 99 
        })
        .select()
        .single();
    }

    if (res.error) {
      return NextResponse.json({ error: res.error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, plan: res.data });
  } catch (err) {
    const error = err as Error;
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
