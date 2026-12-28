import React, { useRef, useState, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { base44 } from '@/api/base44Client';
import { formatCurrency } from '@/lib/utils';
import {
  Upload, Loader2, FileText, CheckCircle2, X, Link2, AlertCircle,
  AlertTriangle, RefreshCw, Sparkles, Euro, ChevronRight, Files
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import CorrectHeuresDialog from '@/components/missions/CorrectHeuresDialog';
import { analyzeFichePaie } from '@/functions/analyzeFichePaie';

function DetectedMissionRow({ detected, missions, etabMap, onMatch, onSalaireChange, onHeuresChange, onSkip, onCorrectHeures, skipped, tauxHoraireNet }) {
  const fmtDate = (d) => {
    try { return format(new Date(d), 'd MMM yyyy', { locale: fr }); } catch { return d; }
  };

  const availableMissions = missions.filter(m => !m.fiche_paie_url || m.id === detected.matched_mission_id);
  const matchedMission = detected.matched_mission_id ? missions.find(m => m.id === detected.matched_mission_id) : null;
  const heuresEcart = matchedMission && detected.heures != null && matchedMission.heures != null
    ? Math.abs(detected.heures - matchedMission.heures) : null;
  const heuresWarning = heuresEcart !== null && heuresEcart >= 0.1;

  if (skipped) {
    return (
      <div className="bg-accent/30 rounded-lg p-3 flex items-center justify-between opacity-50">
        <span className="text-sm text-muted-foreground line-through">{detected.date_debut ? fmtDate(detected.date_debut) : 'Ignorée'}</span>
        <Button size="sm" variant="ghost" onClick={() => onSkip(false)}>Restaurer</Button>
      </div>
    );
  }

  return (
    <div className="border border-border rounded-lg p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-foreground">
              {detected.date_debut ? fmtDate(detected.date_debut) : 'Date inconnue'}
            </p>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap text-xs text-muted-foreground">
              {detected.heures != null && <span>{detected.heures}h</span>}
              {detected.salaire != null && <span className="text-primary font-semibold">{formatCurrency(detected.salaire)}</span>}
              {detected.majoration_nuit && <span className="bg-indigo-500/15 text-indigo-400 border border-indigo-500/20 rounded px-1.5 py-0.5">Nuit</span>}
              {detected.majoration_dimanche && <span className="bg-purple-500/15 text-purple-400 border border-purple-500/20 rounded px-1.5 py-0.5">Dimanche</span>}
              {detected.majoration_ferie && <span className="bg-amber-500/15 text-amber-400 border border-amber-500/20 rounded px-1.5 py-0.5">Férié</span>}
            </div>
          </div>
        </div>
        {matchedMission && <Badge className="text-xs bg-green-500/15 text-green-500 border-green-500/20">Associée</Badge>}
      </div>

      <div>
        <label className="text-xs text-muted-foreground mb-1 block">Associer à une mission</label>
        <Select value={detected.matched_mission_id || ''} onValueChange={v => onMatch(v || null)}>
          <SelectTrigger className="h-8 text-xs">
            <SelectValue placeholder="Sélectionner une mission..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={null}>— Aucune association —</SelectItem>
            {availableMissions.map(m => {
              const etab = etabMap[m.etablissement_id];
              return (
                <SelectItem key={m.id} value={m.id}>
                  {m.titre} {etab ? `— ${etab.nom}` : ''} {m.date_debut ? `(${fmtDate(m.date_debut)})` : ''}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      {matchedMission && (
        <div className={`rounded-lg px-3 py-2 text-xs space-y-1 ${heuresWarning ? 'bg-orange-500/10 border border-orange-500/20 text-orange-500' : 'bg-green-500/10 border border-green-500/20 text-green-600'}`}>
          {matchedMission.date_debut && matchedMission.date_fin && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <span className="font-medium">Créneau :</span>
              <span>
                {format(new Date(matchedMission.date_debut), 'HH:mm', { locale: fr })} – {format(new Date(matchedMission.date_fin), 'HH:mm', { locale: fr })}
                {matchedMission.heures != null && ` (${matchedMission.heures.toFixed(1)}h)`}
              </span>
            </div>
          )}
          {detected.heures != null && matchedMission.heures != null && (
            <div className="flex items-center gap-2">
              {heuresWarning ? <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" /> : <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />}
              <span>
                Fiche : <strong>{detected.heures}h</strong> · Mission : <strong>{matchedMission.heures?.toFixed(2)}h</strong>
                {heuresWarning && ` — écart ${heuresEcart.toFixed(2)}h`}
                {!heuresWarning && ' — Cohérent ✓'}
              </span>
            </div>
          )}
          {heuresWarning && (
            <button className="flex items-center gap-1 font-medium text-orange-500 underline underline-offset-2" onClick={() => onCorrectHeures(matchedMission, detected.heures)}>
              <RefreshCw className="w-3 h-3" /> Corriger la mission à {detected.heures}h
            </button>
          )}
        </div>
      )}

      <div className="flex items-center gap-2">
        <label className="text-xs text-muted-foreground whitespace-nowrap">Heures</label>
        <Input
          type="number" min={0} step={0.5} className="h-8 text-xs w-20"
          value={detected.heures ?? ''}
          onChange={e => {
            const newH = e.target.value === '' ? null : parseFloat(e.target.value);
            onHeuresChange(newH);
            if (newH != null && tauxHoraireNet != null && tauxHoraireNet > 0) {
              onSalaireChange(Math.round(newH * tauxHoraireNet * 100) / 100);
            }
          }}
          placeholder="0"
        />
        <label className="text-xs text-muted-foreground whitespace-nowrap">Salaire (€)</label>
        <Input type="number" min={0} step={0.01} className="h-8 text-xs flex-1" value={detected.salaire ?? ''} onChange={e => onSalaireChange(e.target.value === '' ? null : parseFloat(e.target.value))} placeholder="Montant net" />
        <Button size="sm" variant="ghost" className="text-xs text-muted-foreground h-8 px-2" onClick={() => onSkip(true)}>
          <X className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}

function FinancialSummary({ meta }) {
  return (
    <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-4 h-4 text-primary" />
        <p className="text-sm font-semibold text-foreground">Résumé de la fiche</p>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {meta?.net_total != null && (
          <div className="bg-card rounded-lg p-2.5 border border-border text-center">
            <p className="text-xs text-muted-foreground mb-0.5">Net à payer</p>
            <p className="text-sm font-bold text-primary">{formatCurrency(meta.net_total)}</p>
          </div>
        )}
        {meta?.heures_total != null && (
          <div className="bg-card rounded-lg p-2.5 border border-border text-center">
            <p className="text-xs text-muted-foreground mb-0.5">Heures totales</p>
            <p className="text-sm font-bold text-foreground">{meta.heures_total}h</p>
          </div>
        )}
        {meta?.taux_horaire_net != null && (
          <div className="bg-card rounded-lg p-2.5 border border-border text-center">
            <p className="text-xs text-muted-foreground mb-0.5">Taux net/h</p>
            <p className="text-sm font-bold text-foreground">{formatCurrency(meta.taux_horaire_net)}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Construit le contexte missions pour l'IA
function buildMissionsContext(missions) {
  const toDateStr = (iso) => {
    try {
      const d = new Date(iso);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    } catch { return iso; }
  };
  const toTimeStr = (iso) => {
    try {
      const d = new Date(iso);
      return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
    } catch { return ''; }
  };
  return missions
    .filter(m => !m.fiche_paie_url)
    .slice(0, 150)
    .map(m => {
      const dateStr = m.date_debut ? toDateStr(m.date_debut) : '';
      const creneau = (m.date_debut && m.date_fin) ? `${toTimeStr(m.date_debut)}-${toTimeStr(m.date_fin)}` : '';
      const heures = m.heures != null ? `${m.heures}h` : '';
      return `${m.id} | ${dateStr} | ${m.titre} | créneau:${creneau} | ${heures}`;
    }).join('\n');
}

// Analyse une fiche et retourne les lines détectées
async function analyzeFile(file, nbJours, missions) {
  const { file_url } = await base44.integrations.Core.UploadFile({ file });
  const missionsContext = buildMissionsContext(missions);

  const response = await analyzeFichePaie({
    file_url,
    missions_context: missionsContext,
    nb_jours: nbJours ? parseInt(nbJours) : null,
  });
  const result = response?.data ?? response;

  const validMissionIds = new Set(missions.map(m => m.id));
  const availableForMatch = missions.filter(m => !m.fiche_paie_url);
  const toLocalDateStr = (iso) => {
    try {
      const d = new Date(iso);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    } catch { return null; }
  };
  const findMissionByDate = (dateStr) => {
    if (!dateStr) return null;
    const target = dateStr.slice(0, 10);
    return availableForMatch.find(m => m.date_debut && toLocalDateStr(m.date_debut) === target)?.id || null;
  };

  const lines = (result?.missions || []).map(r => {
    let matchedId = null;
    if (r.best_match_mission_id && validMissionIds.has(r.best_match_mission_id)) {
      const aiMission = missions.find(m => m.id === r.best_match_mission_id);
      const aiMissionDate = aiMission?.date_debut ? toLocalDateStr(aiMission.date_debut) : null;
      const ficheDate = r.date_debut?.slice(0, 10);
      if (aiMissionDate && ficheDate && aiMissionDate === ficheDate) matchedId = r.best_match_mission_id;
    }
    if (!matchedId && r.date_debut) matchedId = findMissionByDate(r.date_debut);
    return {
      date_debut: r.date_debut || null,
      salaire: r.salaire ?? null,
      heures: r.heures ?? null,
      majoration_nuit: r.majoration_nuit ?? false,
      majoration_dimanche: r.majoration_dimanche ?? false,
      majoration_ferie: r.majoration_ferie ?? false,
      matched_mission_id: matchedId,
      skipped: false,
    };
  });

  return {
    file_url,
    lines: lines.length > 0 ? lines : [{ date_debut: null, salaire: null, heures: null, matched_mission_id: null, skipped: false }],
    meta: {
      net_total: result?.net_total,
      heures_total: result?.heures_total,
      taux_horaire_net: result?.taux_horaire_net,
    },
  };
}

export default function ImportFichesPaieModal({ open, onOpenChange, missions, etabMap, onApply }) {
  const fileInputRef = useRef(null);
  // file queue : tableau de { file, nbJours, status: 'pending'|'analyzing'|'matching'|'done', lines, meta, uploadedFile }
  const [queue, setQueue] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [step, setStep] = useState('upload'); // upload | queue | processing
  const [applying, setApplying] = useState(false);
  const [correctHeuresTarget, setCorrectHeuresTarget] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [totalApplied, setTotalApplied] = useState(0);

  const reset = () => {
    setQueue([]);
    setCurrentIdx(0);
    setStep('upload');
    setApplying(false);
    setTotalApplied(0);
    setDragOver(false);
  };

  const handleClose = (v) => {
    if (!v) reset();
    onOpenChange(v);
  };

  const addFiles = (files) => {
    const newItems = Array.from(files)
      .filter(f => f.type.includes('pdf') || f.type.includes('image'))
      .map(f => ({ file: f, nbJours: '1', status: 'pending', lines: [], meta: null, uploadedFile: null }));
    if (newItems.length === 0) return;
    setQueue(prev => [...prev, ...newItems]);
    setStep('queue');
  };

  const handleFileInput = (e) => {
    addFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    addFiles(e.dataTransfer.files);
  }, []);

  const removeFromQueue = (idx) => {
    setQueue(prev => prev.filter((_, i) => i !== idx));
  };

  const updateQueueItem = (idx, patch) => {
    setQueue(prev => prev.map((item, i) => i === idx ? { ...item, ...patch } : item));
  };

  // Lance l'analyse de la fiche courante
  const startCurrent = async () => {
    const item = queue[currentIdx];
    if (!item) return;
    updateQueueItem(currentIdx, { status: 'analyzing' });
    setStep('processing');

    const result = await analyzeFile(item.file, item.nbJours, missions);
    updateQueueItem(currentIdx, {
      status: 'matching',
      lines: result.lines,
      meta: result.meta,
      uploadedFile: { url: result.file_url, name: item.file.name },
    });
  };

  const updateLine = (lineIdx, patch) => {
    setQueue(prev => prev.map((item, i) => {
      if (i !== currentIdx) return item;
      return { ...item, lines: item.lines.map((l, j) => j === lineIdx ? { ...l, ...patch } : l) };
    }));
  };

  // Applique la fiche courante et passe à la suivante (ou termine)
  const applyCurrentAndNext = async () => {
    setApplying(true);
    const item = queue[currentIdx];
    const now = new Date().toISOString();
    const toApply = item.lines.filter(l => !l.skipped && l.matched_mission_id);

    for (const line of toApply) {
      const patch = {
        fiche_paie_url: item.uploadedFile.url,
        fiche_paie_nom: item.uploadedFile.name,
        fiche_paie_recue: true,
        date_fiche_paie_recue: now,
      };
      if (line.salaire != null) { patch.salaire_reel = line.salaire; patch.salaire_recu = true; patch.date_salaire_recu = now; }
      if (line.majoration_nuit != null) patch.majoration_nuit = !!line.majoration_nuit;
      if (line.majoration_dimanche != null) patch.majoration_dimanche = !!line.majoration_dimanche;
      if (line.majoration_ferie != null) patch.majoration_ferie = !!line.majoration_ferie;
      await base44.entities.Mission.update(line.matched_mission_id, patch);
    }

    setTotalApplied(prev => prev + toApply.length);
    updateQueueItem(currentIdx, { status: 'done' });
    onApply?.();

    // Passer à la suivante
    const nextIdx = currentIdx + 1;
    if (nextIdx < queue.length) {
      setCurrentIdx(nextIdx);
      setStep('queue');
    } else {
      setStep('done');
    }
    setApplying(false);
  };

  const skipCurrent = () => {
    const nextIdx = currentIdx + 1;
    if (nextIdx < queue.length) {
      setCurrentIdx(nextIdx);
      setStep('queue');
    } else {
      setStep('done');
    }
  };

  const currentItem = queue[currentIdx];
  const activeLines = currentItem?.lines?.filter(l => !l.skipped) || [];
  const matchedCount = activeLines.filter(l => l.matched_mission_id).length;
  const pendingCount = queue.filter(q => q.status === 'pending').length;

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              Import intelligent de fiches de paie
            </DialogTitle>
          </DialogHeader>

          {/* STEP: upload — sélection des fichiers */}
          {step === 'upload' && (
            <div className="space-y-4 py-2">
              <p className="text-sm text-muted-foreground">
                Importez une ou plusieurs fiches de paie (PDF ou image). L'IA analyse chaque document et les associe automatiquement à vos missions.
              </p>
              <div
                className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
                  dragOver ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50 hover:bg-primary/5'
                }`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                <Files className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
                <p className="text-sm font-medium text-foreground">Glissez vos fichiers ou cliquez pour sélectionner</p>
                <p className="text-xs text-muted-foreground mt-1">PDF, JPG ou PNG — Plusieurs fiches acceptées</p>
              </div>
              <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" multiple className="hidden" onChange={handleFileInput} />

              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { icon: <FileText className="w-4 h-4 mx-auto mb-1 text-primary" />, label: 'Extraction des dates & heures' },
                  { icon: <Euro className="w-4 h-4 mx-auto mb-1 text-primary" />, label: 'Calcul taux horaire net' },
                  { icon: <Link2 className="w-4 h-4 mx-auto mb-1 text-primary" />, label: 'Association automatique' },
                ].map((f, i) => (
                  <div key={i} className="bg-muted/40 rounded-lg p-2.5 text-xs text-muted-foreground">
                    {f.icon}{f.label}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP: queue — liste des fichiers + config avant lancement */}
          {step === 'queue' && (
            <div className="space-y-4 py-2">
              {/* Progression globale */}
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Fiche {currentIdx + 1} / {queue.length}</span>
                <span>{queue.filter(q => q.status === 'done').length} terminée(s)</span>
              </div>

              {/* Miniature de toutes les fiches */}
              <div className="flex gap-2 flex-wrap">
                {queue.map((item, idx) => (
                  <div key={idx} className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs ${
                    idx === currentIdx ? 'border-primary bg-primary/10 text-primary' :
                    item.status === 'done' ? 'border-green-500/30 bg-green-500/10 text-green-500' :
                    'border-border text-muted-foreground'
                  }`}>
                    {item.status === 'done'
                      ? <CheckCircle2 className="w-3 h-3" />
                      : idx === currentIdx
                      ? <ChevronRight className="w-3 h-3" />
                      : <FileText className="w-3 h-3" />}
                    <span className="max-w-[120px] truncate">{item.file.name}</span>
                    {item.status === 'pending' && idx !== currentIdx && (
                      <button onClick={() => removeFromQueue(idx)} className="ml-1 opacity-60 hover:opacity-100">
                        <X className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                ))}
                {/* Ajouter d'autres fichiers */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1 rounded-lg border border-dashed border-border px-2 py-1.5 text-xs text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors"
                >
                  <Upload className="w-3 h-3" /> Ajouter
                </button>
              </div>
              <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" multiple className="hidden" onChange={handleFileInput} />

              {/* Config de la fiche courante */}
              {currentItem && (
                <div className="space-y-4">
                  <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-primary flex-shrink-0" />
                    <p className="text-xs text-foreground font-medium truncate flex-1">{currentItem.file.name}</p>
                    <button
                      className="text-xs text-primary underline underline-offset-2 flex-shrink-0"
                      onClick={() => window.open(URL.createObjectURL(currentItem.file), '_blank')}
                    >
                      Visualiser
                    </button>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-foreground mb-1 block">
                      Combien de vacations cette fiche couvre-t-elle ?
                    </label>
                    <p className="text-xs text-muted-foreground mb-3">
                      Optionnel — aide l'IA à répartir le salaire si la fiche ne détaille pas chaque vacation séparément.
                    </p>
                    <div className="flex items-center gap-3">
                      <Input
                        type="number" min={1} max={31} step={1} placeholder="Ex: 5"
                        value={currentItem.nbJours}
                        onChange={e => updateQueueItem(currentIdx, { nbJours: e.target.value })}
                        className="w-28"
                      />
                      <span className="text-sm text-muted-foreground">vacation{parseInt(currentItem.nbJours) > 1 ? 's' : ''}</span>
                    </div>
                    <div className="flex gap-2 mt-3 flex-wrap">
                      {[1, 2, 3, 4, 5, 6, 7].map(n => (
                        <button
                          key={n}
                          onClick={() => updateQueueItem(currentIdx, { nbJours: String(n) })}
                          className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                            currentItem.nbJours === String(n)
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground'
                          }`}
                        >
                          {n}j
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <Button variant="outline" onClick={skipCurrent}>Passer</Button>
                    <Button onClick={startCurrent}>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Analyser avec l'IA
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP: processing — analyse en cours ou matching */}
          {step === 'processing' && currentItem && (
            <>
              {currentItem.status === 'analyzing' && (
                <div className="flex flex-col items-center justify-center py-16 gap-4">
                  <Loader2 className="w-12 h-12 text-primary animate-spin" />
                  <div className="text-center">
                    <p className="text-sm font-medium text-foreground">Analyse de la fiche {currentIdx + 1}/{queue.length}…</p>
                    <p className="text-xs text-muted-foreground mt-1 truncate max-w-xs">{currentItem.file.name}</p>
                  </div>
                  <div className="flex flex-col gap-1.5 text-xs text-muted-foreground mt-2 w-full max-w-xs">
                    {['Lecture du document PDF', 'Identification des vacations', 'Calcul du taux horaire net', 'Association aux missions'].map((s, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
                        {s}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {currentItem.status === 'matching' && (
                <div className="space-y-4 py-2">
                  {/* Progression globale */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {queue.map((item, idx) => (
                      <div key={idx} className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${
                        idx === currentIdx ? 'bg-primary text-primary-foreground' :
                        item.status === 'done' ? 'bg-green-500/20 text-green-500' :
                        'bg-muted text-muted-foreground'
                      }`}>
                        {item.status === 'done' ? <CheckCircle2 className="w-2.5 h-2.5" /> : null}
                        <span className="max-w-[80px] truncate">{item.file.name}</span>
                      </div>
                    ))}
                  </div>

                  {currentItem.meta && <FinancialSummary meta={currentItem.meta} />}

                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-foreground">
                      {currentItem.lines.length} vacation{currentItem.lines.length > 1 ? 's' : ''} détectée{currentItem.lines.length > 1 ? 's' : ''}
                    </p>
                    <span className="text-xs text-muted-foreground">{matchedCount}/{activeLines.length} associée{matchedCount > 1 ? 's' : ''}</span>
                  </div>

                  {currentItem.lines.length === 0 ? (
                    <div className="flex items-center gap-2 text-orange-400 bg-orange-500/10 border border-orange-500/20 rounded-lg p-3">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <p className="text-sm">Aucune vacation détectée. Vérifiez le fichier ou passez à la suivante.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {currentItem.lines.map((line, idx) => (
                        <DetectedMissionRow
                          key={idx}
                          detected={line}
                          missions={missions}
                          etabMap={etabMap}
                          skipped={line.skipped}
                          onMatch={v => updateLine(idx, { matched_mission_id: v })}
                          onSalaireChange={v => updateLine(idx, { salaire: v })}
                          onHeuresChange={v => updateLine(idx, { heures: v })}
                          tauxHoraireNet={currentItem.meta?.taux_horaire_net}
                          onSkip={v => updateLine(idx, { skipped: v })}
                          onCorrectHeures={(mission, heures) => setCorrectHeuresTarget({ mission, newHeures: heures })}
                        />
                      ))}
                    </div>
                  )}

                  {matchedCount === 0 && activeLines.length > 0 && (
                    <div className="flex items-center gap-2 text-orange-400 text-xs">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Associez au moins une vacation pour continuer.
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <Button variant="outline" onClick={skipCurrent}>
                      {currentIdx + 1 < queue.length ? 'Passer' : 'Ignorer'}
                    </Button>
                    <Button onClick={applyCurrentAndNext} disabled={matchedCount === 0 || applying}>
                      {applying ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Link2 className="w-4 h-4 mr-2" />}
                      {applying
                        ? 'Application…'
                        : currentIdx + 1 < queue.length
                          ? `Appliquer & suivante (${matchedCount})`
                          : `Appliquer (${matchedCount})`}
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* STEP: done */}
          {step === 'done' && (
            <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
              <div className="w-16 h-16 rounded-full bg-green-500/15 flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9 text-green-500" />
              </div>
              <div>
                <p className="text-base font-semibold text-foreground">Import terminé !</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {totalApplied} mission{totalApplied > 1 ? 's' : ''} mise{totalApplied > 1 ? 's' : ''} à jour sur {queue.length} fiche{queue.length > 1 ? 's' : ''}.
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={reset}>Nouvel import</Button>
                <Button onClick={() => handleClose(false)}>Fermer</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {correctHeuresTarget && (
        <CorrectHeuresDialog
          open={!!correctHeuresTarget}
          onOpenChange={(v) => { if (!v) setCorrectHeuresTarget(null); }}
          matchedMission={correctHeuresTarget?.mission}
          newHeures={correctHeuresTarget?.newHeures}
          missions={missions}
          etabMap={etabMap}
          onDone={() => { onApply?.(); setCorrectHeuresTarget(null); }}
        />
      )}
    </>
  );
}