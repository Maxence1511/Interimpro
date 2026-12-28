import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { stripeCheckout } from '@/functions/stripeCheckout';

// Un seul abonnement, toutes les fonctionnalités incluses
const PLAN = {
  name: 'InterimPro',
  priceMonthly: 9.90,
  priceAnnual: 100.90, // -15 % par rapport à 12 mois au tarif mensuel
  priceIdMonthly: 'price_1UQYxwGaBPMNOwUE56xplTcM',
  priceIdAnnual: 'price_1UQYxxGaBPMNOwUErawBfuKV',
  features: [
    'Missions illimitées',
    'Estimation des salaires (nuit, dimanche, jours fériés)',
    'Tableau de bord et objectif d’heures mensuel',
    'Gestion de vos établissements',
    'Suivi des contrats et des fiches de paie',
    'Analyses et graphiques de vos revenus',
    'Synchronisation Google Calendar',
    'Import de fiches de paie par IA',
  ],
};

export default function Pricing() {
  const [annual, setAnnual] = useState(false);
  const [loading, setLoading] = useState(false);

  const price = annual ? PLAN.priceAnnual : PLAN.priceMonthly;

  const handleCheckout = async () => {
    if (window.self !== window.top) {
      alert('Le paiement est disponible uniquement depuis l\'application publiée.');
      return;
    }
    setLoading(true);
    try {
      const priceId = annual ? PLAN.priceIdAnnual : PLAN.priceIdMonthly;
      const res = await stripeCheckout({ priceId });
      if (res.data?.url) {
        window.location.href = res.data.url;
        return;
      }
    } catch {
      // on retombe sur l'état normal ci-dessous
    }
    setLoading(false);
  };

  return (
    <div className="max-w-xl mx-auto space-y-8 py-4 px-4">
      {/* Header */}
      <div className="text-center space-y-3">
        <h1 className="text-3xl font-bold text-foreground">Un seul abonnement, tout inclus</h1>
        <p className="text-muted-foreground">
          14 jours d’essai gratuit à l’inscription. Sans engagement, annulez à tout moment.
        </p>

        {/* Toggle mensuel / annuel */}
        <div className="inline-flex items-center gap-3 bg-secondary rounded-full px-2 py-1.5 mt-2">
          <button
            onClick={() => setAnnual(false)}
            aria-pressed={!annual}
            className={`text-sm px-4 py-1.5 rounded-full transition-all ${!annual ? 'bg-card text-foreground font-medium shadow-sm' : 'text-muted-foreground'}`}
          >
            Mensuel
          </button>
          <button
            onClick={() => setAnnual(true)}
            aria-pressed={annual}
            className={`text-sm px-4 py-1.5 rounded-full transition-all flex items-center gap-2 ${annual ? 'bg-card text-foreground font-medium shadow-sm' : 'text-muted-foreground'}`}
          >
            Annuel
            <Badge className="text-[10px] bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/20 py-0">-15%</Badge>
          </button>
        </div>
      </div>

      {/* Carte unique */}
      <div className="rounded-2xl border border-primary shadow-lg shadow-primary/10 p-6 sm:p-8 bg-card">
        <h2 className="text-xl font-bold text-foreground">{PLAN.name}</h2>
        <p className="text-sm text-muted-foreground mt-1 mb-5">
          Tout pour suivre vos missions d’intérim et estimer vos revenus.
        </p>

        <div className="mb-6">
          <div className="flex items-baseline gap-1">
            <span className="text-5xl font-extrabold text-foreground">
              {price.toFixed(2).replace('.', ',')} €
            </span>
            <span className="text-muted-foreground text-sm">/{annual ? 'an' : 'mois'}</span>
          </div>
          {annual && (
            <p className="text-xs text-muted-foreground mt-1">
              soit {(price / 12).toFixed(2).replace('.', ',')} €/mois, au lieu de {(PLAN.priceMonthly * 12).toFixed(2).replace('.', ',')} € sur 12 mois
            </p>
          )}
        </div>

        <Button className="w-full mb-6" size="lg" onClick={handleCheckout} disabled={loading}>
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin mr-2" />Chargement…</>
          ) : (
            'S’abonner'
          )}
        </Button>

        <ul className="space-y-2.5">
          {PLAN.features.map((f) => (
            <li key={f} className="flex items-start gap-2 text-sm text-foreground">
              <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
              {f}
            </li>
          ))}
        </ul>
      </div>

      {/* Footer note */}
      <p className="text-center text-xs text-muted-foreground">
        Paiement sécurisé par Stripe · Sans engagement · Prix TTC
      </p>
    </div>
  );
}