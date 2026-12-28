import React from 'react';
import { Link } from 'react-router-dom';
import { Stethoscope, Users, Code2, Mail } from 'lucide-react';

export default function About() {
  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-2xl mx-auto space-y-10">

        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 rounded-xl p-2.5">
              <Stethoscope className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-3xl font-bold text-foreground">À propos d'InterimPro</h1>
          </div>
          <p className="text-muted-foreground text-base leading-relaxed">
            L'application pensée pour les professionnels de santé intérimaires.
          </p>
        </div>

        {/* What is it */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-semibold text-foreground">Qu'est-ce qu'InterimPro ?</h2>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            InterimPro est une application web de gestion et de suivi de missions d'intérim destinée aux professionnels
            de santé. Elle centralise en un seul endroit vos missions, vos établissements partenaires, vos fiches de
            paie et l'ensemble de vos données administratives. Fini les tableurs, les notes éparpillées et les calculs
            manuels : InterimPro calcule automatiquement vos salaires estimés avec les majorations applicables (nuit,
            dimanche, jour férié), suit l'état de vos contrats et fiches de paie, et vous donne une vue d'ensemble
            claire de vos revenus mois par mois. L'intégration native avec Google Calendar vous permet d'importer vos
            missions directement depuis votre agenda, pour un gain de temps considérable.
          </p>
        </section>

        {/* Who is it for */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-semibold text-foreground">Pour qui ?</h2>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            InterimPro s'adresse à tous les professionnels de santé qui exercent en intérim : infirmier(e)s,
            aides-soignant(e)s, IBODE, IADE, puériculteur(trice)s, cadres de santé et autres spécialités paramédicales.
            Que vous fassiez de l'intérim à temps plein ou en complément d'un poste fixe, l'application s'adapte à
            votre rythme et vous aide à garder le contrôle de votre activité et de vos revenus en toute simplicité.
          </p>
        </section>

        {/* Who builds it */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Code2 className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-semibold text-foreground">Qui construit InterimPro ?</h2>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            InterimPro est conçu et développé par <strong className="text-foreground">Maxence</strong>,
            entrepreneur passionné par la santé et le numérique. L'application est née d'un besoin concret identifié
            auprès des soignants intérimaires : disposer d'un outil simple, efficace et adapté à leur réalité du
            terrain. Elle est en constante évolution grâce aux retours de la communauté d'utilisateurs.
          </p>
        </section>

        {/* CTA */}
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/Contact"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 px-5 py-2.5 rounded-xl text-sm font-medium transition-colors"
          >
            <Mail className="w-4 h-4" /> Nous contacter
          </Link>
          <Link
            to="/Pricing"
            className="inline-flex items-center gap-2 border border-border bg-card hover:bg-accent text-foreground px-5 py-2.5 rounded-xl text-sm font-medium transition-colors"
          >
            Voir les tarifs
          </Link>
        </div>

      </div>
    </div>
  );
}