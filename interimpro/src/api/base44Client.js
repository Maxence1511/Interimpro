// Couche de compatibilité : même interface que le SDK Base44, branchée sur Supabase.
// Les écrans de l'application sont repris tels quels de Base44 et passent par cet objet.
import { supabase } from '@/api/supabaseClient';

const SYSTEM = ['id', 'created_date', 'updated_date', 'created_by'];
const BUCKET = 'documents';
const SIGNED_URL_TTL = 60 * 60 * 24 * 365 * 10;
const PAGE = 1000;

// Colonnes connues par table (les champs inconnus sont ignorés, comme sur Base44)
const ENTITIES = {
  Mission: ['missions', 'titre etablissement_id date_debut date_fin pause_heures heures statut contrat_signe fiche_paie_recue salaire_recu date_contrat_signe date_fiche_paie_recue date_salaire_recu majoration_nuit majoration_dimanche majoration_ferie maj_j2_dimanche maj_j2_ferie taux_majoration salaire_estime salaire_reel notes date_archive fiche_paie_url fiche_paie_nom source google_calendar_event_id google_calendar_synced_at'],
  Etablissement: ['etablissements', 'nom groupe type type_personnalise ville code_postal_ville taux_horaire telephone email notes creneaux archived date_archive'],
  UserPreferences: ['user_preferences', 'objectif_heures_mensuel couleur_theme mode_sombre langue domiciliations description'],
  UserProfile: ['user_profiles', 'first_name last_name nom_complet telephone date_naissance statut specialite photo_url subscription_status subscription_plan subscription_end_date stripe_customer_id stripe_subscription_id legal_accepted_at description'],
  GoogleCalendarSync: ['google_calendar_sync', 'calendar_id calendar_name google_account_email last_sync_at auto_sync_enabled events_processed sync_from_date sync_history description'],
  SyncState: ['sync_state', 'key sync_token calendar_id description'],
};

const unwrap = ({ data, error }) => {
  if (error) throw Object.assign(new Error(error.message), { status: error.status, code: error.code });
  return data;
};

function entity([table, fieldList]) {
  const columns = new Set(fieldList.split(' '));
  const clean = (input) => Object.fromEntries(
    Object.entries(input || {}).filter(([k, v]) => columns.has(k) && v !== undefined),
  );

  const filter = async (query = {}, sort = '-created_date', limit, skip = 0) => {
    const desc = sort.startsWith('-');
    const sortKey = sort.replace(/^-/, '');
    const out = [];
    let from = skip;
    for (;;) {
      const size = limit ? Math.min(PAGE, limit - out.length) : PAGE;
      let q = supabase.from(table).select('*');
      for (const [k, v] of Object.entries(query)) {
        if (!columns.has(k) && !SYSTEM.includes(k)) continue;
        if (v === undefined || v === null) q = q.is(k, null);
        else q = q.eq(k, k === 'created_by' ? String(v).toLowerCase() : v);
      }
      q = q.order(sortKey, { ascending: !desc, nullsFirst: false }).order('id').range(from, from + size - 1);
      const rows = unwrap(await q);
      out.push(...rows);
      if (rows.length < size || (limit && out.length >= limit)) return out;
      from += size;
    }
  };

  const update = async (id, data) =>
    unwrap(await supabase.from(table).update(clean(data)).eq('id', id).select().single());

  return {
    filter,
    list: (sort, limit, skip) => filter({}, sort, limit, skip),
    create: async (data) => unwrap(await supabase.from(table).insert(clean(data)).select().single()),
    update,
    delete: async (id) => { unwrap(await supabase.from(table).delete().eq('id', id)); },
    bulkUpdate: (items) => Promise.all(items.map(({ id, ...data }) => update(id, data))),
  };
}

const currentSession = async () => (await supabase.auth.getSession()).data.session;

const auth = {
  async me() {
    const session = await currentSession();
    if (!session) throw Object.assign(new Error('Non authentifié'), { status: 401 });
    const { data } = await supabase.from('app_users').select('*').maybeSingle();
    const meta = session.user.user_metadata || {};
    return {
      id: session.user.id,
      email: session.user.email.toLowerCase(),
      full_name: data?.full_name || meta.full_name || meta.name || '',
      role: data?.role || 'user',
      created_date: data?.created_date || session.user.created_at,
    };
  },
  isAuthenticated: async () => Boolean(await currentSession()),
  redirectToLogin(returnUrl = window.location.href) {
    window.location.href = `/login?returnUrl=${encodeURIComponent(returnUrl)}`;
  },
  async logout(returnUrl) {
    await supabase.auth.signOut();
    window.location.href = returnUrl || '/';
  },
};

const functions = {
  async invoke(name, body = {}) {
    const { data, error } = await supabase.functions.invoke(name, { body });
    if (error) {
      const detail = await error.context?.json?.().catch(() => null);
      throw Object.assign(new Error(detail?.error || error.message), { status: error.context?.status, data: detail });
    }
    return { data };
  },
};

const integrations = {
  Core: {
    async UploadFile({ file }) {
      const session = await currentSession();
      if (!session) throw new Error('Non authentifié');
      const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
      const path = `${session.user.id}/${crypto.randomUUID()}.${ext}`;
      const storage = supabase.storage.from(BUCKET);
      unwrap(await storage.upload(path, file, { contentType: file.type || undefined }));
      const { signedUrl } = unwrap(await storage.createSignedUrl(path, SIGNED_URL_TTL));
      return { file_url: signedUrl };
    },
    SendEmail: (payload) => functions.invoke('sendEmail', payload),
  },
};

const connectors = {
  connectAppUser: async () => (await functions.invoke('gcalConnect')).data.url,
  disconnectAppUser: async () => { await functions.invoke('gcalDisconnect'); },
};

export const base44 = {
  auth,
  functions,
  integrations,
  connectors,
  entities: Object.fromEntries(Object.entries(ENTITIES).map(([name, def]) => [name, entity(def)])),
};
