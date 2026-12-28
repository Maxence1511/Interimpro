import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Loader2, LogOut, AlertCircle } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { gcalGetInfo } from '@/functions/gcalGetInfo';

const CONNECTOR_ID = '69cd1c3eac9b821b63d942eb';

export default function StepConnexion({ onConnect, onDisconnect }) {
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [account, setAccount] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    base44.auth.isAuthenticated().then(async (authed) => {
      setIsAuthenticated(authed);
      if (authed) await fetchInfo();
      setLoading(false);
    });
  }, []);

  const fetchInfo = async () => {
    setLoading(true);
    try {
      const res = await gcalGetInfo({});
      if (res.data?.account) {
        setAccount(res.data.account);
        setConnected(true);
        onConnect(res.data.account, res.data.calendars);
      } else {
        setConnected(false);
      }
    } catch {
      setConnected(false);
    }
    setLoading(false);
  };

  const handleConnect = async () => {
    const url = await base44.connectors.connectAppUser(CONNECTOR_ID);
    const popup = window.open(url, '_blank');
    const timer = setInterval(() => {
      if (!popup || popup.closed) { clearInterval(timer); fetchInfo(); }
    }, 500);
  };

  const handleDisconnect = async () => {
    await base44.connectors.disconnectAppUser(CONNECTOR_ID);
    setConnected(false);
    setAccount(null);
    if (onDisconnect) onDisconnect();
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-1">
        <Loader2 className="w-4 h-4 animate-spin" /> Vérification...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-3 text-sm text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-4 py-3">
        <AlertCircle className="w-4 h-4 flex-shrink-0" />
        <span>Vous devez être connecté.</span>
        <Button size="sm" className="ml-auto" onClick={() => base44.auth.redirectToLogin()}>Se connecter</Button>
      </div>
    );
  }

  if (!connected) {
    return (
      <Button onClick={handleConnect} variant="outline" className="gap-2">
        <svg className="w-4 h-4" viewBox="0 0 24 24">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        Connecter Google Calendar
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-3 text-sm bg-green-500/10 border border-green-500/20 rounded-lg px-4 py-2.5">
      <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
      <span className="text-foreground font-medium">{account?.email}</span>
      <Button variant="ghost" size="sm" className="ml-auto text-muted-foreground h-7 px-2" onClick={handleDisconnect}>
        <LogOut className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
}