import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import TauxAjustementAlert from '@/components/missions/TauxAjustementAlert';
import { ChevronLeft, ChevronRight, Euro, Clock, Briefcase, Car, MapPin, Info, Loader2, AlertTriangle, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { format, subMonths, addMonths } from 'date-fns';
import { fr, enUS, es, de, it, pt } from 'date-fns/locale';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { formatCurrency } from '@/lib/utils';
import MetricCard from '@/components/dashboard/MetricCard';
import { useTheme } from '@/lib/themeContext';
import { useAuth } from '@/lib/AuthContext';
import { useMemo as _useMemo } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

// --- Frais kilométriques ---
const BAREME = [
  { puissance: '3CV et moins', tranches: [{ max: 3000, taux: 0.529 }, { max: 6000, taux: 0.316, fixe: 643 }, { max: Infinity, taux: 0.370 }] },
  { puissance: '4CV',          tranches: [{ max: 3000, taux: 0.606 }, { max: 6000, taux: 0.340, fixe: 799 }, { max: Infinity, taux: 0.407 }] },
  { puissance: '5CV',          tranches: [{ max: 3000, taux: 0.636 }, { max: 6000, taux: 0.357, fixe: 837 }, { max: Infinity, taux: 0.427 }] },
  { puissance: '6CV',          tranches: [{ max: 3000, taux: 0.665 }, { max: 6000, taux: 0.374, fixe: 876 }, { max: Infinity, taux: 0.447 }] },
  { puissance: '7CV et plus',  tranches: [{ max: 3000, taux: 0.697 }, { max: 6000, taux: 0.394, fixe: 919 }, { max: Infinity, taux: 0.470 }] },
];
function calcIndemnite(km, baremeIndex) {
  const b = BAREME[baremeIndex].tranches;
  if (km <= b[0].max) return km * b[0].taux;
  if (km <= b[1].max) return km * b[1].taux + b[1].fixe;
  return km * b[2].taux;
}
function getDomicileForDate(domiciliations, date) {
  if (!domiciliations?.length) return null;
  const sorted = [...domiciliations].sort((a, b) => new Date(b.date_debut) - new Date(a.date_debut));
  return sorted.find(d => d.date_debut <= date) || sorted[sorted.length - 1];
}
async function geocodeQuery(query) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1&countrycodes=fr`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers: { 'Accept-Language': 'fr', 'User-Agent': 'InterimPro/1.0' },
      signal: controller.signal,
    });
    const data = await res.json();
    if (!data.length) return null;
    return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

// Build a precise Nominatim query using postal code when available
function buildGeoQuery(ville, codePostal) {
  if (codePostal) return `${codePostal} ${ville}, France`;
  return `${ville}, France`;
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function useThemeColors() {
  // Read CSS variables set by themeContext
  const primary = 'hsl(var(--primary))';
  const primaryLight = 'hsl(var(--primary-light))';
  const primaryMuted = 'hsl(var(--primary-muted))';
  const primaryDark = 'hsl(var(--primary-dark))';
  return { primary, primaryLight, primaryMuted, primaryDark };
}
import { useT } from '@/lib/i18n';

const COLORS = ['#06b6d4', '#8b5cf6', '#f59e0b', '#ef4444', '#10b981', '#ec4899', '#6366f1', '#f97316'];
const DATE_LOCALES = { fr, en: enUS, es, de, it, pt };

export default function Analyses() {
  const [current, setCurrent] = useState(new Date());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const { user } = useAuth();
  const { langue } = useTheme();
  const { primary, primaryLight, primaryMuted, primaryDark } = useThemeColors();
  const t = useT(langue);
  const dateLocale = DATE_LOCALES[langue] || fr;

  // Frais km state
  const [kmAnnee, setKmAnnee] = useState(() => {
    const saved = localStorage.getItem('km_annee');
    return saved ? parseInt(saved) : new Date().getFullYear() - 1;
  });
  const [baremeIndex, setBaremeIndex] = useState(() => {
    const saved = localStorage.getItem('km_bareme');
    return saved ? parseInt(saved) : 1;
  });
  const [distances, setDistances] = useState(() => {
    try { return JSON.parse(localStorage.getItem('km_distances') || '{}'); } catch { return {}; }
  });
  const [loadingGeo, setLoadingGeo] = useState({});
  const [manualDistances, setManualDistances] = useState(() => {
    try { return JSON.parse(localStorage.getItem('km_manual') || '{}'); } catch { return {}; }
  });
  const [showDetail, setShowDetail] = useState({});
  const [resyncing, setResyncing] = useState(false);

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
  const domiciliations = prefs[0]?.domiciliations || [];

  const etabMap = useMemo(() => {
    const map = {};
    etablissements.forEach(e => { map[e.id] = e; });
    return map;
  }, [etablissements]);

  // Frais km logic
  const annees = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);
  const parEtab = useMemo(() => {
    const map = {};
    for (const m of missions) {
      if (!m.date_debut || !m.etablissement_id) continue;
      if (new Date(m.date_debut).getFullYear() !== kmAnnee) continue;
      if (!map[m.etablissement_id]) map[m.etablissement_id] = [];
      map[m.etablissement_id].push(m);
    }
    return map;
  }, [missions, kmAnnee]);
  const getDistance = (etabId) => {
    if (manualDistances[etabId] !== undefined) return parseFloat(manualDistances[etabId]) || 0;
    return distances[etabId] || 0;
  };
  const lignes = Object.entries(parEtab).map(([etabId, mList]) => {
    const etab = etabMap[etabId];
    const nbJours = mList.length;
    const distAller = getDistance(etabId);
    const kmTotal = distAller * 2 * nbJours;
    const indemnite = calcIndemnite(kmTotal, baremeIndex);
    return { etabId, etab, nbJours, distAller, kmTotal, indemnite, missions: mList };
  }).sort((a, b) => b.kmTotal - a.kmTotal);
  const totalKm = lignes.reduce((s, l) => s + l.kmTotal, 0);
  const totalIndemnite = lignes.reduce((s, l) => s + l.indemnite, 0);
  const hasDomicile = domiciliations.length > 0;

  // Persist km state to localStorage
  useEffect(() => { localStorage.setItem('km_annee', String(kmAnnee)); }, [kmAnnee]);
  useEffect(() => { localStorage.setItem('km_bareme', String(baremeIndex)); }, [baremeIndex]);
  useEffect(() => { localStorage.setItem('km_distances', JSON.stringify(distances)); }, [distances]);
  useEffect(() => { localStorage.setItem('km_manual', JSON.stringify(manualDistances)); }, [manualDistances]);

  // Auto-estimate distances — fully sequential to respect Nominatim 1 req/s limit
  const runningGeoRef = useRef(false);

  const runAutoGeo = async (etabIds, currentParEtab, currentEtabMap, currentDomiciliations, currentKmAnnee) => {
    if (runningGeoRef.current) return;
    runningGeoRef.current = true;

    let geoCache = {};
    try { geoCache = JSON.parse(localStorage.getItem('km_geo_cache') || '{}'); } catch { geoCache = {}; }
    const manualStored = JSON.parse(localStorage.getItem('km_manual') || '{}');

    for (let i = 0; i < etabIds.length; i++) {
      const etabId = etabIds[i];
      if (manualStored[etabId] !== undefined) continue;

      const etab = currentEtabMap[etabId];
      if (!etab?.ville) continue;

      const firstMission = currentParEtab[etabId]?.[0];
      if (!firstMission) continue;
      const domicile = getDomicileForDate(currentDomiciliations, firstMission.date_debut?.slice(0, 10));
      if (!domicile) continue;

      const cacheKey = `v2|${currentKmAnnee}|${etabId}|${etab.code_postal_ville || ''}|${etab.ville}|${domicile.code_postal || ''}|${domicile.ville}`;

      if (geoCache[cacheKey] !== undefined) {
        setDistances(prev => ({ ...prev, [etabId]: geoCache[cacheKey] }));
        continue;
      }

      const queryDomicile = domicile.adresse
        ? `${domicile.adresse}, ${domicile.ville}, France`
        : domicile.code_postal
          ? `${domicile.code_postal} ${domicile.ville}, France`
          : `${domicile.ville}, France`;
      const queryEtab = buildGeoQuery(etab.ville, etab.code_postal_ville);

      setLoadingGeo(prev => ({ ...prev, [etabId]: true }));

      const coordDom = await geocodeQuery(queryDomicile);
      await sleep(1200);
      const coordEtab = await geocodeQuery(queryEtab);

      if (coordDom && coordEtab) {
        const km = Math.round(distanceKm(coordDom.lat, coordDom.lon, coordEtab.lat, coordEtab.lon));
        geoCache[cacheKey] = km;
        localStorage.setItem('km_geo_cache', JSON.stringify(geoCache));
        setDistances(prev => ({ ...prev, [etabId]: km }));
      }
      setLoadingGeo(prev => ({ ...prev, [etabId]: false }));

      if (i < etabIds.length - 1) await sleep(1200);
    }

    runningGeoRef.current = false;
  };

  useEffect(() => {
    if (!hasDomicile || !missions.length || !etablissements.length) return;
    const etabIds = Object.keys(parEtab);
    if (!etabIds.length) return;
    // Always reset the lock when dependencies change so we don't get stuck
    runningGeoRef.current = false;
    runAutoGeo(etabIds, parEtab, etabMap, domiciliations, kmAnnee);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kmAnnee, JSON.stringify(Object.keys(parEtab).sort()), JSON.stringify(domiciliations), JSON.stringify(etablissements.map(e => ({ id: e.id, ville: e.ville, cp: e.code_postal_ville }))), hasDomicile, missions.length]);

  const handleResyncDistances = async () => {
    if (!hasDomicile) return;
    setResyncing(true);
    localStorage.removeItem('km_geo_cache');
    setDistances({});
    runningGeoRef.current = false;
    const etabIds = Object.keys(parEtab);
    await runAutoGeo(etabIds, parEtab, etabMap, domiciliations, kmAnnee);
    setResyncing(false);
  };

  const handleAutoDistance = async (etabId) => {
    const etab = etabMap[etabId];
    if (!etab) return;
    const firstMission = parEtab[etabId][0];
    const domicile = getDomicileForDate(domiciliations, firstMission?.date_debut?.slice(0, 10));
    if (!domicile) return;
    setLoadingGeo(prev => ({ ...prev, [etabId]: true }));
    // Pour le domicile : utiliser adresse complète si dispo, sinon code postal + ville, sinon ville seule
    const queryDomicile = domicile.adresse
      ? `${domicile.adresse}, ${domicile.ville}, France`
      : domicile.code_postal
        ? `${domicile.code_postal} ${domicile.ville}, France`
        : `${domicile.ville}, France`;
    const queryEtab = etab.ville
      ? buildGeoQuery(etab.ville, etab.code_postal_ville)
      : `${etab.nom}${etab.type ? ` ${etab.type}` : ''}, France`;
    const [coordDom, coordEtab] = await Promise.all([
      geocodeQuery(queryDomicile),
      geocodeQuery(queryEtab),
    ]);
    if (coordDom && coordEtab) {
      const km = Math.round(distanceKm(coordDom.lat, coordDom.lon, coordEtab.lat, coordEtab.lon));
      setDistances(prev => ({ ...prev, [etabId]: km }));
    }
    setLoadingGeo(prev => ({ ...prev, [etabId]: false }));
  };

  const currentMonth = current.getMonth();
  const currentYear = current.getFullYear();

  const monthMissions = missions.filter(m => {
    if (!m.date_debut) return false;
    const d = new Date(m.date_debut);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  const monthRevenu = monthMissions.reduce((s, m) => s + (m.salaire_estime || 0), 0);
  const monthHeures = monthMissions.reduce((s, m) => s + (m.heures || 0), 0);

  // Bar chart: 12 months of selected year
  const barData = useMemo(() => {
    const data = [];
    for (let month = 0; month < 12; month++) {
      const d = new Date(selectedYear, month, 1);
      const mMissions = missions.filter(mi => {
        if (!mi.date_debut) return false;
        const dd = new Date(mi.date_debut);
        return dd.getMonth() === month && dd.getFullYear() === selectedYear;
      });
      data.push({
        name: format(d, 'MMM', { locale: dateLocale }),
        heures: Math.round(mMissions.reduce((s, mi) => s + (mi.heures || 0), 0) * 10) / 10,
        revenus: Math.round(mMissions.reduce((s, mi) => s + (mi.salaire_estime || 0), 0)),
      });
    }
    return data;
  }, [missions, selectedYear, dateLocale]);

  const pieData = useMemo(() => {
    const map = {};
    monthMissions.forEach(m => {
      const name = etabMap[m.etablissement_id]?.nom || 'Autre';
      map[name] = (map[name] || 0) + (m.heures || 0);
    });
    return Object.entries(map).map(([name, value]) => ({ name, value: Math.round(value * 10) / 10 }));
  }, [monthMissions]);

  const yearMissions = missions.filter(m => {
    if (!m.date_debut) return false;
    return new Date(m.date_debut).getFullYear() === selectedYear;
  });
  const yearRevenu = yearMissions.reduce((s, m) => s + (m.salaire_estime || 0), 0);
  const yearRevenuReel = yearMissions.filter(m => m.salaire_reel != null).reduce((s, m) => s + m.salaire_reel, 0);
  const monthRevenuReel = monthMissions.filter(m => m.salaire_reel != null).reduce((s, m) => s + m.salaire_reel, 0);
  const yearHeures = yearMissions.reduce((s, m) => s + (m.heures || 0), 0);

  const tooltipStyle = {
    background: 'hsl(var(--card))',
    border: '1px solid hsl(var(--border))',
    borderRadius: '8px',
    color: 'hsl(var(--foreground))',
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">{t('analyses_title')}</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setCurrent(subMonths(current, 1))}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm font-medium min-w-[130px] text-center capitalize">
            {format(current, 'MMMM yyyy', { locale: dateLocale })}
          </span>
          <Button variant="outline" size="icon" onClick={() => setCurrent(addMonths(current, 1))}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Taux ajustement alert */}
      <TauxAjustementAlert etablissements={etablissements} missions={missions} />

      {/* KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard label={t('analyses_revenue_month')} value={formatCurrency(monthRevenu)} subtitle={monthRevenuReel > 0 ? `Réel : ${formatCurrency(monthRevenuReel)}` : null} borderStyle={{ borderLeftColor: primary }} icon={Euro} iconStyle={{ color: primary }} iconBgStyle={{ background: 'hsl(var(--primary) / 0.12)' }} />
        <MetricCard label={t('analyses_hours_month')} value={`${monthHeures.toFixed(1)}h`} borderStyle={{ borderLeftColor: primaryMuted }} icon={Clock} iconStyle={{ color: primaryMuted }} iconBgStyle={{ background: 'hsl(var(--primary-muted) / 0.15)' }} />
        <MetricCard label={t('analyses_count_month')} value={monthMissions.length} borderStyle={{ borderLeftColor: primaryLight }} icon={Briefcase} iconStyle={{ color: primaryLight }} iconBgStyle={{ background: 'hsl(var(--primary-light) / 0.15)' }} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-xl border border-border p-5">
          <h3 className="font-semibold text-foreground mb-4">{t('analyses_evolution')}</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={barData}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="heures" name="Heures" fill={primary} radius={[4,4,0,0]} />
              <Bar dataKey="revenus" name="Revenus (€)" fill={primaryMuted} radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-xl border border-border p-5">
          <h3 className="font-semibold text-foreground mb-4">{t('analyses_repartition')}</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3} dataKey="value">
                  {pieData.map((_, i) => {
                   const shades = [primary, primaryMuted, primaryLight, primaryDark];
                   return <Cell key={i} fill={shades[i % shades.length]} />;
                  })}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(val) => `${val}h`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-muted-foreground text-sm">
              {t('analyses_no_data_month')}
            </div>
          )}
        </div>
      </div>

      {/* Annual stats — with year navigation */}
      <div>
        <div className="flex items-center gap-3 mb-3">
          <h2 className="text-lg font-semibold text-foreground">{t('analyses_annual')}</h2>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setSelectedYear(y => y - 1)}>
              <ChevronLeft className="w-3.5 h-3.5" />
            </Button>
            <span className="text-sm font-bold min-w-[46px] text-center">{selectedYear}</span>
            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setSelectedYear(y => y + 1)}>
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* Moyenne mensuelle nette — juste au-dessus du total annuel */}
        <div className="flex items-center gap-2 mb-3 bg-primary/10 border border-primary/20 rounded-xl px-4 py-2.5">
          <Euro className="w-4 h-4 text-primary flex-shrink-0" />
          <span className="text-sm text-muted-foreground">Moyenne mensuelle (net)</span>
          <span className="text-lg font-bold text-primary ml-auto">{formatCurrency(yearRevenu / 12)}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
          <MetricCard label={t('analyses_annual_revenue')} value={formatCurrency(yearRevenu)} subtitle={`Moy. / mois : ${formatCurrency(yearRevenu / 12)}`} borderStyle={{ borderLeftColor: primaryDark }} icon={Euro} iconStyle={{ color: primaryDark }} iconBgStyle={{ background: 'hsl(var(--primary-dark) / 0.15)' }} />
          <MetricCard label={t('analyses_annual_hours')} value={`${yearHeures.toFixed(1)}h`} borderStyle={{ borderLeftColor: primary }} icon={Clock} iconStyle={{ color: primary }} iconBgStyle={{ background: 'hsl(var(--primary) / 0.12)' }} />
          <MetricCard label={t('analyses_annual_count')} value={yearMissions.length} borderStyle={{ borderLeftColor: primaryLight }} icon={Briefcase} iconStyle={{ color: primaryLight }} iconBgStyle={{ background: 'hsl(var(--primary-light) / 0.15)' }} />
        </div>

        {/* Annual bar chart */}
        <div className="bg-card rounded-xl border border-border p-5">
          <h3 className="font-semibold text-foreground mb-4">{t('analyses_annual_chart')} — {selectedYear}</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={barData}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="heures" name="Heures" fill={primary} radius={[4,4,0,0]} />
              <Bar dataKey="revenus" name="Revenus (€)" fill={primaryMuted} radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ---- Frais kilométriques ---- */}
      <div>
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <Car className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Frais kilométriques</h2>
          <span className="text-xs text-muted-foreground flex-1">Calcul pour votre déclaration d'impôts</span>
          {hasDomicile && (
            <Button
              variant="outline" size="sm"
              onClick={handleResyncDistances}
              disabled={resyncing}
              className="gap-1.5 text-xs"
            >
              {resyncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Recalculer les distances
            </Button>
          )}
        </div>

        {!hasDomicile && (
          <div className="flex items-start gap-3 bg-orange-500/10 border border-orange-500/20 rounded-xl p-4 text-sm text-orange-400 mb-4">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <p>Vous n'avez pas encore renseigné votre ville de domiciliation. Rendez-vous dans <strong>Paramètres → Domiciliation</strong> pour l'ajouter.</p>
          </div>
        )}

        <div className="bg-card rounded-xl border border-border p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div className="space-y-1.5">
            <Label className="text-sm">Année fiscale</Label>
            <Select value={String(kmAnnee)} onValueChange={v => setKmAnnee(parseInt(v))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {annees.map(a => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm">Puissance fiscale du véhicule</Label>
            <Select value={String(baremeIndex)} onValueChange={v => setBaremeIndex(parseInt(v))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {BAREME.map((b, i) => <SelectItem key={i} value={String(i)}>{b.puissance}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-start gap-2 text-xs text-muted-foreground bg-accent/30 rounded-lg p-3 mb-4">
          <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
          <span>Barème fiscal {kmAnnee} — distances estimées à vol d'oiseau (×2 pour aller-retour). Vous pouvez ajuster manuellement.</span>
        </div>

        {lignes.length > 0 && (
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-primary/10 border border-primary/20 rounded-xl p-4 text-center">
              <p className="text-3xl font-bold text-primary">{Math.round(totalKm).toLocaleString('fr-FR')}</p>
              <p className="text-sm text-muted-foreground mt-1">km totaux à déclarer</p>
            </div>
            <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 text-center">
              <p className="text-3xl font-bold text-green-400">{totalIndemnite.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })}</p>
              <p className="text-sm text-muted-foreground mt-1">déduction estimée</p>
            </div>
          </div>
        )}

        {lignes.length === 0 ? (
          <div className="bg-card rounded-xl border border-border p-8 text-center text-muted-foreground text-sm">
            Aucune mission trouvée pour {kmAnnee}.
          </div>
        ) : (
          <div className="space-y-3">
            {lignes.map(({ etabId, etab, nbJours, distAller, kmTotal, indemnite }) => (
              <div key={etabId} className="bg-card rounded-xl border border-border overflow-hidden">
                <div className="flex items-center gap-3 p-4">
                  <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-foreground truncate">{etab?.nom || 'Établissement inconnu'}</p>
                    <p className="text-xs text-muted-foreground">
                      {nbJours} journée{nbJours > 1 ? 's' : ''}
                      {etab?.ville && <span className="ml-1.5 text-primary/70">· {etab.ville}</span>}
                      {!etab?.ville && <span className="ml-1.5 text-orange-400">· ville non renseignée</span>}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-semibold text-sm text-foreground">{Math.round(kmTotal).toLocaleString('fr-FR')} km</p>
                    <p className="text-xs text-green-400">{indemnite.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })}</p>
                  </div>
                  <button onClick={() => setShowDetail(d => ({ ...d, [etabId]: !d[etabId] }))} className="text-muted-foreground hover:text-foreground ml-1">
                    {showDetail[etabId] ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
                {showDetail[etabId] && (
                  <div className="border-t border-border px-4 py-3 space-y-3 bg-accent/10">
                    <div className="flex items-end gap-3 flex-wrap">
                      <div className="space-y-1 flex-1 min-w-[140px]">
                        <Label className="text-xs">Distance aller (km)</Label>
                        <Input
                          type="number" min={0} className="h-8 text-sm w-28"
                          value={manualDistances[etabId] !== undefined ? manualDistances[etabId] : (distances[etabId] || '')}
                          onChange={e => setManualDistances(prev => ({ ...prev, [etabId]: e.target.value }))}
                          placeholder="km aller"
                        />
                      </div>
                      <button
                        onClick={() => handleAutoDistance(etabId)}
                        disabled={!hasDomicile || loadingGeo[etabId]}
                        className="flex items-center gap-1.5 text-xs text-primary hover:underline disabled:opacity-40 pb-2"
                      >
                        {loadingGeo[etabId] ? <Loader2 className="w-3 h-3 animate-spin" /> : <MapPin className="w-3 h-3" />}
                        Estimer automatiquement
                      </button>
                    </div>
                    <div className="text-xs text-muted-foreground space-y-0.5">
                      <p>Aller-retour : {distAller * 2} km × {nbJours} jours = <strong className="text-foreground">{Math.round(kmTotal)} km</strong></p>
                      <p>Déduction barème {BAREME[baremeIndex].puissance} : <strong className="text-green-400">{indemnite.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</strong></p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}