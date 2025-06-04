import React from 'react';

interface DashboardSectionTitleProps {
  children: React.ReactNode;
  className?: string;
}

export const DashboardSectionTitle: React.FC<DashboardSectionTitleProps> = ({ children, className }) => (
  <h2 className={`text-2xl md:text-3xl font-bold font-display text-text-dark-primary mb-6 text-center ${className || ''}`}>
    {children}
  </h2>
);

export default DashboardSectionTitle;
