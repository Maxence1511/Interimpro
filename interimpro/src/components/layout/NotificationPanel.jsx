import React, { useState, useRef, useEffect } from 'react';
import { Bell, X, AlertTriangle, Info, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const LEVEL_CONFIG = {
  urgent: { icon: AlertTriangle, color: 'text-red-500', bg: 'bg-red-500/10 border-red-500/20', badge: 'bg-red-500' },
  warning: { icon: AlertCircle, color: 'text-orange-500', bg: 'bg-orange-500/10 border-orange-500/20', badge: 'bg-orange-500' },
  info: { icon: Info, color: 'text-blue-500', bg: 'bg-blue-500/10 border-blue-500/20', badge: 'bg-blue-500' },
};

export default function NotificationPanel({ notifications = [] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  const urgent = notifications.filter(n => n.level === 'urgent').length;
  const badgeCount = notifications.length;
  const badgeColor = urgent > 0 ? 'bg-red-500' : notifications.some(n => n.level === 'warning') ? 'bg-orange-500' : 'bg-primary';

  useEffect(() => {
    const handleClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const goToMission = (missionId) => {
    navigate('/Missions');
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="relative p-2 rounded-lg hover:bg-accent text-muted-foreground transition-colors"
        title="Notifications"
      >
        <Bell className="w-5 h-5" />
        {badgeCount > 0 && (
          <span className={`absolute top-1 right-1 min-w-[18px] h-[18px] px-1 ${badgeColor} rounded-full text-[10px] font-bold text-white flex items-center justify-center`}>
            {badgeCount > 9 ? '9+' : badgeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 w-80 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h3 className="font-semibold text-foreground">Notifications</h3>
            <button onClick={() => setOpen(false)} className="p-1 rounded hover:bg-accent text-muted-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>

          {notifications.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
              Aucune alerte
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto divide-y divide-border/50">
              {notifications.map(n => {
                const cfg = LEVEL_CONFIG[n.level];
                const Icon = cfg.icon;
                return (
                  <div key={n.id} className={`p-3 border ${cfg.bg}`}>
                    <div className="flex items-start gap-2">
                      <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${cfg.color}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground leading-tight">{n.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 leading-tight">{n.description}</p>
                        <button
                          onClick={() => goToMission(n.missionId)}
                          className="text-xs text-primary underline mt-1 hover:no-underline"
                        >
                          Voir la mission →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}