import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Compass, Home, LayoutDashboard } from 'lucide-react';

export default function PageNotFound() {
  const location = useLocation();

  // Page d'erreur : ne doit pas être indexée par les moteurs de recherche
  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Page introuvable | InterimPro';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.appendChild(meta);
    return () => {
      document.title = previousTitle;
      meta.remove();
    };
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-background text-foreground">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Compass className="w-7 h-7 text-primary" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <p className="text-6xl font-extrabold text-muted-foreground/60" aria-hidden="true">404</p>
          <h1 className="text-2xl font-bold">Page introuvable</h1>
          <p className="text-muted-foreground leading-relaxed">
            La page <span className="font-medium text-foreground break-all">« {location.pathname} »</span> n'existe pas ou a été déplacée.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Home className="w-4 h-4" aria-hidden="true" /> Retour à l'accueil
          </Link>
          <Link
            to="/Dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-5 py-2.5 text-sm font-medium hover:bg-accent transition-colors"
          >
            <LayoutDashboard className="w-4 h-4" aria-hidden="true" /> Mon tableau de bord
          </Link>
        </div>
      </div>
    </main>
  );
}