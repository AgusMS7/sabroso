import React from 'react';

interface DashboardKPICardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  accentColorClass?: string;
}

export const DashboardKPICard: React.FC<DashboardKPICardProps> = ({ label, value, icon, accentColorClass }) => (
  <div className={`rounded-xl p-6 flex flex-col items-center shadow-card-dark bg-dark-surface text-text-dark-primary`}>
    {icon && <span className={`mb-3 text-4xl ${accentColorClass || 'text-accent-cyan'}`}>{icon}</span>}
    <span className={`text-4xl font-bold font-display mb-2 ${accentColorClass || 'text-accent-cyan'}`}>{value}</span>
    <span className="text-base font-medium text-text-dark-secondary text-center">{label}</span>
  </div>
);

export default DashboardKPICard;
