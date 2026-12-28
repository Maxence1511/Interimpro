import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Calculator, Briefcase, Building2, CalendarPlus, BarChart3, FileText,
  CheckCircle2, ArrowRight, ChevronDown, ShieldCheck, Stethoscope,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import Footer from '@/components/layout/Footer';
import CookieBanner from '@/components/layout/CookieBanner';

const LOGO_URL = '/favicon-interimpro.png';

const FEATURES = [
  {
    icon: Calculator,
    title: 'Salaires estimés automatiquement',
    text: "Les majorations de nuit, de dimanche et de jours fériés sont appliquées à chaque mission. Vous voyez vos revenus du mois d'un coup d'œil.",
  },
  {
    icon: Briefcase,
    title: 'Missions et contrats suivis',
    text: "Enregistrez vos missions et suivez l'état de vos contrats et de vos fiches de paie, mission par mission.",
  },
  {
    icon: Building2,
    title: 'Vos établissements au même endroit',
    text: 'Gardez la liste de vos établissements partenaires et retrouvez-les en un clic quand vous ajoutez une mission.',
  },
  {
    icon: CalendarPlus,
    title: 'Calendrier et Google Calendar',
    text: 'Visualisez vos missions dans un calendrier et synchronisez-les avec Google Calendar.',
  },
  {
    icon: FileText,
    title: 'Import de fiches de paie par IA',
    text: "Importez vos fiches de paie et laissez l'IA en extraire les informations utiles.",
  },
  {
    icon: BarChart3,
    title: 'Analyses et objectif d’heures',
    text: "Suivez vos revenus mois par mois et votre objectif d'heures mensuel avec des graphiques clairs.",
  },
];

const AUDIENCE = [
  'Infirmier(e)s',
  'Aides-soignant(e)s',
  'IBODE',
  'IADE',
  'Puériculteur(trice)s',
  'Cadres de santé',
];

const STEPS = [
  { title: 'Créez votre compte', text: 'Vous bénéficiez de 14 jours d’essai gratuit pour tout tester.' },
  { title: 'Ajoutez vos missions', text: 'Saisissez-les à la main ou synchronisez votre agenda Google Calendar.' },
  { title: 'Suivez vos revenus', text: 'Le tableau de bord affiche vos heures, vos revenus estimés et votre objectif du mois.' },
];

export const FAQ = [
  {
    q: 'Les salaires affichés sont-ils exacts ?',
    a: "Ce sont des estimations indicatives calculées à partir des données que vous saisissez (taux, heures, majorations). Elles ne remplacent ni votre fiche de paie ni un conseil financier, comptable ou juridique.",
  },
  {
    q: "À qui s'adresse InterimPro ?",
    a: "Aux professionnels de santé qui travaillent en intérim : infirmier(e)s, aides-soignant(e)s, IBODE, IADE, puériculteur(trice)s, cadres de santé et autres spécialités paramédicales, à temps plein ou en complément d'un poste fixe.",
  },
  {
    q: 'Combien coûte InterimPro ?',
    a: "L'essai est gratuit pendant 14 jours. Ensuite, un seul abonnement avec toutes les fonctionnalités : 9,90 € par mois, ou 100,90 € par an (soit 15 % de moins).",
  },
  {
    q: 'Puis-je synchroniser mon agenda Google Calendar ?',
    a: "Oui. La synchronisation avec Google Calendar est incluse dans l'abonnement : vos missions peuvent être importées directement depuis votre agenda.",
  },
  {
    q: 'Puis-je résilier quand je veux ?',
    a: "Oui, l'abonnement est sans engagement. Vous pouvez le résilier à tout moment depuis votre espace abonné ou en nous écrivant ; la résiliation prend effet à la fin de la période en cours.",
  },
  {
    q: 'Mes données sont-elles protégées ?',
    a: "Vos données sont traitées conformément au RGPD, hébergées en Europe et jamais revendues. Vous pouvez demander leur suppression à tout moment à contact@interim-pro.fr.",
  },
];

