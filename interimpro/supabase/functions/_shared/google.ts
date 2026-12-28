import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { env, HttpError } from './util.ts';

export const SCOPES = [
  'openid',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/calendar.readonly',
].join(' ');

export const redirectUri = () => `${env('SUPABASE_URL')}/functions/v1/gcalCallback`;

export async function tokenRequest(params: Record<string, string>) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: env('GOOGLE_CLIENT_ID'), client_secret: env('GOOGLE_CLIENT_SECRET'), ...params }),
  });
  const data = await res.json();
  if (!res.ok) throw new HttpError(502, `Google : ${data.error_description || data.error}`);
  return data;
}

export async function accessToken(db: SupabaseClient, email: string): Promise<string> {
  const { data } = await db.from('gcal_tokens').select('refresh_token').eq('email', email).maybeSingle();
  if (!data) throw new HttpError(400, 'not_connected');
  return (await tokenRequest({ grant_type: 'refresh_token', refresh_token: data.refresh_token })).access_token;
}

// Le paramètre "state" est signé pour qu'un retour OAuth ne puisse pas être détourné vers un autre compte.
async function hmac(value: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env('GOOGLE_CLIENT_SECRET')),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function signState(email: string, returnOrigin: string) {
  const payload = btoa(JSON.stringify({ email, returnOrigin, exp: Date.now() + 10 * 60 * 1000 }));
  return `${payload}.${await hmac(payload)}`;
}

export async function readState(state: string): Promise<{ email: string; returnOrigin: string }> {
  const [payload, signature] = state.split('.');
  if (!payload || signature !== await hmac(payload)) throw new HttpError(400, 'state invalide');
  const data = JSON.parse(atob(payload));
  if (data.exp < Date.now()) throw new HttpError(400, 'state expiré');
  return data;
}

export async function listEvents(token: string, calendarId: string, timeMin: string, showDeleted: boolean) {
  const items: any[] = [];
  let pageToken: string | null = null;
  do {
    const params = new URLSearchParams({ maxResults: '250', singleEvents: 'true', orderBy: 'startTime', timeMin });
    if (showDeleted) params.set('showDeleted', 'true');
    if (pageToken) params.set('pageToken', pageToken);
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?${params}`,
      { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new HttpError(502, `Google API error: ${res.status}`);
    const data: any = await res.json();
    items.push(...(data.items || []));
    pageToken = data.nextPageToken || null;
  } while (pageToken);
  return items;
}
