import { HttpError, serveUser } from '../_shared/util.ts';
import { returnUrl, stripe } from '../_shared/stripe.ts';

// Tarifs mensuel et annuel (mêmes identifiants que sur Base44)
const PRICES = ['price_1UQYxwGaBPMNOwUE56xplTcM', 'price_1UQYxxGaBPMNOwUErawBfuKV'];

serveUser(async ({ user, email }, { priceId, successUrl, cancelUrl }) => {
  if (!PRICES.includes(priceId)) throw new HttpError(400, 'Tarif inconnu');
  const api = stripe();
  const existing = await api.customers.list({ email, limit: 1 });
  const customerId = existing.data[0]?.id ?? (await api.customers.create({
    email, name: user.user_metadata?.full_name, metadata: { user_id: user.id },
  })).id;
  const metadata = { user_id: user.id, user_email: email };
  const session = await api.checkout.sessions.create({
    customer: customerId,
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    mode: 'subscription',
    success_url: returnUrl(successUrl, '/Dashboard?subscription=success'),
    cancel_url: returnUrl(cancelUrl, '/Pricing'),
    metadata,
    subscription_data: { metadata },
  });
  return { url: session.url };
});
