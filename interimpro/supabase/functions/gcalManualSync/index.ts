import { allRows, HttpError, ok, serveUser } from '../_shared/util.ts';
import { accessToken, listEvents } from '../_shared/google.ts';
import { buildMissionData, describeChanges, findEtablissement, hasRealData } from '../_shared/sync.ts';

// Importe en statut 'en_attente' (sas) et propose la suppression des missions disparues de l'agenda.
serveUser(async ({ db, email }, { calendarId }) => {
  if (!calendarId) throw new HttpError(400, 'calendarId required');
  const timeMin = new Date(Date.now() - 90 * 86400000).toISOString();
  const events = await listEvents(await accessToken(db, email), calendarId, timeMin, true);

  const mine = (table: string) => allRows(() => db.from(table).select('*').eq('created_by', email));
  const etablissements = await mine('etablissements');
  const missions = await mine('missions');
  const states = await mine('sync_state');
  const blacklist = new Set((states.find((s) => s.key === 'gcal_deleted_event_ids')?.sync_token || '').split(',').filter(Boolean));

  const activeIds = new Set(events.filter((e) => e.status !== 'cancelled').map((e) => e.id));
  const deletedList = missions
    .filter((m) => m.source === 'google_calendar' && m.google_calendar_event_id && !hasRealData(m) && !activeIds.has(m.google_calendar_event_id))
    .map((m) => ({ id: m.id, titre: m.titre, date_debut: m.date_debut, statut: m.statut }));

  let imported = 0;
  let updated = 0;
  const updatedList: unknown[] = [];

  for (const event of events) {
    if (event.status === 'cancelled') continue;
    const etab = findEtablissement(event, etablissements);
    if (!etab || blacklist.has(event.id)) continue;
    const data = buildMissionData(event, etab);
    const existing = missions.find((m) => m.google_calendar_event_id === event.id);
    if (existing) {
      if (existing.fiche_paie_url || existing.statut === 'archive') continue;
      const changes = describeChanges(existing, data);
      if (changes.length) {
        updatedList.push({ titre: data.titre, date_debut: data.date_debut, changes });
        ok(await db.from('missions').update(data).eq('id', existing.id));
        updated++;
      }
    } else {
      ok(await db.from('missions').insert({ ...data, statut: 'en_attente', created_by: email }));
      imported++;
    }
  }

  return { status: 'ok', imported, updated, deleted: deletedList.length, deletedList, updatedList };
});
