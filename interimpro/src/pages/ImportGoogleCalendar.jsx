import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { Calendar, X, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import StepConnexion from '@/components/gcal/StepConnexion';
import StepSelectCalendar from '@/components/gcal/StepSelectCalendar';
import StepAnalyse from '@/components/gcal/StepAnalyse';
import StepImport from '@/components/gcal/StepImport';
import SyncPanel from '@/components/gcal/SyncPanel';
import { useAuth } from '@/lib/AuthContext';
import { CheckCircle2 } from 'lucide-react';

export default function ImportGoogleCalendar() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Inline steps state
  const [account, setAccount] = useState(null);
  const [calendars, setCalendars] = useState([]);
  const [connected, setConnected] = useState(false);

  // Import modal state
  const [changingCalendar, setChangingCalendar] = useState(false);
  const [fromDate, setFromDate] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [toImport, setToImport] = useState([]);
  const [importStep, setImportStep] = useState(0); // 0=analyse, 1=import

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

  const { data: syncs = [] } = useQuery({
    queryKey: ['gcal_sync'],
    queryFn: () => base44.entities.GoogleCalendarSync.list('-last_sync_at', 1),
  });

  const syncConfig = syncs[0] || null;

  const saveCalendarMutation = useMutation({
    mutationFn: async (calendar) => {
      const data = { calendar_id: calendar.id, calendar_name: calendar.summary };
      if (syncConfig) return base44.entities.GoogleCalendarSync.update(syncConfig.id, data);
      return base44.entities.GoogleCalendarSync.create(data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['gcal_sync'] }),
  });

  const handleConnect = (acc, cals) => {
    setAccount(acc);
    setCalendars(cals);
    setConnected(true);
  };

  const handleCalendarSelect = ({ calendar }) => {
    saveCalendarMutation.mutate(calendar);
    setChangingCalendar(false);
  };

  const handleLaunchImport = () => {
    setImportStep(0);
    setToImport([]);
    setModalOpen(true);
  };

  const handleImport = (items) => {
    setToImport(items);
    setImportStep(1);
  };

  const handleDone = () => {
    setModalOpen(false);
    navigate('/Missions');
  };

  // Find the currently saved calendar object (to pass to StepSelectCalendar)
  const savedCalendar = calendars.find(c => c.id === syncConfig?.calendar_id);

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-xl">
            <Calendar className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Import & Sync Google Calendar</h1>
            <p className="text-sm text-muted-foreground">Connectez votre agenda et choisissez le calendrier de vos missions</p>
          </div>
        </div>
        {connected && syncConfig?.calendar_id && (
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground whitespace-nowrap">Depuis le</span>
              <Input
                type="date"
                value={fromDate}
                onChange={e => setFromDate(e.target.value)}
                className="h-8 text-sm w-[140px]"
              />
              {fromDate && (
                <button onClick={() => setFromDate('')} className="text-xs text-muted-foreground hover:text-foreground underline whitespace-nowrap">Tout</button>
              )}
            </div>
            <Button onClick={handleLaunchImport}>
              <Play className="w-4 h-4 mr-2" /> Lancer l'import
            </Button>
          </div>
        )}
      </div>

      {/* Connexion + Calendrier dans un seul bloc */}
      <div className="bg-card rounded-xl border border-border p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-foreground">Connexion Google Calendar</p>
          <StepConnexion onConnect={handleConnect} onDisconnect={() => { setConnected(false); setCalendars([]); setAccount(null); }} />
        </div>


        {connected && calendars.length > 0 && (
          <div className="border-t border-border pt-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Calendrier des missions</p>
              {syncConfig?.calendar_id && !changingCalendar && (
                <button onClick={() => setChangingCalendar(true)} className="text-xs text-muted-foreground hover:text-foreground underline">Changer</button>
              )}
            </div>
            <div className="space-y-1.5">
              {(syncConfig?.calendar_id && !changingCalendar
                ? calendars.filter(cal => cal.id === syncConfig.calendar_id)
                : calendars
              ).map(cal => (
                <button
                  key={cal.id}
                  onClick={() => handleCalendarSelect({ calendar: cal })}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg border text-left transition-colors ${
                    syncConfig?.calendar_id === cal.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'
                  }`}
                >
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: cal.backgroundColor }} />
                  <span className="flex-1 text-sm text-foreground truncate">{cal.summary}</span>
                  {cal.primary && <span className="text-[10px] bg-accent text-muted-foreground px-1.5 py-0.5 rounded">Principal</span>}
                  {syncConfig?.calendar_id === cal.id && <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sync panel (always visible once a calendar is saved) */}
      {syncConfig?.calendar_id && (
        <SyncPanel calendarName={syncConfig.calendar_name} calendarId={syncConfig.calendar_id} />
      )}

      {/* Import modal (steps Analyse + Import only) */}
      <Dialog open={modalOpen} onOpenChange={(v) => { if (!v) setModalOpen(false); }}>
        <DialogContent className="max-w-3xl w-full max-h-[90vh] overflow-y-auto p-0 gap-0">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border sticky top-0 bg-card z-10">
            <h3 className="font-semibold text-foreground">
              {importStep === 0 ? 'Analyse des événements' : 'Import en cours'}
            </h3>
            <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-6">
            {importStep === 0 && (
              <StepAnalyse
                calendar={savedCalendar || { id: syncConfig?.calendar_id, summary: syncConfig?.calendar_name }}
                fromDate={fromDate || null}
                etablissements={etablissements}
                existingMissions={missions}
                onImport={handleImport}
              />
            )}
            {importStep === 1 && (
              <StepImport
                toImport={toImport}
                onDone={handleDone}
                onReset={() => setImportStep(0)}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}