import { base44 } from '@/api/base44Client';

export const gcalGetInfo = (payload) => base44.functions.invoke('gcalGetInfo', payload);
