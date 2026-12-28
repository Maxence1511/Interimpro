import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import { Save, Palette, Target, Globe, X, CreditCard, CheckCircle2, ExternalLink, Calculator, RefreshCw } from 'lucide-react';
import { useTheme } from '@/lib/themeContext';
import { useAuth } from '@/lib/AuthContext';
import { useT } from '@/lib/i18n';
import { useSubscription } from '@/lib/useSubscription';
import { stripePortal } from '@/functions/stripePortal';
import { Link } from 'react-router-dom';
import DomiciliationSection from '@/components/parametres/DomiciliationSection';
import { useMemo } from 'react';
import { calculateSalaire, calculateSalaireNuit, getMajorationTotal } from '@/lib/utils';
import { getHolidays, getHolidayKey } from '@/lib/holidays';

function isNightMission(mission) {
  if (!mission.date_debut || !mission.date_fin) return false;
  const debut = new Date(mission.date_debut);
  const fin = new Date(mission.date_fin);
  return fin.toDateString() !== debut.toDateString();
}

const ACCENT_COLORS = [
  { name: 'Bleu', value: 'blue', class: 'bg-blue-500' },
  { name: 'Indigo', value: 'indigo', class: 'bg-indigo-500' },
  { name: 'Violet', value: 'violet', class: 'bg-violet-500' },
  { name: 'Pourpre', value: 'purple', class: 'bg-purple-500' },
  { name: 'Fuchsia', value: 'fuchsia', class: 'bg-fuchsia-500' },
  { name: 'Rose', value: 'rose', class: 'bg-rose-500' },
  { name: 'Rose vif', value: 'pink', class: 'bg-pink-500' },
  { name: 'Rouge', value: 'red', class: 'bg-red-500' },
  { name: 'Vermillon', value: 'rose-600', class: 'bg-rose-600' },
  { name: 'Orange', value: 'orange', class: 'bg-orange-500' },
  { name: 'Ambre', value: 'amber', class: 'bg-amber-500' },
  { name: 'Jaune', value: 'yellow', class: 'bg-yellow-400' },
  { name: 'Citron', value: 'yellow-300', class: 'bg-yellow-300' },
  { name: 'Vert lime', value: 'lime', class: 'bg-lime-500' },
  { name: 'Vert', value: 'green', class: 'bg-green-500' },
  { name: 'Émeraude', value: 'emerald', class: 'bg-emerald-500' },
  { name: 'Sarcelle', value: 'teal', class: 'bg-teal-500' },
  { name: 'Cyan', value: 'cyan', class: 'bg-cyan-500' },
  { name: 'Ciel', value: 'sky', class: 'bg-sky-500' },
  { name: 'Bleu ciel', value: 'sky-300', class: 'bg-sky-300' },
  { name: 'Ardoise', value: 'slate', class: 'bg-slate-500' },
  { name: 'Gris', value: 'gray', class: 'bg-gray-500' },
  { name: 'Zinc', value: 'zinc', class: 'bg-zinc-500' },
  { name: 'Neutre', value: 'neutral', class: 'bg-neutral-500' },
];

const LANGUES = [
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'de', label: 'Deutsch' },
  { value: 'it', label: 'Italiano' },
  { value: 'pt', label: 'Português' },
];

