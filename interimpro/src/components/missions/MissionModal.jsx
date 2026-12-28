import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { MobileSelect } from '@/components/ui/native-select';
import { calculateMissionHours, calculateSalaireNuit, calculateSalaire, getMajorationTotal, formatCurrency } from '@/lib/utils';

export default function MissionModal({ open, onOpenChange, mission, etablissements, onSave }) {
  const isEditing = !!mission;

  const defaultDate = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({
    titre: '',
    etablissement_id: '',
    date: defaultDate,
    heure_debut: '08:00',
    heure_fin: '18:00',
    pause_heures: 1,
    // Majorations côté J1 (avant minuit, jour de début)
    majoration_nuit: false,
    majoration_dimanche: false,
    majoration_ferie: false,
    // Majorations côté J2 (après minuit, jour de fin) — uniquement pour missions de nuit
    maj_j2_dimanche: false,
    maj_j2_ferie: false,
    notes: '',
    contrat_signe: false,
    fiche_paie_recue: false,
    salaire_recu: false,
    statut: 'a_venir',
    salaire_reel: '',
  });

  useEffect(() => {
    if (mission) {
      const dDebut = mission.date_debut ? new Date(mission.date_debut) : null;
      const dFin = mission.date_fin ? new Date(mission.date_fin) : null;
      setForm({
        titre: mission.titre || '',
        etablissement_id: mission.etablissement_id || '',
        date: dDebut ? dDebut.toISOString().split('T')[0] : defaultDate,
        heure_debut: dDebut ? `${String(dDebut.getHours()).padStart(2,'0')}:${String(dDebut.getMinutes()).padStart(2,'0')}` : '08:00',
        heure_fin: dFin ? `${String(dFin.getHours()).padStart(2,'0')}:${String(dFin.getMinutes()).padStart(2,'0')}` : '18:00',
        pause_heures: mission.pause_heures ?? 1,
        majoration_nuit: mission.majoration_nuit || false,
        majoration_dimanche: mission.majoration_dimanche || false,
        majoration_ferie: mission.majoration_ferie || false,
        maj_j2_dimanche: mission.maj_j2_dimanche || false,
        maj_j2_ferie: mission.maj_j2_ferie || false,
        notes: mission.notes || '',
        contrat_signe: mission.contrat_signe || false,
        fiche_paie_recue: mission.fiche_paie_recue || false,
        salaire_recu: mission.salaire_recu || false,
        statut: mission.statut || 'a_venir',
        salaire_reel: mission.salaire_reel != null ? String(mission.salaire_reel) : '',
      });
    } else {
      setForm({
        titre: '', etablissement_id: '', date: defaultDate,
        heure_debut: '08:00', heure_fin: '18:00', pause_heures: 1,
        majoration_nuit: false, majoration_dimanche: false, majoration_ferie: false,
        maj_j2_dimanche: false, maj_j2_ferie: false,
        notes: '', contrat_signe: false, fiche_paie_recue: false, salaire_recu: false, statut: 'a_venir',
        salaire_reel: '',
      });
    }
  }, [mission, open]);

  const etab = etablissements.find(e => e.id === form.etablissement_id);
  const tauxHoraire = etab?.taux_horaire || 0;

  const dateDebutStr = `${form.date}T${form.heure_debut}:00`;
  const [hDebut, mDebut] = form.heure_debut.split(':').map(Number);
  const [hFin, mFin] = form.heure_fin.split(':').map(Number);
  const minutesDebut = hDebut * 60 + mDebut;
  const minutesFin = hFin * 60 + mFin;
  const isNight = minutesFin <= minutesDebut;
  const dateFinDay = isNight
    ? new Date(new Date(form.date).getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    : form.date;
  const dateFinStr = `${dateFinDay}T${form.heure_fin}:00`;

  // Auto-coche majoration nuit si mission traverse minuit
  useEffect(() => {
    if (isNight && !form.majoration_nuit) update('majoration_nuit', true);
  }, [isNight]);

  const heures = calculateMissionHours(dateDebutStr, dateFinStr, form.pause_heures);

  // Calcul du salaire : proportionnel si nuit, sinon simple
  const { salaireEstime, majTotal, detailNuit } = useMemo(() => {
    if (!isNight || !tauxHoraire) {
      const maj = getMajorationTotal(form.majoration_nuit, form.majoration_dimanche, form.majoration_ferie);
      return {
        salaireEstime: calculateSalaire(heures, tauxHoraire, maj),
        majTotal: maj,
        detailNuit: null,
      };
    }
    // Mission de nuit : calcul proportionnel par tranche
    const result = calculateSalaireNuit(
      new Date(dateDebutStr),
      new Date(dateFinStr),
      form.pause_heures,
      tauxHoraire,
      // J1 (avant minuit)
      true, form.majoration_dimanche, form.majoration_ferie,
      // J2 (après minuit)
      true, form.maj_j2_dimanche, form.maj_j2_ferie,
    );
    const majJ1 = getMajorationTotal(true, form.majoration_dimanche, form.majoration_ferie);
    const majJ2 = getMajorationTotal(true, form.maj_j2_dimanche, form.maj_j2_ferie);
    return {
      salaireEstime: result.salaireTotal,
      majTotal: majJ1, // on stocke la maj principale (J1) pour compatibilité
      detailNuit: { ...result, majJ1, majJ2 },
    };
  }, [isNight, heures, tauxHoraire, form.majoration_nuit, form.majoration_dimanche, form.majoration_ferie, form.maj_j2_dimanche, form.maj_j2_ferie, dateDebutStr, dateFinStr, form.pause_heures]);

  const handleSave = () => {
    if (!form.etablissement_id || !form.titre) return;
    // Pour les missions de nuit, dimanche/férié = true si l'un OU l'autre côté l'est
    const majDimanche = form.majoration_dimanche || (isNight && form.maj_j2_dimanche);
    const majFerie = form.majoration_ferie || (isNight && form.maj_j2_ferie);
    onSave({
      titre: form.titre,
      etablissement_id: form.etablissement_id,
      date_debut: dateDebutStr,
      date_fin: dateFinStr,
      pause_heures: form.pause_heures,
      heures,
      statut: form.statut,
      contrat_signe: form.contrat_signe,
      fiche_paie_recue: form.fiche_paie_recue,
      salaire_recu: form.salaire_recu,
      majoration_nuit: form.majoration_nuit,
      majoration_dimanche: majDimanche,
      majoration_ferie: majFerie,
      maj_j2_dimanche: form.maj_j2_dimanche,
      maj_j2_ferie: form.maj_j2_ferie,
      taux_majoration: majTotal,
      salaire_estime: Math.round(salaireEstime * 100) / 100,
      salaire_reel: form.salaire_reel !== '' ? parseFloat(form.salaire_reel) : null,
      notes: form.notes,
    });
  };

  const update = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Modifier la mission' : 'Nouvelle mission'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label>Établissement *</Label>
            <MobileSelect
              value={form.etablissement_id}
              onValueChange={v => update('etablissement_id', v)}
              placeholder="Sélectionner"
              options={etablissements.filter(e => !e.archived).map(e => ({ value: e.id, label: `${e.nom} — ${e.taux_horaire}€/h` }))}
            />
          </div>

          <div>
            <Label>Titre / Service *</Label>
            <Input value={form.titre} onChange={e => update('titre', e.target.value)} placeholder="Urgences, Réanimation..." />
          </div>

          <div>
            <Label>Date</Label>
            <Input type="date" value={form.date} onChange={e => update('date', e.target.value)} />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Début</Label>
              <Input type="time" value={form.heure_debut} onChange={e => update('heure_debut', e.target.value)} />
            </div>
            <div>
              <Label>Fin</Label>
              <Input type="time" value={form.heure_fin} onChange={e => update('heure_fin', e.target.value)} />
            </div>
            <div>
              <Label>Pause (h)</Label>
              <Input type="number" min={0} step={0.25} value={form.pause_heures} onChange={e => update('pause_heures', parseFloat(e.target.value) || 0)} />
            </div>
          </div>

          <div className="bg-accent/50 rounded-lg p-3 text-center">
            <span className="text-sm text-muted-foreground">Heures calculées :</span>
            <span className="text-lg font-bold text-foreground ml-2">{heures.toFixed(2)}h</span>
          </div>

          {/* Majorations */}
          {!isNight ? (
            // Mission de jour : UI simple
            <div className="space-y-2">
              <Label>Majorations</Label>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={form.majoration_nuit} onCheckedChange={v => update('majoration_nuit', v)} />
                  Nuit (+25%)
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={form.majoration_dimanche} onCheckedChange={v => update('majoration_dimanche', v)} />
                  Dimanche (+50%)
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={form.majoration_ferie} onCheckedChange={v => update('majoration_ferie', v)} />
                  Férié (+100%)
                </label>
              </div>
              {majTotal > 0 && <p className="text-xs text-primary">Majoration totale : +{majTotal}%</p>}
            </div>
          ) : (
            // Mission de nuit : deux tranches
            <div className="space-y-3">
              <Label>Majorations par tranche</Label>
              <p className="text-xs text-muted-foreground">
                La mission traverse minuit — les majorations sont calculées séparément avant et après minuit.
              </p>
              {/* J1 — avant minuit */}
              <div className="border border-border rounded-lg p-3 space-y-2">
                <p className="text-xs font-semibold text-foreground">
                  Avant minuit ({form.heure_debut} → 00:00) — {form.date}
                </p>
                <div className="flex flex-wrap gap-4">
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="w-3.5 h-3.5 rounded border border-primary bg-primary/20 inline-flex items-center justify-center text-primary text-[10px]">✓</span>
                    Nuit (+25%)
                  </span>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox checked={form.majoration_dimanche} onCheckedChange={v => update('majoration_dimanche', v)} />
                    Dimanche (+50%)
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox checked={form.majoration_ferie} onCheckedChange={v => update('majoration_ferie', v)} />
                    Férié (+100%)
                  </label>
                </div>
                {detailNuit && (
                  <p className="text-xs text-muted-foreground">
                    {detailNuit.heuresJ1.toFixed(2)}h × +{detailNuit.majJ1}% = {formatCurrency(calculateSalaire(detailNuit.heuresJ1, tauxHoraire, detailNuit.majJ1))}
                  </p>
                )}
              </div>
              {/* J2 — après minuit */}
              <div className="border border-border rounded-lg p-3 space-y-2">
                <p className="text-xs font-semibold text-foreground">
                  Après minuit (00:00 → {form.heure_fin}) — {dateFinDay}
                </p>
                <div className="flex flex-wrap gap-4">
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="w-3.5 h-3.5 rounded border border-primary bg-primary/20 inline-flex items-center justify-center text-primary text-[10px]">✓</span>
                    Nuit (+25%)
                  </span>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox checked={form.maj_j2_dimanche} onCheckedChange={v => update('maj_j2_dimanche', v)} />
                    Dimanche (+50%)
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox checked={form.maj_j2_ferie} onCheckedChange={v => update('maj_j2_ferie', v)} />
                    Férié (+100%)
                  </label>
                </div>
                {detailNuit && (
                  <p className="text-xs text-muted-foreground">
                    {detailNuit.heuresJ2.toFixed(2)}h × +{detailNuit.majJ2}% = {formatCurrency(calculateSalaire(detailNuit.heuresJ2, tauxHoraire, detailNuit.majJ2))}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Salaire estimé */}
          <div className="bg-primary/10 rounded-lg p-4 text-center border border-primary/20">
            <span className="text-sm text-muted-foreground">Salaire estimé :</span>
            <span className="text-xl font-bold text-primary ml-2">{formatCurrency(salaireEstime)}</span>
          </div>

          {/* Salaire réel */}
          <div>
            <Label>Salaire réel reçu (optionnel)</Label>
            <Input
              type="number"
              min={0}
              step={0.01}
              value={form.salaire_reel}
              onChange={e => update('salaire_reel', e.target.value)}
              placeholder={`Estimé : ${formatCurrency(salaireEstime)}`}
            />
            {form.salaire_reel !== '' && salaireEstime > 0 && (
              <p className={`text-xs mt-1 ${
                parseFloat(form.salaire_reel) >= salaireEstime ? 'text-green-500' : 'text-orange-400'
              }`}>
                Écart : {formatCurrency(parseFloat(form.salaire_reel || 0) - salaireEstime)}
              </p>
            )}
          </div>

          <div>
            <Label>Notes</Label>
            <Textarea value={form.notes} onChange={e => update('notes', e.target.value)} placeholder="Notes supplémentaires..." rows={2} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button onClick={handleSave} disabled={!form.etablissement_id || !form.titre}>
            {isEditing ? 'Enregistrer' : 'Créer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}