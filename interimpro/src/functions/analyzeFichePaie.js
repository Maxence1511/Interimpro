import { base44 } from '@/api/base44Client';

export const analyzeFichePaie = (payload) => base44.functions.invoke('analyzeFichePaie', payload);