export default function Home() {
  const { isAuthenticated } = useAuth();

  // Les utilisateurs connectés arrivent directement sur leur tableau de bord
  if (isAuthenticated) {
    return <Navigate to="/Dashboard" replace />;
  }

  const startTrial = () => base44.auth.redirectToLogin(`${window.location.origin}/Dashboard`);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <img src={LOGO_URL} alt="Logo InterimPro" width="32" height="32" className="w-8 h-8" />
            <span className="font-bold">InterimPro</span>
          </Link>
          <nav aria-label="Navigation principale" className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#fonctionnalites" className="hover:text-foreground transition-colors">Fonctionnalités</a>
            <Link to="/Pricing" className="hover:text-foreground transition-colors">Tarifs</Link>
            <a href="#faq" className="hover:text-foreground transition-colors">FAQ</a>
            <Link to="/About" className="hover:text-foreground transition-colors">À propos</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={startTrial} className="hidden sm:inline-flex">
              Se connecter
            </Button>
            <Button size="sm" onClick={startTrial}>Essai gratuit</Button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="max-w-4xl mx-auto px-4 pt-16 pb-14 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground mb-6">
            <Stethoscope className="w-3.5 h-3.5 text-primary" />
            Pour les professionnels de santé intérimaires
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
            Suivez vos missions d’intérim et estimez vos revenus, sans tableur
          </h1>
          <p className="mt-5 text-lg text-muted-foreground leading-relaxed">
            InterimPro centralise vos missions, vos établissements et vos fiches de paie, et calcule vos salaires
            estimés avec les majorations de nuit, de dimanche et de jours fériés.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" onClick={startTrial} className="gap-2">
              Essayer gratuitement 14 jours <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            14 jours d’essai gratuit · Sans engagement · Estimations indicatives ·{' '}
            <Link to="/Pricing" className="underline underline-offset-2 hover:text-foreground">voir les tarifs</Link>
          </p>
        </section>

        {/* Fonctionnalités */}
        <section id="fonctionnalites" className="max-w-6xl mx-auto px-4 py-14">
          <h2 className="text-3xl font-bold text-center">Tout votre suivi d’intérim au même endroit</h2>
          <p className="mt-3 text-center text-muted-foreground max-w-2xl mx-auto">
            Fini les tableurs, les notes éparpillées et les calculs manuels.
          </p>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-2xl border border-border bg-card p-6">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-lg">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Pour qui */}
        <section className="max-w-4xl mx-auto px-4 py-14 text-center">
          <h2 className="text-3xl font-bold">Pensé pour les soignants qui font de l’intérim</h2>
          <p className="mt-3 text-muted-foreground">
            À temps plein ou en complément d’un poste fixe, InterimPro s’adapte à votre rythme.
          </p>
          <ul className="mt-8 flex flex-wrap justify-center gap-3">
            {AUDIENCE.map((a) => (
              <li key={a} className="rounded-full border border-border bg-card px-4 py-2 text-sm">{a}</li>
            ))}
          </ul>
        </section>

        {/* Comment ça marche */}
        <section className="max-w-5xl mx-auto px-4 py-14">
          <h2 className="text-3xl font-bold text-center">Comment ça marche</h2>
          <ol className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-2xl border border-border bg-card p-6">
                <span className="inline-flex w-8 h-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold text-lg">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Tarifs */}
        <section className="max-w-3xl mx-auto px-4 py-14 text-center">
          <h2 className="text-3xl font-bold">Un seul tarif : 9,90 € par mois</h2>
          <p className="mt-3 text-muted-foreground">
            Toutes les fonctionnalités incluses, 15 % de réduction en facturation annuelle (100,90 € par an),
            et la possibilité de résilier à tout moment.
          </p>
          <ul className="mt-6 inline-flex flex-col gap-2 text-left text-sm">
            {['14 jours d’essai gratuit', 'Sans engagement, résiliation à tout moment', 'Paiement sécurisé par Stripe'].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" /> {t}
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Link to="/Pricing" className="text-sm underline underline-offset-2 text-muted-foreground hover:text-foreground">Voir le détail de l’abonnement</Link>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="max-w-3xl mx-auto px-4 py-14">
          <h2 className="text-3xl font-bold text-center">Questions fréquentes</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map(({ q, a }) => (
              <details key={q} className="group rounded-xl border border-border bg-card p-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  <h3 className="text-base font-medium">{q}</h3>
                  <ChevronDown className="w-4 h-4 flex-shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA final */}
        <section className="max-w-3xl mx-auto px-4 pt-6 pb-20 text-center">
          <div className="rounded-3xl border border-primary/30 bg-primary/5 p-10">
            <ShieldCheck className="w-8 h-8 text-primary mx-auto mb-4" />
            <h2 className="text-2xl md:text-3xl font-bold">Reprenez le contrôle de vos revenus d’intérim</h2>
            <p className="mt-3 text-muted-foreground">
              Créez votre compte et profitez de 14 jours d’essai gratuit.
            </p>
            <Button size="lg" onClick={startTrial} className="mt-6 gap-2">
              Commencer l’essai gratuit <ArrowRight className="w-4 h-4" />
            </Button>
            <p className="mt-4 text-xs text-muted-foreground">
              Les résultats affichés sont des estimations indicatives et ne constituent pas un conseil financier,
              comptable ou juridique.
            </p>
          </div>
        </section>
      </main>

      <Footer />
      <CookieBanner />
    </div>
  );
}