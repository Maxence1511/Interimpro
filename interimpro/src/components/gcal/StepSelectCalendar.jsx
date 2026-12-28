import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CalendarDays, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';

export default function StepSelectCalendar({ calendars, onSelect, selectedCalendarId }) {
  const [selected, setSelected] = useState(selectedCalendarId || calendars?.find(c => c.primary)?.id || calendars?.[0]?.id || '');
  const [importAll, setImportAll] = useState(true);
  const [fromDate, setFromDate] = useState(format(new Date(Date.now() - 30 * 86400000), 'yyyy-MM-dd'));

  if (!calendars || calendars.length === 0) {
    return (
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-center gap-2 mb-4">
          <CalendarDays className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Étape 2 — Sélection du calendrier</h2>
        </div>
        <p className="text-sm text-muted-foreground">Aucun calendrier trouvé. Vérifiez que votre compte Google a accès à Google Calendar.</p>
      </div>
    );
  }

  const handleNext = () => {
    const cal = calendars.find(c => c.id === selected);
    onSelect({ calendar: cal, fromDate: importAll ? null : fromDate });
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6 space-y-5">
      <div className="flex items-center gap-2">
        <CalendarDays className="w-5 h-5 text-primary" />
        <h2 className="text-lg font-semibold text-foreground">Étape 2 — Sélection du calendrier</h2>
      </div>

      <div className="space-y-3">
        {calendars.map(cal => (
          <label key={cal.id} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${selected === cal.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'}`}>
            <input type="radio" name="calendar" value={cal.id} checked={selected === cal.id} onChange={() => setSelected(cal.id)} className="sr-only" />
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: cal.backgroundColor }} />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground text-sm">{cal.summary}</p>
              {cal.description && <p className="text-xs text-muted-foreground">{cal.description}</p>}
            </div>
            {cal.primary && <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">Principal</span>}
          </label>
        ))}

        <div className="pt-2 border-t border-border space-y-3">
          <p className="text-sm font-medium text-foreground">Période d'import</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <label className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer text-sm ${importAll ? 'border-primary bg-primary/5 text-foreground' : 'border-border text-muted-foreground'}`}>
              <input type="radio" checked={importAll} onChange={() => setImportAll(true)} className="sr-only" />
              Tout importer (90 derniers jours)
            </label>
            <label className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer text-sm ${!importAll ? 'border-primary bg-primary/5 text-foreground' : 'border-border text-muted-foreground'}`}>
              <input type="radio" checked={!importAll} onChange={() => setImportAll(false)} className="sr-only" />
              Depuis le
            </label>
            {!importAll && (
              <Input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className="max-w-[180px]" />
            )}
          </div>
        </div>

        <Button onClick={handleNext} disabled={!selected}>
          Analyser les événements <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}