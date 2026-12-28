import React, { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  addDays, isSameMonth, isSameDay, addMonths, subMonths,
} from 'date-fns';
import { fr, enUS, es, de, it, pt } from 'date-fns/locale';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, calculateMissionHours, calculateSalaire, getMajorationTotal } from '@/lib/utils';
import { getHolidays, getHolidayKey } from '@/lib/holidays';
import { useTheme } from '@/lib/themeContext';
import { useAuth } from '@/lib/AuthContext';
import { useT } from '@/lib/i18n';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { DialogFooter } from '@/components/ui/dialog';
import MissionModal from '@/components/missions/MissionModal';
import MissionDetailModal from '@/components/missions/MissionDetailModal';
import { deleteMissionWithGcalBlacklist } from '@/lib/missionDelete';

const DATE_LOCALES = { fr, en: enUS, es, de, it, pt };

export default function Calendrier() {
  const [current, setCurrent] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedMission, setSelectedMission] = useState(null);
  const [newMissionDate, setNewMissionDate] = useState(null);
  const [editingMission, setEditingMission] = useState(null);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { langue } = useTheme();
  const primary = 'hsl(var(--primary))';
  const primaryLight = 'hsl(var(--primary-light))';
  const primaryMuted = 'hsl(var(--primary-muted))';
  const t = useT(langue);
  const dateLocale = DATE_LOCALES[langue] || fr;
  const DAYS = t('cal_days');

  const { data: missions = [] } = useQuery({
    queryKey: ['missions', user?.email],
    queryFn: () => base44.entities.Mission.filter({ created_by: user?.email }, '-date_debut'),
    enabled: !!user?.email,
  });

  const { data: etablissements = [] } = useQuery({
    queryKey: ['etablissements', user?.email],
    queryFn: () => base44.entities.Etablissement.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });

  const etabMap = {};
  etablissements.forEach(e => { etabMap[e.id] = e; });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Mission.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['missions'] }); setNewMissionDate(null); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Mission.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['missions'] }); setEditingMission(null); },
  });

  const handleDelete = async (mission) => {
    await deleteMissionWithGcalBlacklist(mission);
    queryClient.invalidateQueries({ queryKey: ['missions'] });
    setSelectedMission(null);
  };

  const days = useMemo(() => {
    const monthStart = startOfMonth(current);
    const monthEnd = endOfMonth(current);
    const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    const arr = [];
    let day = calStart;
    while (day <= calEnd) { arr.push(day); day = addDays(day, 1); }
    return arr;
  }, [current]);

  const holidays = useMemo(() => ({
    ...getHolidays(current.getFullYear(), langue),
    ...getHolidays(current.getFullYear() + 1, langue),
  }), [current, langue]);

  const getMissionsForDay = (day) =>
    missions.filter(m => m.date_debut && isSameDay(new Date(m.date_debut), day));

  const today = new Date();
  const dayMissions = selectedDay ? getMissionsForDay(selectedDay) : [];

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">{t('cal_title')}</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setCurrent(subMonths(current, 1))}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm font-medium min-w-[140px] text-center capitalize">
            {format(current, 'MMMM yyyy', { locale: dateLocale })}
          </span>
          <Button variant="outline" size="icon" onClick={() => setCurrent(addMonths(current, 1))}>
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCurrent(new Date())} className="ml-2">
            {t('cal_today')}
          </Button>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-7 border-b border-border">
          {DAYS.map((d, i) => (
            <div key={i} className={`p-3 text-center text-xs font-semibold uppercase tracking-wide ${i === 6 ? 'text-orange-500' : 'text-muted-foreground'}`}>
              {d}
            </div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7">
          {days.map((day, i) => {
            const inMonth = isSameMonth(day, current);
            const isToday = isSameDay(day, today);
            // col index 0=Mon ... 6=Sun (weekStartsOn=1)
            const colIndex = i % 7;
            const isSunday = colIndex === 6;
            const holidayKey = getHolidayKey(day);
            const holiday = holidays[holidayKey];
            const dayMissionsArr = getMissionsForDay(day);

            return (
              <div
                key={i}
                className={`relative min-h-[90px] lg:min-h-[110px] p-2 border-b border-r border-border/50 transition-colors group/day ${!inMonth ? 'opacity-30' : ''} ${isToday ? 'ring-2 ring-inset ring-primary' : ''}`}
              style={{
                background: isSunday ? 'hsl(var(--primary-muted) / 0.08)' : holiday ? 'hsl(var(--primary-light) / 0.06)' : undefined
              }}
              >
                <div className="flex items-start justify-between">
                  <span className={`text-xs font-semibold rounded-full w-6 h-6 flex items-center justify-center ${isToday ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
                    style={!isToday && isSunday ? { color: primaryMuted } : undefined}>
                    {format(day, 'd')}
                  </span>
                  {holiday && (
                    <span className="text-[9px] font-medium leading-tight text-right max-w-[60px] hidden sm:block truncate" style={{ color: primaryLight }} title={holiday}>
                      {holiday}
                    </span>
                  )}
                </div>

                <div className="mt-1 space-y-0.5">
                  {dayMissionsArr.slice(0, 2).map(m => {
                    const etab = etabMap[m.etablissement_id];
                    const heureDebut = m.date_debut ? format(new Date(m.date_debut), 'HH:mm') : null;
                    const heureFin = m.date_fin ? format(new Date(m.date_fin), 'HH:mm') : null;
                    return (
                      <div
                        key={m.id}
                        onClick={() => setSelectedMission(m)}
                        className={`text-[9px] lg:text-[10px] px-1.5 py-1 rounded cursor-pointer hover:opacity-80 leading-tight ${
                          m.statut === 'a_venir' ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        <p className="font-semibold truncate">{etab?.nom || m.titre}</p>
                        {(heureDebut || heureFin) && (
                          <p className="opacity-80">{heureDebut}{heureFin ? `–${heureFin}` : ''}</p>
                        )}
                        {m.titre && etab && (
                          <p className="opacity-70 truncate">{m.titre}</p>
                        )}
                      </div>
                    );
                  })}
                  {dayMissionsArr.length > 2 && (
                    <div
                      className="text-[10px] text-muted-foreground pl-1 cursor-pointer hover:underline"
                      onClick={() => setSelectedDay(day)}
                    >
                      +{dayMissionsArr.length - 2}
                    </div>
                  )}
                </div>

                {inMonth && (
                  <button
                    onClick={() => setNewMissionDate(day)}
                    className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-md bg-primary text-primary-foreground flex items-center justify-center opacity-0 group-hover/day:opacity-100 transition-opacity shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Mission detail modal (shared — supports edit & delete) */}
      <MissionDetailModal
        open={!!selectedMission}
        mission={selectedMission}
        etab={etabMap[selectedMission?.etablissement_id]}
        onClose={() => setSelectedMission(null)}
        onEdit={() => { setEditingMission(selectedMission); setSelectedMission(null); }}
        onDelete={() => { handleDelete(selectedMission); }}
      />

      {/* Edit mission (shared MissionModal) */}
      <MissionModal
        open={!!editingMission}
        onOpenChange={(v) => { if (!v) setEditingMission(null); }}
        mission={editingMission}
        etablissements={etablissements}
        onSave={(data) => updateMutation.mutate({ id: editingMission?.id, data })}
      />

      {/* Day missions list dialog (when > 2) */}
      <Dialog open={!!selectedDay && !selectedMission} onOpenChange={() => setSelectedDay(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="capitalize">
              {selectedDay && format(selectedDay, 'EEEE d MMMM yyyy', { locale: dateLocale })}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {dayMissions.length === 0 && <p className="text-sm text-muted-foreground">{t('cal_no_missions')}</p>}
            {dayMissions.map(m => {
              const etab = etabMap[m.etablissement_id];
              return (
                <div
                  key={m.id}
                  className="bg-accent/50 rounded-lg p-3 cursor-pointer hover:bg-accent transition-colors"
                  onClick={() => { setSelectedMission(m); setSelectedDay(null); }}
                >
                  <p className="font-medium text-foreground">{m.titre}</p>
                  <p className="text-sm text-muted-foreground">{etab?.nom}</p>
                  <div className="flex items-center gap-4 mt-2 text-sm">
                    <span>{m.heures?.toFixed(1)}h</span>
                    <span className="text-primary font-medium">{formatCurrency(m.salaire_estime)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      {/* New mission from calendar */}
      <QuickMissionModal
        open={!!newMissionDate}
        onOpenChange={(v) => { if (!v) setNewMissionDate(null); }}
        prefilledDate={newMissionDate ? format(newMissionDate, 'yyyy-MM-dd') : null}
        etablissements={etablissements}
        onSave={(data) => createMutation.mutate(data)}
        t={t}
      />
    </div>
  );
}

// Quick mission modal for calendar
function QuickMissionModal({ open, onOpenChange, prefilledDate, etablissements, onSave, t }) {
  const [form, setForm] = React.useState({
    titre: '', etablissement_id: '', date: '', heure_debut: '08:00', heure_fin: '18:00',
    pause_heures: 1, majoration_nuit: false, majoration_dimanche: false, majoration_ferie: false, notes: '',
  });

  React.useEffect(() => {
    if (open) {
      setForm(prev => ({ ...prev, titre: '', etablissement_id: '', date: prefilledDate || new Date().toISOString().split('T')[0], heure_debut: '08:00', heure_fin: '18:00', pause_heures: 1, majoration_nuit: false, majoration_dimanche: false, majoration_ferie: false, notes: '' }));
    }
  }, [open, prefilledDate]);

  const update = (k, v) => setForm(prev => ({ ...prev, [k]: v }));
  const etab = etablissements.find(e => e.id === form.etablissement_id);
  const dateDebut = `${form.date}T${form.heure_debut}:00`;
  const dateFin = `${form.date}T${form.heure_fin}:00`;
  const heures = calculateMissionHours(dateDebut, dateFin, form.pause_heures);
  const majTotal = getMajorationTotal(form.majoration_nuit, form.majoration_dimanche, form.majoration_ferie);
  const salaireEstime = calculateSalaire(heures, etab?.taux_horaire || 0, majTotal);

  const handleSave = () => {
    if (!form.etablissement_id || !form.titre) return;
    onSave({
      titre: form.titre, etablissement_id: form.etablissement_id,
      date_debut: dateDebut, date_fin: dateFin, pause_heures: form.pause_heures,
      heures, statut: 'a_venir', contrat_signe: false, fiche_paie_recue: false, salaire_recu: false,
      majoration_nuit: form.majoration_nuit, majoration_dimanche: form.majoration_dimanche,
      majoration_ferie: form.majoration_ferie, taux_majoration: majTotal,
      salaire_estime: Math.round(salaireEstime * 100) / 100, notes: form.notes,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('cal_new_mission')}{prefilledDate ? ` — ${prefilledDate}` : ''}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label>{t('mission_etablissement')} *</Label>
            <Select value={form.etablissement_id} onValueChange={v => update('etablissement_id', v)}>
              <SelectTrigger><SelectValue placeholder={t('mission_select_etab')} /></SelectTrigger>
              <SelectContent>
                {etablissements.filter(e => !e.archived).map(e => (
                  <SelectItem key={e.id} value={e.id}>{e.nom} — {e.taux_horaire}€/h</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>{t('mission_titre')} *</Label>
            <Input value={form.titre} onChange={e => update('titre', e.target.value)} placeholder={t('mission_titre_placeholder')} />
          </div>
          <div>
            <Label>{t('mission_date')}</Label>
            <Input type="date" value={form.date} onChange={e => update('date', e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label>{t('mission_start')}</Label><Input type="time" value={form.heure_debut} onChange={e => update('heure_debut', e.target.value)} /></div>
            <div><Label>{t('mission_end')}</Label><Input type="time" value={form.heure_fin} onChange={e => update('heure_fin', e.target.value)} /></div>
            <div><Label>{t('mission_break')}</Label><Input type="number" min={0} step={0.25} value={form.pause_heures} onChange={e => update('pause_heures', parseFloat(e.target.value) || 0)} /></div>
          </div>
          <div className="bg-primary/10 rounded-lg p-3 flex items-center justify-between border border-primary/20">
            <span className="text-sm text-muted-foreground">{t('mission_hours_calc')}: <strong className="text-foreground">{heures.toFixed(2)}h</strong></span>
            <span className="text-lg font-bold text-primary">{formatCurrency(salaireEstime)}</span>
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm"><Checkbox checked={form.majoration_nuit} onCheckedChange={v => update('majoration_nuit', v)} />{t('mission_maj_night')}</label>
            <label className="flex items-center gap-2 text-sm"><Checkbox checked={form.majoration_dimanche} onCheckedChange={v => update('majoration_dimanche', v)} />{t('mission_maj_sunday')}</label>
            <label className="flex items-center gap-2 text-sm"><Checkbox checked={form.majoration_ferie} onCheckedChange={v => update('majoration_ferie', v)} />{t('mission_maj_holiday')}</label>
          </div>
          <div>
            <Label>{t('notes')}</Label>
            <Textarea value={form.notes} onChange={e => update('notes', e.target.value)} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t('cancel')}</Button>
          <Button onClick={handleSave} disabled={!form.etablissement_id || !form.titre}>{t('create')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}