import { ok, serveUser } from '../_shared/util.ts';

serveUser(async ({ db, email }) => {
  const { data } = await db.from('gcal_tokens').select('refresh_token').eq('email', email).maybeSingle();
  if (data) {
    await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', body: new URLSearchParams({ token: data.refresh_token }) });
    ok(await db.from('gcal_tokens').delete().eq('email', email));
  }
  return { status: 'ok' };
});
