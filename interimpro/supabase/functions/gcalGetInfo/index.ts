import { serveUser } from '../_shared/util.ts';
import { accessToken } from '../_shared/google.ts';

serveUser(async ({ db, email }) => {
  let token: string;
  try {
    token = await accessToken(db, email);
  } catch (error) {
    return { error: 'not_connected', message: (error as Error).message };
  }
  const headers = { Authorization: `Bearer ${token}` };
  const profile = await (await fetch('https://www.googleapis.com/oauth2/v1/userinfo', { headers })).json();
  const cals = await (await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList?maxResults=50', { headers })).json();
  if (cals.error) return { error: 'calendar_api_error', message: cals.error.message };
  return {
    account: { email: profile.email, name: profile.name },
    calendars: (cals.items || []).map((c: any) => ({
      id: c.id,
      summary: c.summary,
      description: c.description || '',
      primary: !!c.primary,
      backgroundColor: c.backgroundColor || '#4285F4',
    })),
  };
});
