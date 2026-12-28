import { HttpError, serveUser } from '../_shared/util.ts';
import { accessToken, listEvents } from '../_shared/google.ts';

serveUser(async ({ db, email }, { calendarId, fromDate, showDeleted }) => {
  if (!calendarId) throw new HttpError(400, 'calendarId required');
  const timeMin = (fromDate ? new Date(fromDate) : new Date(Date.now() - 90 * 86400000)).toISOString();
  return { events: await listEvents(await accessToken(db, email), calendarId, timeMin, !!showDeleted) };
});
