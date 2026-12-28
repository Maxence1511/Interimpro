import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Switch } from '@/components/ui/switch';
import { gcalManualSync } from '@/functions/gcalManualSync';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { RefreshCw, Clock, CheckCircle2, History, Trash2, Pencil, Plus, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function SyncPanel({ calendarName, calendarId: calendarIdProp }) {
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const [pendingDeletes, setPendingDeletes] = useState([]); // missions à supprimer proposées
  const [deletingIds, setDeletingIds] = useState(new Set());
  const { toast } = useToast();

  const { data: syncs = [] } = useQuery({
    queryKey: ['gcal_sync'],
    queryFn: () => base44.entities.GoogleCalendarSync.list('-last_sync_at', 1),
  });

  const syncConfig = syncs[0] || null;
  const calendarId = calendarIdProp || syncConfig?.calendar_id || 'primary';

  const updateMutation = useMutation({
    mutationFn: async (data) => {
      if (syncConfig) return base44.entities.GoogleCalendarSync.update(syncConfig.id, data);
      return base44.entities.GoogleCalendarSync.create({ ...data, calendar_name: calendarName, calendar_id: calendarId });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['gcal_sync'] }),
  });

  const handleAutoSync = (enabled) => {
    updateMutation.mutate({ auto_sync_enabled: enabled });
  };

  const handleManualSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await gcalManualSync({ calendarId });
      const { imported, updated, deletedList = [], updatedList = [] } = res.data;
      setSyncResult({ imported, updated, deleted: deletedList.length, deletedList, updatedList });
      // Proposer suppression si des missions ont disparu du calendrier
      if (deletedList.length > 0) setPendingDeletes(deletedList);
      updateMutation.mutate({
        last_sync_at: new Date().toISOString(),
        events_processed: (syncConfig?.events_processed || 0) + imported,
        sync_history: [
          ...(syncConfig?.sync_history || []).slice(-9),
          { date: new Date().toISOString(), imported, updated, deleted: deletedList.length, errors: 0 }
        ]
      });
      queryClient.invalidateQueries({ queryKey: ['missions'] });
      const parts = [];
      if (imported > 0) parts.push(`${imported} ajoutée(s)`);
      if (updated > 0) parts.push(`${updated} modifiée(s)`);
      if (deletedList.length > 0) parts.push(`${deletedList.length} absente(s) de l'agenda`);
      toast({
        title: 'Synchronisation terminée',
        description: parts.length > 0 ? parts.join(', ') : 'Aucun changement détecté.',
      });
    } catch (e) {
      toast({ title: 'Erreur de synchronisation', description: e.message, variant: 'destructive' });
    }
    setSyncing(false);
  };

  const handleDeleteMission = async (id) => {
    setDeletingIds(prev => new Set([...prev, id]));
    await base44.entities.Mission.delete(id);
    setPendingDeletes(prev => prev.filter(m => m.id !== id));
    setDeletingIds(prev => { const s = new Set(prev); s.delete(id); return s; });
    queryClient.invalidateQueries({ queryKey: ['missions'] });
  };

  const handleDismissDelete = (id) => {
    setPendingDeletes(prev => prev.filter(m => m.id !== id));
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6 space-y-5">
      <div className="flex items-center gap-2">
        <RefreshCw className="w-5 h-5 text-primary" />
        <h2 className="text-lg font-semibold text-foreground">Synchronisation</h2>
      </div>

      <div className="flex items-center justify-between p-4 bg-accent/30 rounded-lg">
        <div>
          <p className="font-medium text-foreground text-sm">Synchronisation automatique</p>
          <p className="text-xs text-muted-foreground">Vérification toutes les 30 minutes · Sas de confirmation</p>
        </div>
        <Switch
          checked={!!syncConfig?.auto_sync_enabled}
          onCheckedChange={handleAutoSync}
          disabled={updateMutation.isPending}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-accent/20 rounded-lg p-3 text-center">
          <Clock className="w-4 h-4 text-muted-foreground mx-auto mb-1" />
          <p className="text-xs text-muted-foreground">Dernière sync</p>
          <p className="text-sm font-medium text-foreground mt-0.5">
            {syncConfig?.last_sync_at
              ? format(new Date(syncConfig.last_sync_at), 'dd/MM HH:mm', { locale: fr })
              : '—'}
          </p>
        </div>
        <div className="bg-accent/20 rounded-lg p-3 text-center">
          <CheckCircle2 className="w-4 h-4 text-muted-foreground mx-auto mb-1" />
          <p className="text-xs text-muted-foreground">Événements traités</p>
          <p className="text-sm font-medium text-foreground mt-0.5">{syncConfig?.events_processed || 0}</p>
        </div>
      </div>

      <Button variant="outline" onClick={handleManualSync} disabled={syncing} className="w-full">
        <RefreshCw className={`w-4 h-4 mr-2 ${syncing ? 'animate-spin' : ''}`} />
        {syncing ? 'Synchronisation...' : 'Synchroniser maintenant'}
      </Button>

      {/* Missions absentes de l'agenda — proposition de suppression */}
      {pendingDeletes.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-orange-400">
            <AlertTriangle className="w-4 h-4" />
            <p className="text-sm font-medium">{pendingDeletes.length} mission{pendingDeletes.length > 1 ? 's' : ''} absente{pendingDeletes.length > 1 ? 's' : ''} de votre agenda</p>
          </div>
          <p className="text-xs text-muted-foreground">Ces missions existent dans InterimPro mais n'ont pas été trouvées dans Google Agenda. Souhaitez-vous les supprimer ?</p>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {pendingDeletes.map(m => (
              <div key={m.id} className="flex items-center gap-2 text-xs bg-orange-500/5 border border-orange-500/20 rounded-lg px-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="text-foreground font-medium truncate">{m.titre}</p>
                  {m.date_debut && <p className="text-muted-foreground">{format(new Date(m.date_debut), 'd MMM yyyy', { locale: fr })}</p>}
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <Button size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground text-xs" onClick={() => handleDismissDelete(m.id)}>
                    Ignorer
                  </Button>
                  <Button size="sm" variant="destructive" className="h-7 px-2 text-xs" onClick={() => handleDeleteMission(m.id)} disabled={deletingIds.has(m.id)}>
                    {deletingIds.has(m.id) ? '...' : 'Supprimer'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Résultat détaillé de la dernière sync manuelle */}
      {syncResult && (
        <div className="space-y-3">
          {/* Compteurs */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-2 text-center">
              <Plus className="w-3.5 h-3.5 text-green-400 mx-auto mb-0.5" />
              <p className="text-lg font-bold text-green-400">{syncResult.imported}</p>
              <p className="text-[10px] text-muted-foreground">Ajoutée{syncResult.imported > 1 ? 's' : ''}</p>
            </div>
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-2 text-center">
              <Pencil className="w-3.5 h-3.5 text-blue-400 mx-auto mb-0.5" />
              <p className="text-lg font-bold text-blue-400">{syncResult.updated}</p>
              <p className="text-[10px] text-muted-foreground">Modifiée{syncResult.updated > 1 ? 's' : ''}</p>
            </div>
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-2 text-center">
              <Trash2 className="w-3.5 h-3.5 text-red-400 mx-auto mb-0.5" />
              <p className="text-lg font-bold text-red-400">{syncResult.deleted}</p>
              <p className="text-[10px] text-muted-foreground">Supprimée{syncResult.deleted > 1 ? 's' : ''}</p>
            </div>
          </div>

          {/* Détail modifications */}
          {syncResult.updatedList?.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5">Missions modifiées</p>
              <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                {syncResult.updatedList.map((m, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs bg-blue-500/5 border border-blue-500/10 rounded-lg px-3 py-1.5">
                    <Pencil className="w-3 h-3 text-blue-400 flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-foreground font-medium truncate">{m.titre}</p>
                      {m.date_debut && <p className="text-muted-foreground">{format(new Date(m.date_debut), 'd MMM yyyy', { locale: fr })}</p>}
                      {m.changes?.length > 0 && <p className="text-blue-400">{m.changes.join(' · ')}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Détail suppressions */}
          {syncResult.deletedList?.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5">Missions supprimées</p>
              <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                {syncResult.deletedList.map((m, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs bg-red-500/5 border border-red-500/10 rounded-lg px-3 py-1.5">
                    <Trash2 className="w-3 h-3 text-red-400 flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-foreground font-medium truncate">{m.titre}</p>
                      {m.date_debut && <p className="text-muted-foreground">{format(new Date(m.date_debut), 'd MMM yyyy', { locale: fr })}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {syncResult.imported === 0 && syncResult.updated === 0 && syncResult.deleted === 0 && (
            <p className="text-xs text-center text-muted-foreground py-1">✓ Tout est à jour, aucun changement détecté.</p>
          )}
        </div>
      )}

      {syncConfig?.sync_history?.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-2">
            <History className="w-4 h-4 text-muted-foreground" />
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Historique</p>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {[...syncConfig.sync_history].reverse().map((h, i) => (
              <div key={i} className="flex items-center justify-between text-xs bg-accent/20 rounded-lg px-3 py-2">
                <span className="text-muted-foreground">{format(new Date(h.date), 'dd/MM/yy HH:mm', { locale: fr })}</span>
                <div className="flex gap-2">
                  {h.imported > 0 && <Badge className="text-[10px] bg-green-500/10 text-green-400 border-green-500/20 border">+{h.imported}</Badge>}
                  {h.errors > 0 && <Badge className="text-[10px] bg-red-500/10 text-red-400 border-red-500/20 border">{h.errors} err.</Badge>}
                  {h.imported === 0 && h.errors === 0 && <span className="text-muted-foreground">Aucun nouveau</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}