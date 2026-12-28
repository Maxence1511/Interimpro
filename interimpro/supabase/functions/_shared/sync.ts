// Règles de synchronisation reprises à l'identique des fonctions Base44.
const GENERIC_TITLES = ['mission', 'vacation', 'remplacement', 'garde', 'astreinte', 'interim', 'intérim', 'travail', 'journée'];
const isGenericTitle = (title: string) => {
  const t = title.trim().toLowerCase();
  return GENERIC_TITLES.some((g) => t === g || t.startsWith(g + ' '));
};

export function extractEtablissementName(event: any): string {
  const title: string = event.summary || '';
  const desc: string = event.description || '';
  const patterns = [
    /(?:vacation|mission|remplacement|garde)\s+(?:à\s+|au\s+|chez\s+|-)?\s*(.+)/i,
    /(.+?)\s*[-–]\s*(?:urgences?|chirurgie|cardiologie|pédiatrie|gériatrie|médecine|bloc|service)/i,
  ];
  for (const pattern of patterns) {
    const m = title.match(pattern);
    if (m && m[1] && !isGenericTitle(m[1])) return m[1].trim();
  }
  for (const sep of [' - ', ' – ']) {
    if (title.includes(sep) && !isGenericTitle(title.split(sep)[0])) return title.split(sep)[0].trim();
  }
  if (isGenericTitle(title) && desc) {
    const firstLine = desc.split('\n')[0].trim();
    if (firstLine) return firstLine;
  }
  return title.trim();
}

export function findEtablissement(event: any, etablissements: any[]) {
  const name = extractEtablissementName(event).toLowerCase();
  return etablissements.find((e) => e.nom.toLowerCase().includes(name) || name.includes(e.nom.toLowerCase()));
}

export function buildMissionData(event: any, etab: any) {
  const startAt = event.start?.dateTime ? new Date(event.start.dateTime) : null;
  const endAt = event.end?.dateTime ? new Date(event.end.dateTime) : null;
  const heures = startAt && endAt ? Math.max(0, (endAt.getTime() - startAt.getTime()) / 3600000 - 1) : 0;
  const desc = (event.description || '').toLowerCase();
  const nuit = startAt ? startAt.getHours() >= 20 || startAt.getHours() < 6 || desc.includes('nuit') : false;
  const dimanche = startAt ? startAt.getDay() === 0 : false;
  const taux = nuit ? 25 : dimanche ? 30 : 0;
  const salaire = (etab.taux_horaire || 0) * heures * (1 + taux / 100);
  return {
    titre: event.summary || 'Mission importée',
    etablissement_id: etab.id,
    date_debut: event.start?.dateTime || null,
    date_fin: event.end?.dateTime || null,
    heures,
    pause_heures: 1,
    majoration_nuit: nuit,
    majoration_dimanche: dimanche,
    taux_majoration: taux,
    salaire_estime: Math.round(salaire * 100) / 100,
    notes: event.description || '',
    source: 'google_calendar',
    google_calendar_event_id: event.id,
    google_calendar_synced_at: new Date().toISOString(),
  };
}

const minute = (d: string | null) => (d ? new Date(d).toISOString().slice(0, 16) : null);

export function describeChanges(existing: any, next: any): string[] {
  const changes: string[] = [];
  if (existing.titre !== next.titre) changes.push(`titre: "${existing.titre}" → "${next.titre}"`);
  if (minute(existing.date_debut) !== minute(next.date_debut)) changes.push('début modifié');
  if (minute(existing.date_fin) !== minute(next.date_fin)) changes.push('fin modifiée');
  if (Math.abs((existing.heures || 0) - (next.heures || 0)) > 0.01) {
    changes.push(`${existing.heures?.toFixed(1)}h → ${next.heures?.toFixed(1)}h`);
  }
  return changes;
}

// Une mission avec fiche de paie ou salaire réel n'est jamais supprimée par la synchronisation
export const hasRealData = (m: any) => Boolean(m.fiche_paie_url) || m.salaire_reel != null;
