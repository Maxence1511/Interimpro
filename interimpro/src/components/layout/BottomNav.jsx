import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Briefcase, CalendarDays, Settings } from 'lucide-react';

const NAV_ITEMS = [
  { path: '/Dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/Missions', icon: Briefcase, label: 'Missions' },
  { path: '/Calendrier', icon: CalendarDays, label: 'Calendrier' },
  { path: '/Parametres', icon: Settings, label: 'Paramètres' },
];

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  const handleTap = (path) => {
    if (location.pathname === path) {
      // Scroll the animated outlet container back to top
      const main = document.querySelector('main [style*="overflow"]') || document.querySelector('main > div');
      if (main) main.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate(path);
    }
  };

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card border-t border-border flex items-stretch"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {NAV_ITEMS.map(({ path, icon: Icon, label }) => {
        const isActive = location.pathname === path;
        return (
          <button
            key={path}
            onClick={() => handleTap(path)}
            className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 select-none transition-colors ${
              isActive ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />
            <span className="text-[10px] font-medium">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}