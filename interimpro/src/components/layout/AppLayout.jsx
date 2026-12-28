import React, { useState, useRef } from 'react';
import { useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import Sidebar from './Sidebar';
import Header from './Header';
import Footer from './Footer';
import CookieBanner from './CookieBanner';
import BottomNav from './BottomNav';
import AnimatedOutlet from './AnimatedOutlet';
import SubscriptionWall from './SubscriptionWall';
import LegalAcceptModal from './LegalAcceptModal';
import { useSubscription } from '@/lib/useSubscription';

// Pages accessibles sans abonnement (même après expiration de l'essai)
const FREE_ROUTES = ['/Pricing'];
// Pages consultables sans être connecté
const PUBLIC_ROUTES = ['/Pricing', '/About', '/Contact'];

export default function AppLayout() {
  const { isAuthenticated } = useAuth();
  const { pathname, search } = useLocation();
  if (!isAuthenticated && !PUBLIC_ROUTES.includes(pathname)) {
    return <Navigate to={`/login?returnUrl=${encodeURIComponent(pathname + search)}`} replace />;
  }
  return <AppShell />;
}

function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { hasAccess, isLoading, trialExpired, trialDaysLeft } = useSubscription();
  const location = useLocation();

  const isFreePage = FREE_ROUTES.includes(location.pathname);
  const showWall = !isLoading && !hasAccess && !isFreePage;

  return (
    <div className="min-h-screen bg-background">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="lg:ml-[240px] flex flex-col min-h-screen">
        <header className="sticky top-0 z-30" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
          <Header onMenuToggle={() => setMobileOpen(!mobileOpen)} />
        </header>
        <main className="flex-1 relative overflow-hidden">
          <AnimatedOutlet />
        </main>
        <div className="hidden lg:block">
          <Footer />
        </div>
        {/* Mobile footer is rendered inside AnimatedOutlet */}
      </div>
      <BottomNav />
      <CookieBanner />
      <LegalAcceptModal />
      {showWall && (
        <SubscriptionWall
          trialExpired={trialExpired}
          daysLeft={trialDaysLeft}
        />
      )}
    </div>
  );
}