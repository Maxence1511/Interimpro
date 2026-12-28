import { base44 } from '@/api/base44Client';

export const gcalManualSync = (payload) => base44.functions.invoke('gcalManualSync', payload);
