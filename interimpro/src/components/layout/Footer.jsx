import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { Instagram, Send, Shield, FileText, Heart, MessageSquare, Database, Scale, ShoppingCart, Info, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import FeedbackModal from '@/components/layout/FeedbackModal';
import MesDonneesModal from '@/components/layout/MesDonneesModal';
import { EMAIL_RE, isRateLimited, recordSend } from '@/lib/antiSpam';

const RECO_WINDOW = 24 * 60 * 60 * 1000;
const RECO_MAX = 5;

function TikTokIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z"/>
    </svg>
  );
}

const CURRENT_YEAR = new Date().getFullYear();

function RecommandationModal({ open, onOpenChange }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ email: '', message: '', website: '' });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    const email = form.email.trim();
    if (!EMAIL_RE.test(email)) {
      setError("Saisissez une adresse email valide (exemple : collegue@exemple.fr).");
      return;
    }
    if (form.message.length > 500) {
      setError('Le message ne doit pas dépasser 500 caractères.');
      return;
    }
    setError('');
    // Champ piège invisible : rempli uniquement par des robots, on simule un succès sans rien envoyer
    if (form.website) {
      onOpenChange(false);
      return;
    }
    if (isRateLimited('reco', RECO_MAX, RECO_WINDOW)) {
      setError('Limite atteinte : 5 recommandations par jour maximum. Réessayez demain.');
      return;
    }
    setSending(true);
    try {
      await base44.integrations.Core.SendEmail({
        to: email,
        subject: 'Je te recommande InterimPro 🩺',
        body: `Bonjour,\n\nJe voulais te recommander InterimPro, une application géniale pour gérer tes missions d'intérim en tant que professionnel de santé.\n\n${form.message ? `Message personnel : ${form.message.trim()}\n\n` : ''}Découvre l'app sur : https://interim-pro.fr\n\nBonne journée !`,
      });
      recordSend('reco', RECO_WINDOW);
      toast({ title: 'Recommandation envoyée !' });
      setForm({ email: '', message: '', website: '' });
      onOpenChange(false);
    } catch {
      setError("L'envoi a échoué. Vérifiez l'adresse et réessayez dans un instant.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Recommander InterimPro</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <p className="text-sm text-muted-foreground">Invitez un collègue à rejoindre InterimPro en lui envoyant un email de recommandation.</p>
          <div>
            <label className="text-sm font-medium block mb-1.5">Email du destinataire *</label>
            <Input value={form.email} onChange={e => { setError(''); setForm(f => ({ ...f, email: e.target.value })); }} placeholder="collegue@exemple.fr" type="email" autoComplete="off" aria-invalid={!!error} aria-describedby="reco-error" maxLength={254} />
          </div>
          {/* Champ piège anti-spam (invisible pour les humains) */}
          <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', height: 0, overflow: 'hidden' }}>
            <label>Ne pas remplir<input tabIndex={-1} autoComplete="off" value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} /></label>
          </div>
          {error && <p id="reco-error" role="alert" className="text-sm text-destructive">{error}</p>}
          <div>
            <label className="text-sm font-medium block mb-1.5">Message personnalisé (optionnel)</label>
            <Textarea value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} placeholder="Ajoute un mot personnel..." rows={3} maxLength={500} />
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
            <Button onClick={handleSend} disabled={!form.email.trim() || sending}>
              <Send className="w-4 h-4 mr-2" />
              {sending ? 'Envoi...' : 'Envoyer'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Footer() {
  const [recoOpen, setRecoOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [donneesOpen, setDonneesOpen] = useState(false);

  return (
    <>
      <footer className="border-t border-border bg-card/50 mt-auto">
        <div className="px-4 lg:px-6 py-4 space-y-4">

          {/* Feedback banner */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-muted border border-border rounded-xl px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="bg-muted-foreground/10 rounded-full p-2">
                <MessageSquare className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Une idée ou un bug à signaler ?</p>
                <p className="text-xs text-muted-foreground">Votre retour nous aide à améliorer InterimPro</p>
              </div>
            </div>
            <button
              onClick={() => setFeedbackOpen(true)}
              className="whitespace-nowrap bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Envoyer un message
            </button>
          </div>

          {/* Bottom row */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            {/* Left: legal links */}
            <div className="flex flex-wrap items-center gap-3 justify-center sm:justify-start">
              <Link to="/Confidentialite" className="flex items-center gap-1 hover:text-foreground transition-colors">
                <Shield className="w-3 h-3" /> Confidentialité
              </Link>
              <span className="hidden sm:inline">·</span>
              <Link to="/CGU" className="flex items-center gap-1 hover:text-foreground transition-colors">
                <FileText className="w-3 h-3" /> CGU
              </Link>
              <span className="hidden sm:inline">·</span>
              <Link to="/CGV" className="flex items-center gap-1 hover:text-foreground transition-colors">
                <ShoppingCart className="w-3 h-3" /> CGV
              </Link>
              <span className="hidden sm:inline">·</span>
              <Link to="/MentionsLegales" className="flex items-center gap-1 hover:text-foreground transition-colors">
                <Scale className="w-3 h-3" /> Mentions légales
              </Link>
              <span className="hidden sm:inline">·</span>
              <button onClick={() => setDonneesOpen(true)} className="flex items-center gap-1 hover:text-foreground transition-colors">
                <Database className="w-3 h-3" /> Mes données
              </button>
              <span className="hidden sm:inline">·</span>
              <button onClick={() => setRecoOpen(true)} className="flex items-center gap-1 hover:text-foreground transition-colors">
                <Heart className="w-3 h-3" /> Recommander
              </button>
              <span className="hidden sm:inline">·</span>
              <Link to="/About" className="flex items-center gap-1 hover:text-foreground transition-colors">
                <Info className="w-3 h-3" /> À propos
              </Link>
              <span className="hidden sm:inline">·</span>
              <Link to="/Contact" className="flex items-center gap-1 hover:text-foreground transition-colors">
                <Phone className="w-3 h-3" /> Contact
              </Link>
            </div>

            {/* Center: copyright */}
            <p className="order-last sm:order-none">© {CURRENT_YEAR} InterimPro — Tous droits réservés</p>

            {/* Right: social links — large clickable area */}
            <div className="flex items-center gap-3">
              <a href="https://www.instagram.com/interim_pro.app/" target="_blank" rel="noopener noreferrer" aria-label="Instagram"
                className="flex items-center justify-center w-10 h-10 rounded-xl bg-accent hover:bg-primary/20 hover:text-primary text-muted-foreground transition-all hover:scale-110">
                <Instagram className="w-6 h-6" />
              </a>
              <a href="https://www.tiktok.com/@interim.pro/" target="_blank" rel="noopener noreferrer" aria-label="TikTok"
                className="flex items-center justify-center w-10 h-10 rounded-xl bg-accent hover:bg-primary/20 hover:text-primary text-muted-foreground transition-all hover:scale-110">
                <TikTokIcon className="w-6 h-6" />
              </a>
            </div>
          </div>
        </div>
      </footer>
      <RecommandationModal open={recoOpen} onOpenChange={setRecoOpen} />
      <FeedbackModal open={feedbackOpen} onOpenChange={setFeedbackOpen} />
      <MesDonneesModal open={donneesOpen} onOpenChange={setDonneesOpen} />
    </>
  );
}