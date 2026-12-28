import React, { useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { fr, enUS, es, de, it, pt } from 'date-fns/locale';
import { Clock, Euro, FileCheck, FileText, CreditCard, CheckCircle2, XCircle, Trash2, TrendingUp, Upload, Download, X, Loader2, Eye } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { formatCurrency } from '@/lib/utils';
import { useTheme } from '@/lib/themeContext';
import { useT } from '@/lib/i18n';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import FilePreviewModal from '@/components/missions/FilePreviewModal';

const DATE_LOCALES = { fr, en: enUS, es, de, it, pt };

export default function MissionDetailModal({ mission: m, etab, open, onClose, onEdit, onDelete }) {
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [localFicheUrl, setLocalFicheUrl] = useState(m?.fiche_paie_url || null);
  const [localFicheNom, setLocalFicheNom] = useState(m?.fiche_paie_nom || null);
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();
  const { langue } = useTheme();
  const t = useT(langue);
  const dateLocale = DATE_LOCALES[langue] || fr;

  React.useEffect(() => {
    setLocalFicheUrl(m?.fiche_paie_url || null);
    setLocalFicheNom(m?.fiche_paie_nom || null);
  }, [m?.id, m?.fiche_paie_url, m?.fiche_paie_nom]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    await base44.entities.Mission.update(m.id, { fiche_paie_url: file_url, fiche_paie_nom: file.name });
    setLocalFicheUrl(file_url);
    setLocalFicheNom(file.name);
    queryClient.invalidateQueries({ queryKey: ['missions'] });
    setUploading(false);
  };

  const handleDeleteFile = async () => {
    await base44.entities.Mission.update(m.id, { fiche_paie_url: null, fiche_paie_nom: null });
    setLocalFicheUrl(null);
    setLocalFicheNom(null);
    queryClient.invalidateQueries({ queryKey: ['missions'] });
  };

  if (!m) return null;

  const majorations = [
    m.majoration_nuit && t('mission_maj_night'),
    m.majoration_dimanche && t('mission_maj_sunday'),
    m.majoration_ferie && t('mission_maj_holiday'),
  ].filter(Boolean);

  const adminItems = [
    { key: 'contrat_signe', dateKey: 'date_contrat_signe', label: t('mission_contrat'), icon: FileCheck },
    { key: 'fiche_paie_recue', dateKey: 'date_fiche_paie_recue', label: t('mission_fiche_paie'), icon: FileText },
    { key: 'salaire_recu', dateKey: 'date_salaire_recu', label: t('mission_salaire_recu'), icon: CreditCard },
  ];

  const fmtDate = (d) => d ? format(new Date(d), 'dd/MM/yyyy HH:mm', { locale: dateLocale }) : null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">{m.titre}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Établissement */}
          {etab && (
            <div className="bg-accent/40 rounded-lg p-3 space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">{t('mission_etablissement')}</p>
              <p className="font-semibold text-foreground">{etab.nom}</p>
              <div className="flex items-center gap-2 flex-wrap">
                {etab.type && <Badge variant="secondary" className="text-xs">{etab.type}</Badge>}
                <span className="text-sm text-primary font-medium">{etab.taux_horaire}€/h</span>
              </div>
            </div>
          )}

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-accent/40 rounded-lg p-3">
              <p className="text-xs text-muted-foreground mb-1">{t('mission_start')}</p>
              <p className="text-sm font-medium text-foreground">{fmtDate(m.date_debut) || '—'}</p>
            </div>
            <div className="bg-accent/40 rounded-lg p-3">
              <p className="text-xs text-muted-foreground mb-1">{t('mission_end')}</p>
              <p className="text-sm font-medium text-foreground">{fmtDate(m.date_fin) || '—'}</p>
            </div>
          </div>

          {/* Heures + Salaire */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-accent/40 rounded-lg p-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{t('missions_col_hours')}</p>
                <p className="font-bold text-foreground">{m.heures?.toFixed(2) || 0}h</p>
              </div>
            </div>
            <div className="bg-primary/10 rounded-lg p-3 flex items-center gap-2 border border-primary/20">
              <Euro className="w-4 h-4 text-primary flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{t('missions_col_salary')} (estimé)</p>
                <p className="font-bold text-primary">{formatCurrency(m.salaire_estime)}</p>
              </div>
            </div>
          </div>

          {/* Salaire réel */}
          {m.salaire_reel != null && (
            <div className={`flex items-center gap-3 rounded-lg p-3 ${
              m.salaire_reel >= (m.salaire_estime || 0)
                ? 'bg-green-500/10 border border-green-500/20'
                : 'bg-orange-500/10 border border-orange-500/20'
            }`}>
              <TrendingUp className={`w-4 h-4 flex-shrink-0 ${m.salaire_reel >= (m.salaire_estime || 0) ? 'text-green-500' : 'text-orange-400'}`} />
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">Salaire réel reçu</p>
                <p className="font-bold text-foreground">{formatCurrency(m.salaire_reel)}</p>
              </div>
              {m.salaire_estime > 0 && (
                <span className={`text-xs font-medium ${
                  m.salaire_reel >= m.salaire_estime ? 'text-green-500' : 'text-orange-400'
                }`}>
                  {m.salaire_reel >= m.salaire_estime ? '+' : ''}
                  {formatCurrency(m.salaire_reel - m.salaire_estime)}
                </span>
              )}
            </div>
          )}

          {/* Majorations */}
          {majorations.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground mb-2 font-medium uppercase tracking-wide">{t('mission_majorations')}</p>
              <div className="flex flex-wrap gap-1.5">
                {majorations.map((maj, i) => (
                  <Badge key={i} variant="secondary" className="text-xs">{maj}</Badge>
                ))}
                <Badge className="text-xs bg-primary/10 text-primary border-primary/20">+{m.taux_majoration}%</Badge>
              </div>
            </div>
          )}

          {/* Suivi administratif */}
          <div>
            <p className="text-xs text-muted-foreground mb-2 font-medium uppercase tracking-wide">{t('missions_col_tracking')}</p>
            <div className="space-y-2">
              {adminItems.map(({ key, dateKey, label, icon: Icon }) => (
                <div key={key} className={`flex items-center gap-3 rounded-lg p-2.5 ${m[key] ? 'bg-green-500/10 border border-green-500/20' : 'bg-accent/30'}`}>
                  <Icon className={`w-4 h-4 flex-shrink-0 ${m[key] ? 'text-green-500' : 'text-muted-foreground/40'}`} />
                  <div className="flex-1">
                    <span className={`text-sm font-medium ${m[key] ? 'text-foreground' : 'text-muted-foreground'}`}>{label}</span>
                    {m[key] && m[dateKey] && (
                      <p className="text-xs text-muted-foreground mt-0.5">{fmtDate(m[dateKey])}</p>
                    )}
                  </div>
                  {m[key]
                    ? <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                    : <XCircle className="w-4 h-4 text-muted-foreground/30 flex-shrink-0" />}
                </div>
              ))}
            </div>
          </div>

          {/* Statut / archivage */}
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant={m.statut === 'archive' ? 'secondary' : m.statut === 'passee' ? 'outline' : 'default'} className="text-xs">
              {m.statut === 'a_venir' ? t('missions_tab_upcoming') : m.statut === 'passee' ? t('missions_tab_past') : t('missions_tab_archived')}
            </Badge>
            {m.statut === 'archive' && m.date_archive && (
              <span className="text-xs text-muted-foreground">Archivé le {fmtDate(m.date_archive)}</span>
            )}
          </div>

          {/* Fiche de paie */}
          <div>
            <p className="text-xs text-muted-foreground mb-2 font-medium uppercase tracking-wide">Fiche de paie</p>
            {localFicheUrl ? (
              <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-lg p-3">
                <FileText className="w-4 h-4 text-green-500 flex-shrink-0" />
                <span className="text-sm text-foreground flex-1 truncate">{localFicheNom || 'Fiche de paie'}</span>
                <Button size="sm" variant="ghost" className="h-7 px-2 text-primary" onClick={() => setPreviewOpen(true)}>
                  <Eye className="w-4 h-4" />
                </Button>
                <a href={localFicheUrl} download={localFicheNom} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="ghost" className="h-7 px-2 text-primary">
                    <Download className="w-4 h-4" />
                  </Button>
                </a>
                <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive" onClick={handleDeleteFile}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div>
                <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={handleFileUpload} />
                <Button variant="outline" size="sm" className="w-full" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                  {uploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
                  {uploading ? 'Importation...' : 'Importer la fiche de paie'}
                </Button>
              </div>
            )}
          </div>

          {/* Notes */}
          {m.notes && (
            <div>
              <p className="text-xs text-muted-foreground mb-1 font-medium uppercase tracking-wide">{t('notes')}</p>
              <p className="text-sm text-foreground bg-accent/40 rounded-lg p-3">{m.notes}</p>
            </div>
          )}
        </div>

        <DialogFooter className="gap-1.5">
          {onDelete && (
            <Button variant="destructive" size="sm" className="mr-auto px-3" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onClose}>{t('cancel')}</Button>
          <Button size="sm" onClick={() => { onClose(); onEdit(); }}>{t('edit')}</Button>
        </DialogFooter>
      </DialogContent>

      <FilePreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        url={localFicheUrl}
        name={localFicheNom}
      />

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer la mission ?</AlertDialogTitle>
            <AlertDialogDescription>
              {m.source === 'google_calendar'
                ? 'Cette action est irréversible. La mission sera définitivement supprimée et ne sera pas réimportée lors des prochaines synchronisations Google Calendar.'
                : 'Cette action est irréversible. La mission sera définitivement supprimée.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => { setConfirmDelete(false); onClose(); onDelete(); }}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}