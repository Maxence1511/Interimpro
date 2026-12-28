import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { base44 } from '@/api/base44Client';
import { Loader2, Clock, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function CorrectHeuresDialog({ open, onOpenChange, matchedMission, newHeures: initialHeures, missions, etabMap, onDone }) {
  const [newHeures, setNewHeures] = useState(initialHeures);
  const [loading, setLoading] = useState(false);

  // Missions du même établissement avec les mêmes heures (toutes, y compris passées/archivées)
  const toUpdate = matchedMission ? missions.filter(m =>
    m.etablissement_id === matchedMission.etablissement_id &&
    m.heures != null &&
    Math.abs(m.heures - matchedMission.heures) < 0.01 &&
    !m.fiche_paie_url
  ) : [];

  const etabNom = matchedMission ? etabMap[matchedMission.etablissement_id]?.nom || '' : '';

  const handleConfirm = async () => {
    setLoading(true);
    for (const m of toUpdate) {
      await base44.entities.Mission.update(m.id, { heures: parseFloat(newHeures) });
    }
    setLoading(false);
    onDone?.();
    onOpenChange(false);
  };

  const fmtDate = (d) => {
    try { return format(new Date(d), 'd MMM yyyy', { locale: fr }); } catch { return d; }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-orange-500" />
            Correction des heures
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <p className="text-sm text-muted-foreground">
            Les missions suivantes de <span className="font-medium text-foreground">{etabNom}</span> ont{' '}
            <span className="font-medium text-foreground">{matchedMission?.heures?.toFixed(2)}h</span> et seront corrigées.
          </p>

          {/* Nouvelle valeur d'heures */}
          <div>
            <label className="text-xs text-muted-foreground mb-1.5 block">Nouvelles heures</label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={0}
                step={0.25}
                value={newHeures}
                onChange={e => setNewHeures(e.target.value)}
                className="w-28"
              />
              <span className="text-sm text-muted-foreground">heures</span>
            </div>
          </div>

          {/* Liste des missions concernées */}
          <div>
            <p className="text-xs text-muted-foreground mb-1.5">{toUpdate.length} mission{toUpdate.length > 1 ? 's' : ''} concernée{toUpdate.length > 1 ? 's' : ''}</p>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {toUpdate.map(m => (
                <div key={m.id} className="flex items-center gap-2 bg-accent/40 rounded-lg px-3 py-2 text-sm">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="font-medium text-foreground truncate">{m.titre}</span>
                    {m.date_debut && <span className="ml-2 text-xs text-muted-foreground">{fmtDate(m.date_debut)}</span>}
                  </div>
                  <Badge variant="outline" className="text-xs flex-shrink-0">
                    {m.statut === 'a_venir' ? 'À venir' : m.statut === 'passee' ? 'Passée' : 'Archivée'}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button onClick={handleConfirm} disabled={loading || !newHeures || toUpdate.length === 0}>
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            Corriger {toUpdate.length} mission{toUpdate.length > 1 ? 's' : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}