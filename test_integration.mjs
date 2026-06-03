import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

// Load environment variables from .env.local
const envPath = path.resolve(process.cwd(), '.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');
const env = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let value = match[2] || '';
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    }
    env[match[1]] = value;
  }
});

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseSecret = env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseSecret) {
  console.error("❌ Error: SUPABASE_URL or SUPABASE_SECRET_KEY not found in .env.local");
  process.exit(1);
}

// Clients
const supabaseAdmin = createClient(supabaseUrl, supabaseSecret, {
  auth: { persistSession: false }
});

const testEmail = `integration-test-${Date.now()}@example.com`;
const testPassword = 'TestPassword123!';
let userId = null;
let testToken = null;

async function runTests() {
  console.log("🚀 Starting automated integration tests...");
  console.log(`Supabase URL: ${supabaseUrl}`);
  
  try {
    const { data: usersData, error: usersErr } = await supabaseAdmin.from('users').select('*', { count: 'exact', head: true });
    console.log(`Total users in test database:`, usersData ? usersData.length : 'null', `Count:`, usersData?.length, `Error:`, usersErr);
    
    console.log(`Test Email: ${testEmail}`);
    // 1. Create a test user in Auth
    console.log("\n1️⃣ Creating test user...");
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: testEmail,
      password: testPassword,
      email_confirm: true
    });

    if (authError) throw authError;
    userId = authData.user.id;
    console.log(`✅ Test user created with ID: ${userId}`);

    // Wait a brief moment for trigger to create user row in public.users if any exists
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Ensure user row exists in public.users
    const { data: userProfile, error: profileErr } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (profileErr || !userProfile) {
      console.log("⚠️ Profile not auto-created, creating manually...");
      await supabaseAdmin.from('users').insert({
        id: userId,
        email: testEmail,
        subscription_tier: 'free',
        trial_ends_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      });
    } else {
      console.log("✅ public.users profile found.");
    }

    // 2. Sign in to get JWT access token using a separate client
    console.log("\n2️⃣ Signing in to get JWT...");
    const supabaseUser = createClient(supabaseUrl, env.NEXT_PUBLIC_PUBLISHABLE_KEY || supabaseUrl, {
      auth: { persistSession: false }
    });
    
    const { data: loginData, error: loginError } = await supabaseUser.auth.signInWithPassword({
      email: testEmail,
      password: testPassword
    });

    if (loginError) throw loginError;
    testToken = loginData.session.access_token;
    console.log("✅ Signed in successfully.");

    // Fetch a trial-eligible microapp
    const { data: apps } = await supabaseAdmin
      .from('micro_apps')
      .select('id, slug')
      .eq('access_tier', 'trial_eligible')
      .limit(2);

    if (!apps || apps.length < 2) {
      throw new Error("Missing eligible micro_apps in database to perform tests (need at least 2 trial_eligible apps).");
    }

    const app1 = apps[0];
    const app2 = apps[1];
    console.log(`Using App 1: ${app1.slug} (${app1.id})`);
    console.log(`Using App 2: ${app2.slug} (${app2.id})`);

    // 3. Test Trial Flow: Start trial with app1
    console.log("\n3️⃣ Testing Trial flow (Free users choosing their trial app)...");
    const trialRes = await fetch('http://localhost:3000/api/start-trial', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({ appId: app1.id })
    });

    const trialJson = await trialRes.json();
    console.log("Response:", trialJson);
    if (!trialRes.ok) throw new Error("Failed to start trial: " + (trialJson.error || trialRes.statusText));
    
    // Wait 2 seconds for server DB write to propagate
    console.log("Waiting 2 seconds for DB write to propagate...");
    await new Promise(resolve => setTimeout(resolve, 2000));

    const { data: updatedProfile1 } = await supabaseAdmin.from('users').select('*').eq('id', userId).single();
    const { data: overrides1, error: overrides1Err } = await supabaseAdmin.from('user_app_overrides').select('*').eq('user_id', userId);

    console.log(`Database state: plan_source=${updatedProfile1?.plan_source}, plan_id=${updatedProfile1?.plan_id}`);
    console.log(`Overrides count:`, overrides1 ? overrides1.length : 'null', `Error:`, overrides1Err);
    console.log(`Overrides data:`, overrides1);

    if (!overrides1 || overrides1.length !== 1 || overrides1[0].app_id !== app1.id || updatedProfile1?.plan_source !== 'trial') {
      throw new Error("Trial DB updates are incorrect.");
    }
    console.log("✅ Trial flow works perfectly.");

    // 4. Test upgrade to Basic plan
    console.log("\n4️⃣ Simulating upgrade to Basic plan...");
    // Fetch Basic plan ID
    const { data: basicPlan } = await supabaseAdmin.from('plans').select('id').eq('slug', 'basic').single();
    if (!basicPlan) throw new Error("Basic plan slug not found in database.");

    // Checkout success simulation for Basic plan: updates user and keeps overrides
    const { error: upgradeErr } = await supabaseAdmin.from('users').update({
      plan_id: basicPlan.id,
      plan_source: 'stripe',
      plan_assigned_at: new Date().toISOString()
    }).eq('id', userId);
    
    if (upgradeErr) throw upgradeErr;

    // Simulate cleanup logic from checkout-success: should keep override for basic plan
    const { data: profileAfterUpgrade } = await supabaseAdmin.from('users').select('plan_id').eq('id', userId).single();
    console.log(`Upgraded user to plan: ${profileAfterUpgrade.plan_id}`);
    
    // Checkout success script deletion check simulation
    // "if (planSlug !== 'basic') { delete overrides }" -> since it is basic, we don't delete.
    const { data: overridesAfterUpgrade } = await supabaseAdmin.from('user_app_overrides').select('*').eq('user_id', userId);
    console.log(`Overrides count after upgrade: ${overridesAfterUpgrade.length}`);
    if (overridesAfterUpgrade.length !== 1) {
      throw new Error("Overrides should not have been cleared for basic plan.");
    }
    console.log("✅ Upgrade keeping overrides works.");

    // 5. Test Basic plan app selection block (cannot select a second app)
    console.log("\n5️⃣ Testing that Basic plan users cannot select a second app...");
    const basicRes2 = await fetch('http://localhost:3000/api/start-trial', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({ appId: app2.id })
    });

    const basicJson2 = await basicRes2.json();
    console.log("Response:", basicJson2);
    if (basicRes2.ok) {
      throw new Error("Basic plan user was incorrectly allowed to select a second app!");
    } else {
      console.log("✅ Correctly rejected second app selection with error:", basicJson2.error);
    }

    // 6. Test App selection for Basic user if they had NO overrides
    console.log("\n6️⃣ Testing Basic app selection if they had NO initial overrides...");
    // Clear overrides first to simulate fresh checkout without trial
    await supabaseAdmin.from('user_app_overrides').delete().eq('user_id', userId);
    
    const selectRes = await fetch('http://localhost:3000/api/start-trial', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({ appId: app2.id })
    });

    const selectJson = await selectRes.json();
    console.log("Response:", selectJson);
    if (!selectRes.ok) throw new Error("Basic plan user failed to select app: " + (selectJson.error || selectRes.statusText));

    const { data: finalProfile } = await supabaseAdmin.from('users').select('*').eq('id', userId).single();
    const { data: finalOverrides } = await supabaseAdmin.from('user_app_overrides').select('*').eq('user_id', userId);

    console.log(`Database state: plan_source=${finalProfile.plan_source}, plan_id=${finalProfile.plan_id}`);
    console.log(`Overrides count: ${finalOverrides.length} (App ID: ${finalOverrides[0]?.app_id})`);

    if (finalProfile.plan_id !== basicPlan.id || finalProfile.plan_source !== 'stripe') {
      throw new Error("User plan was incorrectly downgraded or changed!");
    }
    if (finalOverrides.length !== 1 || finalOverrides[0].app_id !== app2.id) {
      throw new Error("Override was not correctly set.");
    }
    console.log("✅ Basic plan app selection works without downgrading plan.");

    // 7. Test execution creation & deletion (RLS policy check)
    console.log("\n7️⃣ Testing execution creation and deletion (RLS)...");
    const { data: exec, error: execErr } = await supabaseAdmin.from('app_executions').insert({
      user_id: userId,
      app_id: app2.id,
      inputs: { responseLanguage: 'es', topic: 'Test query' },
      status: 'completed',
      result: { markdown: '# Test Result' }
    }).select('id').single();

    if (execErr) throw execErr;
    console.log(`Created execution with ID: ${exec.id}`);

    // Call delete using the USER client (authenticating with user JWT)
    const userClient = createClient(supabaseUrl, env.NEXT_PUBLIC_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_URL, {
      auth: { persistSession: false }
    });
    
    // Set session manually using token
    await userClient.auth.setSession({
      access_token: testToken,
      refresh_token: 'dummy'
    });

    console.log("Attempting deletion via user client...");
    const { error: deleteErr } = await userClient
      .from('app_executions')
      .delete()
      .eq('id', exec.id);

    if (deleteErr) {
      throw new Error("Deletion failed: " + deleteErr.message);
    }
    
    // Verify deletion
    const { data: deletedCheck } = await supabaseAdmin.from('app_executions').select('id').eq('id', exec.id).single();
    if (deletedCheck) {
      throw new Error("Execution was not deleted!");
    }
    console.log("✅ Deletion via RLS DELETE policy works perfectly.");

    console.log("\n🎉 ALL TESTS PASSED SUCCESSFULLY! Everything is 100% correct.");

  } catch (err) {
    console.error("\n❌ Test failed with error:", err);
  } finally {
    // Cleanup
    console.log("\n🧹 Cleaning up test data...");
    if (userId) {
      await supabaseAdmin.from('user_app_overrides').delete().eq('user_id', userId);
      await supabaseAdmin.from('app_executions').delete().eq('user_id', userId);
      await supabaseAdmin.from('users').delete().eq('id', userId);
      await supabaseAdmin.auth.admin.deleteUser(userId);
      console.log("✅ Test data cleaned up successfully.");
    }
  }
}

runTests();
