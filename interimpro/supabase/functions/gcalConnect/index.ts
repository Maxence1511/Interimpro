import { env, serveUser } from '../_shared/util.ts';
import { redirectUri, SCOPES, signState } from '../_shared/google.ts';

serveUser(async ({ email }) => {
  const params = new URLSearchParams({
    client_id: env('GOOGLE_CLIENT_ID'),
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: SCOPES,
    access_type: 'offline',
    prompt: 'consent',
    state: await signState(email, env('APP_URL')),
  });
  return { url: `https://accounts.google.com/o/oauth2/v2/auth?${params}` };
});
