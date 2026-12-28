import React, { useState, useEffect } from 'react';
import { Menu, ChevronLeft } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useNotifications } from '@/lib/useNotifications';
import NotificationPanel from './NotificationPanel';
import { useMissionAutoUpdate } from '@/lib/useMissionAutoUpdate';

const ROOT_ROUTES = ['/Dashboard', '/Missions', '/Calendrier', '/Analyses', '/Parametres', '/Pricing'];

export default function Header({ onMenuToggle }) {
  const [time, setTime] = useState(new Date());
  const location = useLocation();
  const navigate = useNavigate();

  const isRootRoute = ROOT_ROUTES.some(r => location.pathname === r);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { data: missions = [] } = useQuery({
    queryKey: ['missions'],
    queryFn: () => base44.entities.Mission.list('-date_debut'),
  });

  useMissionAutoUpdate(missions);
  const notifications = useNotifications(missions);

  return (
    <header className="h-16 border-b border-border bg-card/80 backdrop-blur-sm flex items-center justify-between px-4 lg:px-6">
      <div className="flex items-center gap-1">
        {/* Mobile: back button on sub-routes, menu button on root routes */}
        {!isRootRoute ? (
          <button
            onClick={() => navigate(-1)}
            className="lg:hidden p-2 rounded-lg hover:bg-accent text-muted-foreground"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={onMenuToggle}
            className="lg:hidden p-2 rounded-lg hover:bg-accent text-muted-foreground"
            title="Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="lg:hidden">
          <span className="text-sm font-semibold text-foreground">InterimPro</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden sm:flex flex-col items-end">
          <span className="text-sm font-semibold text-foreground tabular-nums tracking-wide">
            {format(time, 'HH:mm:ss')}
          </span>
          <span className="text-xs text-muted-foreground capitalize">
            {format(time, 'EEEE d MMMM yyyy', { locale: fr })}
          </span>
        </div>
        <NotificationPanel notifications={notifications} />
      </div>
    </header>
  );
}