export default function Parametres() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { toast } = useToast();
  const { darkMode, setDarkMode, langue, setLangue, accentColor: ctxAccent, setAccentColor } = useTheme();
  const t = useT(langue);

  const [objectif, setObjectif] = useState(152);
  const [selectedColor, setSelectedColor] = useState('pink');
  const [localLangue, setLocalLangue] = useState(langue);
  const [portalLoading, setPortalLoading] = useState(false);
  const [domiciliations, setDomiciliations] = useState([]);
  const [recalcLoading, setRecalcLoading] = useState(false);
  const [recalcDone, setRecalcDone] = useState(null); // { count: number, date: Date }
  const { isSubscribed, profile: subProfile } = useSubscription();

  const { data: allMissions = [] } = useQuery({
    queryKey: ['missions', user?.email],
    queryFn: async () => {
      const all = [];
      let skip = 0;
      const limit = 200;
      while (true) {
        const batch = await base44.entities.Mission.filter({ created_by: user?.email }, '-date_debut', limit, skip);
        all.push(...batch);
        if (batch.length < limit) break;
        skip += limit;
      }
      return all;
    },
    enabled: !!user?.email,
  });

  const { data: allEtabs = [] } = useQuery({
    queryKey: ['etablissements', user?.email],
    queryFn: () => base44.entities.Etablissement.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });

  const etabMap = useMemo(() => {
    const map = {};
    allEtabs.forEach(e => { map[e.id] = e; });
    return map;
  }, [allEtabs]);

  const missionsToRecalc = useMemo(() => {
    return allMissions.filter(m =>
      m.salaire_reel == null &&
      (m.statut === 'a_venir' || m.statut === 'passee') &&
      m.heures != null && m.heures > 0 &&
      m.date_debut != null &&
      m.etablissement_id &&
      etabMap[m.etablissement_id]?.taux_horaire > 0
    );
  }, [allMissions, etabMap]);

  const handleRecalcAll = async () => {
    setRecalcLoading(true);
    const snapshot = [...missionsToRecalc];
    try {
      const updates = [];
      for (const m of snapshot) {
        const etab = etabMap[m.etablissement_id];
        if (!etab?.taux_horaire) continue;
        const dateDebut = new Date(m.date_debut);
        if (isNaN(dateDebut.getTime())) continue;

        const majNuit = isNightMission(m);
        const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

        const holidaysDebut = getHolidays(dateDebut.getFullYear(), 'fr');
        const majDimancheJ1 = dateDebut.getDay() === 0;
        const majFerieJ1 = !!holidaysDebut[keyOf(dateDebut)];

        let majDimancheJ2 = false;
        let majFerieJ2 = false;
        let salaire;
        let majTotal;

        if (majNuit && m.date_fin) {
          const dateFin = new Date(m.date_fin);
          const holidaysFin = getHolidays(dateFin.getFullYear(), 'fr');
          majDimancheJ2 = dateFin.getDay() === 0;
          majFerieJ2 = !!holidaysFin[keyOf(dateFin)];

          // Calcul proportionnel : chaque tranche avec ses propres majorations
          const result = calculateSalaireNuit(
            dateDebut, dateFin, parseFloat(m.pause_heures) || 1, etab.taux_horaire,
            true, majDimancheJ1, majFerieJ1,
            true, majDimancheJ2, majFerieJ2,
          );
          salaire = Math.round(result.salaireTotal * 100) / 100;
          majTotal = getMajorationTotal(true, majDimancheJ1, majFerieJ1); // J1 pour compatibilité
        } else {
          majTotal = getMajorationTotal(majNuit, majDimancheJ1, majFerieJ1);
          const heures = parseFloat(m.heures) || 0;
          salaire = Math.round(calculateSalaire(heures, etab.taux_horaire, majTotal) * 100) / 100;
        }

        updates.push({
          id: m.id,
          majoration_nuit: majNuit,
          majoration_dimanche: majDimancheJ1 || majDimancheJ2,
          majoration_ferie: majFerieJ1 || majFerieJ2,
          maj_j2_dimanche: majDimancheJ2,
          maj_j2_ferie: majFerieJ2,
          taux_majoration: majTotal,
          salaire_estime: salaire,
        });
      }

      // bulkUpdate par lots de 100
      const BATCH = 100;
      for (let i = 0; i < updates.length; i += BATCH) {
        await base44.entities.Mission.bulkUpdate(updates.slice(i, i + BATCH));
      }

      queryClient.invalidateQueries({ queryKey: ['missions'] });
      setRecalcDone({ count: updates.length, date: new Date() });
    } catch (e) {
      console.error('Recalcul error:', e);
      toast({ title: 'Erreur lors du recalcul', description: e.message || String(e), variant: 'destructive' });
    } finally {
      setRecalcLoading(false);
    }
  };

  const { data: prefs = [] } = useQuery({
    queryKey: ['userprefs', user?.email],
    queryFn: () => base44.entities.UserPreferences.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });

  useEffect(() => {
    if (prefs.length > 0) {
      setObjectif(prefs[0].objectif_heures_mensuel || 152);
      setSelectedColor(prefs[0].couleur_theme || ctxAccent || 'pink');
      setLocalLangue(prefs[0].langue || 'fr');
      setDomiciliations(prefs[0].domiciliations || []);
    }
  }, [prefs]);

  useEffect(() => { setLocalLangue(langue); }, [langue]);

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (prefs.length > 0) return base44.entities.UserPreferences.update(prefs[0].id, data);
      return base44.entities.UserPreferences.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userprefs'] });
      toast({
        title: t('params_saved'),
        duration: 3000,
        action: (
          <button className="rounded-md border border-transparent p-1 hover:bg-accent" onClick={() => {}}>
            <X className="w-4 h-4" />
          </button>
        ),
      });
    },
  });

  const handleManageBilling = async () => {
    setPortalLoading(true);
    try {
      const res = await stripePortal({ returnUrl: window.location.href });
      if (res.data?.url) {
        window.open(res.data.url, '_blank');
      } else {
        toast({ title: 'Erreur', description: res.data?.error || 'Impossible d\'ouvrir le portail.', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'Erreur', description: e.message, variant: 'destructive' });
    }
    setPortalLoading(false);
  };

  const handleSave = () => {
    setLangue(localLangue);
    setAccentColor(selectedColor);
    saveMutation.mutate({
      objectif_heures_mensuel: parseFloat(objectif) || 151.67,
      couleur_theme: selectedColor,
      mode_sombre: darkMode,
      langue: localLangue,
      domiciliations,
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-2xl font-bold text-foreground">{t('params_title')}</h1>

      {/* Apparence */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-center gap-2 mb-5">
          <Palette className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">{t('params_appearance')}</h2>
        </div>

        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="font-medium text-foreground">{t('params_dark_mode')}</p>
            <p className="text-sm text-muted-foreground">{t('params_dark_mode_desc')}</p>
          </div>
          <Switch checked={darkMode} onCheckedChange={setDarkMode} />
        </div>

        <div>
          <Label className="mb-3 block">{t('params_color')} ({ACCENT_COLORS.length})</Label>
          <div className="grid grid-cols-8 gap-2">
            {ACCENT_COLORS.map(c => (
              <button
                key={c.value}
                onClick={() => setSelectedColor(c.value)}
                title={c.name}
                className={`w-8 h-8 rounded-lg ${c.class} transition-all ${
                  selectedColor === c.value ? 'ring-2 ring-offset-2 ring-offset-card ring-foreground scale-110' : 'hover:scale-105'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Objectifs */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-center gap-2 mb-5">
          <Target className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">{t('params_objectives')}</h2>
        </div>
        <div className="space-y-3">
          <Label>{t('params_hours_goal')}</Label>
          <Input type="number" min={0} step={0.5} value={objectif} onChange={e => setObjectif(e.target.value)} className="max-w-[200px]" />
        </div>
      </div>

      {/* Langue */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-center gap-2 mb-5">
          <Globe className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">{t('params_language')}</h2>
        </div>
        <div className="space-y-3">
          <Label>{t('params_language_desc')}</Label>
          <Select value={localLangue} onValueChange={setLocalLangue}>
            <SelectTrigger className="max-w-[250px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUES.map(l => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Domiciliation */}
      <DomiciliationSection domiciliations={domiciliations} onChange={setDomiciliations} />

      {/* Données & Calculs */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-center gap-2 mb-5">
          <Calculator className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Données & Calculs</h2>
        </div>
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Recalcule les salaires estimés de toutes les missions non pointées en appliquant les majorations correctes (nuit +25%, dimanche +50%, férié +100%).
          </p>
          <p className="text-xs text-muted-foreground">{missionsToRecalc.length} mission(s) concernée(s)</p>
          {recalcDone && (
            <div className="flex items-center gap-2 text-sm text-green-500 bg-green-500/10 border border-green-500/20 rounded-lg px-3 py-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{recalcDone.count} mission(s) réinitialisée(s) le {recalcDone.date.toLocaleDateString('fr-FR')} à {recalcDone.date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          )}
          <Button
            variant="outline"
            onClick={handleRecalcAll}
            disabled={recalcLoading || missionsToRecalc.length === 0}
          >
            {recalcLoading
              ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              : <Calculator className="w-4 h-4 mr-2" />}
            {recalcLoading ? 'Recalcul en cours...' : 'Recalculer les salaires estimés'}
          </Button>
        </div>
      </div>

      {/* Abonnement */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-center gap-2 mb-5">
          <CreditCard className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Abonnement</h2>
        </div>
        {isSubscribed ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-green-500">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-sm font-medium">
                Abonnement {subProfile?.subscription_plan === 'annual' ? 'annuel' : 'mensuel'} actif
              </span>
            </div>
            <Button variant="outline" onClick={handleManageBilling} disabled={portalLoading}>
              <ExternalLink className="w-4 h-4 mr-2" />
              {portalLoading ? 'Chargement...' : 'Gérer mon abonnement'}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Vous n'avez pas d'abonnement actif.</p>
            <Button asChild>
              <Link to="/Pricing">
                <CreditCard className="w-4 h-4 mr-2" />
                Voir les offres
              </Link>
            </Button>
          </div>
        )}
      </div>

      <Button onClick={handleSave} className="w-full" disabled={saveMutation.isPending}>
        <Save className="w-4 h-4 mr-2" />
        {t('params_save')}
      </Button>
    </div>
  );
}