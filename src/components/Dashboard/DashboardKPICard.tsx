import React from 'react';

interface DashboardKPICardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  accentColorClass?: string;
  color?: string; // alias más intuitivo usado por algunos componentes
}

export const DashboardKPICard: React.FC<DashboardKPICardProps> = ({ label, value, icon, accentColorClass, color }) => {
  // Priorizar color si se pasa (puede ser clase bg-* o text-*)
  const resolvedClass = accentColorClass || color || 'text-accent-cyan';
  const valueColor = resolvedClass.startsWith('bg-') ? '' : resolvedClass; // evitar aplicar bg-* al texto directamente
  const badgeBg = resolvedClass.startsWith('bg-') ? resolvedClass : '';

  return (
    <div className={`rounded-xl p-6 flex flex-col items-center shadow-card-dark bg-dark-surface text-text-dark-primary`}>
      {icon && <span className={`mb-3 text-4xl ${valueColor || 'text-accent-cyan'}`}>{icon}</span>}
      <span className={`text-4xl font-bold font-display mb-2 ${valueColor || 'text-accent-cyan'}`}>{value}</span>
      <span className="text-base font-medium text-text-dark-secondary text-center">{label}</span>
      {badgeBg && <div className={`mt-2 w-10 h-1 rounded-full ${badgeBg}`}></div>}
    </div>
  );
};

export default DashboardKPICard;
