import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Pencil, Phone, Briefcase, Search, Archive, Trash2 } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { getEtablissementTypeBadge } from '@/lib/utils';
import EtablissementModal from '@/components/etablissements/EtablissementModal';
import EtablissementDetailModal from '@/components/etablissements/EtablissementDetailModal';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useTheme } from '@/lib/themeContext';
import { useAuth } from '@/lib/AuthContext';
import { useT } from '@/lib/i18n';

const TYPES_FILTER_FR = ['Tous', 'EHPAD', 'Clinique', 'Hôpital', 'Laboratoire', 'Rééducation', 'Psychiatrie', 'Maison de Santé', 'Autre'];

export default function Etablissements() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { langue } = useTheme();
  const t = useT(langue);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('Tous');
  const [tab, setTab] = useState('actifs');
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [detailEtab, setDetailEtab] = useState(null);

  const { data: etablissements = [] } = useQuery({
    queryKey: ['etablissements', user?.email],
    queryFn: () => base44.entities.Etablissement.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });

  const { data: missions = [] } = useQuery({
    queryKey: ['missions', user?.email],
    queryFn: () => base44.entities.Mission.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Etablissement.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['etablissements'] }); setModalOpen(false); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Etablissement.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['etablissements'] });
      setModalOpen(false);
      setEditing(null);
      setArchiveTarget(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Etablissement.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['etablissements'] }); setDeleteTarget(null); },
  });

  const updateMissionsSalaire = async (etablissementId, newTaux) => {
    const linked = missions.filter(m => m.etablissement_id === etablissementId && m.statut !== 'archive');
    await Promise.all(linked.map(m => {
      const heures = m.heures || 0;
      const tauxMaj = m.taux_majoration || 0;
      const salaire_estime = Math.round(newTaux * heures * (1 + tauxMaj / 100) * 100) / 100;
      return base44.entities.Mission.update(m.id, { salaire_estime });
    }));
    queryClient.invalidateQueries({ queryKey: ['missions'] });
  };

  const handleSave = async (data) => {
    const nomNorm = data.nom?.trim().toLowerCase();
    const isDuplicate = etablissements.some(e =>
      e.nom?.trim().toLowerCase() === nomNorm && (!editing || e.id !== editing.id)
    );
    if (isDuplicate) { alert(`Un établissement nommé "${data.nom}" existe déjà.`); return; }
    if (editing) {
      const tauxChanged = editing.taux_horaire !== parseFloat(data.taux_horaire);
      updateMutation.mutate({ id: editing.id, data });
      if (tauxChanged) await updateMissionsSalaire(editing.id, parseFloat(data.taux_horaire));
    } else {
      createMutation.mutate(data);
    }
  };

  const confirmArchive = () => {
    if (!archiveTarget) return;
    updateMutation.mutate({
      id: archiveTarget.id,
      data: { archived: !archiveTarget.archived, date_archive: new Date().toISOString() }
    });
  };

  const missionCounts = {};
  missions.forEach(m => { missionCounts[m.etablissement_id] = (missionCounts[m.etablissement_id] || 0) + 1; });

  const filtered = etablissements.filter(e => {
    if (tab === 'actifs' && e.archived) return false;
    if (tab === 'archives' && !e.archived) return false;
    if (typeFilter !== 'Tous' && e.type !== typeFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return e.nom?.toLowerCase().includes(q) || e.groupe?.toLowerCase().includes(q);
    }
    return true;
  });

  const counts = {
    actifs: etablissements.filter(e => !e.archived).length,
    archives: etablissements.filter(e => e.archived).length,
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">{t('etab_title')}</h1>
        <Button onClick={() => { setEditing(null); setModalOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" /> {t('etab_new')}
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder={t('etab_search')} value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="actifs">{t('etab_active')} ({counts.actifs})</TabsTrigger>
            <TabsTrigger value="archives">{t('etab_archived')} ({counts.archives})</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap gap-1.5">
          {TYPES_FILTER_FR.map(tp => (
            <button
              key={tp}
              onClick={() => setTypeFilter(tp)}
              className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
                typeFilter === tp ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:border-foreground/30'
              }`}
            >
              {tp === 'Tous' ? t('etab_all') : tp}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(e => (
          <div key={e.id} onClick={() => setDetailEtab(e)} className={`bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-colors group cursor-pointer ${e.archived ? 'opacity-60' : ''}`}>
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-semibold text-foreground text-lg leading-tight">{e.nom}</h3>
                {e.groupe && <p className="text-xs text-muted-foreground mt-0.5">{e.groupe}</p>}
                <Badge className={`mt-2 text-xs border ${getEtablissementTypeBadge(e.type)}`}>
                  {e.type === 'Autre' && e.type_personnalise ? e.type_personnalise : e.type}
                </Badge>
              </div>
              <TooltipProvider>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Tooltip><TooltipTrigger asChild>
                    <button onClick={(ev) => { ev.stopPropagation(); setEditing(e); setModalOpen(true); }} className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground"><Pencil className="w-4 h-4" /></button>
                  </TooltipTrigger><TooltipContent>Modifier</TooltipContent></Tooltip>
                  <Tooltip><TooltipTrigger asChild>
                    <button onClick={(ev) => { ev.stopPropagation(); setArchiveTarget(e); }} className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground"><Archive className="w-4 h-4" /></button>
                  </TooltipTrigger><TooltipContent>{e.archived ? 'Désarchiver' : 'Archiver'}</TooltipContent></Tooltip>
                  <Tooltip><TooltipTrigger asChild>
                    <button onClick={(ev) => { ev.stopPropagation(); setDeleteTarget(e); }} className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive"><Trash2 className="w-4 h-4" /></button>
                  </TooltipTrigger><TooltipContent>Supprimer</TooltipContent></Tooltip>
                </div>
              </TooltipProvider>
            </div>
            <p className="text-2xl font-bold text-primary">{e.taux_horaire?.toFixed(2)} €/h</p>
            <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
              {e.telephone && <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{e.telephone}</span>}
              <span className="flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" />{missionCounts[e.id] || 0} {t('etab_missions_count')}</span>
            </div>
            {e.creneaux?.length > 0 && (
              <div className="mt-3 pt-3 border-t border-border/50 space-y-1">
                {e.creneaux.slice(0, 2).map((c, i) => (
                  <p key={i} className="text-xs text-muted-foreground">
                    {c.label} · {c.heure_debut}–{c.heure_fin}{c.pause_minutes ? ` (${t('etab_creneau_break')} ${c.pause_minutes}${t('etab_creneau_min')})` : ''}
                  </p>
                ))}
              </div>
            )}
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full bg-card rounded-xl border border-border p-8 text-center">
            <p className="text-muted-foreground">{t('etab_no_result')}</p>
          </div>
        )}
      </div>

      <EtablissementModal open={modalOpen} onOpenChange={setModalOpen} etablissement={editing} onSave={handleSave} />

      <EtablissementDetailModal
        open={!!detailEtab}
        etablissement={detailEtab}
        missions={missions}
        onClose={() => setDetailEtab(null)}
        onEdit={() => { setEditing(detailEtab); setDetailEtab(null); setModalOpen(true); }}
      />

      <AlertDialog open={!!archiveTarget} onOpenChange={() => setArchiveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{archiveTarget?.archived ? 'Désarchiver cet établissement ?' : t('etab_archive_confirm')}</AlertDialogTitle>
            <AlertDialogDescription>{t('etab_archive_message')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmArchive}>{t('archive_confirm_btn')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer « {deleteTarget?.nom} » ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Les missions liées à cet établissement ne seront pas supprimées mais perdront leur lien.
              {(missionCounts[deleteTarget?.id] || 0) > 0 && (
                <span className="block mt-2 text-orange-400 font-medium">
                  ⚠️ {missionCounts[deleteTarget?.id]} mission(s) sont liées à cet établissement.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteMutation.mutate(deleteTarget.id)}>
              Supprimer définitivement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}