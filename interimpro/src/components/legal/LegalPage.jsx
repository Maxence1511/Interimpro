import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Footer from '@/components/layout/Footer';
import CookieBanner from '@/components/layout/CookieBanner';
import { PolitiqueContent, CGUContent, CGVContent, MentionsContent } from '@/components/legal/LegalContent';

const LOGO_URL = '/favicon-interimpro.png';

function LegalPage({ title, children }) {
  useEffect(() => {
    document.title = `${title} | InterimPro`;
  }, [title]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border bg-background/85">
        <div className="max-w-3xl mx-auto flex items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <img src={LOGO_URL} alt="Logo InterimPro" width="32" height="32" className="w-8 h-8" />
            <span className="font-bold">InterimPro</span>
          </Link>
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" /> Retour à l'accueil
          </Link>
        </div>
      </header>
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold mb-6">{title}</h1>
        {children}
      </main>
      <Footer />
      <CookieBanner />
    </div>
  );
}

export function PolitiqueConfidentialitePage() {
  return <LegalPage title="Politique de confidentialité"><PolitiqueContent /></LegalPage>;
}
export function CGUPage() {
  return <LegalPage title="Conditions Générales d'Utilisation"><CGUContent /></LegalPage>;
}
export function CGVPage() {
  return <LegalPage title="Conditions Générales de Vente"><CGVContent /></LegalPage>;
}
export function MentionsLegalesPage() {
  return <LegalPage title="Mentions légales"><MentionsContent /></LegalPage>;
}