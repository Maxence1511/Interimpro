import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount || 0);
}

export function getEtablissementTypeBadge(type) {
  const map = {
    'EHPAD': 'bg-orange-500/15 text-orange-400 border-orange-500/20',
    'Hôpital': 'bg-red-500/15 text-red-400 border-red-500/20',
    'Clinique': 'bg-blue-500/15 text-blue-400 border-blue-500/20',
    'Rééducation': 'bg-green-500/15 text-green-400 border-green-500/20',
    'Psychiatrie': 'bg-violet-500/15 text-violet-400 border-violet-500/20',
    'Laboratoire': 'bg-cyan-500/15 text-cyan-400 border-cyan-500/20',
    'Maison de Santé': 'bg-teal-500/15 text-teal-400 border-teal-500/20',
    'Autre': 'bg-gray-500/15 text-gray-400 border-gray-500/20',
  };
  return map[type] || map['Autre'];
}

export function calculateMissionHours(dateDebut, dateFin, pauseHeures = 1) {
  if (!dateDebut || !dateFin) return 0;
  const start = new Date(dateDebut);
  let end = new Date(dateFin);
  // Si la fin est avant le début (mission de nuit traversant minuit), on ajoute 1 jour
  if (end <= start) end = new Date(end.getTime() + 24 * 60 * 60 * 1000);
  const diffMs = end - start;
  const diffHours = diffMs / (1000 * 60 * 60);
  return Math.max(0, diffHours - pauseHeures);
}

export function calculateSalaire(heures, tauxHoraire, tauxMajoration = 0) {
  return heures * tauxHoraire * (1 + tauxMajoration / 100);
}

export function getMajorationTotal(nuit, dimanche, ferie) {
  let total = 0;
  if (nuit) total += 25;
  if (dimanche) total += 50;
  if (ferie) total += 100;
  return total;
}

/**
 * Calcule le salaire d'une mission de nuit en séparant les heures
 * avant minuit (jour J) et après minuit (jour J+1), chacune avec ses propres majorations.
 *
 * @param {Date} dateDebut
 * @param {Date} dateFin  (lendemain)
 * @param {number} pauseHeures  pause en heures (déduite proportionnellement)
 * @param {number} tauxHoraire
 * @param {boolean} majNuitDebut  - nuit côté début (toujours true pour mission de nuit)
 * @param {boolean} majDimancheDebut - dimanche côté début
 * @param {boolean} majFerieDebut    - férié côté début
 * @param {boolean} majNuitFin       - nuit côté fin (toujours true pour mission de nuit)
 * @param {boolean} majDimancheFin   - dimanche côté fin
 * @param {boolean} majFerieFin      - férié côté fin
 * @returns {{ salaireTotal: number, heuresJ1: number, heuresJ2: number, majJ1: number, majJ2: number }}
 */
export function calculateSalaireNuit(
  dateDebut, dateFin, pauseHeures,
  tauxHoraire,
  majNuitDebut, majDimancheDebut, majFerieDebut,
  majNuitFin, majDimancheFin, majFerieFin
) {
  const minuit = new Date(dateDebut);
  minuit.setDate(minuit.getDate() + 1);
  minuit.setHours(0, 0, 0, 0);

  const totalMs = dateFin - dateDebut;
  const j1Ms = minuit - dateDebut;  // avant minuit
  const j2Ms = dateFin - minuit;    // après minuit

  // Répartition proportionnelle de la pause
  const ratio = totalMs > 0 ? j1Ms / totalMs : 0.5;
  const pauseJ1 = pauseHeures * ratio;
  const pauseJ2 = pauseHeures * (1 - ratio);

  const heuresJ1 = Math.max(0, j1Ms / (1000 * 60 * 60) - pauseJ1);
  const heuresJ2 = Math.max(0, j2Ms / (1000 * 60 * 60) - pauseJ2);

  const majJ1 = getMajorationTotal(majNuitDebut, majDimancheDebut, majFerieDebut);
  const majJ2 = getMajorationTotal(majNuitFin, majDimancheFin, majFerieFin);

  const salaireJ1 = calculateSalaire(heuresJ1, tauxHoraire, majJ1);
  const salaireJ2 = calculateSalaire(heuresJ2, tauxHoraire, majJ2);

  return {
    salaireTotal: salaireJ1 + salaireJ2,
    heuresJ1,
    heuresJ2,
    majJ1,
    majJ2,
  };
}