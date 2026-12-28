import React, { useState, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { deleteMissionWithGcalBlacklist } from '@/lib/missionDelete';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Pencil, Archive, Trash2, Search, FileUp, RefreshCw, Check, X, Clock3 } from 'lucide-react';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { format } from 'date-fns';
import { fr, enUS, es, de, it, pt } from 'date-fns/locale';
import { formatCurrency } from '@/lib/utils';
import MissionModal from '@/components/missions/MissionModal';
import AdminTracker from '@/components/missions/AdminTracker';
import MissionDetailModal from '@/components/missions/MissionDetailModal';
import ImportFichesPaieModal from '@/components/missions/ImportFichesPaieModal';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { useTheme } from '@/lib/themeContext';
import { useAuth } from '@/lib/AuthContext';
import { useT } from '@/lib/i18n';

const DATE_LOCALES = { fr, en: enUS, es, de, it, pt };

export default function Missions() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { langue } = useTheme();
  const t = useT(langue);
  const dateLocale = DATE_LOCALES[langue] || fr;

  const urlParams = new URLSearchParams(window.location.search);
  const [tab, setTab] = useState(urlParams.get('tab') || 'a_venir');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMission, setEditingMission] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [detailMission, setDetailMission] = useState(null);
  const [desarchiveTarget, setDesarchiveTarget] = useState(null); // { id, updateData }
  const [importFichesOpen, setImportFichesOpen] = useState(false);

  const { data: missions = [] } = useQuery({
    queryKey: ['missions', user?.email],
    queryFn: () => base44.entities.Mission.filter({ created_by: user?.email }, '-date_debut'),
    enabled: !!user?.email,
  });

  const handleRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['missions'] });
  }, [queryClient]);

  const { pulling, pullDistance, refreshing } = usePullToRefresh(handleRefresh);

  // Auto-switch tab when "en_attente" empties (tab disappears, avoid orphan empty state)
  useEffect(() => {
    if (tab === 'en_attente' && missions.filter(m => m.statut === 'en_attente').length === 0) {
      setTab('a_venir');
    }
  }, [tab, missions]);

  const { data: etablissements = [] } = useQuery({
    queryKey: ['etablissements', user?.email],
    queryFn: () => base44.entities.Etablissement.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });

  const etabMap = {};
  etablissements.forEach(e => { etabMap[e.id] = e; });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Mission.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['missions'] }); setModalOpen(false); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Mission.update(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: ['missions', user?.email] });
      const prev = queryClient.getQueryData(['missions', user?.email]);
      queryClient.setQueryData(['missions', user?.email], old =>
        (old || []).map(m => m.id === id ? { ...m, ...data } : m)
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['missions', user?.email], ctx.prev);
    },
    onSuccess: () => {
      setModalOpen(false);
      setEditingMission(null);
      setArchiveTarget(null);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['missions', user?.email] }),
  });

  const deleteMission = async (id) => {
    const mission = missions.find(m => m.id === id);
    await deleteMissionWithGcalBlacklist(mission);
    queryClient.invalidateQueries({ queryKey: ['missions'] });
    setDeleteId(null);
  };

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteMission(id),
  });

  const handleSave = (data) => {
    if (editingMission) updateMutation.mutate({ id: editingMission.id, data });
    else createMutation.mutate(data);
  };

  const handleToggle = (id, updateData) => {
    const current = missions.find(m => m.id === id);
    if (!current) { updateMutation.mutate({ id, data: updateData }); return; }

    const merged = { ...current, ...updateData };
    const adminFields = ['contrat_signe', 'fiche_paie_recue', 'salaire_recu'];

    // Si la mission est archivée et qu'on décoche un des 3 suivis → demander désarchivage
    if (current.statut === 'archive') {
      const isUnchecking = adminFields.some(f => current[f] === true && updateData[f] === false);
      if (isUnchecking) {
        setDesarchiveTarget({ id, updateData });
        return;
      }
    }

    // Auto-archive si les 3 sont cochés
    const data = { ...updateData };
    if (merged.contrat_signe && merged.fiche_paie_recue && merged.salaire_recu && current.statut !== 'archive') {
      data.statut = 'archive';
      data.date_archive = new Date().toISOString();
    }
    updateMutation.mutate({ id, data });
  };

  const confirmDesarchive = (doUnarchive) => {
    if (!desarchiveTarget) return;
    const { id, updateData } = desarchiveTarget;
    const data = { ...updateData };
    if (doUnarchive) {
      data.statut = 'passee';
      data.date_archive = null;
    }
    updateMutation.mutate({ id, data });
    setDesarchiveTarget(null);
  };

  const confirmArchive = () => {
    if (!archiveTarget) return;
    updateMutation.mutate({
      id: archiveTarget.id,
      data: { statut: 'archive', date_archive: new Date().toISOString() }
    });
  };

  const filtered = missions.filter(m => {
    if (m.statut !== tab) return false;
    if (search) {
      const q = search.toLowerCase();
      const etab = etabMap[m.etablissement_id];
      if (!m.titre?.toLowerCase().includes(q) && !etab?.nom?.toLowerCase().includes(q)) return false;
    }
    if (dateFrom && m.date_debut && new Date(m.date_debut) < new Date(dateFrom)) return false;
    if (dateTo && m.date_debut && new Date(m.date_debut) > new Date(dateTo + 'T23:59:59')) return false;
    return true;
  });

  const counts = {
    en_attente: missions.filter(m => m.statut === 'en_attente').length,
    a_venir: missions.filter(m => m.statut === 'a_venir').length,
    passee: missions.filter(m => m.statut === 'passee').length,
    archive: missions.filter(m => m.statut === 'archive').length,
  };

  const handleConfirmMission = (id) => {
    const m = missions.find(mi => mi.id === id);
    if (!m) return;
    const debut = m.date_debut ? new Date(m.date_debut) : null;
    const statut = debut && debut < new Date() ? 'passee' : 'a_venir';
    updateMutation.mutate({ id, data: { statut } });
  };

  const handleRejectMission = (id) => {
    deleteMutation.mutate(id);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Pull-to-refresh indicator (mobile only) */}
      {(pulling || refreshing) && (
        <div
          className="lg:hidden fixed top-16 left-0 right-0 z-20 flex justify-center items-center py-2 transition-all"
          style={{ transform: `translateY(${pulling ? Math.min(pullDistance - 60, 20) : 0}px)` }}
        >
          <div className="bg-card border border-border rounded-full px-4 py-2 flex items-center gap-2 shadow-md">
            <RefreshCw className={`w-4 h-4 text-primary ${refreshing ? 'animate-spin' : ''}`} />
            <span className="text-xs text-muted-foreground">{refreshing ? 'Actualisation…' : 'Relâcher pour actualiser'}</span>
          </div>
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">{t('missions_title')}</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setImportFichesOpen(true)}>
            <FileUp className="w-4 h-4 mr-2" /> Importer fiches de paie
          </Button>
          <Button onClick={() => { setEditingMission(null); setModalOpen(true); }}>
            <Plus className="w-4 h-4 mr-2" /> {t('missions_new')}
          </Button>
        </div>
      </div>

      {/* Search + date filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t('missions_search')}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-sm text-muted-foreground whitespace-nowrap">{t('missions_date_from')}</Label>
          <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-38" />
          <Label className="text-sm text-muted-foreground whitespace-nowrap">{t('missions_date_to')}</Label>
          <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="w-38" />
          {(dateFrom || dateTo) && (
            <button onClick={() => { setDateFrom(''); setDateTo(''); }} className="text-xs text-muted-foreground hover:text-foreground underline whitespace-nowrap">
              ✕ {t('cancel')}
            </button>
          )}
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          {counts.en_attente > 0 && (
            <TabsTrigger value="en_attente" className="data-[state=active]:text-amber-500">
              <Clock3 className="w-3.5 h-3.5 mr-1.5 text-amber-500" />
              <span className="data-[state=active]:text-amber-500">En attente</span> ({counts.en_attente})
            </TabsTrigger>
          )}
          <TabsTrigger value="a_venir">{t('missions_tab_upcoming')} ({counts.a_venir})</TabsTrigger>
          <TabsTrigger value="passee">{t('missions_tab_past')} ({counts.passee})</TabsTrigger>
          <TabsTrigger value="archive">{t('missions_tab_archived')} ({counts.archive})</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="bg-card rounded-xl border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="text-left p-3 font-medium">{t('missions_col_mission')}</th>
              <th className="text-left p-3 font-medium hidden md:table-cell">{t('missions_col_etablissement')}</th>
              <th className="text-left p-3 font-medium hidden lg:table-cell">{t('missions_col_date')}</th>
              <th className="text-right p-3 font-medium">{t('missions_col_hours')}</th>
              <th className="text-right p-3 font-medium">{t('missions_col_salary')}</th>
              <th className="text-center p-3 font-medium">{t('missions_col_tracking')}</th>
              <th className="text-right p-3 font-medium">{t('actions')}</th>
            </tr>
          </thead>
          <tbody>
          {filtered.length === 0 ? (
          <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">
            {tab === 'en_attente'
              ? 'Aucune mission en attente de confirmation. Les prochaines missions importées de Google Calendar apparaîtront ici.'
              : t('missions_empty')}
          </td></tr>
            ) : filtered.map(m => {
              const etab = etabMap[m.etablissement_id];
              return (
                <tr
                  key={m.id}
                  className="border-b border-border/50 hover:bg-accent/30 transition-colors cursor-pointer"
                  onClick={() => setDetailMission(m)}
                >
                  <td className="p-3 font-medium text-foreground">
                    <div>{m.titre}</div>
                    {m.date_debut && (
                      <div className="text-xs text-muted-foreground mt-0.5 lg:hidden">
                        {format(new Date(m.date_debut), 'd MMM yyyy', { locale: dateLocale })}
                        {m.date_fin && (
                          <span className="ml-1 text-muted-foreground/70">
                            {format(new Date(m.date_debut), 'HH:mm')}–{format(new Date(m.date_fin), 'HH:mm')}
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="p-3 text-muted-foreground hidden md:table-cell">{etab?.nom || '—'}</td>
                  <td className="p-3 text-muted-foreground hidden lg:table-cell">
                    {m.date_debut ? format(new Date(m.date_debut), 'd MMM yyyy', { locale: dateLocale }) : '—'}
                    {m.date_debut && m.date_fin && (
                      <span className="ml-2 text-xs text-muted-foreground/70">
                        {format(new Date(m.date_debut), 'HH:mm')}–{format(new Date(m.date_fin), 'HH:mm')}
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-right text-foreground">{m.heures?.toFixed(1) || 0}h</td>
                  <td className="p-3 text-right font-medium text-primary">
                    {m.salaire_reel != null
                      ? <span title={`Estimé : ${formatCurrency(m.salaire_estime)}`}>{formatCurrency(m.salaire_reel)} <span className="text-xs text-muted-foreground">(réel)</span></span>
                      : formatCurrency(m.salaire_estime)}
                  </td>
                  <td className="p-3 text-center" onClick={e => e.stopPropagation()}>
                    <AdminTracker mission={m} onToggle={handleToggle} />
                  </td>
                  <td className="p-3 text-right" onClick={e => e.stopPropagation()}>
                    {tab === 'en_attente' ? (
                      <div className="flex items-center justify-end gap-1">
                        <Button size="sm" className="h-7 px-2.5 text-xs" onClick={() => handleConfirmMission(m.id)}>
                          <Check className="w-3.5 h-3.5 mr-1" /> Confirmer
                        </Button>
                        <Button size="sm" variant="destructive" className="h-7 px-2.5 text-xs" onClick={() => handleRejectMission(m.id)}>
                          <X className="w-3.5 h-3.5 mr-1" /> Rejeter
                        </Button>
                      </div>
                    ) : (
                      <TooltipProvider>
                        <div className="flex items-center justify-end gap-1">
                          <Tooltip><TooltipTrigger asChild>
                            <button onClick={() => { setEditingMission(m); setModalOpen(true); }} className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground"><Pencil className="w-4 h-4" /></button>
                          </TooltipTrigger><TooltipContent>Modifier</TooltipContent></Tooltip>
                          {m.statut !== 'archive' && (
                            <Tooltip><TooltipTrigger asChild>
                              <button onClick={() => setArchiveTarget(m)} className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hidden sm:inline-flex"><Archive className="w-4 h-4" /></button>
                            </TooltipTrigger><TooltipContent>Archiver</TooltipContent></Tooltip>
                          )}
                          <Tooltip><TooltipTrigger asChild>
                            <button onClick={() => setDeleteId(m.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive/60 hover:text-destructive"><Trash2 className="w-4 h-4" /></button>
                          </TooltipTrigger><TooltipContent>Supprimer</TooltipContent></Tooltip>
                        </div>
                      </TooltipProvider>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
          {filtered.length > 0 && (() => {
            const totalH = filtered.reduce((s, m) => s + (m.heures || 0), 0);
            const totalSalaire = filtered.reduce((s, m) => {
              const val = m.salaire_reel != null ? m.salaire_reel : (m.salaire_estime || 0);
              return s + val;
            }, 0);
            return (
              <tfoot>
                <tr className="border-t-2 border-border bg-accent/20 font-semibold text-sm">
                  <td className="p-3 text-foreground" colSpan={3}>Total ({filtered.length} mission{filtered.length > 1 ? 's' : ''})</td>
                  <td className="p-3 text-right text-foreground">{totalH.toFixed(1)}h</td>
                  <td className="p-3 text-right text-primary">{formatCurrency(totalSalaire)}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            );
          })()}
        </table>
      </div>

      <MissionModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        mission={editingMission}
        etablissements={etablissements}
        onSave={handleSave}
      />

      <MissionDetailModal
        open={!!detailMission}
        mission={detailMission}
        etab={etabMap[detailMission?.etablissement_id]}
        onClose={() => setDetailMission(null)}
        onEdit={() => { setEditingMission(detailMission); setDetailMission(null); setModalOpen(true); }}
        onDelete={() => { deleteMutation.mutate(detailMission?.id); setDetailMission(null); }}
      />

      {/* Archive confirmation */}
      <AlertDialog open={!!archiveTarget} onOpenChange={() => setArchiveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('missions_archive_confirm')}</AlertDialogTitle>
            <AlertDialogDescription>{t('missions_archive_message')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmArchive}>{t('archive_confirm_btn')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Désarchivage confirmation */}
      <AlertDialog open={!!desarchiveTarget} onOpenChange={() => setDesarchiveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Désarchiver la mission ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette mission est archivée car tous les suivis étaient complétés. En décochant un suivi, souhaitez-vous la désarchiver (retour en « Passée ») ?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => confirmDesarchive(false)}>Non, garder archivée</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirmDesarchive(true)}>Oui, désarchiver</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ImportFichesPaieModal
        open={importFichesOpen}
        onOpenChange={setImportFichesOpen}
        missions={missions}
        etabMap={etabMap}
        onApply={() => queryClient.invalidateQueries({ queryKey: ['missions'] })}
      />

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('missions_delete_confirm')}</AlertDialogTitle>
            <AlertDialogDescription>{t('missions_delete_irreversible')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteMutation.mutate(deleteId)}>{t('delete')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}