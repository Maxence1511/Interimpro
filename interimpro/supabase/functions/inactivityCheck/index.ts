import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { ok, sendEmail, serveCron } from '../_shared/util.ts';

// Rappels à 3 ans, 3 ans + 30 j et + 60 j d'inactivité, suppression à + 90 j.
const YEAR_3 = 3 * 365;
const STEPS = [YEAR_3, YEAR_3 + 30, YEAR_3 + 60];
const DELETE_AT = YEAR_3 + 90;

async function deleteAccount(db: SupabaseClient, email: string) {
  let authUser: { id: string } | undefined;
  for (let page = 1; !authUser; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(error.message);
    authUser = data.users.find((u) => u.email?.toLowerCase() === email);
    if (data.users.length < 1000) break;
  }
  if (authUser) {
    for (;;) {
      const files = ok(await db.storage.from('documents').list(authUser.id, { limit: 100 })) as { name: string }[];
      if (!files.length) break;
      ok(await db.storage.from('documents').remove(files.map((f) => `${authUser.id}/${f.name}`)));
    }
  }
  for (const table of ['missions', 'etablissements', 'user_preferences', 'user_profiles', 'google_calendar_sync', 'sync_state']) {
    ok(await db.from(table).delete().eq('created_by', email));
  }
  ok(await db.from('gcal_tokens').delete().eq('email', email));
  if (authUser) {
    const { error } = await db.auth.admin.deleteUser(authUser.id);
    if (error) throw new Error(error.message);
  }
  ok(await db.from('app_users').delete().eq('email', email));
}

serveCron(async (db) => {
  const limit = new Date(Date.now() - YEAR_3 * 86400000).toISOString();
  const users = ok(await db.from('app_users').select('*').lte('last_seen', limit)) as any[];
  let sent = 0;
  let deleted = 0;
  const errors: string[] = [];

  for (const user of users) {
    try {
      const inactiveDays = Math.floor((Date.now() - new Date(user.last_seen).getTime()) / 86400000);
      const done = user.inactivity_reminds_sent || 0;
      if (inactiveDays >= DELETE_AT && done >= 3) {
        await deleteAccount(db, user.email);
        deleted++;
        continue;
      }
      let step = 0;
      for (let i = 3; i >= 1; i--) if (inactiveDays >= STEPS[i - 1] && done < i) { step = i; break; }
      if (!step) continue;
      const daysLeft = Math.max(0, DELETE_AT - inactiveDays);
      await sendEmail(user.email, `⚠️ Votre compte InterimPro sera supprimé dans ${daysLeft} jours`,
        `Bonjour ${user.full_name || 'utilisateur'},

Nous vous contactons car votre compte InterimPro est inactif depuis plus de 3 ans (rappel ${step}/3).

📅 Date de suppression prévue : dans environ ${daysLeft} jours.

Conformément à notre politique de confidentialité (RGPD), les comptes inactifs depuis plus de 3 ans sont automatiquement supprimés, ainsi que toutes les données associées (missions, établissements, fiches de paie).

✅ Pour conserver votre compte, reconnectez-vous simplement sur : https://interimpro.fr

Si vous ne souhaitez plus utiliser InterimPro, vous pouvez ignorer ce message. Votre compte et vos données seront supprimés définitivement après ce délai.

Pour toute question : contact@interim-pro.fr

Cordialement,
L'équipe InterimPro
---
InterimPro — Entrepreneur individuel
SIREN : 948 355 128 — RCS Soissons
50 rue du 8 mai 1945, 02310 Villiers Saint Denis`);
      ok(await db.from('app_users').update({ inactivity_reminds_sent: step }).eq('email', user.email));
      sent++;
    } catch (error) {
      errors.push((error as Error).message);
    }
  }
  return { sent, deleted, errors };
});
