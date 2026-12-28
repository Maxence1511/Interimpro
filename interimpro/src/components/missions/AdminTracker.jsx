import React, { useState } from 'react';
import { FileText, Banknote, CircleCheck } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatCurrency } from '@/lib/utils';

const ITEMS = [
  { key: 'contrat_signe', dateKey: 'date_contrat_signe', icon: FileText, label: 'Contrat signé', activeColor: 'text-blue-400' },
  { key: 'fiche_paie_recue', dateKey: 'date_fiche_paie_recue', icon: Banknote, label: 'Fiche de paie reçue', activeColor: 'text-amber-400' },
  { key: 'salaire_recu', dateKey: 'date_salaire_recu', icon: CircleCheck, label: 'Salaire reçu', activeColor: 'text-green-400' },
];

export default function AdminTracker({ mission, onToggle }) {
  const [salaireDialog, setSalaireDialog] = useState(false);
  const [salaireReel, setSalaireReel] = useState('');

  const handleSalaireConfirm = (withSalaire) => {
    const now = new Date().toISOString();
    const update = { salaire_recu: true, date_salaire_recu: now };
    if (withSalaire && salaireReel !== '') {
      update.salaire_reel = parseFloat(salaireReel);
    }
    onToggle(mission.id, update);
    setSalaireDialog(false);
    setSalaireReel('');
  };

  return (
    <>
      <TooltipProvider>
        <div className="flex items-center justify-center gap-1.5">
          {ITEMS.map(({ key, dateKey, icon: Icon, label, activeColor }) => {
            const isChecked = !!mission[key];
            const dateVal = mission[dateKey];
            const dateStr = dateVal ? format(new Date(dateVal), 'dd/MM/yy HH:mm', { locale: fr }) : null;
            return (
              <Tooltip key={key}>
                <TooltipTrigger asChild>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (key === 'salaire_recu' && !isChecked) {
                        setSalaireReel(mission.salaire_reel != null ? String(mission.salaire_reel) : '');
                        setSalaireDialog(true);
                        return;
                      }
                      const now = new Date().toISOString();
                      const update = { [key]: !isChecked };
                      if (!isChecked) update[dateKey] = now;
                      else update[dateKey] = null;
                      onToggle(mission.id, update);
                    }}
                    className={`p-1 rounded transition-colors ${isChecked ? activeColor : 'text-muted-foreground/40 hover:text-muted-foreground'}`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{label}{isChecked && dateStr ? ` — ${dateStr}` : ''}</p>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </TooltipProvider>

      <Dialog open={salaireDialog} onOpenChange={setSalaireDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Salaire reçu — renseigner le montant ?</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <p className="text-sm text-muted-foreground">
              Salaire estimé : <span className="font-semibold text-foreground">{formatCurrency(mission.salaire_estime)}</span>
            </p>
            <Input
              type="number"
              min={0}
              step={0.01}
              value={salaireReel}
              onChange={e => setSalaireReel(e.target.value)}
              placeholder="Montant réel reçu (€)"
              autoFocus
            />
            {salaireReel !== '' && mission.salaire_estime > 0 && (
              <p className={`text-xs ${parseFloat(salaireReel) >= mission.salaire_estime ? 'text-green-500' : 'text-orange-400'}`}>
                Écart : {formatCurrency(parseFloat(salaireReel || 0) - mission.salaire_estime)}
              </p>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => handleSalaireConfirm(false)}>Ignorer</Button>
            <Button onClick={() => handleSalaireConfirm(true)} disabled={salaireReel === ''}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}