import { base44 } from '@/api/base44Client';

export const stripeCheckout = (payload) => base44.functions.invoke('stripeCheckout', payload);
