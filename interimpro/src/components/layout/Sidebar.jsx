import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Briefcase, Building2, CalendarDays,
  BarChart3, Settings, UserCircle, CalendarPlus, LogOut, LogIn,
} from 'lucide-react';
import MonCompteModal from './MonCompteModal';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useTheme } from '@/lib/themeContext';
import { useT } from '@/lib/i18n';
import { useAuth } from '@/lib/AuthContext';

export default function Sidebar({ mobileOpen, onClose }) {
  const location = useLocation();
  const [compteOpen, setCompteOpen] = useState(false);
  const { langue } = useTheme();
  const t = useT(langue);

  const { user } = useAuth();
  const { data: profiles = [] } = useQuery({
    queryKey: ['userprofile', user?.email],
    queryFn: () => base44.entities.UserProfile.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });
  const profile = profiles[0];

  const navItems = [
    { path: '/Dashboard', icon: LayoutDashboard, label: t('nav_dashboard') },
    { path: '/Missions', icon: Briefcase, label: t('nav_missions') },
    { path: '/Etablissements', icon: Building2, label: t('nav_etablissements') },
    { path: '/Calendrier', icon: CalendarDays, label: t('nav_calendrier') },
    { path: '/Analyses', icon: BarChart3, label: t('nav_analyses') },
    { path: '/ImportGoogleCalendar', icon: CalendarPlus, label: 'Import Google' },
  ];

  const NavItem = ({ path, icon: Icon, label }) => {
    const isActive = location.pathname === path;
    return (
      <Link
        to={path}
        onClick={onClose}
        className={`
          flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group
          ${isActive
            ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
            : 'text-sidebar-foreground hover:text-foreground hover:bg-sidebar-accent'
          }
        `}
      >
        <Icon className="w-5 h-5 flex-shrink-0" />
        <span className="text-sm font-medium truncate">{label}</span>
      </Link>
    );
  };

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />
      )}

      <aside className={`
        fixed top-0 left-0 h-full z-50 w-[240px] bg-sidebar border-r border-sidebar-border
        flex flex-col py-5 px-3 gap-1 transition-transform duration-300
        lg:translate-x-0
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Logo — clickable, goes to Dashboard */}
        <Link to="/Dashboard" onClick={onClose} className="flex items-center gap-3 px-3 mb-6 group">
          <img src="/favicon-interimpro.png" alt="InterimPro" className="w-9 h-9 flex-shrink-0" />
          <div>
            <p className="text-sm font-bold text-foreground leading-tight">InterimPro</p>
            <p className="text-[10px] text-muted-foreground">Infirmier(e) intérimaire</p>
          </div>
        </Link>

        {/* Main nav */}
        <nav className="flex flex-col gap-1 flex-1">
          {navItems.map(item => <NavItem key={item.path} {...item} />)}
        </nav>

        {/* Separator */}
        <div className="mx-2 h-px bg-sidebar-border my-2" />

        {/* Bottom */}
        <div className="flex flex-col gap-1">
          {/* Greeting with avatar */}
          <div className="flex items-center gap-2 px-3 py-1.5 mb-1">
            <div className="w-8 h-8 rounded-full overflow-hidden bg-primary/15 border-2 border-primary/30 flex items-center justify-center flex-shrink-0">
              {profile?.photo_url
                ? <img src={profile.photo_url} alt="Profil" className="w-full h-full object-cover" />
                : profile?.first_name
                  ? <span className="text-xs font-bold text-primary">{(profile.first_name?.[0] || '').toUpperCase()}{(profile.last_name?.[0] || '').toUpperCase()}</span>
                  : <UserCircle className="w-4 h-4 text-primary" />}
            </div>
            <p className="text-xs font-semibold text-primary truncate">
              {profile?.first_name ? `Bonjour, ${profile.first_name} 👋` : 'Bonjour 👋'}
            </p>
          </div>

          {/* Mon Compte */}
          <button
            onClick={() => setCompteOpen(true)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 text-sidebar-foreground hover:text-foreground hover:bg-sidebar-accent w-full"
          >
            <UserCircle className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm font-medium truncate">{t('nav_mon_compte')}</span>
          </button>

          <Link
            to="/Parametres"
            onClick={onClose}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${
              location.pathname === '/Parametres'
                ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                : 'text-sidebar-foreground hover:text-foreground hover:bg-sidebar-accent'
            }`}
          >
            <Settings className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm font-medium truncate">{t('nav_parametres')}</span>
          </Link>

          {user ? (
            <button
              onClick={() => base44.auth.logout()}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 text-sidebar-foreground hover:text-destructive hover:bg-destructive/10 w-full"
            >
              <LogOut className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm font-medium">Se déconnecter</span>
            </button>
          ) : (
            <button
              onClick={() => base44.auth.redirectToLogin()}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 text-primary hover:bg-primary/10 w-full"
            >
              <LogIn className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm font-medium">Se connecter / S'inscrire</span>
            </button>
          )}
        </div>
      </aside>

      <MonCompteModal open={compteOpen} onOpenChange={setCompteOpen} />
    </>
  );
}