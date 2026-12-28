import React, { useEffect } from 'react';

// Retour de l'autorisation Google Agenda : la fenêtre se ferme, l'écran d'import se rafraîchit.
export default function GcalConnected() {
  const failed = new URLSearchParams(window.location.search).has('error');
  useEffect(() => { if (!failed) window.close(); }, [failed]);
  return (
    <div className="min-h-screen flex items-center justify-center p-6 text-center text-foreground">
      {failed ? "La connexion à Google Agenda a échoué. Fermez cette fenêtre et réessayez." : 'Google Agenda connecté. Vous pouvez fermer cette fenêtre.'}
    </div>
  );
}
