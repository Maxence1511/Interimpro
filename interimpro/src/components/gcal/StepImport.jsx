import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { CheckCircle2, XCircle, RefreshCw, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { calcHeures, detectMajorations } from '@/lib/googleCalendarMock';
import { format } from 'date-fns';

function buildMissionData(event, etab, creneau) {
  const pauseH = creneau?.pause_minutes != null ? creneau.pause_minutes / 60 : 1;
  const heures = calcHeures(event, pauseH);
  const { nuit, dimanche } = detectMajorations(event);
  const tauxBase = etab?.taux_horaire || 0;
  const tauxMaj = nuit ? 25 : dimanche ? 30 : 0;
  const salaire = tauxBase * heures * (1 + tauxMaj / 100);
  const now = new Date();
  const debut = event.start?.dateTime ? new Date(event.start.dateTime) : null;
  const statut = debut && debut < now ? 'passee' : 'a_venir';

  return {
    titre: etab?.type || 'Mission importée',
    etablissement_id: etab?.id || '',
    date_debut: event.start?.dateTime || null,
    date_fin: event.end?.dateTime || null,
    heures: heures || 0,
    pause_heures: pauseH,
    majoration_nuit: nuit,
    majoration_dimanche: dimanche,
    taux_majoration: tauxMaj,
    salaire_estime: Math.round(salaire * 100) / 100,
    notes: event.description || '',
    statut,
    source: 'google_calendar',
    google_calendar_event_id: event.id,
    google_calendar_synced_at: new Date().toISOString(),
  };
}

export default function StepImport({ toImport, onDone, onReset }) {
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState(null);
  const [running, setRunning] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!running) runImport();
  }, []);

  const runImport = async () => {
    setRunning(true);
    const success = [];
    const errors = [];

    for (let i = 0; i < toImport.length; i++) {
      const { event, match, creneau } = toImport[i];
      try {
        const data = buildMissionData(event, match, creneau);
        await base44.entities.Mission.create(data);
        success.push({ event, etab: match });
      } catch (err) {
        errors.push({ event, error: err.message });
      }
      setProgress(Math.round(((i + 1) / toImport.length) * 100));
      await new Promise(r => setTimeout(r, 120));
    }

    queryClient.invalidateQueries({ queryKey: ['missions'] });
    setResults({ success, errors });
    setRunning(false);
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6 space-y-5">
      <h2 className="text-lg font-semibold text-foreground">Étape 4 — Import en cours</h2>

      {!results ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Import des missions...</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} className="h-3" />
          <p className="text-xs text-muted-foreground">Ne fermez pas cette page pendant l'import.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 text-center">
              <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-2" />
              <p className="text-2xl font-bold text-green-400">{results.success.length}</p>
              <p className="text-sm text-muted-foreground">Mission{results.success.length > 1 ? 's' : ''} importée{results.success.length > 1 ? 's' : ''}</p>
            </div>
            <div className={`${results.errors.length > 0 ? 'bg-red-500/10 border-red-500/20' : 'bg-accent/30 border-border'} border rounded-lg p-4 text-center`}>
              <XCircle className={`w-8 h-8 mx-auto mb-2 ${results.errors.length > 0 ? 'text-red-400' : 'text-muted-foreground/40'}`} />
              <p className={`text-2xl font-bold ${results.errors.length > 0 ? 'text-red-400' : 'text-muted-foreground'}`}>{results.errors.length}</p>
              <p className="text-sm text-muted-foreground">Erreur{results.errors.length > 1 ? 's' : ''}</p>
            </div>
          </div>

          {results.success.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Missions créées</p>
              <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                {results.success.map(({ event, etab }) => (
                  <div key={event.id} className="flex items-center gap-2 text-sm bg-green-500/5 border border-green-500/10 rounded-lg px-3 py-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                    <span className="text-foreground truncate">{event.summary}</span>
                    <span className="text-muted-foreground text-xs ml-auto flex-shrink-0">→ {etab.nom}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {results.errors.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Erreurs</p>
              <div className="space-y-1">
                {results.errors.map(({ event, error }) => (
                  <div key={event.id} className="flex items-center gap-2 text-sm bg-red-500/5 border border-red-500/10 rounded-lg px-3 py-1.5">
                    <XCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                    <span className="text-foreground truncate">{event.summary}</span>
                    <span className="text-red-400 text-xs ml-auto flex-shrink-0">{error}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button onClick={onDone} className="flex-1">
              <CheckCircle2 className="w-4 h-4 mr-2" /> Voir mes missions
            </Button>
            <Button variant="outline" onClick={onReset} className="flex-1">
              <RefreshCw className="w-4 h-4 mr-2" /> Nouvel import
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}