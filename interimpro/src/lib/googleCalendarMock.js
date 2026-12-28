/**
 * Google Calendar Integration Layer
 * 
 * ⚠️  MOCK MODE - Prêt à brancher sur l'API Google Calendar réelle
 * 
 * Pour activer le vrai OAuth Google Calendar :
 * 1. Upgrader vers Builder+ pour accéder aux App Connectors
 * 2. Connecter le connecteur "Google Calendar (googlecalendar)" via le dashboard
 * 3. Remplacer les fonctions mock ci-dessous par les vrais appels API via base44.integrations
 * 
 * Scopes nécessaires : calendar.readonly, calendar
 */

// ============================================================
// MOCK DATA - Simule les réponses de l'API Google Calendar
// ============================================================

const MOCK_GOOGLE_ACCOUNT = {
  email: 'demo.infirmiere@gmail.com',
  name: 'Demo Utilisateur',
};

const MOCK_CALENDARS = [
  { id: 'primary', summary: 'Demo Infirmière', description: 'Calendrier principal', primary: true, backgroundColor: '#4285F4' },
  { id: 'pro_missions', summary: 'Missions Pro', description: 'Mes missions professionnelles', primary: false, backgroundColor: '#0F9D58' },
  { id: 'perso', summary: 'Personnel', description: 'Rendez-vous perso', primary: false, backgroundColor: '#F4B400' },
];

const now = new Date();
const d = (offsetDays, h = 7, m = 0) => {
  const dt = new Date(now);
  dt.setDate(dt.getDate() + offsetDays);
  dt.setHours(h, m, 0, 0);
  return dt.toISOString();
};

const MOCK_EVENTS = [
  {
    id: 'gcal_evt_001',
    summary: 'Vacation EHPAD Les Jardins',
    description: 'Service : Médecine interne\nContact: cadre@lesjardins.fr',
    location: 'EHPAD Les Jardins, 12 rue de la Paix, Paris',
    start: { dateTime: d(-10, 7, 0) },
    end: { dateTime: d(-10, 19, 0) },
    status: 'confirmed',
  },
  {
    id: 'gcal_evt_002',
    summary: 'Clinique Saint-Luc - Urgences',
    description: 'Remplacement nuit\nMajoration nuit applicable',
    location: 'Clinique Saint-Luc',
    start: { dateTime: d(-8, 20, 0) },
    end: { dateTime: d(-7, 8, 0) },
    status: 'confirmed',
  },
  {
    id: 'gcal_evt_003',
    summary: 'Mission Hôpital Lariboisière',
    description: 'Service cardiologie\nContactez le Dr. Martin',
    location: 'Hôpital Lariboisière, Paris 10',
    start: { dateTime: d(-5, 7, 30) },
    end: { dateTime: d(-5, 19, 30) },
    status: 'confirmed',
  },
  {
    id: 'gcal_evt_004',
    summary: 'EHPAD Les Jardins - Jour',
    description: 'Service gériatrie',
    location: '',
    start: { dateTime: d(-3, 7, 0) },
    end: { dateTime: d(-3, 19, 0) },
    status: 'confirmed',
  },
  {
    id: 'gcal_evt_005',
    summary: 'Clinique du Parc - Pédiatrie',
    description: 'Nouveau client - créer établissement',
    location: 'Clinique du Parc, Lyon',
    start: { dateTime: d(2, 8, 0) },
    end: { dateTime: d(2, 20, 0) },
    status: 'confirmed',
  },
  {
    id: 'gcal_evt_006',
    summary: 'Remplacement Maison de Santé Voltaire',
    description: 'Médecine générale\nPause déjeuner 1h',
    location: 'Maison de Santé Voltaire',
    start: { dateTime: d(5, 9, 0) },
    end: { dateTime: d(5, 18, 0) },
    status: 'confirmed',
  },
  {
    id: 'gcal_evt_007',
    summary: 'Saint-Luc - Chirurgie ambulatoire',
    description: 'Bloc opératoire',
    location: 'Clinique Saint-Luc',
    start: { dateTime: d(8, 7, 0) },
    end: { dateTime: d(8, 15, 0) },
    status: 'confirmed',
  },
];

// ============================================================
// FONCTIONS D'EXTRACTION INTELLIGENTE
// ============================================================

/**
 * Extrait intelligemment le nom de l'établissement depuis un événement Google Calendar
 * Analyse le titre, la description et la localisation
 */
