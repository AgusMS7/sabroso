import React from 'react';
import { ABMRoutes, PlanillaRoutes } from '../../Interfaces/NavigationInterfaces/Routes';
import { ImageLink } from '../ImageLink/ImageLink';

export const DashboardABMSection: React.FC = () => {
  // Unir ABMRoutes y PlanillaRoutes para mostrar todas las secciones admin
  const allAdminSections = [...ABMRoutes, ...PlanillaRoutes];

  return (
    <section className="mt-16">
      <h2 className="text-2xl md:text-3xl font-bold font-display text-text-dark-primary mb-6 text-center">
        Consola de Gestión Rápida
      </h2>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 max-w-6xl mx-auto">
        {allAdminSections.map((route) => (
          <ImageLink
            key={route.name + route.type}
            dropdown={route.dropdown}
            imagen={route.imagen}
            name={route.name}
            type={route.type}
            route={route.route}
          />
        ))}
      </div>
    </section>
  );
};

export default DashboardABMSection;
