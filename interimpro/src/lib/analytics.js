// Google Tag Manager, chargé uniquement avec le consentement de l'utilisateur (RGPD).
const GTM_ID = 'GTM-TTXJZPTP';
const PREFS_KEY = 'interimpro_cookie_prefs';

export function hasAnalyticsConsent() {
  try {
    const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null');
    return !!prefs?.analytics;
  } catch {
    return false;
  }
}

export function loadGTM() {
  if (typeof window === 'undefined' || window.__gtmLoaded) return;
  window.__gtmLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.appendChild(s);
}

// À appeler au démarrage et juste après un choix dans le bandeau cookies
export function initAnalyticsFromConsent() {
  if (hasAnalyticsConsent()) loadGTM();
}

// Pages vues dans l'application (navigation interne sans rechargement)
export function trackPageView(path) {
  if (!window.__gtmLoaded) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: 'spa_page_view', page_path: path, page_title: document.title });
}