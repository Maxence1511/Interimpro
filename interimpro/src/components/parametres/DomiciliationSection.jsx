import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MapPin, Plus, Trash2, Home } from 'lucide-react';
import CityAutocomplete from '@/components/ui/CityAutocomplete';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function DomiciliationSection({ domiciliations = [], onChange }) {
  const [newVille, setNewVille] = useState('');
  const [newCodePostal, setNewCodePostal] = useState('');
  const [newAdresse, setNewAdresse] = useState('');
  const [newDate, setNewDate] = useState('');

  const sorted = [...domiciliations].sort((a, b) => new Date(a.date_debut) - new Date(b.date_debut));

  const handleAdd = () => {
    if (!newVille.trim() || !newDate) return;
    const updated = [...domiciliations, { ville: newVille.trim(), code_postal: newCodePostal, adresse: newAdresse.trim(), date_debut: newDate }];
    onChange(updated);
    setNewVille('');
    setNewCodePostal('');
    setNewAdresse('');
    setNewDate('');
  };

  const handleRemove = (index) => {
    const updated = sorted.filter((_, i) => i !== index);
    onChange(updated);
  };

  // Domiciliation active = la plus récente à partir d'aujourd'hui
  const today = new Date().toISOString().slice(0, 10);
  const active = [...sorted].reverse().find(d => d.date_debut <= today);

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-2 mb-5">
        <Home className="w-5 h-5 text-primary" />
        <h2 className="text-lg font-semibold text-foreground">Domiciliation</h2>
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        Renseignez votre ville de résidence. Si vous avez déménagé dans l'année, ajoutez une nouvelle entrée avec la date de déménagement — utile pour le calcul des frais kilométriques aux impôts.
      </p>

      {/* Liste des domiciliations */}
      {sorted.length > 0 && (
        <div className="space-y-2 mb-4">
          {sorted.map((d, i) => (
            <div key={i} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border transition-colors ${d === active ? 'border-primary/40 bg-primary/5' : 'border-border bg-accent/20'}`}>
              <MapPin className={`w-4 h-4 flex-shrink-0 ${d === active ? 'text-primary' : 'text-muted-foreground'}`} />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-foreground truncate">{d.ville}</p>
                {d.adresse && <p className="text-xs text-muted-foreground truncate">{d.adresse}</p>}
                <p className="text-xs text-muted-foreground">
                  Depuis le {format(new Date(d.date_debut), 'd MMM yyyy', { locale: fr })}
                  {d === active && <span className="ml-2 text-primary font-medium">● Actuelle</span>}
                </p>
              </div>
              <button onClick={() => handleRemove(i)} className="text-muted-foreground hover:text-destructive transition-colors flex-shrink-0">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Formulaire d'ajout */}
      <div className="border border-dashed border-border rounded-lg p-4 space-y-3">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {sorted.length === 0 ? 'Ajouter ma domiciliation' : 'Ajouter un déménagement'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Ville *</Label>
            <CityAutocomplete
              value={newVille}
              onChange={v => { setNewVille(v); setNewCodePostal(''); }}
              onSelectFull={({ nom, codePostal }) => { setNewVille(nom); setNewCodePostal(codePostal); }}
              placeholder="Ex : Paris, Lyon..."
              className="h-9 text-sm"
            />
            {newCodePostal && (
              <p className="text-xs text-primary mt-0.5">📍 {newCodePostal}</p>
            )}
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Date d'installation *</Label>
            <Input
              type="date"
              value={newDate}
              onChange={e => setNewDate(e.target.value)}
              className="h-9 text-sm"
            />
          </div>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Adresse complète (optionnel)</Label>
          <Input
            value={newAdresse}
            onChange={e => setNewAdresse(e.target.value)}
            placeholder="Ex : 12 rue de la Paix, 75001 Paris"
            className="h-9 text-sm"
          />
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={handleAdd}
          disabled={!newVille.trim() || !newDate}
          className="gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Ajouter
        </Button>
      </div>
    </div>
  );
}