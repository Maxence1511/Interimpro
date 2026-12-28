import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FileText, ShoppingCart, Shield } from 'lucide-react';
import { base44 } from '@/api/base44Client';

const STORAGE_KEY = 'interimpro_legal_accepted';

/**
 * Modal d'acceptation obligatoire des CGU/CGV à la première connexion.
 * Stocke l'acceptation sur le profil utilisateur ET en localStorage.
 */
export default function LegalAcceptModal() {
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cguOpen, setCguOpen] = useState(false);
  const [cgvOpen, setCgvOpen] = useState(false);

  useEffect(() => {
    // Vérifie si déjà accepté localement (évite un flash à chaque connexion)
    const local = localStorage.getItem(STORAGE_KEY);
    if (!local) {
      // Vérifie aussi côté serveur (UserProfile)
      checkServerAcceptance();
    }
  }, []);

  const checkServerAcceptance = async () => {
    const profiles = await base44.entities.UserProfile.list();
    const profile = profiles[0];
    if (!profile?.legal_accepted_at) {
      setOpen(true);
    } else {
      // Synchronise en local pour les prochaines fois
      localStorage.setItem(STORAGE_KEY, profile.legal_accepted_at);
    }
  };

  const handleAccept = async () => {
    if (!checked) return;
    setLoading(true);
    const now = new Date().toISOString();

    // Sauvegarde côté serveur
    const profiles = await base44.entities.UserProfile.list();
    const profile = profiles[0];
    if (profile) {
      await base44.entities.UserProfile.update(profile.id, { legal_accepted_at: now });
    } else {
      await base44.entities.UserProfile.create({ legal_accepted_at: now });
    }

    localStorage.setItem(STORAGE_KEY, now);
    setLoading(false);
    setOpen(false);
  };

  return (
    <>
      {/* Modal principal */}
      <Dialog open={open} onOpenChange={() => {}}>
        <DialogContent
          className="max-w-md"
          onPointerDownOutside={e => e.preventDefault()}
          onEscapeKeyDown={e => e.preventDefault()}
          hideClose
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Bienvenue sur InterimPro
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 text-sm text-muted-foreground">
            <p>
              Avant d'accéder à l'application, veuillez lire et accepter nos conditions d'utilisation.
            </p>

            <div className="space-y-2">
              <button
                onClick={() => setCguOpen(true)}
                className="flex items-center gap-2 text-primary hover:underline font-medium"
              >
                <FileText className="w-4 h-4" />
                Lire les Conditions Générales d'Utilisation (CGU)
              </button>
              <button
                onClick={() => setCgvOpen(true)}
                className="flex items-center gap-2 text-primary hover:underline font-medium"
              >
                <ShoppingCart className="w-4 h-4" />
                Lire les Conditions Générales de Vente (CGV)
              </button>
            </div>

            <div className="flex items-start gap-3 p-3 bg-muted/40 rounded-lg border border-border">
              <Checkbox
                id="legal-accept"
                checked={checked}
                onCheckedChange={setChecked}
                className="mt-0.5"
              />
              <label htmlFor="legal-accept" className="cursor-pointer leading-relaxed">
                J'ai lu et j'accepte les CGU et les CGV d'InterimPro. Je comprends que les estimations fournies sont indicatives et ne constituent pas un conseil financier ou juridique.
              </label>
            </div>

            <p className="text-xs text-muted-foreground">
              En acceptant, vous consentez également au traitement de vos données personnelles conformément à notre politique de confidentialité (RGPD).
            </p>
          </div>

          <Button
            onClick={handleAccept}
            disabled={!checked || loading}
            className="w-full mt-2"
          >
            {loading ? 'Enregistrement...' : 'Accepter et accéder à InterimPro'}
          </Button>
        </DialogContent>
      </Dialog>

      {/* Modal CGU inline */}
      <Dialog open={cguOpen} onOpenChange={setCguOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Conditions Générales d'Utilisation</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
            <div className="bg-muted/50 border border-border rounded-lg p-3 text-xs">
              Dernière mise à jour : avril {new Date().getFullYear()}
            </div>
            <section><h3 className="font-semibold text-foreground mb-1">1. Objet</h3><p>Les présentes CGU régissent l'utilisation d'InterimPro, outil de gestion de missions d'intérim destiné aux professionnels de santé.</p></section>
            <section><h3 className="font-semibold text-foreground mb-1">2. Accès au service</h3><p>InterimPro est réservé aux professionnels de santé. L'inscription est personnelle et non transférable.</p></section>
            <section><h3 className="font-semibold text-foreground mb-1">3. Obligations de l'utilisateur</h3><ul className="list-disc list-inside space-y-0.5"><li>Fournir des informations exactes</li><li>Conserver la confidentialité de ses identifiants</li><li>Ne pas utiliser l'application à des fins frauduleuses</li></ul></section>
            <section><h3 className="font-semibold text-foreground mb-1">4. Responsabilité</h3><p>InterimPro est un outil d'aide à la gestion. Les résultats sont des estimations indicatives. L'utilisateur est seul responsable de l'exactitude des données saisies et des décisions prises.</p></section>
            <section><h3 className="font-semibold text-foreground mb-1">5. Données personnelles & inactivité</h3><p>Données conservées pendant toute la durée d'activité du compte. Après 3 ans d'inactivité, 3 rappels par email seront envoyés avant suppression définitive.</p></section>
            <section><h3 className="font-semibold text-foreground mb-1">6. Propriété intellectuelle</h3><p>L'application et son contenu sont protégés par le droit d'auteur. Toute reproduction est interdite sans autorisation.</p></section>
            <section><h3 className="font-semibold text-foreground mb-1">7. Loi applicable</h3><p>Droit français. Juridiction : tribunaux de Soissons.</p></section>
            <p className="text-xs border-t border-border pt-3">InterimPro EI — SIREN 948 355 128 — contact@interim-pro.fr</p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal CGV inline */}
      <Dialog open={cgvOpen} onOpenChange={setCgvOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Conditions Générales de Vente (CGV)</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
            <div className="bg-muted/50 border border-border rounded-lg p-3 text-xs">
              Dernière mise à jour : avril {new Date().getFullYear()}
            </div>
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-xs text-amber-700 dark:text-amber-400">
              ⚠️ Les résultats sont des estimations indicatives. InterimPro ne constitue pas un conseil financier ou juridique.
            </div>
            <section><h3 className="font-semibold text-foreground mb-1">1. Description du service</h3><p>Application web de simulation et gestion de missions d'intérim. Les calculs affichés sont des estimations basées sur les données saisies par l'utilisateur.</p></section>
            <section><h3 className="font-semibold text-foreground mb-1">2. Prix et paiement</h3><p>Abonnements mensuels ou annuels selon les tarifs affichés. Paiement sécurisé via Stripe. Prix en euros TTC.</p></section>
            <section><h3 className="font-semibold text-foreground mb-1">3. Résiliation</h3><p>Résiliation possible à tout moment depuis l'espace abonné ou par email. Aucun remboursement partiel sauf disposition légale contraire.</p></section>
            <section><h3 className="font-semibold text-foreground mb-1">4. Responsabilité limitée</h3><p>InterimPro ne garantit pas l'exactitude des calculs. L'utilisateur est seul responsable des décisions prises sur la base des résultats.</p></section>
            <section><h3 className="font-semibold text-foreground mb-1">5. Clause erreurs de calcul</h3><p>Les estimations dépendent des données saisies. InterimPro n'est pas responsable d'erreurs liées à des données incorrectes, des changements législatifs non intégrés, ou des cas non couverts.</p></section>
            <section><h3 className="font-semibold text-foreground mb-1">6. Loi applicable</h3><p>Droit français. Juridiction exclusive : tribunaux de Soissons.</p></section>
            <p className="text-xs border-t border-border pt-3">InterimPro EI — SIREN 948 355 128 — 50 rue du 8 mai 1945, 02310 Villiers Saint Denis — contact@interim-pro.fr</p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}