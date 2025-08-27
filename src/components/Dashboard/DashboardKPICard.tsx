import React from 'react';

interface DashboardKPICardProps {
  label: string;
  value: string | number;
  accentColorClass?: string;
  color?: string;
}

export const DashboardKPICard: React.FC<DashboardKPICardProps> = ({
  label,
  value,
  accentColorClass = 'text-accent-cyan',
  color = 'bg-dark-surface'
}) => {
  return (
    <div className={`${color} p-6 rounded-xl border border-dark-border shadow-lg`}>
      <div className="text-center">
        <div className="text-sm text-text-dark-secondary mb-2">{label}</div>
        <div className={`text-2xl font-bold ${accentColorClass}`}>
          {value}
        </div>
      </div>
    </div>
  );
};

export default DashboardKPICard;
