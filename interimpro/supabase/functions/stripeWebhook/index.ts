import { admin, env, ok } from '../_shared/util.ts';
import { stripe } from '../_shared/stripe.ts';

async function saveProfile(email: string, values: Record<string, unknown>) {
  const db = admin();
  const rows = ok(await db.from('user_profiles').select('id').eq('created_by', email).limit(1)) as { id: string }[];
  if (rows.length) ok(await db.from('user_profiles').update(values).eq('id', rows[0].id));
  else ok(await db.from('user_profiles').insert({ ...values, created_by: email }));
}

function describe(subscription: any) {
  const item = subscription.items.data[0];
  const end = subscription.current_period_end ?? item?.current_period_end;
  return {
    periodEnd: end ? new Date(end * 1000).toISOString() : null,
    plan: item?.price?.recurring?.interval === 'year' ? 'annual' : 'monthly',
  };
}

Deno.serve(async (req) => {
  const api = stripe();
  let event: any;
  try {
    event = await api.webhooks.constructEventAsync(await req.text(), req.headers.get('stripe-signature')!, env('STRIPE_WEBHOOK_SECRET'));
  } catch (error) {
    return new Response(`Webhook Error: ${(error as Error).message}`, { status: 400 });
  }
  try {
    const object = event.data.object;
    const email = object.metadata?.user_email?.toLowerCase();
    if (email && event.type === 'checkout.session.completed') {
      const { periodEnd, plan } = describe(await api.subscriptions.retrieve(object.subscription));
      await saveProfile(email, {
        subscription_status: 'active', subscription_plan: plan, subscription_end_date: periodEnd,
        stripe_customer_id: object.customer, stripe_subscription_id: object.subscription,
      });
    }
    if (email && (event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted')) {
      const active = object.status === 'active' || object.status === 'trialing';
      const { periodEnd, plan } = describe(object);
      await saveProfile(email, {
        subscription_status: active ? 'active' : 'inactive', subscription_plan: active ? plan : null, subscription_end_date: periodEnd,
      });
    }
    return Response.json({ received: true });
  } catch (error) {
    console.error('Webhook handler error:', error);
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
