import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/use-toast';
import { User, Camera, Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';

const SPECIALITES = ['Infirmier(e)', 'Aide-soignant(e)', 'Infirmier(e) spécialisé(e)', 'Cadre de santé', 'Puériculteur(trice)', 'IBODE', 'IADE', 'Autre'];

export default function MonCompteModal({ open, onOpenChange }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user: authUser } = useAuth();
  const [userInfo, setUserInfo] = useState(null);
  const [form, setForm] = useState({
    first_name: '', last_name: '', telephone: '', specialite: '', date_naissance: '',
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ['userprofile', userInfo?.email],
    queryFn: () => base44.entities.UserProfile.filter({ created_by: userInfo?.email }),
    enabled: open && !!userInfo?.email,
  });

  useEffect(() => {
    base44.auth.me().then(setUserInfo).catch(() => {});
  }, [open]);

  useEffect(() => {
    if (profiles.length > 0) {
      const p = profiles[0];
      let first = p.first_name || '';
      let last = p.last_name || '';
      if (!first && !last && p.nom_complet) {
        const parts = p.nom_complet.trim().split(' ');
        first = parts[0] || '';
        last = parts.slice(1).join(' ') || '';
      }
      setForm({
        first_name: first,
        last_name: last,
        telephone: p.telephone || '',
        specialite: p.specialite || '',
        date_naissance: p.date_naissance || '',
      });
    }
  }, [profiles]);

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      const payload = { ...data, nom_complet: `${data.first_name} ${data.last_name}`.trim(), photo_url: photoUrl };
      if (profiles.length > 0) return base44.entities.UserProfile.update(profiles[0].id, payload);
      return base44.entities.UserProfile.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userprofile'] });
      toast({ title: 'Profil sauvegardé !' });
      onOpenChange(false);
    },
  });

  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (profiles.length > 0) setPhotoUrl(profiles[0].photo_url || '');
  }, [profiles]);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setPhotoUrl(file_url);
    setPhotoUploading(false);
  };

  const update = (k, v) => setForm(prev => ({ ...prev, [k]: v }));
  const canSave = form.first_name.trim() && form.last_name.trim();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Mon compte</DialogTitle>
        </DialogHeader>
        <div className="space-y-5 py-2">
          {/* Avatar + upload */}
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={photoUploading}
              className="relative cursor-pointer group w-20 h-20 rounded-full bg-primary/15 border-2 border-primary/30 overflow-hidden flex items-center justify-center"
            >
              {photoUrl
                ? <img src={photoUrl} alt="Profil" className="w-full h-full object-cover" />
                : form.first_name || form.last_name
                  ? <span className="text-2xl font-bold text-primary">{(form.first_name?.[0] || '').toUpperCase()}{(form.last_name?.[0] || '').toUpperCase()}</span>
                  : <User className="w-8 h-8 text-primary" />}
              <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                {photoUploading ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Camera className="w-5 h-5 text-white" />}
              </div>
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} disabled={photoUploading} />
            <p className="text-xs text-muted-foreground">Cliquez pour changer la photo</p>
          </div>

          {/* Email readonly */}
          <div className="bg-accent/40 rounded-lg p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email</span>
              <span className="font-medium text-foreground">{userInfo?.email || '—'}</span>
            </div>
          </div>

          {/* Prénom + Nom */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block">Prénom *</Label>
              <Input value={form.first_name} onChange={e => update('first_name', e.target.value)} placeholder="Marie" />
            </div>
            <div>
              <Label className="mb-1.5 block">Nom *</Label>
              <Input value={form.last_name} onChange={e => update('last_name', e.target.value)} placeholder="Dupont" />
            </div>
          </div>

          <div>
            <Label className="mb-1.5 block">Téléphone</Label>
            <Input value={form.telephone} onChange={e => update('telephone', e.target.value)} placeholder="06 12 34 56 78" />
          </div>
          <div>
            <Label className="mb-1.5 block">Spécialité</Label>
            <Select value={form.specialite} onValueChange={v => update('specialite', v)}>
              <SelectTrigger><SelectValue placeholder="Sélectionner votre spécialité" /></SelectTrigger>
              <SelectContent>
                {SPECIALITES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1.5 block">Date de naissance</Label>
            <Input type="date" value={form.date_naissance} onChange={e => update('date_naissance', e.target.value)} />
          </div>

        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending || !canSave}>Enregistrer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}