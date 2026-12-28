import { HttpError, serveUser } from '../_shared/util.ts';
import { returnUrl, stripe } from '../_shared/stripe.ts';

serveUser(async ({ email }, body) => {
  const api = stripe();
  const customerId = (await api.customers.list({ email, limit: 1 })).data[0]?.id;
  if (!customerId) throw new HttpError(404, 'Aucun abonnement trouvé');
  const session = await api.billingPortal.sessions.create({ customer: customerId, return_url: returnUrl(body.returnUrl, '/Parametres') });
  return { url: session.url };
});
