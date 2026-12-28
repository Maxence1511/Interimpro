import React, { useState } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { CalendarDays, Clock, Euro, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const PAGE_SIZE = 5;

export default function UpcomingMissions({ missions = [], etablissements = [], onMissionClick }) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  const etabMap = {};
  etablissements.forEach(e => { etabMap[e.id] = e; });

  if (missions.length === 0) {
    return (
      <div className="bg-card rounded-xl border border-border p-6 text-center">
        <CalendarDays className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Aucune mission à venir</p>
      </div>
    );
  }

  const shown = missions.slice(0, visible);

  return (
    <div className="space-y-2">
      {shown.map(m => {
        const etab = etabMap[m.etablissement_id];
        return (
          <div key={m.id} className="bg-card rounded-xl border border-border p-4 hover:border-primary/30 transition-colors h-[88px] flex flex-col justify-between cursor-pointer" onClick={() => onMissionClick?.(m)}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground truncate">{m.titre}</p>
                <p className="text-xs text-muted-foreground truncate">{etab?.nom}</p>
              </div>
              <p className="text-base font-bold text-primary whitespace-nowrap">{formatCurrency(m.salaire_estime)}</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              {m.date_debut && (
                <span className="flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5" />
                  {format(new Date(m.date_debut), 'd MMM yyyy', { locale: fr })}
                </span>
              )}
              {m.heures && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {m.heures.toFixed(1)}h
                </span>
              )}
            </div>
          </div>
        );
      })}

      <div className="flex items-center gap-2 pt-1">
        {visible < missions.length && (
          <Button variant="outline" size="sm" onClick={() => setVisible(v => v + PAGE_SIZE)} className="flex-1">
            Voir 5 de plus ({missions.length - visible} restantes)
          </Button>
        )}
        <Link to="/Missions?tab=a_venir" className="flex-1">
          <Button variant="ghost" size="sm" className="w-full text-primary">
            Voir toutes <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </Link>
      </div>
    </div>
  );
}