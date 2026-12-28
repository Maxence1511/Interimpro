import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { allRows, ok, serveCron } from '../_shared/util.ts';
import { accessToken, listEvents } from '../_shared/google.ts';
import { buildMissionData, describeChanges, findEtablissement, hasRealData } from '../_shared/sync.ts';

async function syncUser(db: SupabaseClient, config: any) {
  const email = config.created_by;
  const timeMin = new Date(Date.now() - 90 * 86400000).toISOString();
  const events = await listEvents(await accessToken(db, email), config.calendar_id, timeMin, true);

  const mine = (table: string) => allRows(() => db.from(table).select('*').eq('created_by', email));
  const etablissements = await mine('etablissements');
  const missions = await mine('missions');
  const states = await mine('sync_state');
  // Les événements supprimés à la main par l'utilisateur ne sont jamais réimportés
  const blacklist = new Set((states.find((s) => s.key === 'gcal_deleted_event_ids')?.sync_token || '').split(',').filter(Boolean));

  let imported = 0;
  let updated = 0;
  let deleted = 0;
  const removed = new Set<string>();
  const remove = async (id: string) => {
    if (removed.has(id)) return;
    removed.add(id);
    ok(await db.from('missions').delete().eq('id', id));
    deleted++;
  };

  const fetchedIds = new Set(events.map((e) => e.id));
  for (const m of missions) {
    if (m.source === 'google_calendar' && m.google_calendar_event_id && !fetchedIds.has(m.google_calendar_event_id) && !hasRealData(m)) {
      await remove(m.id);
    }
  }

  for (const event of events) {
    if (blacklist.has(event.id)) continue;
    const existing = missions.find((m) => m.google_calendar_event_id === event.id);
    if (event.status === 'cancelled') {
      if (existing && !hasRealData(existing)) await remove(existing.id);
      continue;
    }
    const etab = findEtablissement(event, etablissements);
    if (!etab) continue;
    const data = buildMissionData(event, etab);
    if (existing) {
      if (existing.fiche_paie_url || existing.statut === 'archive') continue;
      if (describeChanges(existing, data).length) {
        ok(await db.from('missions').update(data).eq('id', existing.id));
        updated++;
      }
    } else {
      ok(await db.from('missions').insert({ ...data, statut: 'en_attente', created_by: email }));
      imported++;
    }
  }

  const now = new Date().toISOString();
  ok(await db.from('google_calendar_sync').update({
    last_sync_at: now,
    events_processed: (config.events_processed || 0) + imported,
    sync_history: [...(config.sync_history || []).slice(-9), { date: now, imported, errors: 0, pending: imported }],
  }).eq('id', config.id));

  return { imported, updated, deleted };
}

serveCron(async (db) => {
  const configs = await allRows(() => db.from('google_calendar_sync').select('*').eq('auto_sync_enabled', true).not('calendar_id', 'is', null));
  const results = [];
  for (const config of configs) {
    try {
      results.push({ ...await syncUser(db, config), status: 'ok' });
    } catch (error) {
      results.push({ status: 'error', error: (error as Error).message });
    }
  }
  return { synced: results.length, results };
});
