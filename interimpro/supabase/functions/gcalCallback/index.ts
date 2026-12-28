import { admin, env, ok } from '../_shared/util.ts';
import { readState, redirectUri, tokenRequest } from '../_shared/google.ts';

Deno.serve(async (req) => {
  const params = new URL(req.url).searchParams;
  const done = (query = '') => Response.redirect(`${env('APP_URL')}/gcal-connected${query}`, 302);
  try {
    const { email } = await readState(params.get('state') || '');
    const code = params.get('code');
    if (!code) return done('?error=refused');
    const tokens = await tokenRequest({ grant_type: 'authorization_code', code, redirect_uri: redirectUri() });
    if (!tokens.refresh_token) return done('?error=no_refresh_token');
    const profile = await (await fetch('https://www.googleapis.com/oauth2/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    })).json();
    ok(await admin().from('gcal_tokens').upsert({
      email, google_email: profile.email, refresh_token: tokens.refresh_token, updated_at: new Date().toISOString(),
    }));
    return done();
  } catch (error) {
    console.error(error);
    return done('?error=failed');
  }
});
