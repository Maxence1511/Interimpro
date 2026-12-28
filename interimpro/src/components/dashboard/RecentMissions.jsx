import React, { useState } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { CheckCircle2, Clock, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import AdminTracker from '@/components/missions/AdminTracker';

const PAGE_SIZE = 5;

export default function RecentMissions({ missions = [], etablissements = [], onMissionClick }) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  const queryClient = useQueryClient();
  const etabMap = {};
  etablissements.forEach(e => { etabMap[e.id] = e; });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Mission.update(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: ['missions'] });
      const prev = queryClient.getQueryData(['missions']);
      queryClient.setQueryData(['missions'], old =>
        (old || []).map(m => m.id === id ? { ...m, ...data } : m)
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['missions'], ctx.prev);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['missions'] }),
  });

  const handleToggle = (id, updateData) => {
    updateMutation.mutate({ id, data: updateData });
  };

  if (missions.length === 0) {
    return (
      <div className="bg-card rounded-xl border border-border p-6 text-center">
        <CheckCircle2 className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Aucune mission réalisée</p>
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
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                {m.date_fin && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {format(new Date(m.date_fin), 'd MMM yyyy', { locale: fr })}
                  </span>
                )}
                {m.heures && <span>{m.heures.toFixed(1)}h</span>}
              </div>
              <AdminTracker mission={m} onToggle={handleToggle} />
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
        <Link to="/Missions?tab=passee" className="flex-1">
          <Button variant="ghost" size="sm" className="w-full text-primary">
            Voir toutes <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </Link>
      </div>
    </div>
  );
}