import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, CheckCircle2, AlertTriangle, Plus, History, Clock, Trash2, Pencil } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { gcalListEvents } from '@/functions/gcalListEvents';

const GENERIC_TITLES = ['mission', 'vacation', 'remplacement', 'garde', 'astreinte', 'interim', 'intérim', 'travail', 'journée'];

function isGenericTitle(title) {
  const t = title.trim().toLowerCase();
  return GENERIC_TITLES.some(g => t === g || t.startsWith(g + ' '));
}

function extractEtablissementName(event) {
  const title = event.summary || '';
  const desc = event.description || '';

  // Try structured patterns in title first
  const patterns = [
    /(?:vacation|mission|remplacement|garde)\s+(?:à\s+|au\s+|chez\s+|-)?\s*(.+)/i,
    /(.+?)\s*[-–]\s*(?:urgences?|chirurgie|cardiologie|pédiatrie|gériatrie|médecine|bloc|service)/i,
  ];
  for (const pattern of patterns) {
    const m = title.match(pattern);
    if (m && m[1] && !isGenericTitle(m[1])) return m[1].trim();
  }

  // If title has a separator, use first part (unless generic)
  if (title.includes(' - ') && !isGenericTitle(title.split(' - ')[0])) return title.split(' - ')[0].trim();
  if (title.includes(' – ') && !isGenericTitle(title.split(' – ')[0])) return title.split(' – ')[0].trim();

  // If title is generic, use first line of description
  if (isGenericTitle(title) && desc) {
    const firstLine = desc.split('\n')[0].trim();
    if (firstLine) return firstLine;
  }

  // Try to find establishment in description
  const descPatterns = [
    /(?:établissement|hôpital|clinique|ehpad|structure)\s*:\s*(.+)/i,
    /(?:lieu|site|adresse)\s*:\s*(.+)/i,
  ];
  for (const pattern of descPatterns) {
    const m = desc.match(pattern);
    if (m && m[1]) return m[1].split('\n')[0].trim();
  }

  return title.trim();
}

function extractService(event) {
  const desc = event.description || '';
  const m = desc.match(/service\s*:\s*(.+)/i);
  if (m) return m[1].trim();
  const titlePart = (event.summary || '').match(/[-–]\s*(urgences?|chirurgie|cardiologie|pédiatrie|gériatrie|médecine|bloc|pédiatrie)/i);
  if (titlePart) return titlePart[1].trim();
  return desc.split('\n')[0]?.trim() || '';
}

function calcHeures(event) {
  if (!event.start?.dateTime || !event.end?.dateTime) return 0;
  return Math.max(0, (new Date(event.end.dateTime) - new Date(event.start.dateTime)) / 3600000 - 1);
}

function detectMajorations(event) {
  const start = event.start?.dateTime ? new Date(event.start.dateTime) : null;
  if (!start) return { nuit: false, dimanche: false };
  const hour = start.getHours();
  const desc = (event.description || '').toLowerCase();
  return {
    nuit: hour >= 20 || hour < 6 || desc.includes('nuit'),
    dimanche: start.getDay() === 0,
  };
}

function matchEtablissement(name, etablissements) {
  if (!name) return null;
  const q = name.toLowerCase();
  return etablissements.find(e => e.nom.toLowerCase() === q)
    || etablissements.find(e => e.nom.toLowerCase().includes(q) || q.includes(e.nom.toLowerCase()))
    || null;
}

function matchCreneau(event, etab) {
  if (!etab?.creneaux?.length || !event.start?.dateTime) return null;
  const hDeb = format(new Date(event.start.dateTime), 'HH:mm');
  const hFin = event.end?.dateTime ? format(new Date(event.end.dateTime), 'HH:mm') : null;
  return etab.creneaux.find(c => c.heure_debut === hDeb && (!hFin || c.heure_fin === hFin)) || null;
}

