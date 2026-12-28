import React from 'react';
import { Mail, Instagram, MessageSquare } from 'lucide-react';

function TikTokIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z"/>
    </svg>
  );
}

export default function Contact() {
  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-xl mx-auto space-y-10">

        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 rounded-xl p-2.5">
              <MessageSquare className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-3xl font-bold text-foreground">Nous contacter</h1>
          </div>
          <p className="text-muted-foreground text-base leading-relaxed">
            Une question, une suggestion ou un problème ? N'hésitez pas à nous écrire.
          </p>
        </div>

        {/* Email */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Par email</h2>
          <a
            href="mailto:contact@interim-pro.fr"
            className="flex items-center gap-4 bg-card border border-border rounded-2xl p-5 hover:border-primary/40 hover:bg-primary/5 transition-colors group"
          >
            <div className="bg-primary/10 rounded-xl p-3 group-hover:bg-primary/20 transition-colors">
              <Mail className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-foreground">contact@interim-pro.fr</p>
              <p className="text-sm text-muted-foreground">Réponse sous 48 h ouvrées</p>
            </div>
          </a>
        </section>

        {/* Social */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Sur les réseaux sociaux</h2>
          <div className="flex flex-col sm:flex-row gap-3">
            <a
              href="https://www.instagram.com/interim_pro.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center gap-4 bg-card border border-border rounded-2xl p-5 hover:border-primary/40 hover:bg-primary/5 transition-colors group"
            >
              <div className="bg-primary/10 rounded-xl p-3 group-hover:bg-primary/20 transition-colors">
                <Instagram className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-foreground">Instagram</p>
                <p className="text-sm text-muted-foreground">@interim_pro.app</p>
              </div>
            </a>
            <a
              href="https://www.tiktok.com/@interim.pro/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center gap-4 bg-card border border-border rounded-2xl p-5 hover:border-primary/40 hover:bg-primary/5 transition-colors group"
            >
              <div className="bg-primary/10 rounded-xl p-3 group-hover:bg-primary/20 transition-colors">
                <TikTokIcon className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-foreground">TikTok</p>
                <p className="text-sm text-muted-foreground">@interim.pro</p>
              </div>
            </a>
          </div>
        </section>

        {/* Info */}
        <div className="bg-muted/50 border border-border rounded-2xl p-5 text-sm text-muted-foreground leading-relaxed">
          <strong className="text-foreground block mb-1">InterimPro</strong>
          SIREN : 948 355 128
        </div>

      </div>
    </div>
  );
}