export function extractEtablissementName(event) {
  const title = event.summary || '';
  const desc = event.description || '';
  const loc = event.location || '';

  // Patterns courants dans les titres de missions
  const patterns = [
    /(?:vacation|mission|remplacement|garde)\s+(?:à\s+|au\s+|chez\s+|-)?\s*(.+)/i,
    /(.+?)\s*[-–]\s*(?:urgences?|chirurgie|cardiologie|pédiatrie|gériatrie|médecine|bloc|service)/i,
    /(.+?)\s*[-–]\s*(?:jour|nuit|matin|soir)/i,
  ];

  for (const pattern of patterns) {
    const m = title.match(pattern);
    if (m && m[1]) return m[1].trim();
  }

  // Si pas de pattern, prendre tout avant le premier tiret
  if (title.includes(' - ')) return title.split(' - ')[0].trim();
  if (title.includes(' – ')) return title.split(' – ')[0].trim();

  // Utiliser la localisation si dispo
  if (loc) {
    const locParts = loc.split(',');
    return locParts[0].trim();
  }

  return title.trim();
}

/**
 * Extrait les notes/service depuis un événement
 */
export function extractService(event) {
  const title = event.summary || '';
  const desc = event.description || '';

  const servicePatterns = [
    /service\s*:\s*(.+)/i,
    /[-–]\s*(urgences?|chirurgie|cardiologie|pédiatrie|gériatrie|médecine interne|bloc|pédiatrie|psychiatrie)/i,
  ];

  for (const pattern of servicePatterns) {
    const m = (title + '\n' + desc).match(pattern);
    if (m && m[1]) return m[1].trim();
  }

  // Retourner la description nettoyée
  const lines = desc.split('\n').filter(l => l.trim() && !l.match(/^contact:/i));
  return lines[0]?.trim() || '';
}

/**
 * Calcule les heures entre début et fin (moins la pause)
 */
export function calcHeures(event, pauseH = 1) {
  if (!event.start?.dateTime || !event.end?.dateTime) return 0;
  const diff = (new Date(event.end.dateTime) - new Date(event.start.dateTime)) / 3600000;
  return Math.max(0, diff - pauseH);
}

/**
 * Détecte les majorations (nuit, dimanche, férié)
 */
export function detectMajorations(event) {
  const start = event.start?.dateTime ? new Date(event.start.dateTime) : null;
  const end = event.end?.dateTime ? new Date(event.end.dateTime) : null;
  const desc = (event.description || '').toLowerCase();

  if (!start) return { nuit: false, dimanche: false };

  const hour = start.getHours();
  const nuit = hour >= 20 || hour < 6 || desc.includes('nuit') || (end && end.getHours() < 8 && end.getDate() !== start.getDate());
  const dimanche = start.getDay() === 0;

  return { nuit, dimanche };
}

// ============================================================
// FONCTIONS MOCK OAUTH / API
// (À remplacer par les vrais appels base44.integrations.googlecalendar)
// ============================================================

let _mockConnected = false;
let _mockSelectedCalendar = null;

export const GoogleCalendarAPI = {
  isConnected: () => _mockConnected,
  getAccount: () => _mockConnected ? MOCK_GOOGLE_ACCOUNT : null,
  getSelectedCalendar: () => _mockSelectedCalendar,

  connect: () => new Promise(resolve => {
    setTimeout(() => {
      _mockConnected = true;
      resolve({ success: true, account: MOCK_GOOGLE_ACCOUNT });
    }, 1500);
  }),

  disconnect: () => new Promise(resolve => {
    setTimeout(() => {
      _mockConnected = false;
      _mockSelectedCalendar = null;
      resolve({ success: true });
    }, 500);
  }),

  listCalendars: () => new Promise(resolve => {
    setTimeout(() => resolve(MOCK_CALENDARS), 800);
  }),

  selectCalendar: (calendarId) => {
    _mockSelectedCalendar = MOCK_CALENDARS.find(c => c.id === calendarId) || null;
  },

  listEvents: (calendarId, fromDate) => new Promise(resolve => {
    setTimeout(() => {
      let events = MOCK_EVENTS;
      if (fromDate) {
        events = events.filter(e => new Date(e.start.dateTime) >= new Date(fromDate));
      }
      resolve(events);
    }, 1200);
  }),

  createEvent: (calendarId, eventData) => new Promise(resolve => {
    setTimeout(() => resolve({ id: 'new_' + Date.now(), ...eventData }), 800);
  }),
};