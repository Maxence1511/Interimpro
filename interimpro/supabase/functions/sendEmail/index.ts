import { HttpError, ok, sendEmail, serveUser } from '../_shared/util.ts';

const CONTACT = 'contact@interim-pro.fr';
const RECOMMENDATION = 'Je te recommande InterimPro 🩺';

// Uniquement les messages vers l'équipe et la recommandation à un proche, avec une limite par jour,
// pour que la fonction ne puisse pas servir de relais de spam.
serveUser(async ({ db, email }, { to, subject, body }) => {
  const recipient = String(to || '').trim().toLowerCase();
  const toTeam = recipient === CONTACT;
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(recipient)) throw new HttpError(400, 'Adresse invalide');
  if (!toTeam && subject !== RECOMMENDATION) throw new HttpError(403, 'Envoi non autorisé');
  if (!subject || !body || String(subject).length > 300 || String(body).length > 8000) throw new HttpError(400, 'Message invalide');

  const since = new Date(Date.now() - 86400000).toISOString();
  const sent = ok(await db.from('email_log').select('recipient').eq('sender', email).gte('sent_at', since)) as { recipient: string }[];
  if (sent.filter((s) => (s.recipient === CONTACT) === toTeam).length >= (toTeam ? 20 : 5)) {
    throw new HttpError(429, 'Limite d’envoi atteinte, réessayez demain');
  }
  await sendEmail(recipient, String(subject), toTeam ? `De : ${email}\n\n${body}` : String(body));
  ok(await db.from('email_log').insert({ sender: email, recipient }));
  return { status: 'sent' };
});