function EventRow({ ev, etablissements, existingMissions, selected, onToggle, onCreateEtab, onChangeMatch, creneau, onCreateCreneau }) {
  const [showCreate, setShowCreate] = useState(false);
  const [showSelectExisting, setShowSelectExisting] = useState(false);
  const [newEtabName, setNewEtabName] = useState(ev.extractedEtab);
  const [newEtabRate, setNewEtabRate] = useState('');
  const [newEtabType, setNewEtabType] = useState('EHPAD');
  const [newEtabGroupe, setNewEtabGroupe] = useState('');
  const [newEtabTel, setNewEtabTel] = useState('');
  const [newEtabEmail, setNewEtabEmail] = useState('');
  const [showCreneauCreate, setShowCreneauCreate] = useState(false);
  const eventDebut = ev.start?.dateTime ? format(new Date(ev.start.dateTime), 'HH:mm') : '';
  const eventFin = ev.end?.dateTime ? format(new Date(ev.end.dateTime), 'HH:mm') : '';
  const [newCreneauLabel, setNewCreneauLabel] = useState('');
  const [newCreneauPause, setNewCreneauPause] = useState('60');
  const queryClient = useQueryClient();

  const isDuplicate = existingMissions.some(m => m.google_calendar_event_id === ev.id);
  const match = ev.overrideMatch !== undefined ? ev.overrideMatch : matchEtablissement(ev.extractedEtab, etablissements);
  const heures = calcHeures(ev);
  const { nuit, dimanche } = detectMajorations(ev);
  const duplicateEtab = etablissements.find(e => e.nom.toLowerCase() === newEtabName?.toLowerCase());

  const createEtabMutation = useMutation({
    mutationFn: (data) => base44.entities.Etablissement.create(data),
    onSuccess: (etab) => {
      queryClient.invalidateQueries({ queryKey: ['etablissements'] });
      setShowCreate(false);
      onCreateEtab(ev.id, etab, ev.extractedEtab);
    },
  });

  const createCreneauMutation = useMutation({
    mutationFn: async (newCreneau) => {
      const creneaux = [...(match?.creneaux || []), newCreneau];
      await base44.entities.Etablissement.update(match.id, { creneaux });
      return newCreneau;
    },
    onSuccess: (newCreneau) => {
      queryClient.invalidateQueries({ queryKey: ['etablissements'] });
      setShowCreneauCreate(false);
      onCreateCreneau(ev.id, newCreneau);
    },
  });

  return (
    <tr className={`border-b border-border/50 ${isDuplicate ? 'bg-orange-500/8 opacity-60' : !selected ? 'opacity-40' : ''}`}>
      <td className="p-3">
        <Checkbox checked={selected} onCheckedChange={onToggle} disabled={isDuplicate} />
      </td>
      <td className="p-3">
        <p className="font-medium text-sm text-foreground">{ev.summary}</p>
        {ev.extractedService && <p className="text-xs text-muted-foreground mt-0.5">{ev.extractedService}</p>}
        <div className="flex gap-1 mt-1 flex-wrap">
          {nuit && <Badge className="text-[10px] bg-indigo-500/10 text-indigo-400 border-indigo-500/20 border">Nuit</Badge>}
          {dimanche && <Badge className="text-[10px] bg-violet-500/10 text-violet-400 border-violet-500/20 border">Dimanche</Badge>}
          {isDuplicate && <Badge className="text-[10px] bg-orange-500/10 text-orange-400 border-orange-500/20 border">Doublon</Badge>}
        </div>
      </td>
      <td className="p-3 text-sm text-muted-foreground whitespace-nowrap">
        {ev.start?.dateTime ? format(new Date(ev.start.dateTime), 'd MMM yyyy', { locale: fr }) : '—'}
        <br />
        <span className="text-xs">
          {ev.start?.dateTime ? format(new Date(ev.start.dateTime), 'HH:mm') : ''}
          {ev.end?.dateTime ? ` – ${format(new Date(ev.end.dateTime), 'HH:mm')}` : ''}
        </span>
      </td>
      <td className="p-3 text-sm text-foreground">{heures > 0 ? `${heures.toFixed(1)}h` : '—'}</td>
      <td className="p-3">
        {match ? (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-green-500 text-xs font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" /> {match.nom}
            </div>
            <button onClick={() => onChangeMatch(ev.id, null)} className="text-[10px] text-muted-foreground hover:underline">Changer</button>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-orange-400 text-xs font-medium">
              <AlertTriangle className="w-3.5 h-3.5" /> Non trouvé
            </div>
            <p className="text-[10px] text-muted-foreground truncate max-w-[140px]">{ev.extractedEtab}</p>
            <div className="flex flex-col gap-1">
              <button onClick={() => { setShowSelectExisting(true); setShowCreate(false); }} className="text-[10px] text-blue-400 hover:underline text-left">Sélectionner existant</button>
              <button onClick={() => { setShowCreate(true); setShowSelectExisting(false); }} className="flex items-center gap-1 text-[10px] text-primary hover:underline text-left">
                <Plus className="w-3 h-3" /> Créer
              </button>
            </div>

            <Dialog open={showSelectExisting} onOpenChange={setShowSelectExisting}>
              <DialogContent className="max-w-sm">
                <DialogHeader><DialogTitle>Sélectionner un établissement</DialogTitle></DialogHeader>
                <div className="overflow-y-auto max-h-[50vh] space-y-1">
                  {etablissements.map(e => (
                    <button key={e.id} onClick={() => { onChangeMatch(ev.id, e); setShowSelectExisting(false); }}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-accent transition-colors flex items-center justify-between gap-2">
                      <span className="font-medium text-foreground">{e.nom}</span>
                      <span className="text-xs text-muted-foreground flex-shrink-0">{e.type}</span>
                    </button>
                  ))}
                </div>
                <Button size="sm" variant="outline" className="w-full" onClick={() => setShowSelectExisting(false)}>Annuler</Button>
              </DialogContent>
            </Dialog>

            <Dialog open={showCreate} onOpenChange={setShowCreate}>
              <DialogContent className="max-w-sm">
                <DialogHeader><DialogTitle>Nouvel établissement</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  {duplicateEtab && (
                    <div className="flex items-center gap-2 text-xs text-orange-400 bg-orange-500/10 border border-orange-500/20 rounded-lg px-3 py-2">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                      « {duplicateEtab.nom} » existe déjà. Utilisez « Sélectionner existant ».
                    </div>
                  )}
                  <Input value={newEtabName} onChange={e => setNewEtabName(e.target.value)} placeholder="Nom *" className="h-9 text-sm" />
                  <select value={newEtabType} onChange={e => setNewEtabType(e.target.value)} className="w-full h-9 text-sm rounded-md border border-border bg-background px-2 text-foreground">
                    {['EHPAD','Clinique','Hôpital','Laboratoire','Rééducation','Psychiatrie','Maison de Santé','Autre'].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <Input type="number" value={newEtabRate} onChange={e => setNewEtabRate(e.target.value)} placeholder="Taux €/h *" className="h-9 text-sm" />
                  <Input value={newEtabGroupe} onChange={e => setNewEtabGroupe(e.target.value)} placeholder="Groupe / réseau" className="h-9 text-sm" />
                  <Input value={newEtabTel} onChange={e => setNewEtabTel(e.target.value)} placeholder="Téléphone" className="h-9 text-sm" />
                  <Input value={newEtabEmail} onChange={e => setNewEtabEmail(e.target.value)} placeholder="Email" className="h-9 text-sm" />
                  <div className="flex gap-2 pt-1">
                    <Button size="sm" className="flex-1"
                      disabled={!newEtabName || !newEtabRate || !!duplicateEtab || createEtabMutation.isPending}
                      onClick={() => createEtabMutation.mutate({ nom: newEtabName, taux_horaire: parseFloat(newEtabRate), type: newEtabType, groupe: newEtabGroupe, telephone: newEtabTel, email: newEtabEmail })}>
                      {createEtabMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Créer'}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setShowCreate(false)}>Annuler</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </td>
      <td className="p-3">
        {match ? (
          creneau ? (
            <div className="space-y-0.5 text-xs">
              <p className="font-medium text-foreground">{creneau.label || `${creneau.heure_debut}–${creneau.heure_fin}`}</p>
              <p className="text-muted-foreground">{creneau.heure_debut} – {creneau.heure_fin}</p>
              <p className="text-muted-foreground">{creneau.pause_minutes} min pause</p>
              <button onClick={() => onCreateCreneau(ev.id, null)} className="text-[10px] text-muted-foreground hover:underline">Changer</button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" /> {eventDebut} – {eventFin}
              </div>
              {!showCreneauCreate ? (
                <button onClick={() => setShowCreneauCreate(true)} className="flex items-center gap-1 text-[10px] text-primary hover:underline">
                  <Plus className="w-3 h-3" /> Enregistrer ce créneau
                </button>
              ) : (
                <Dialog open={showCreneauCreate} onOpenChange={setShowCreneauCreate}>
                  <DialogContent className="max-w-sm">
                    <DialogHeader><DialogTitle>Nouveau créneau</DialogTitle></DialogHeader>
                    <div className="space-y-3">
                      <p className="text-xs text-muted-foreground">{eventDebut} – {eventFin}</p>
                      <Input value={newCreneauLabel} onChange={e => setNewCreneauLabel(e.target.value)} placeholder="Libellé (ex: Jour, Nuit...)" className="h-9 text-sm" />
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Pause (minutes)</label>
                        <Input type="number" value={newCreneauPause} onChange={e => setNewCreneauPause(e.target.value)} className="h-9 text-sm" />
                      </div>
                      <div className="flex gap-2 pt-1">
                        <Button size="sm" className="flex-1"
                          disabled={!newCreneauLabel || createCreneauMutation.isPending}
                          onClick={() => createCreneauMutation.mutate({ label: newCreneauLabel, heure_debut: eventDebut, heure_fin: eventFin, pause_minutes: parseInt(newCreneauPause) || 60 })}>
                          {createCreneauMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Enregistrer'}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setShowCreneauCreate(false)}>Annuler</Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          )
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </td>
    </tr>
  );
}

// Compare two missions for significant changes
function detectChanges(existing, event) {
  const changes = [];
  const newDebut = event.start?.dateTime ? new Date(event.start.dateTime).toISOString().slice(0, 16) : null;
  const oldDebut = existing.date_debut ? new Date(existing.date_debut).toISOString().slice(0, 16) : null;
  if (newDebut && oldDebut && newDebut !== oldDebut) changes.push(`Début : ${oldDebut?.slice(11, 16)} → ${newDebut?.slice(11, 16)}`);
  const newFin = event.end?.dateTime ? new Date(event.end.dateTime).toISOString().slice(0, 16) : null;
  const oldFin = existing.date_fin ? new Date(existing.date_fin).toISOString().slice(0, 16) : null;
  if (newFin && oldFin && newFin !== oldFin) changes.push(`Fin : ${oldFin?.slice(11, 16)} → ${newFin?.slice(11, 16)}`);
  if (event.summary && existing.titre && event.summary !== existing.titre) changes.push(`Titre modifié`);
  return changes;
}

export default function StepAnalyse({ calendar, fromDate, etablissements, existingMissions, onImport }) {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState([]);
  const [selected, setSelected] = useState({});
  const [overrides, setOverrides] = useState({});
  const [creneauOverrides, setCreneauOverrides] = useState({});
  const [tab, setTab] = useState('new');
  const [deletedMissions, setDeletedMissions] = useState([]);
  const [modifiedMissions, setModifiedMissions] = useState([]);
  const [pendingDeletes, setPendingDeletes] = useState({}); // id -> 'delete'|'keep'|null
  const [pendingUpdates, setPendingUpdates] = useState({}); // id -> 'apply'|'ignore'|null
  const [actionLoading, setActionLoading] = useState(false);
  const [ignoredDeleteIds, setIgnoredDeleteIds] = useState(new Set()); // IDs missions "Conserver" déjà traités
  const [ignoredUpdateIds, setIgnoredUpdateIds] = useState(new Set()); // IDs missions "Ignorer" déjà traités
  const queryClient = useQueryClient();

  useEffect(() => {
    // Charger les IDs ignorés depuis SyncState
    Promise.all([
      base44.entities.SyncState.filter({ key: 'gcal_kept_mission_ids' }),
      base44.entities.SyncState.filter({ key: 'gcal_ignored_update_ids' }),
      gcalListEvents({ calendarId: calendar?.id, fromDate, showDeleted: true }),
    ]).then(([keptStates, ignoredStates, res]) => {
      const keptIds = new Set((keptStates[0]?.sync_token || '').split(',').filter(Boolean));
      const ignoredIds = new Set((ignoredStates[0]?.sync_token || '').split(',').filter(Boolean));
      setIgnoredDeleteIds(keptIds);
      setIgnoredUpdateIds(ignoredIds);

      const rawEvents = res.data?.events || [];
      const activeEvents = rawEvents.filter(e => e.status !== 'cancelled');
      const cancelledIds = new Set(rawEvents.filter(e => e.status === 'cancelled').map(e => e.id));
      const activeIds = new Set(activeEvents.map(e => e.id));

      const enriched = activeEvents.map(e => ({
        ...e,
        extractedEtab: extractEtablissementName(e),
        extractedService: extractService(e),
      }));
      setEvents(enriched);

      // Suppression désactivée : l'import GCal ne peut jamais supprimer de missions existantes.
      // Les missions sont des données financières et administratives permanentes.
      setDeletedMissions([]);

      // Détection des modifications (exclure ceux déjà "Ignorer" confirmés)
      // IMPORTANT : on ne propose des modifications QUE pour les missions non archivées, sans fiche de paie et sans salaire réel.
      const modified = [];
      for (const ev of activeEvents) {
        const existing = existingMissions.find(m => m.google_calendar_event_id === ev.id);
        if (existing && !existing.fiche_paie_url && !existing.salaire_reel && existing.statut !== 'archive') {
          if (ignoredIds.has(existing.id)) continue;
          const changes = detectChanges(existing, ev);
          if (changes.length > 0) modified.push({ mission: existing, event: ev, changes });
        }
      }
      setModifiedMissions(modified);

      const sel = {};
      enriched.forEach(e => {
        sel[e.id] = !existingMissions.some(m => m.google_calendar_event_id === e.id);
      });
      setSelected(sel);
      setLoading(false);
    });
  }, [calendar, fromDate]);

  const getMatch = (ev) => overrides[ev.id] !== undefined ? overrides[ev.id] : matchEtablissement(ev.extractedEtab, etablissements);
  const getCreneau = (ev) => {
    if (creneauOverrides[ev.id] !== undefined) return creneauOverrides[ev.id];
    return matchCreneau(ev, getMatch(ev));
  };
  const isDup = (ev) => existingMissions.some(m => m.google_calendar_event_id === ev.id);
  const newEvents = events.filter(e => !isDup(e));
  const dupEvents = events.filter(e => isDup(e));
  const displayedEvents = tab === 'new' ? newEvents : tab === 'imported' ? dupEvents : events;
  const allSelected = newEvents.length > 0 && newEvents.every(e => selected[e.id]);
  const toggleAll = () => { const v = !allSelected; const s = { ...selected }; newEvents.forEach(e => { s[e.id] = v; }); setSelected(s); };
  const selectedCount = newEvents.filter(e => selected[e.id]).length;
  const matchedCount = newEvents.filter(e => selected[e.id] && getMatch(e)).length;
  const unmatchedCount = newEvents.filter(e => selected[e.id] && !getMatch(e)).length;
  const canImport = selectedCount > 0 && unmatchedCount === 0;

  const pendingActionsCount = deletedMissions.filter(m => !pendingDeletes[m.id]).length
    + modifiedMissions.filter(m => !pendingUpdates[m.mission.id]).length;

  const handleApplyActions = async () => {
    setActionLoading(true);
    const now = new Date().toISOString();

    // Collecter les IDs à mémoriser
    const newKeptIds = [];
    const newIgnoredIds = [];

    // Suppression désactivée — l'import GCal ne supprime jamais de missions.
    // Appliquer ou ignorer les modifications
    for (const { mission, event } of modifiedMissions) {
      if (pendingUpdates[mission.id] === 'apply') {
        await base44.entities.Mission.update(mission.id, {
          date_debut: event.start?.dateTime || mission.date_debut,
          date_fin: event.end?.dateTime || mission.date_fin,
          titre: event.summary || mission.titre,
          google_calendar_synced_at: now,
        });
      } else if (pendingUpdates[mission.id] === 'ignore') {
        newIgnoredIds.push(mission.id);
      }
    }

    // Persister les IDs "Conserver" dans SyncState
    if (newKeptIds.length > 0) {
      const states = await base44.entities.SyncState.filter({ key: 'gcal_kept_mission_ids' });
      const existing = states[0];
      const currentIds = (existing?.sync_token || '').split(',').filter(Boolean);
      const merged = [...new Set([...currentIds, ...newKeptIds])].join(',');
      if (existing) await base44.entities.SyncState.update(existing.id, { sync_token: merged });
      else await base44.entities.SyncState.create({ key: 'gcal_kept_mission_ids', sync_token: merged });
    }

    // Persister les IDs "Ignorer" dans SyncState
    if (newIgnoredIds.length > 0) {
      const states = await base44.entities.SyncState.filter({ key: 'gcal_ignored_update_ids' });
      const existing = states[0];
      const currentIds = (existing?.sync_token || '').split(',').filter(Boolean);
      const merged = [...new Set([...currentIds, ...newIgnoredIds])].join(',');
      if (existing) await base44.entities.SyncState.update(existing.id, { sync_token: merged });
      else await base44.entities.SyncState.create({ key: 'gcal_ignored_update_ids', sync_token: merged });
    }

    queryClient.invalidateQueries({ queryKey: ['missions'] });
    setActionLoading(false);
    setDeletedMissions(prev => prev.filter(m => !pendingDeletes[m.id]));
    setModifiedMissions(prev => prev.filter(({ mission }) => !pendingUpdates[mission.id]));
    setPendingDeletes({});
    setPendingUpdates({});
  };

  const handleImport = () => {
    onImport(events.filter(e => selected[e.id] && getMatch(e)).map(e => ({ event: e, match: getMatch(e), creneau: getCreneau(e) })));
  };

  if (loading) {
    return (
      <div className="bg-card rounded-xl border border-border p-8 flex items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin" /> Récupération des événements Google Calendar...
      </div>
    );
  }

  const hasAlerts = deletedMissions.length > 0 || modifiedMissions.length > 0;

  return (
    <div className="bg-card rounded-xl border border-border p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Analyse & Matching</h2>
          <p className="text-sm text-muted-foreground">{events.length} événements dans « {calendar?.summary} »</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Badge className="bg-green-500/10 text-green-400 border-green-500/20 border">{matchedCount} matchés</Badge>
          {unmatchedCount > 0 && <Badge className="bg-orange-500/10 text-orange-400 border-orange-500/20 border">{unmatchedCount} sans match</Badge>}
          {dupEvents.length > 0 && <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20 border"><History className="w-3 h-3 mr-1" />{dupEvents.length} déjà importés</Badge>}
          {hasAlerts && <Badge className="bg-red-500/10 text-red-400 border-red-500/20 border">{deletedMissions.length + modifiedMissions.length} à vérifier</Badge>}
        </div>
      </div>

      {events.length === 0 && !hasAlerts ? (
        <p className="text-muted-foreground text-sm py-4 text-center">Aucun événement trouvé dans cette période.</p>
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="mb-3">
            <TabsTrigger value="new">
              Nouveaux
              <span className="ml-1.5 bg-primary/10 text-primary text-[10px] px-1.5 py-0.5 rounded-full">{newEvents.length}</span>
              {hasAlerts && <span className="ml-1 bg-red-500/20 text-red-400 text-[10px] px-1.5 py-0.5 rounded-full">{deletedMissions.length + modifiedMissions.length}</span>}
            </TabsTrigger>
            <TabsTrigger value="imported">Déjà importés <span className="ml-1.5 bg-blue-500/10 text-blue-400 text-[10px] px-1.5 py-0.5 rounded-full">{dupEvents.length}</span></TabsTrigger>
            <TabsTrigger value="all">Tous <span className="ml-1.5 bg-accent text-muted-foreground text-[10px] px-1.5 py-0.5 rounded-full">{events.length}</span></TabsTrigger>
          </TabsList>

          {/* Alertes suppressions/modifications dans l'onglet Nouveaux */}
          {tab === 'new' && hasAlerts && (
            <div className="space-y-3 mb-4">
              {/* Suppressions */}
              {deletedMissions.length > 0 && (
                <div className="border border-red-500/20 bg-red-500/5 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Trash2 className="w-4 h-4 text-red-400 flex-shrink-0" />
                      <p className="text-sm font-medium text-red-400">{deletedMissions.length} mission{deletedMissions.length > 1 ? 's' : ''} supprimée{deletedMissions.length > 1 ? 's' : ''} de Google Agenda</p>
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      <button
                        onClick={() => { const p = {}; deletedMissions.forEach(m => { p[m.id] = 'keep'; }); setPendingDeletes(prev => ({ ...prev, ...p })); }}
                        className="px-2 py-1 rounded text-[10px] border border-border text-muted-foreground hover:text-foreground transition-colors"
                      >Tout conserver</button>
                      <button
                        onClick={() => { const p = {}; deletedMissions.forEach(m => { p[m.id] = 'delete'; }); setPendingDeletes(prev => ({ ...prev, ...p })); }}
                        className="px-2 py-1 rounded text-[10px] border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors"
                      >Tout supprimer</button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {deletedMissions.map(m => (
                      <div key={m.id} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs border transition-colors ${pendingDeletes[m.id] === 'delete' ? 'bg-red-500/15 border-red-500/30' : pendingDeletes[m.id] === 'keep' ? 'bg-accent/30 border-border opacity-50' : 'bg-card border-border'}`}>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-foreground truncate">{m.titre}</p>
                          {m.date_debut && <p className="text-muted-foreground">{format(new Date(m.date_debut), 'd MMM yyyy HH:mm', { locale: fr })}</p>}
                        </div>
                        <div className="flex gap-1 flex-shrink-0">
                          <button
                            onClick={() => setPendingDeletes(p => ({ ...p, [m.id]: p[m.id] === 'keep' ? null : 'keep' }))}
                            className={`px-2 py-1 rounded text-[10px] border transition-colors ${pendingDeletes[m.id] === 'keep' ? 'bg-muted text-foreground border-border' : 'border-border text-muted-foreground hover:text-foreground'}`}
                          >Conserver</button>
                          <button
                            onClick={() => setPendingDeletes(p => ({ ...p, [m.id]: p[m.id] === 'delete' ? null : 'delete' }))}
                            className={`px-2 py-1 rounded text-[10px] border transition-colors ${pendingDeletes[m.id] === 'delete' ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'border-border text-muted-foreground hover:text-red-400'}`}
                          >Supprimer</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Modifications */}
              {modifiedMissions.length > 0 && (
                <div className="border border-orange-500/20 bg-orange-500/5 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Pencil className="w-4 h-4 text-orange-400 flex-shrink-0" />
                      <p className="text-sm font-medium text-orange-400">{modifiedMissions.length} mission{modifiedMissions.length > 1 ? 's' : ''} modifiée{modifiedMissions.length > 1 ? 's' : ''} sur Google Agenda</p>
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      <button
                        onClick={() => { const p = {}; modifiedMissions.forEach(({ mission }) => { p[mission.id] = 'ignore'; }); setPendingUpdates(prev => ({ ...prev, ...p })); }}
                        className="px-2 py-1 rounded text-[10px] border border-border text-muted-foreground hover:text-foreground transition-colors"
                      >Tout ignorer</button>
                      <button
                        onClick={() => { const p = {}; modifiedMissions.forEach(({ mission }) => { p[mission.id] = 'apply'; }); setPendingUpdates(prev => ({ ...prev, ...p })); }}
                        className="px-2 py-1 rounded text-[10px] border border-orange-500/30 text-orange-400 hover:bg-orange-500/10 transition-colors"
                      >Tout appliquer</button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {modifiedMissions.map(({ mission, event, changes }) => (
                      <div key={mission.id} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs border transition-colors ${pendingUpdates[mission.id] === 'apply' ? 'bg-orange-500/10 border-orange-500/30' : pendingUpdates[mission.id] === 'ignore' ? 'bg-accent/30 border-border opacity-50' : 'bg-card border-border'}`}>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-foreground truncate">{mission.titre}</p>
                          {mission.date_debut && <p className="text-muted-foreground">{format(new Date(mission.date_debut), 'd MMM yyyy', { locale: fr })}</p>}
                          <p className="text-orange-400 mt-0.5">{changes.join(' · ')}</p>
                        </div>
                        <div className="flex gap-1 flex-shrink-0">
                          <button
                            onClick={() => setPendingUpdates(p => ({ ...p, [mission.id]: p[mission.id] === 'ignore' ? null : 'ignore' }))}
                            className={`px-2 py-1 rounded text-[10px] border transition-colors ${pendingUpdates[mission.id] === 'ignore' ? 'bg-muted text-foreground border-border' : 'border-border text-muted-foreground hover:text-foreground'}`}
                          >Ignorer</button>
                          <button
                            onClick={() => setPendingUpdates(p => ({ ...p, [mission.id]: p[mission.id] === 'apply' ? null : 'apply' }))}
                            className={`px-2 py-1 rounded text-[10px] border transition-colors ${pendingUpdates[mission.id] === 'apply' ? 'bg-orange-500/20 text-orange-400 border-orange-500/30' : 'border-border text-muted-foreground hover:text-orange-400'}`}
                          >Appliquer</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Bouton Confirmer les actions */}
              {(Object.values(pendingDeletes).some(v => v) || Object.values(pendingUpdates).some(v => v)) && (
                <Button size="sm" variant="outline" onClick={handleApplyActions} disabled={actionLoading} className="w-full">
                  {actionLoading ? <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> : null}
                  Confirmer les actions sélectionnées
                </Button>
              )}
            </div>
          )}

          {tab === 'imported' && dupEvents.length > 0 && (
            <div className="mb-3 flex items-center gap-2 text-sm text-blue-400 bg-blue-500/5 border border-blue-500/20 rounded-lg px-3 py-2">
              <History className="w-4 h-4 flex-shrink-0" />
              Ces missions ont déjà été importées. Elles sont affichées à titre informatif uniquement.
            </div>
          )}

          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-accent/20 text-muted-foreground text-xs">
                  {tab !== 'imported' && <th className="p-3 text-left"><Checkbox checked={allSelected} onCheckedChange={toggleAll} /></th>}
                  {tab === 'imported' && <th className="p-3 text-left w-10"></th>}
                  <th className="p-3 text-left">Événement</th>
                  <th className="p-3 text-left">Date</th>
                  <th className="p-3 text-left">Heures</th>
                  <th className="p-3 text-left">Établissement</th>
                  <th className="p-3 text-left">Créneau</th>
                </tr>
              </thead>
              <tbody>
                {displayedEvents.map(ev => (
                  <EventRow
                    key={ev.id}
                    ev={{ ...ev, overrideMatch: overrides[ev.id] }}
                    etablissements={etablissements}
                    existingMissions={existingMissions}
                    selected={!!selected[ev.id]}
                    onToggle={(v) => setSelected(s => ({ ...s, [ev.id]: v }))}
                    onCreateEtab={(evId, etab, extractedEtabName) => {
                      setOverrides(o => {
                        const next = { ...o, [evId]: etab };
                        if (extractedEtabName) {
                          events.forEach(e => {
                            if (e.extractedEtab === extractedEtabName && o[e.id] === undefined) {
                              next[e.id] = etab;
                            }
                          });
                        }
                        return next;
                      });
                    }}
                    onChangeMatch={(evId, val) => setOverrides(o => ({ ...o, [evId]: val }))}
                    creneau={getCreneau(ev)}
                    onCreateCreneau={(evId, val) => setCreneauOverrides(o => ({ ...o, [evId]: val }))}
                  />
                ))}
                {displayedEvents.length === 0 && (
                  <tr><td colSpan={6} className="p-6 text-center text-muted-foreground text-sm">Aucun événement dans cette catégorie.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Tabs>
      )}

      {unmatchedCount > 0 && (
        <div className="flex items-center gap-2 text-sm text-orange-400 bg-orange-500/5 border border-orange-500/20 rounded-lg px-3 py-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          {unmatchedCount} mission{unmatchedCount > 1 ? 's' : ''} sélectionnée{unmatchedCount > 1 ? 's' : ''} sans établissement — veuillez créer ou matcher l'établissement avant d'importer.
        </div>
      )}
      <div className="flex items-center justify-between gap-3 pt-2">
        <button onClick={toggleAll} className="text-sm text-muted-foreground hover:text-foreground underline">
          {allSelected ? 'Tout désélectionner' : 'Tout sélectionner'}
        </button>
        <Button onClick={handleImport} disabled={!canImport}>
          Importer {matchedCount} mission{matchedCount > 1 ? 's' : ''}
        </Button>
      </div>
    </div>
  );
}