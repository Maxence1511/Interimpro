import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Euro, Clock, Target, ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import MetricCard from '@/components/dashboard/MetricCard';
import UpcomingMissions from '@/components/dashboard/UpcomingMissions';
import RecentMissions from '@/components/dashboard/RecentMissions';
import MissionDetailModal from '@/components/missions/MissionDetailModal';
import { formatCurrency } from '@/lib/utils';
import TauxAjustementAlert from '@/components/missions/TauxAjustementAlert';
import { useTheme } from '@/lib/themeContext';
import { useAuth } from '@/lib/AuthContext';
import { useT } from '@/lib/i18n';
import { format, addMonths, subMonths, isSameMonth, isSameYear } from 'date-fns';
import { fr, enUS, es, de, it, pt } from 'date-fns/locale';

const DATE_LOCALES = { fr, en: enUS, es, de, it, pt };

function VariationBadge({ current, previous, unit = '€', formatter }) {
  if (previous === 0 && current === 0) return null;
  const diff = current - previous;
  if (diff === 0) return (
    <span className="flex items-center gap-0.5 text-xs text-muted-foreground mt-1">
      <Minus className="w-3 h-3" /> Stable
    </span>
  );
  const positive = diff > 0;
  const label = formatter ? formatter(Math.abs(diff)) : `${Math.abs(diff).toFixed(unit === 'h' ? 1 : 2)}${unit}`;
  return (
    <span className={`flex items-center gap-0.5 text-xs mt-1 font-medium ${positive ? 'text-green-500' : 'text-red-400'}`}>
      {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
      {positive ? '+' : '-'}{label} vs mois préc.
    </span>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { langue } = useTheme();
  const t = useT(langue);
  const dateLocale = DATE_LOCALES[langue] || fr;

  const [viewDate, setViewDate] = useState(new Date());
  const [detailMission, setDetailMission] = useState(null);
  const now = new Date();
  const isCurrentMonth = isSameMonth(viewDate, now) && isSameYear(viewDate, now);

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

  const { data: prefs = [] } = useQuery({
    queryKey: ['userprefs', user?.email],
    queryFn: () => base44.entities.UserPreferences.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });

  const objectif = prefs[0]?.objectif_heures_mensuel || 152;

  const getMissionsForMonth = (date) => missions.filter(m => {
    if (!m.date_debut) return false;
    if (m.statut === 'en_attente') return false;
    const d = new Date(m.date_debut);
    return d.getMonth() === date.getMonth() && d.getFullYear() === date.getFullYear();
  });

  const thisMonthMissions = useMemo(() => getMissionsForMonth(viewDate), [missions, viewDate]);
  const prevMonthMissions = useMemo(() => getMissionsForMonth(subMonths(viewDate, 1)), [missions, viewDate]);

  const getSalaire = (m) => m.salaire_reel != null ? m.salaire_reel : (m.salaire_estime || 0);
  const totalRevenu = thisMonthMissions.reduce((sum, m) => sum + getSalaire(m), 0);
  const totalHeures = thisMonthMissions.reduce((sum, m) => sum + (m.heures || 0), 0);
  const prevRevenu = prevMonthMissions.reduce((sum, m) => sum + getSalaire(m), 0);
  const prevHeures = prevMonthMissions.reduce((sum, m) => sum + (m.heures || 0), 0);
  const pourcentage = Math.min(100, Math.round((totalHeures / objectif) * 100));

  // À venir : du plus proche (imminent) au plus lointain
  const upcoming = missions
    .filter(m => m.statut === 'a_venir')
    .sort((a, b) => new Date(b.date_debut) - new Date(a.date_debut));

  // Passées : de la plus récente à la plus ancienne
  const recent = missions
    .filter(m => m.statut === 'passee')
    .sort((a, b) => new Date(b.date_fin || b.date_debut) - new Date(a.date_fin || a.date_debut));

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t('dashboard_title')}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{t('dashboard_subtitle')}</p>
      </div>

      {/* Alerts */}
      <TauxAjustementAlert etablissements={etablissements} missions={missions} />

      {/* Month navigator */}
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setViewDate(d => subMonths(d, 1))}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <span className="text-sm font-semibold text-foreground min-w-[120px] text-center capitalize">
          {format(viewDate, 'MMMM yyyy', { locale: dateLocale })}
        </span>
        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setViewDate(d => addMonths(d, 1))}>
          <ChevronRight className="w-4 h-4" />
        </Button>
        {!isCurrentMonth && (
          <Button variant="ghost" size="sm" className="text-primary text-xs h-8" onClick={() => setViewDate(new Date())}>
            Mois actuel
          </Button>
        )}
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Revenus */}
        <div className="bg-card rounded-xl p-5 border-l-4 border-primary border border-border">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t('dashboard_revenue')}</p>
              <p className="text-2xl font-bold text-foreground mt-1">{formatCurrency(totalRevenu)}</p>
              <VariationBadge current={totalRevenu} previous={prevRevenu} formatter={formatCurrency} />
            </div>
            <div className="p-2.5 rounded-lg" style={{ background: 'hsl(var(--primary) / 0.12)' }}>
              <Euro className="w-5 h-5" style={{ color: 'hsl(var(--primary))' }} />
            </div>
          </div>
        </div>

        {/* Heures */}
        <div className="bg-card rounded-xl p-5 border-l-4 border border-border" style={{ borderLeftColor: 'hsl(var(--primary-muted))' }}>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t('dashboard_hours')}</p>
              <p className="text-2xl font-bold text-foreground mt-1">{totalHeures.toFixed(1)}h</p>
              <VariationBadge current={totalHeures} previous={prevHeures} unit="h" formatter={v => `${v.toFixed(1)}h`} />
            </div>
            <div className="p-2.5 rounded-lg" style={{ background: 'hsl(var(--primary-muted) / 0.15)' }}>
              <Clock className="w-5 h-5" style={{ color: 'hsl(var(--primary-muted))' }} />
            </div>
          </div>
        </div>

        {/* Objectif */}
        <div className="bg-card rounded-xl p-5 border-l-4 border border-border" style={{ borderLeftColor: 'hsl(var(--primary-light))' }}>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t('dashboard_objective')}</p>
              <p className="text-2xl font-bold text-foreground mt-1">{pourcentage}%</p>
              <p className="text-xs text-muted-foreground mt-1">{totalHeures.toFixed(1)}h / {objectif}h</p>
              <Progress value={pourcentage} className="mt-2 h-2" />
            </div>
            <div className="p-2.5 rounded-lg" style={{ background: 'hsl(var(--primary-light) / 0.15)' }}>
              <Target className="w-5 h-5" style={{ color: 'hsl(var(--primary-light))' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Missions sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="flex flex-col">
          <h2 className="text-lg font-semibold text-foreground mb-3">{t('dashboard_upcoming')}</h2>
          <div className="flex-1 min-h-[320px]">
            <UpcomingMissions missions={upcoming} etablissements={etablissements} onMissionClick={setDetailMission} />
          </div>
        </div>
        <div className="flex flex-col">
          <h2 className="text-lg font-semibold text-foreground mb-3">{t('dashboard_recent')}</h2>
          <div className="flex-1 min-h-[320px]">
            <RecentMissions missions={recent} etablissements={etablissements} onMissionClick={setDetailMission} />
          </div>
        </div>
      </div>

      <MissionDetailModal
        open={!!detailMission}
        mission={detailMission}
        etab={etablissements.find(e => e.id === detailMission?.etablissement_id)}
        onClose={() => setDetailMission(null)}
        onEdit={() => setDetailMission(null)}
      />

      {/* Disclaimer légal */}
      <div className="flex items-start gap-2 border border-border rounded-lg px-4 py-3 text-xs text-muted-foreground bg-muted/30">
        <span className="leading-none mt-0.5 shrink-0">⚠️</span>
        <p>
          <strong>Estimations indicatives uniquement.</strong> Les résultats affichés (salaires, heures, revenus) sont des simulations basées sur les données que vous saisissez. Cet outil ne constitue pas un conseil financier, comptable ou juridique. L'utilisateur reste seul responsable de l'utilisation des résultats.
        </p>
      </div>
    </div>
  );
}