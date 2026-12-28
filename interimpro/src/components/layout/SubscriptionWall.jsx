import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Zap, ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { stripeCheckout } from '@/functions/stripeCheckout';

// Prix Pro mensuel par défaut
const PRO_MONTHLY_PRICE_ID = 'price_1UQYxwGaBPMNOwUE56xplTcM';

export default function SubscriptionWall({ daysLeft, trialExpired }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    if (window.self !== window.top) {
      alert('Le paiement est disponible uniquement depuis l\'application publiée.');
      return;
    }
    setLoading(true);
    const res = await stripeCheckout({ priceId: PRO_MONTHLY_PRICE_ID });
    if (res.data?.url) {
      window.location.href = res.data.url;
    } else {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-md p-4">
      <div className="max-w-md w-full bg-card border border-border rounded-2xl p-8 text-center shadow-2xl">
        
        {/* Icon */}
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
          <Crown className="w-8 h-8 text-primary" />
        </div>

        {/* Title */}
        {trialExpired ? (
          <>
            <h2 className="text-2xl font-bold text-foreground mb-2">
              Votre essai gratuit est terminé
            </h2>
            <p className="text-muted-foreground mb-6">
              Vos 14 jours d'essai sont écoulés. Choisissez un abonnement pour continuer à utiliser InterimPro et accéder à toutes vos données.
            </p>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-bold text-foreground mb-2">
              Essai gratuit — {daysLeft} jour{daysLeft > 1 ? 's' : ''} restant{daysLeft > 1 ? 's' : ''}
            </h2>
            <p className="text-muted-foreground mb-6">
              Profitez de toutes les fonctionnalités pendant votre essai. Abonnez-vous avant la fin pour ne pas perdre l'accès.
            </p>
          </>
        )}

        {/* CTA buttons */}
        <div className="space-y-3">
          <Button
            className="w-full gap-2"
            size="lg"
            onClick={handleCheckout}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Zap className="w-4 h-4" />
            )}
            {loading ? 'Chargement…' : 'S\'abonner maintenant'}
          </Button>

          <Button
            variant="outline"
            className="w-full gap-2"
            onClick={() => navigate('/Pricing')}
          >
            Voir les tarifs
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>

        {trialExpired && (
          <p className="text-xs text-muted-foreground mt-4">
            Vos données sont conservées. Abonnez-vous pour y accéder à nouveau.
          </p>
        )}
      </div>
    </div>
  );
}