import { base44 } from '@/api/base44Client';

export const stripePortal = (payload) => base44.functions.invoke('stripePortal', payload);
