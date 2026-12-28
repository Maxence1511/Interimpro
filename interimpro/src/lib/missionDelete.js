import { base44 } from '@/api/base44Client';

// Records a Google Calendar event id in the SyncState blacklist so the next
// auto-sync won't recreate a mission the user just deleted.
async function preventGcalReimport(mission) {
  if (mission?.source !== 'google_calendar' || !mission?.google_calendar_event_id) return;
  const gcalEventId = mission.google_calendar_event_id;
  const states = await base44.entities.SyncState.filter({ key: 'gcal_deleted_event_ids' });
  const existing = states[0];
  const currentIds = existing?.sync_token ? existing.sync_token.split(',').filter(Boolean) : [];
  if (currentIds.includes(gcalEventId)) return;
  const newIds = [...currentIds, gcalEventId].join(',');
  if (existing) {
    await base44.entities.SyncState.update(existing.id, { sync_token: newIds });
  } else {
    await base44.entities.SyncState.create({ key: 'gcal_deleted_event_ids', sync_token: newIds });
  }
}

// Deletes a mission. If it came from Google Calendar, records its event id in
// the blacklist so the next sync won't recreate it.
export async function deleteMissionWithGcalBlacklist(mission) {
  if (!mission) return;
  await preventGcalReimport(mission);
  await base44.entities.Mission.delete(mission.id);
}