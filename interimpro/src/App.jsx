import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';
import { initAnalyticsFromConsent, trackPageView } from '@/lib/analytics';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { ThemeProvider } from '@/lib/themeContext';
import Login from '@/pages/Login';
import GcalConnected from '@/pages/GcalConnected';
import AppLayout from '@/components/layout/AppLayout';
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Missions = lazy(() => import('@/pages/Missions'));
const Etablissements = lazy(() => import('@/pages/Etablissements'));
const Calendrier = lazy(() => import('@/pages/Calendrier'));
const Analyses = lazy(() => import('@/pages/Analyses'));
const Parametres = lazy(() => import('@/pages/Parametres'));
const ImportGoogleCalendar = lazy(() => import('@/pages/ImportGoogleCalendar.jsx'));
const Pricing = lazy(() => import('@/pages/Pricing'));
const About = lazy(() => import('@/pages/About'));
const Contact = lazy(() => import('@/pages/Contact'));
import Home from '@/pages/Home';
import { PolitiqueConfidentialitePage, CGUPage, CGVPage, MentionsLegalesPage } from '@/components/legal/LegalPage';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Render the main app
  return (
    <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div></div>}>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/gcal-connected" element={<GcalConnected />} />
      <Route path="/Confidentialite" element={<PolitiqueConfidentialitePage />} />
      <Route path="/CGU" element={<CGUPage />} />
      <Route path="/CGV" element={<CGVPage />} />
      <Route path="/MentionsLegales" element={<MentionsLegalesPage />} />
      <Route element={<AppLayout />}>
        <Route path="/Dashboard" element={<Dashboard />} />
        <Route path="/Missions" element={<Missions />} />
        <Route path="/Etablissements" element={<Etablissements />} />
        <Route path="/Calendrier" element={<Calendrier />} />
        <Route path="/Analyses" element={<Analyses />} />
        <Route path="/Parametres" element={<Parametres />} />
        <Route path="/ImportGoogleCalendar" element={<ImportGoogleCalendar />} />
        <Route path="/Pricing" element={<Pricing />} />
        <Route path="/About" element={<About />} />
        <Route path="/Contact" element={<Contact />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
    </Suspense>
  );
};


function RouteTracker() {
  const location = useLocation();
  useEffect(() => {
    trackPageView(location.pathname + location.search);
  }, [location.pathname, location.search]);
  return null;
}

function App() {
  useEffect(() => { initAnalyticsFromConsent(); }, []);

  return (
    <ThemeProvider>
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <RouteTracker />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
    </ThemeProvider>
  )
}

export default App