import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Phone, Mail, Clock, Euro, Briefcase } from 'lucide-react';
import { formatCurrency, getEtablissementTypeBadge } from '@/lib/utils';
import { useTheme } from '@/lib/themeContext';
import { useT } from '@/lib/i18n';

const STATUT_LABELS = { a_venir: 'À venir', passee: 'Passée', archive: 'Archivée' };
const STATUT_COLORS = {
  a_venir: 'bg-primary/10 text-primary border-primary/20',
  passee: 'bg-green-500/10 text-green-600 border-green-500/20',
  archive: 'bg-muted text-muted-foreground border-border',
};

export default function EtablissementDetailModal({ etablissement: e, missions = [], open, onClose, onEdit }) {
  const { langue } = useTheme();
  const t = useT(langue);

  if (!e) return null;

  const etabMissions = missions.filter(m => m.etablissement_id === e.id)
    .sort((a, b) => new Date(b.date_debut) - new Date(a.date_debut));

  const totalMissions = etabMissions.length;
  const totalHeures = etabMissions.reduce((s, m) => s + (m.heures || 0), 0);
  const totalRevenus = etabMissions.reduce((s, m) => s + (m.salaire_estime || 0), 0);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 flex-wrap">
            {e.nom}
            <Badge className={`text-xs border ${getEtablissementTypeBadge(e.type)}`}>
              {e.type === 'Autre' && e.type_personnalise ? e.type_personnalise : e.type}
            </Badge>
            {e.archived && <Badge variant="secondary" className="text-xs">Archivé</Badge>}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-1">
          {/* Infos générales */}
          <div className="grid grid-cols-2 gap-3">
            {e.groupe && (
              <div className="bg-accent/40 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-0.5">Groupe / Réseau</p>
                <p className="text-sm font-medium text-foreground">{e.groupe}</p>
              </div>
            )}
            <div className="bg-accent/40 rounded-lg p-3">
              <p className="text-xs text-muted-foreground mb-0.5">Taux horaire</p>
              <p className="text-sm font-bold text-primary">{e.taux_horaire?.toFixed(2)} €/h</p>
            </div>
            {e.telephone && (
              <div className="bg-accent/40 rounded-lg p-3 flex items-center gap-2">
                <Phone className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">Téléphone</p>
                  <p className="text-sm font-medium text-foreground">{e.telephone}</p>
                </div>
              </div>
            )}
            {e.email && (
              <div className="bg-accent/40 rounded-lg p-3 flex items-center gap-2">
                <Mail className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">Email</p>
                  <p className="text-sm font-medium text-foreground truncate">{e.email}</p>
                </div>
              </div>
            )}
          </div>

          {/* Créneaux */}
          {e.creneaux?.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">{t('etab_creneaux')}</p>
              <div className="space-y-1.5">
                {e.creneaux.map((c, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm bg-accent/30 rounded-lg px-3 py-2">
                    <Clock className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                    <span className="font-medium text-foreground">{c.label}</span>
                    <span className="text-muted-foreground">{c.heure_debut}–{c.heure_fin}</span>
                    {c.pause_minutes > 0 && <span className="text-xs text-muted-foreground">(pause {c.pause_minutes}min)</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          {e.notes && (
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">{t('notes')}</p>
              <p className="text-sm text-foreground bg-accent/40 rounded-lg p-3">{e.notes}</p>
            </div>
          )}

          {/* Statistiques */}
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Statistiques</p>
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-accent/40 rounded-lg p-3 text-center">
                <Briefcase className="w-4 h-4 text-muted-foreground mx-auto mb-1" />
                <p className="text-lg font-bold text-foreground">{totalMissions}</p>
                <p className="text-xs text-muted-foreground">missions</p>
              </div>
              <div className="bg-accent/40 rounded-lg p-3 text-center">
                <Clock className="w-4 h-4 text-muted-foreground mx-auto mb-1" />
                <p className="text-lg font-bold text-foreground">{totalHeures.toFixed(1)}h</p>
                <p className="text-xs text-muted-foreground">heures</p>
              </div>
              <div className="bg-primary/10 rounded-lg p-3 text-center border border-primary/20">
                <Euro className="w-4 h-4 text-primary mx-auto mb-1" />
                <p className="text-lg font-bold text-primary">{formatCurrency(totalRevenus)}</p>
                <p className="text-xs text-muted-foreground">revenus</p>
              </div>
            </div>
          </div>

          {/* Liste des missions */}
          {etabMissions.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Missions effectuées</p>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {etabMissions.map(m => (
                  <div key={m.id} className="flex items-center gap-3 bg-accent/30 rounded-lg px-3 py-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{m.titre}</p>
                      {m.date_debut && (
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(m.date_debut), 'd MMM yyyy', { locale: fr })}
                          {m.heures ? ` · ${m.heures.toFixed(1)}h` : ''}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {m.salaire_estime > 0 && (
                        <span className="text-sm font-semibold text-primary">{formatCurrency(m.salaire_estime)}</span>
                      )}
                      <Badge className={`text-[10px] border px-1.5 py-0.5 ${STATUT_COLORS[m.statut] || ''}`}>
                        {STATUT_LABELS[m.statut] || m.statut}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>{t('cancel')}</Button>
          <Button onClick={() => { onClose(); onEdit(); }}>{t('edit')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}