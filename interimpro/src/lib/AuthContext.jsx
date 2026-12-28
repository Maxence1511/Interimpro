import React, { createContext, useState, useContext, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { supabase, isConfigured } from '@/api/supabaseClient';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      let current = null;
      try {
        if (isConfigured && await base44.auth.isAuthenticated()) {
          // Trace l'activité (règle RGPD des 3 ans d'inactivité)
          await supabase.rpc('touch_last_seen');
          current = await base44.auth.me();
        }
      } catch (error) {
        console.error('User auth check failed:', error);
      }
      if (!active) return;
      setUser(current);
      setIsLoadingAuth(false);
    };
    load();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      // setTimeout : évite d'appeler Supabase depuis son propre callback d'authentification
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') setTimeout(load, 0);
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user,
      isLoadingAuth,
      isLoadingPublicSettings: false,
      authError: null,
      logout: () => base44.auth.logout(),
      navigateToLogin: () => base44.auth.redirectToLogin(),
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
