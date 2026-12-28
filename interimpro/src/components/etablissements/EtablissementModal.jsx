import React, { useState, useEffect } from 'react';
import CityAutocomplete from '@/components/ui/CityAutocomplete';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MobileSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, X, ChevronUp, ChevronDown } from 'lucide-react';
import { useTheme } from '@/lib/themeContext';
import { useT } from '@/lib/i18n';

const TYPES = [
  { value: 'EHPAD', color: 'bg-orange-500/15 text-orange-500 border-orange-500/30' },
  { value: 'Hôpital', color: 'bg-red-500/15 text-red-500 border-red-500/30' },
  { value: 'Clinique', color: 'bg-blue-500/15 text-blue-500 border-blue-500/30' },
  { value: 'Rééducation', color: 'bg-green-500/15 text-green-500 border-green-500/30' },
  { value: 'Psychiatrie', color: 'bg-violet-500/15 text-violet-500 border-violet-500/30' },
  { value: 'Laboratoire', color: 'bg-cyan-500/15 text-cyan-500 border-cyan-500/30' },
  { value: 'Maison de Santé', color: 'bg-pink-500/15 text-pink-500 border-pink-500/30' },
  { value: 'Autre', color: 'bg-gray-500/15 text-gray-500 border-gray-500/30' },
];

const CRENEAU_PRESETS = ['Matin', 'Soir', 'Nuit', 'Journée', 'Autre'];

const DEFAULT_CRENEAU = { label: 'Matin', heure_debut: '07:00', heure_fin: '14:00', pause_minutes: 30 };

