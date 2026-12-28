import React, { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FileText, ShoppingCart } from 'lucide-react';

/**
 * Checkbox d'acceptation des CGU/CGV à afficher lors de l'inscription.
 * Props:
 *   checked: boolean
 *   onCheckedChange: (value: boolean) => void
 */
export default function LegalCheckbox({ checked, onCheckedChange }) {
  const [cguOpen, setCguOpen] = useState(false);
  const [cgvOpen, setCgvOpen] = useState(false);

  return (
    <>
      <div className="flex items-start gap-3 p-3 bg-muted/40 rounded-lg border border-border">
        <Checkbox
          id="legal-accept"
          checked={checked}
          onCheckedChange={onCheckedChange}
          className="mt-0.5"
        />
        <label htmlFor="legal-accept" className="text-sm text-muted-foreground leading-relaxed cursor-pointer">
          J'ai lu et j'accepte les{' '}
          <button
            type="button"
            onClick={() => setCguOpen(true)}
            className="text-primary hover:underline font-medium inline-flex items-center gap-0.5"
          >
            <FileText className="w-3 h-3" /> CGU
          </button>
          {' '}et les{' '}
          <button
            type="button"
            onClick={() => setCgvOpen(true)}
            className="text-primary hover:underline font-medium inline-flex items-center gap-0.5"
          >
            <ShoppingCart className="w-3 h-3" /> CGV
          </button>
          {' '}d'InterimPro. *
        </label>
      </div>

      {/* Modal CGU */}
      <Dialog open={cguOpen} onOpenChange={setCguOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Conditions Générales d'Utilisation</DialogTitle>
          </DialogHeader>
          <div className="space-y-5 text-sm text-muted-foreground leading-relaxed">
            <div className="bg-muted/50 border border-border rounded-lg p-3 text-xs">
              Dernière mise à jour : avril {new Date().getFullYear()} — Applicables à partir du 1er avril {new Date().getFullYear()}
            </div>
            <section>
              <h3 className="font-semibold text-foreground mb-1">1. Objet</h3>
              <p>Les présentes CGU régissent l'utilisation de l'application InterimPro, outil de gestion de missions d'intérim destiné aux professionnels de santé.</p>
            </section>
            <section>
              <h3 className="font-semibold text-foreground mb-1">2. Accès au service</h3>
              <p>InterimPro est réservé aux professionnels de santé. L'inscription est personnelle et non transférable.</p>
            </section>
            <section>
              <h3 className="font-semibold text-foreground mb-1">3. Obligations de l'utilisateur</h3>
              <ul className="list-disc list-inside space-y-0.5">
                <li>Fournir des informations exactes lors de l'inscription</li>
                <li>Conserver la confidentialité de ses identifiants</li>
                <li>Ne pas utiliser l'application à des fins frauduleuses</li>
              </ul>
            </section>
            <section>
              <h3 className="font-semibold text-foreground mb-1">4. Responsabilité</h3>
              <p>InterimPro est un outil d'aide à la gestion. L'utilisateur est seul responsable de l'exactitude des données saisies. InterimPro ne constitue pas un conseil financier, comptable ou juridique.</p>
            </section>
            <section>
              <h3 className="font-semibold text-foreground mb-1">5. Données personnelles & inactivité</h3>
              <p>Vos données sont conservées pendant toute la durée d'activité de votre compte. En cas d'inactivité supérieure à 3 ans, vous serez notifié par email avant toute suppression.</p>
            </section>
            <section>
              <h3 className="font-semibold text-foreground mb-1">6. Loi applicable</h3>
              <p>Les présentes CGU sont soumises au droit français. Tribunaux de Soissons compétents en cas de litige.</p>
            </section>
            <p className="text-xs border-t border-border pt-3">Contact : <a href="mailto:contact@interim-pro.fr" className="text-primary hover:underline">contact@interim-pro.fr</a></p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal CGV */}
      <Dialog open={cgvOpen} onOpenChange={setCgvOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Conditions Générales de Vente (CGV)</DialogTitle>
          </DialogHeader>
          <div className="space-y-5 text-sm text-muted-foreground leading-relaxed">
            <div className="bg-muted/50 border border-border rounded-lg p-3 text-xs">
              Dernière mise à jour : avril {new Date().getFullYear()}
            </div>
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-xs text-amber-700 dark:text-amber-400">
              ⚠️ Les résultats fournis sont des estimations indicatives. InterimPro ne constitue pas un conseil financier ou juridique.
            </div>
            <section>
              <h3 className="font-semibold text-foreground mb-1">1. Description du service</h3>
              <p>Application web de simulation et gestion de missions d'intérim pour professionnels de santé. Les calculs affichés sont des estimations basées sur les données saisies.</p>
            </section>
            <section>
              <h3 className="font-semibold text-foreground mb-1">2. Prix et paiement</h3>
              <p>Abonnements mensuels ou annuels selon les tarifs affichés. Paiement sécurisé via Stripe. Prix en euros TTC.</p>
            </section>
            <section>
              <h3 className="font-semibold text-foreground mb-1">3. Résiliation</h3>
              <p>Résiliation possible à tout moment. Aucun remboursement partiel sauf disposition légale.</p>
            </section>
            <section>
              <h3 className="font-semibold text-foreground mb-1">4. Responsabilité limitée</h3>
              <p>InterimPro ne garantit pas l'exactitude des calculs. L'utilisateur est seul responsable des décisions prises sur la base des résultats affichés.</p>
            </section>
            <section>
              <h3 className="font-semibold text-foreground mb-1">5. Loi applicable</h3>
              <p>Droit français. Juridiction exclusive : tribunaux de Soissons.</p>
            </section>
            <p className="text-xs border-t border-border pt-3">
              InterimPro EI — SIREN 948 355 128 — 50 rue du 8 mai 1945, 02310 Villiers Saint Denis<br />
              Contact : <a href="mailto:contact@interim-pro.fr" className="text-primary hover:underline">contact@interim-pro.fr</a>
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}