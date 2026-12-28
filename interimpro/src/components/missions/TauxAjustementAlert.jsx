import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { TrendingUp, X, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';

const STORAGE_KEY = 'taux_ajustement_dismissed';

export default function TauxAjustementAlert({ etablissements, missions }) {
  const queryClient = useQueryClient();
  const [dismissed, setDismissed] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, taux }) => base44.entities.Etablissement.update(id, { taux_horaire: taux }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['etablissements'] }),
  });

  const suggestions = etablissements
    .filter(e => !dismissed.includes(e.id))
    .map(e => {
      // On inclut TOUTES les missions avec salaire réel et heures connues
      const missionsEtab = missions.filter(
        m => m.etablissement_id === e.id && m.salaire_reel != null && m.heures > 0
      );
      if (missionsEtab.length < 3) return null;

      // Pour chaque mission, on reconstitue le taux de base en retirant les majorations
      // taux_base = salaire_reel / (heures × (1 + taux_majoration/100))
      const tauxDeBase = missionsEtab.map(m => {
        const coeff = 1 + (m.taux_majoration || 0) / 100;
        return m.salaire_reel / (m.heures * coeff);
      });

      const tauxMoyen = tauxDeBase.reduce((s, t) => s + t, 0) / tauxDeBase.length;
      const tauxArrondi = Math.round(tauxMoyen * 100) / 100;
      const diff = Math.abs(tauxArrondi - e.taux_horaire);
      if (diff < 0.5) return null; // pas de suggestion si écart < 0.50€

      // Taux brut moyen (toutes majorations incluses) pour info
      const tauxBrut = Math.round(
        missionsEtab.reduce((s, m) => s + m.salaire_reel / m.heures, 0) / missionsEtab.length * 100
      ) / 100;

      return { etab: e, tauxBase: tauxArrondi, tauxBrut, count: missionsEtab.length };
    })
    .filter(Boolean);

  if (suggestions.length === 0) return null;

  return (
    <div className="space-y-3">
      {suggestions.map(({ etab, tauxBase, tauxBrut, count }) => (
        <div key={etab.id} className="flex items-start gap-3 bg-primary/5 border border-primary/20 rounded-xl p-4">
          <TrendingUp className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground text-sm">{etab.nom}</p>
            <p className="text-sm text-muted-foreground mt-0.5">
              Basé sur {count} salaires réels :
            </p>
            <div className="mt-1.5 flex flex-wrap gap-3 text-xs">
              <span>
                Taux de base reconstitué :{' '}
                <span className="font-semibold text-foreground">{tauxBase}€/h</span>
              </span>
              <span className="text-muted-foreground/60">·</span>
              <span>
                Taux brut moyen (majorations incluses) :{' '}
                <span className="font-semibold text-foreground">{tauxBrut}€/h</span>
              </span>
              <span className="text-muted-foreground/60">·</span>
              <span>
                Actuellement configuré :{' '}
                <span className="font-semibold text-foreground">{etab.taux_horaire}€/h</span>
              </span>
            </div>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <Button
              size="sm"
              onClick={() => updateMutation.mutate({ id: etab.id, taux: tauxBase })}
              disabled={updateMutation.isPending}
            >
              <Check className="w-3.5 h-3.5 mr-1" /> Mettre à jour
            </Button>
            <Button size="sm" variant="ghost" onClick={() => {
                const next = [...dismissed, etab.id];
                setDismissed(next);
                localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
              }}>
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}