import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';

/**
 * Hook that:
 * 1. Automatically sets "a_venir" missions to "passee" when date_fin has passed
 * 2. Automatically archives a mission when all 3 admin flags are checked
 */
export function useMissionAutoUpdate(missions = []) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const runChecks = async (missionsToCheck) => {
    const now = new Date();
    const updates = [];

    for (const m of missionsToCheck) {
      // Auto-pass to "passee"
      if (m.statut === 'a_venir' && m.date_fin && new Date(m.date_fin) < now) {
        updates.push(base44.entities.Mission.update(m.id, { statut: 'passee' }));
      }
      // Auto-archive when all 3 checked
      if (
        m.statut !== 'archive' &&
        m.contrat_signe && m.fiche_paie_recue && m.salaire_recu
      ) {
        updates.push(
          base44.entities.Mission.update(m.id, {
            statut: 'archive',
            date_archive: now.toISOString(),
          })
        );
        toast({
          title: `✅ Mission archivée automatiquement`,
          description: m.titre,
          duration: 4000,
        });
      }
    }

    if (updates.length > 0) {
      await Promise.all(updates);
      queryClient.invalidateQueries({ queryKey: ['missions'] });
    }
  };

  useEffect(() => {
    if (missions.length === 0) return;
    runChecks(missions);
    const interval = setInterval(() => runChecks(missions), 60000);
    return () => clearInterval(interval);
  }, [missions.map(m => m.id + m.statut + m.contrat_signe + m.fiche_paie_recue + m.salaire_recu).join(',')]);
}