import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { Send, Bug, Lightbulb } from 'lucide-react';
import { isRateLimited, recordSend } from '@/lib/antiSpam';

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const EMPTY = { type: 'suggestion', sujet: '', message: '', website: '' };

export default function FeedbackModal({ open, onOpenChange }) {
  const { toast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);

  const validate = () => {
    const e = {};
    const sujet = form.sujet.trim();
    const message = form.message.trim();
    if (sujet.length < 3) e.sujet = 'Le sujet doit contenir au moins 3 caractères.';
    if (message.length < 10) e.message = 'Le message doit contenir au moins 10 caractères.';
    if (message.length > 2000) e.message = 'Le message ne doit pas dépasser 2000 caractères.';
    return e;
  };

  const handleSend = async () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;

    // Champ piège invisible : rempli uniquement par des robots
    if (form.website) {
      setForm(EMPTY);
      onOpenChange(false);
      return;
    }
    if (isRateLimited('feedback', MAX_PER_WINDOW, WINDOW_MS)) {
      setErrors({ global: 'Vous avez envoyé plusieurs messages récemment. Réessayez dans une heure ou écrivez à contact@interim-pro.fr.' });
      return;
    }

    setSending(true);
    try {
      const typeLabel = form.type === 'bug' ? '🐛 Bug' : '💡 Suggestion';
      await base44.integrations.Core.SendEmail({
        to: 'contact@interim-pro.fr',
        subject: `[InterimPro] ${typeLabel} : ${form.sujet.trim()}`,
        body: `Type : ${typeLabel}\nSujet : ${form.sujet.trim()}\n\nMessage :\n${form.message.trim()}`,
      });
      recordSend('feedback', WINDOW_MS);
      toast({ title: 'Message envoyé !', description: 'Merci pour votre retour 🙏' });
      setForm(EMPTY);
      setErrors({});
      onOpenChange(false);
    } catch {
      setErrors({ global: "L'envoi a échoué. Réessayez dans un instant ou écrivez à contact@interim-pro.fr." });
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Nous contacter</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <p className="text-sm text-muted-foreground">Une suggestion d'amélioration ou un bug à signaler ? Écrivez-nous !</p>

          {/* Type */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setForm(f => ({ ...f, type: 'suggestion' }))}
              aria-pressed={form.type === 'suggestion'}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border text-sm font-medium transition-colors ${form.type === 'suggestion' ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-accent'}`}
            >
              <Lightbulb className="w-4 h-4" /> Suggestion
            </button>
            <button
              type="button"
              onClick={() => setForm(f => ({ ...f, type: 'bug' }))}
              aria-pressed={form.type === 'bug'}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border text-sm font-medium transition-colors ${form.type === 'bug' ? 'bg-destructive text-destructive-foreground border-destructive' : 'border-border hover:bg-accent'}`}
            >
              <Bug className="w-4 h-4" /> Bug
            </button>
          </div>

          <div>
            <label htmlFor="fb-sujet" className="text-sm font-medium block mb-1.5">Sujet *</label>
            <Input
              id="fb-sujet"
              value={form.sujet}
              onChange={e => { setErrors(x => ({ ...x, sujet: undefined })); setForm(f => ({ ...f, sujet: e.target.value })); }}
              placeholder="En quelques mots..."
              maxLength={120}
              aria-invalid={!!errors.sujet}
              aria-describedby={errors.sujet ? 'fb-sujet-err' : undefined}
            />
            {errors.sujet && <p id="fb-sujet-err" role="alert" className="text-xs text-destructive mt-1">{errors.sujet}</p>}
          </div>
          <div>
            <label htmlFor="fb-message" className="text-sm font-medium block mb-1.5">Message *</label>
            <Textarea
              id="fb-message"
              value={form.message}
              onChange={e => { setErrors(x => ({ ...x, message: undefined })); setForm(f => ({ ...f, message: e.target.value })); }}
              placeholder="Décrivez votre suggestion ou le bug rencontré..."
              rows={4}
              maxLength={2000}
              aria-invalid={!!errors.message}
              aria-describedby={errors.message ? 'fb-message-err' : undefined}
            />
            {errors.message && <p id="fb-message-err" role="alert" className="text-xs text-destructive mt-1">{errors.message}</p>}
          </div>

          {/* Champ piège anti-spam (invisible pour les humains) */}
          <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', height: 0, overflow: 'hidden' }}>
            <label>Ne pas remplir
              <input tabIndex={-1} autoComplete="off" value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} />
            </label>
          </div>

          {errors.global && <p role="alert" className="text-sm text-destructive">{errors.global}</p>}

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
            <Button onClick={handleSend} disabled={sending}>
              <Send className="w-4 h-4 mr-2" />
              {sending ? 'Envoi...' : 'Envoyer'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}