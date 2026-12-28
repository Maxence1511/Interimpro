import React from 'react';

export default function MetricCard({ label, value, subtitle, borderColor, borderStyle, icon: Icon, iconStyle, iconBgStyle }) {
  return (
    <div className={`bg-card rounded-xl p-5 border-l-4 ${borderColor || ''} border border-border`} style={borderStyle}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
          <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
          {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        {Icon && (
          <div className="p-2.5 rounded-lg bg-accent" style={iconBgStyle}>
            <Icon className="w-5 h-5 text-muted-foreground" style={iconStyle} />
          </div>
        )}
      </div>
    </div>
  );
}