import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

const TRIAL_DAYS = 14;

/**
 * Hook pour vérifier le statut d'abonnement de l'utilisateur courant.
 * Retourne { isSubscribed, isLoading, profile, trialExpired, trialDaysLeft, hasAccess }
 */
export function useSubscription() {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [trialDaysLeft, setTrialDaysLeft] = useState(TRIAL_DAYS);
  const [trialExpired, setTrialExpired] = useState(false);

  useEffect(() => {
    const init = async () => {
      const profiles = await base44.entities.UserProfile.list();
      const p = profiles[0] || null;
      setProfile(p);

      const subscribed = p?.subscription_status === 'active' || p?.subscription_status === 'trialing';
      setIsSubscribed(subscribed);

      // Calcul essai gratuit basé sur la date de création du compte
      if (!subscribed) {
        const user = await base44.auth.me();
        const createdDate = user?.created_date ? new Date(user.created_date) : new Date();
        const now = new Date();
        const diffDays = Math.floor((now - createdDate) / (1000 * 60 * 60 * 24));
        const daysLeft = Math.max(0, TRIAL_DAYS - diffDays);
        setTrialDaysLeft(daysLeft);
        setTrialExpired(daysLeft === 0);
      } else {
        setTrialDaysLeft(TRIAL_DAYS);
        setTrialExpired(false);
      }

      setIsLoading(false);
    };

    init();
  }, []);

  // L'utilisateur a accès s'il est abonné OU si son essai n'est pas expiré
  const hasAccess = isSubscribed || !trialExpired;

  return { isSubscribed, isLoading, profile, trialExpired, trialDaysLeft, hasAccess };
}