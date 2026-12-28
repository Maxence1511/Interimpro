import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Stethoscope, Loader2 } from 'lucide-react';
import AuthLayout from '@/components/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/api/supabaseClient';
import { useAuth } from '@/lib/AuthContext';

const TITLES = {
  login: 'Connexion',
  signup: 'Créer un compte',
  forgot: 'Mot de passe oublié',
  reset: 'Nouveau mot de passe',
};

// Seules les adresses de l'application sont acceptées comme destination
function safeReturnPath(value) {
  try {
    const url = new URL(value || '/Dashboard', window.location.origin);
    if (url.origin !== window.location.origin || url.pathname === '/login') return '/Dashboard';
    return url.pathname + url.search;
  } catch {
    return '/Dashboard';
  }
}

export default function Login() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const params = new URLSearchParams(location.search);
  const returnPath = safeReturnPath(params.get('returnUrl'));
  const [mode, setMode] = useState(params.get('mode') === 'reset' ? 'reset' : 'login');
  const [form, setForm] = useState({ email: '', password: '', fullName: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (isAuthenticated && mode !== 'reset') navigate(returnPath, { replace: true });
  }, [isAuthenticated, mode, returnPath, navigate]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const switchMode = (next) => { setMode(next); setError(''); setInfo(''); };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(''); setInfo('');
    const { email, password, fullName } = form;
    const redirectTo = `${window.location.origin}${returnPath}`;
    let result;
    if (mode === 'login') {
      result = await supabase.auth.signInWithPassword({ email, password });
    } else if (mode === 'signup') {
      result = await supabase.auth.signUp({
        email, password,
        options: { emailRedirectTo: redirectTo, data: { full_name: fullName } },
      });
      if (!result.error && !result.data.session) setInfo('Vérifiez votre boîte mail pour confirmer votre compte.');
    } else if (mode === 'forgot') {
      result = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/login?mode=reset` });
      if (!result.error) setInfo('Si un compte existe pour cette adresse, un e-mail vient de vous être envoyé.');
    } else {
      result = await supabase.auth.updateUser({ password });
      if (!result.error) navigate('/Dashboard', { replace: true });
    }
    if (result.error) setError(result.error.message);
    setBusy(false);
  };

  const google = async () => {
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${returnPath}` },
    });
    if (oauthError) setError(oauthError.message);
  };

  return (
    <AuthLayout icon={Stethoscope} title={TITLES[mode]} subtitle="InterimPro"
      footer={<Link to="/" className="hover:text-foreground underline">Retour à l'accueil</Link>}>
      {(mode === 'login' || mode === 'signup') && (
        <>
          <Button type="button" variant="outline" className="w-full" onClick={google}>Continuer avec Google</Button>
          <p className="text-center text-xs text-muted-foreground my-4">ou</p>
        </>
      )}
      <form onSubmit={submit} className="space-y-4">
        {mode === 'signup' && (
          <div>
            <Label htmlFor="fullName">Nom complet</Label>
            <Input id="fullName" value={form.fullName} onChange={set('fullName')} autoComplete="name" required />
          </div>
        )}
        {mode !== 'reset' && (
          <div>
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
          </div>
        )}
        {mode !== 'forgot' && (
          <div>
            <Label htmlFor="password">Mot de passe</Label>
            <Input id="password" type="password" minLength={8} value={form.password} onChange={set('password')}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required />
          </div>
        )}
        {error && <p className="text-sm text-red-500" role="alert">{error}</p>}
        {info && <p className="text-sm text-primary">{info}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {{ login: 'Se connecter', signup: 'Créer mon compte', forgot: 'Envoyer le lien', reset: 'Enregistrer' }[mode]}
        </Button>
      </form>
      <div className="mt-5 flex flex-col items-center gap-2 text-sm text-muted-foreground">
        {mode === 'login' && <button type="button" className="underline" onClick={() => switchMode('forgot')}>Mot de passe oublié ?</button>}
        <button type="button" className="underline" onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}>
          {mode === 'login' ? 'Créer un compte' : "J'ai déjà un compte"}
        </button>
      </div>
    </AuthLayout>
  );
}
