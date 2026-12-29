import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2';

export const env = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Variable manquante : ${name}`);
  return value;
};

export const admin = (): SupabaseClient =>
  createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export type Ctx = { req: Request; user: User; email: string; db: SupabaseClient };

// Fonction appelée par un utilisateur connecté
export function serveUser(handler: (ctx: Ctx, body: any) => Promise<unknown>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
    try {
      const db = admin();
      const token = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
      const { data: { user } } = await db.auth.getUser(token);
      if (!user?.email) throw new HttpError(401, 'Non authentifié');
      const body = await req.json().catch(() => ({}));
      return json(await handler({ req, user, email: user.email.toLowerCase(), db }, body));
    } catch (error) {
      console.error(error);
      const status = error instanceof HttpError ? error.status : 500;
      return json({ error: (error as Error).message }, status);
    }
  });
}

// Fonction appelée par le planificateur
export function serveCron(handler: (db: SupabaseClient) => Promise<unknown>) {
  Deno.serve(async (req) => {
    try {
      const db = admin();
      const secret = req.headers.get('x-cron-secret') || '';
      if (!secret || !ok(await db.rpc('check_cron_secret', { secret }))) return json({ error: 'Unauthorized' }, 401);
      return json(await handler(db));
    } catch (error) {
      console.error(error);
      return json({ error: (error as Error).message }, 500);
    }
  });
}

// Lit toutes les lignes (l'API renvoie au plus 1000 lignes par appel)
export async function allRows(query: () => any): Promise<any[]> {
  const rows: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await query().order('id').range(from, from + 999);
    if (error) throw new Error(error.message);
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

export const ok = <T>({ data, error }: { data: T; error: { message: string } | null }) => {
  if (error) throw new Error(error.message);
  return data;
};

export async function sendEmail(to: string, subject: string, text: string) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env('EMAIL_FROM'), to, subject, text }),
  });
  if (!res.ok) throw new Error(`Envoi e-mail refusé (${res.status}) : ${await res.text()}`);
}