export default function EtablissementModal({ open, onOpenChange, etablissement, onSave }) {
  const { langue } = useTheme();
  const t = useT(langue);

  const [form, setForm] = useState({
    nom: '', groupe: '', type: 'Hôpital', type_personnalise: '',
    ville: '', code_postal_ville: '', taux_horaire: 14, telephone: '', email: '', notes: '', creneaux: [],
  });

  useEffect(() => {
    if (etablissement) {
      setForm({
        nom: etablissement.nom || '',
        groupe: etablissement.groupe || '',
        type: etablissement.type || 'Hôpital',
        type_personnalise: etablissement.type_personnalise || '',
        ville: etablissement.ville || '',
        code_postal_ville: etablissement.code_postal_ville || '',
        taux_horaire: etablissement.taux_horaire ?? 14,
        telephone: etablissement.telephone || '',
        email: etablissement.email || '',
        notes: etablissement.notes || '',
        creneaux: etablissement.creneaux || [],
      });
    } else {
      setForm({ nom: '', groupe: '', type: 'Hôpital', type_personnalise: '', ville: '', code_postal_ville: '', taux_horaire: 14, telephone: '', email: '', notes: '', creneaux: [] });
    }
  }, [etablissement, open]);

  const update = (k, v) => setForm(prev => ({ ...prev, [k]: v }));
  const selectedType = TYPES.find(t => t.value === form.type);

  const adjustTaux = (delta) => {
    setForm(prev => ({ ...prev, taux_horaire: Math.max(0, Math.round((parseFloat(prev.taux_horaire) + delta) * 100) / 100) }));
  };

  const addCreneau = () => setForm(prev => ({ ...prev, creneaux: [...prev.creneaux, { ...DEFAULT_CRENEAU }] }));
  const removeCreneau = (i) => setForm(prev => ({ ...prev, creneaux: prev.creneaux.filter((_, idx) => idx !== i) }));
  const updateCreneau = (i, key, val) => setForm(prev => {
    const creneaux = [...prev.creneaux];
    creneaux[i] = { ...creneaux[i], [key]: val };
    return { ...prev, creneaux };
  });

  const handleSave = () => {
    if (!form.nom || !form.taux_horaire) return;
    onSave({ ...form, taux_horaire: parseFloat(form.taux_horaire), archived: etablissement?.archived || false });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 flex-wrap">
            {etablissement ? t('etab_modal_edit') : t('etab_modal_new')}
            {form.type && (
              <span className={`text-xs px-2 py-0.5 rounded-full border font-normal ${selectedType?.color}`}>
                {form.type === 'Autre' && form.type_personnalise ? form.type_personnalise : form.type}
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-1">
          {/* Nom + Groupe */}
          <div className="grid grid-cols-1 gap-4">
            <div>
              <Label className="mb-1.5 block">{t('etab_name')} *</Label>
              <Input value={form.nom} onChange={e => update('nom', e.target.value)} placeholder={t('etab_name_placeholder')} />
            </div>
            <div>
              <Label className="mb-1.5 block">Ville <span className="text-xs text-primary font-normal">(pour calcul frais km)</span></Label>
              <CityAutocomplete
                value={form.ville}
                onChange={v => setForm(prev => ({ ...prev, ville: v }))}
                onSelectFull={({ nom, codePostal }) => setForm(prev => ({ ...prev, ville: nom, code_postal_ville: codePostal }))}
                placeholder="Ex : Lyon, Bordeaux..."
              />
              {form.code_postal_ville && (
                <p className="text-xs text-primary mt-1">📍 Code postal : {form.code_postal_ville}</p>
              )}
            </div>
            <div>
              <Label className="mb-1.5 block">{t('etab_groupe')}</Label>
              <Input value={form.groupe} onChange={e => update('groupe', e.target.value)} placeholder={t('etab_groupe_placeholder')} />
            </div>
          </div>

          {/* Type */}
          <div>
            <Label className="mb-1.5 block">{t('etab_type')}</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TYPES.map(tp => (
                <button
                  key={tp.value}
                  type="button"
                  onClick={() => update('type', tp.value)}
                  className={`text-xs px-2 py-2 rounded-lg border transition-all font-medium ${
                    form.type === tp.value ? tp.color + ' ring-2 ring-offset-1 ring-offset-card ring-current' : 'border-border text-muted-foreground hover:border-foreground/30'
                  }`}
                >
                  {tp.value}
                </button>
              ))}
            </div>
            {form.type === 'Autre' && (
              <div className="mt-3">
                <Label className="mb-1.5 block text-sm">{t('etab_type_other_label')}</Label>
                <Input
                  value={form.type_personnalise}
                  onChange={e => update('type_personnalise', e.target.value)}
                  placeholder="Ex : SSR, HAD, IME..."
                />
              </div>
            )}
          </div>

          {/* Taux horaire */}
          <div>
            <Label className="mb-1.5 block">{t('etab_taux')} *</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number" min={0} step={0.5}
                value={form.taux_horaire}
                onChange={e => update('taux_horaire', e.target.value)}
                className="w-32"
              />
              <div className="flex flex-col gap-0.5">
                <button type="button" onClick={() => adjustTaux(0.5)} className="p-1 rounded hover:bg-accent text-muted-foreground">
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => adjustTaux(-0.5)} className="p-1 rounded hover:bg-accent text-muted-foreground">
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
              <span className="text-sm text-muted-foreground">{t('etab_taux_suffix')}</span>
            </div>
          </div>

          {/* Créneaux habituels — AVANT téléphone/email */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <Label>{t('etab_creneaux')}</Label>
              <Button type="button" variant="outline" size="sm" onClick={addCreneau}>
                <Plus className="w-3.5 h-3.5 mr-1" /> {t('etab_creneau_add')}
              </Button>
            </div>

            {form.creneaux.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-3 border border-dashed border-border rounded-lg">
                {t('etab_creneau_empty')}
              </p>
            )}

            <div className="space-y-3">
              {form.creneaux.map((c, i) => (
                <div key={i} className="bg-accent/40 rounded-lg p-3 border border-border space-y-3">
                  {/* Label / type créneau */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex flex-wrap gap-1.5">
                      {CRENEAU_PRESETS.map(preset => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => updateCreneau(i, 'label', preset)}
                          className={`text-xs px-2.5 py-1 rounded-md border font-medium transition-colors ${
                            c.label === preset
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'border-border text-muted-foreground hover:border-foreground/30'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                    <Input
                      value={c.label || ''}
                      onChange={e => updateCreneau(i, 'label', e.target.value)}
                      placeholder={t('etab_creneau_label')}
                      className="flex-1 min-w-[100px] h-8 text-sm"
                    />
                  </div>

                  {/* Horaires + pause */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-muted-foreground">{t('etab_creneau_from')}</span>
                      <Input type="time" value={c.heure_debut || ''} onChange={e => updateCreneau(i, 'heure_debut', e.target.value)} className="w-28 h-8 text-sm" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-muted-foreground">{t('etab_creneau_to')}</span>
                      <Input type="time" value={c.heure_fin || ''} onChange={e => updateCreneau(i, 'heure_fin', e.target.value)} className="w-28 h-8 text-sm" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-muted-foreground">{t('etab_creneau_break')}</span>
                      <Input type="number" min={0} step={5} value={c.pause_minutes || 0} onChange={e => updateCreneau(i, 'pause_minutes', parseInt(e.target.value) || 0)} className="w-20 h-8 text-sm" />
                      <span className="text-xs text-muted-foreground">{t('etab_creneau_min')}</span>
                    </div>
                    <button type="button" onClick={() => removeCreneau(i)} className="ml-auto p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Contact — APRÈS créneaux */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">{t('etab_phone')}</Label>
              <Input value={form.telephone} onChange={e => update('telephone', e.target.value)} placeholder={t('etab_phone_placeholder')} />
            </div>
            <div>
              <Label className="mb-1.5 block">{t('etab_email')}</Label>
              <Input type="email" value={form.email} onChange={e => update('email', e.target.value)} placeholder={t('etab_email_placeholder')} />
            </div>
          </div>

          {/* Notes */}
          <div>
            <Label className="mb-1.5 block">{t('notes')}</Label>
            <Textarea value={form.notes} onChange={e => update('notes', e.target.value)} placeholder="..." rows={2} />
          </div>
        </div>

        <DialogFooter className="mt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t('cancel')}</Button>
          <Button onClick={handleSave} disabled={!form.nom || !form.taux_horaire}>
            {etablissement ? t('save') : t('create')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}