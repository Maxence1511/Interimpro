import React, { useState, useEffect } from 'react';
import { Shield, X, ChevronDown, ChevronUp, Settings } from 'lucide-react';
import { initAnalyticsFromConsent } from '@/lib/analytics';

const STORAGE_KEY = 'interimpro_cookie_consent';
const DATE_KEY = 'interimpro_cookie_consent_date';
const PREFS_KEY = 'interimpro_cookie_prefs';

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const [details, setDetails] = useState(false);
  const [customize, setCustomize] = useState(false);
  const [prefs, setPrefs] = useState({
    necessary: true,   // toujours actif
    analytics: false,  // optionnel
  });

  useEffect(() => {
    const consent = localStorage.getItem(STORAGE_KEY);
    if (!consent) setVisible(true);
  }, []);

  const save = (value) => {
    localStorage.setItem(STORAGE_KEY, value);
    localStorage.setItem(DATE_KEY, new Date().toISOString());
    initAnalyticsFromConsent();
    setVisible(false);
  };

  const accept = () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ necessary: true, analytics: true }));
    save('accepted');
  };

  const refuse = () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ necessary: true, analytics: false }));
    save('refused');
  };

  const saveCustom = () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    save('custom');
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <div className="max-w-4xl mx-auto bg-card border border-border rounded-2xl shadow-2xl p-5">
        <div className="flex items-start gap-3">
          <div className="bg-primary/20 rounded-full p-2 shrink-0 mt-0.5">
            <Shield className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-foreground text-sm mb-1">🍪 Cookies & Protection des données</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              InterimPro utilise des cookies strictement nécessaires au fonctionnement de l'application (authentification, session). Avec votre accord, un outil de mesure d'audience (Google Analytics) nous aide à améliorer le site. Vos données personnelles sont traitées conformément au RGPD.
            </p>

            {details && !customize && (
              <div className="mt-3 space-y-2 text-xs text-muted-foreground bg-muted/40 rounded-lg p-3">
                <p><strong className="text-foreground">Cookies nécessaires</strong> — Toujours actifs. Authentification et gestion de session. Sans eux, l'application ne peut pas fonctionner.</p>
                <p><strong className="text-foreground">Données stockées</strong> — Email, nom, profil professionnel, missions et établissements. Hébergées en Europe, jamais revendues.</p>
                <p><strong className="text-foreground">Durée de conservation</strong> — Données conservées tant que votre compte est actif. Suppression sur demande : contact@interim-pro.fr.</p>
                <p><strong className="text-foreground">Responsable du traitement</strong> — InterimPro EI, SIREN 948 355 128, 50 rue du 8 mai 1945, 02310 Villiers Saint Denis</p>
              </div>
            )}

            {customize && (
              <div className="mt-3 space-y-3 text-xs bg-muted/40 rounded-lg p-3">
                <p className="text-muted-foreground font-medium text-foreground">Personnalisez vos préférences de cookies :</p>

                {/* Nécessaires — toujours actifs */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-foreground">Cookies nécessaires</p>
                    <p className="text-muted-foreground">Authentification et session — indispensables au fonctionnement.</p>
                  </div>
                  <span className="text-xs text-primary font-medium bg-primary/10 px-2 py-1 rounded">Toujours actifs</span>
                </div>

                {/* Analytics — optionnel */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-foreground">Cookies analytiques</p>
                    <p className="text-muted-foreground">Mesure d'audience (Google Analytics via Google Tag Manager) pour améliorer l'application.</p>
                  </div>
                  <button
                    onClick={() => setPrefs(p => ({ ...p, analytics: !p.analytics }))}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none ${prefs.analytics ? 'bg-primary' : 'bg-muted-foreground/30'}`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${prefs.analytics ? 'translate-x-4' : 'translate-x-1'}`} />
                  </button>
                </div>

                <button
                  onClick={saveCustom}
                  className="w-full mt-1 px-4 py-2 bg-primary text-primary-foreground text-xs font-medium rounded-lg hover:bg-primary/90 transition-colors"
                >
                  Enregistrer mes préférences
                </button>
              </div>
            )}

            {!customize && (
              <button
                onClick={() => setDetails(d => !d)}
                className="flex items-center gap-1 text-xs text-primary hover:underline mt-2"
              >
                {details ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                {details ? 'Réduire' : 'En savoir plus'}
              </button>
            )}
          </div>
        </div>

        {!customize && (
          <div className="flex flex-col sm:flex-row gap-2 mt-4 justify-end">
            <button
              onClick={() => { setCustomize(true); setDetails(false); }}
              className="px-5 py-2 text-sm border border-border rounded-lg hover:bg-accent transition-colors text-foreground font-medium flex items-center justify-center gap-1.5"
            >
              <Settings className="w-3.5 h-3.5" /> Personnaliser
            </button>
            <button
              onClick={refuse}
              className="px-5 py-2 text-sm border border-border rounded-lg hover:bg-accent transition-colors text-foreground font-medium"
            >
              Refuser
            </button>
            <button
              onClick={accept}
              className="px-5 py-2 text-sm bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-lg transition-colors"
            >
              Accepter
            </button>
          </div>
        )}
      </div>
    </div>
  );
}