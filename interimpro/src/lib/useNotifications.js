import { useMemo } from 'react';
import { differenceInHours, differenceInDays, isAfter, startOfMonth, subMonths } from 'date-fns';

/**
 * Compute smart notifications from missions.
 * Returns array of { id, level: 'urgent'|'warning'|'info', title, description, missionId }
 */
export function useNotifications(missions = []) {
  return useMemo(() => {
    const now = new Date();
    const alerts = [];

    missions.forEach(m => {
      const dateDebut = m.date_debut ? new Date(m.date_debut) : null;
      const dateFin = m.date_fin ? new Date(m.date_fin) : null;

      // ALERTE CONTRAT URGENT: < 48h
      if (m.statut === 'a_venir' && !m.contrat_signe && dateDebut) {
        const hoursUntil = differenceInHours(dateDebut, now);
        if (hoursUntil >= 0 && hoursUntil < 48) {
          alerts.push({
            id: `contrat-urgent-${m.id}`,
            level: 'urgent',
            title: `⚠️ Contrat non signé`,
            description: `Mission "${m.titre}" commence dans moins de 48h`,
            missionId: m.id,
          });
        } else if (hoursUntil >= 48) {
          // WARNING: < 7 jours
          const daysUntil = differenceInDays(dateDebut, now);
          if (daysUntil < 7) {
            alerts.push({
              id: `contrat-warning-${m.id}`,
              level: 'warning',
              title: `Contrat à signer`,
              description: `Mission "${m.titre}" dans ${daysUntil} jour${daysUntil > 1 ? 's' : ''}`,
              missionId: m.id,
            });
          }
        }
      }

      // ALERTE FICHE DE PAIE: mission passée, après le 6 du mois suivant
      if (m.statut !== 'archive' && dateFin && !m.fiche_paie_recue && isAfter(now, dateFin)) {
        const moisSuivant = startOfMonth(new Date(dateFin.getFullYear(), dateFin.getMonth() + 1, 7));
        if (isAfter(now, moisSuivant)) {
          alerts.push({
            id: `fiche-paie-${m.id}`,
            level: 'warning',
            title: `Fiche de paie en attente`,
            description: `Mission "${m.titre}" du ${dateFin.toLocaleDateString('fr-FR')}`,
            missionId: m.id,
          });
        }
      }

      // ALERTE SALAIRE: fiche reçue mais salaire non confirmé
      if (m.fiche_paie_recue && !m.salaire_recu && m.statut !== 'archive') {
        alerts.push({
          id: `salaire-${m.id}`,
          level: 'info',
          title: `Salaire non confirmé`,
          description: `Mission "${m.titre}"`,
          missionId: m.id,
        });
      }
    });

    // Sort: urgent first
    const order = { urgent: 0, warning: 1, info: 2 };
    return alerts.sort((a, b) => order[a.level] - order[b.level]);
  }, [missions]);
}