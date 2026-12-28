import Stripe from 'npm:stripe@14.21.0';
import { env } from './util.ts';

export const stripe = () => new Stripe(env('STRIPE_SECRET_KEY'), { httpClient: Stripe.createFetchHttpClient() });

// Adresse de retour : uniquement sur le domaine de l'application
export function returnUrl(input: string | undefined, fallbackPath: string) {
  const origin = new URL(env('APP_URL')).origin;
  try {
    const url = new URL(input || fallbackPath, origin);
    if (url.origin === origin) return url.toString();
  } catch { /* adresse invalide */ }
  return `${origin}${fallbackPath}`;
}
