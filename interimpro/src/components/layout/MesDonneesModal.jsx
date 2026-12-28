import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { Download, Trash2, FileText, Eye, AlertTriangle } from 'lucide-react';

export default function MesDonneesModal({ open, onOpenChange }) {
  const { toast } = useToast();
  const [step, setStep] = useState('main'); // main | confirm_delete
  const [loadingExport, setLoadingExport] = useState(false);
  const [loadingDelete, setLoadingDelete] = useState(false);

  const handleExportData = async () => {
    setLoadingExport(true);
    const user = await base44.auth.me();
    const missions = await base44.entities.Mission.list();
    const etablissements = await base44.entities.Etablissement.list();
    const profile = await base44.entities.UserProfile.list();

    const exportData = {
      export_date: new Date().toISOString(),
      utilisateur: {
        email: user.email,
        nom: user.full_name,
        role: user.role,
        date_inscription: user.created_date,
      },
      profil: profile[0] || {},
      missions: missions,
      etablissements: etablissements,
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mes-donnees-interimpro-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setLoadingExport(false);
    toast({ title: 'Export réussi', description: 'Vos données ont été téléchargées.' });
  };

  const handleRequestDeletion = async () => {
    setLoadingDelete(true);
    const user = await base44.auth.me();
    await base44.integrations.Core.SendEmail({
      to: 'contact@interim-pro.fr',
      subject: '[InterimPro] Demande de suppression de compte',
      body: `Une demande de suppression de compte a été effectuée.\n\nEmail : ${user.email}\nNom : ${user.full_name}\nDate : ${new Date().toLocaleString('fr-FR')}\n\nMerci de traiter cette demande dans un délai de 30 jours conformément au RGPD.`,
    });
    setLoadingDelete(false);
    toast({
      title: 'Demande envoyée',
      description: 'Votre demande de suppression a été transmise. Nous vous contacterons sous 30 jours.',
    });
    setStep('main');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setStep('main'); onOpenChange(v); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Mes données personnelles</DialogTitle>
        </DialogHeader>

        {step === 'main' && (
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Conformément au RGPD, vous disposez de droits sur vos données personnelles. Exercez-les ci-dessous.
            </p>

            {/* Droit d'accès / export */}
            <div className="border border-border rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 font-medium text-sm">
                <Download className="w-4 h-4 text-primary" />
                Télécharger mes données
              </div>
              <p className="text-xs text-muted-foreground">Exportez toutes vos données (profil, missions, établissements) au format JSON.</p>
              <Button size="sm" variant="outline" onClick={handleExportData} disabled={loadingExport} className="w-full">
                {loadingExport ? 'Export en cours...' : 'Télécharger mes données'}
              </Button>
            </div>

            {/* Droit de rectification */}
            <div className="border border-border rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 font-medium text-sm">
                <Eye className="w-4 h-4 text-blue-500" />
                Rectifier mes données
              </div>
              <p className="text-xs text-muted-foreground">Modifiez vos informations personnelles directement dans les paramètres de l'application.</p>
              <Button size="sm" variant="outline" className="w-full" onClick={() => { onOpenChange(false); window.location.href = '/Parametres'; }}>
                Aller dans les paramètres
              </Button>
            </div>

            {/* Droit à l'oubli */}
            <div className="border border-destructive/30 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 font-medium text-sm text-destructive">
                <Trash2 className="w-4 h-4" />
                Supprimer mon compte
              </div>
              <p className="text-xs text-muted-foreground">Demandez la suppression définitive de votre compte et de toutes vos données. Irréversible.</p>
              <Button size="sm" variant="destructive" className="w-full" onClick={() => setStep('confirm_delete')}>
                Demander la suppression
              </Button>
            </div>

            <p className="text-xs text-muted-foreground text-center">
              Pour toute autre demande : <a href="mailto:contact@interim-pro.fr" className="text-primary hover:underline">contact@interim-pro.fr</a>
            </p>
          </div>
        )}

        {step === 'confirm_delete' && (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/30 rounded-xl">
              <AlertTriangle className="w-5 h-5 text-destructive shrink-0" />
              <p className="text-sm text-destructive font-medium">Cette action est irréversible. Toutes vos données seront supprimées définitivement.</p>
            </div>
            <p className="text-sm text-muted-foreground">Votre demande sera traitée dans un délai de 30 jours conformément au RGPD. Vous recevrez une confirmation par email.</p>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setStep('main')}>Annuler</Button>
              <Button variant="destructive" className="flex-1" onClick={handleRequestDeletion} disabled={loadingDelete}>
                {loadingDelete ? 'Envoi...' : 'Confirmer la suppression'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}