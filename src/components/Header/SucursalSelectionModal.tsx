import React from 'react';
import { createPortal } from 'react-dom';
import { useSucursal, Sucursal } from '../../context/SucursalProvider';
import { MapPinIcon, ClockIcon, BuildingStorefrontIcon } from '@heroicons/react/24/outline';

interface SucursalSelectionModalProps {
  isOpen: boolean;
}

export const SucursalSelectionModal: React.FC<SucursalSelectionModalProps> = ({ isOpen }) => {
  const {
    sucursales,
    isLoading,
    error,
    setSucursalActiva,
    loadSucursales
  } = useSucursal();

  // No renderizar si no está abierto
  if (!isOpen) return null;

  // Manejar selección de sucursal
  const handleSelectSucursal = (sucursal: Sucursal) => {
    console.log('🏢 Seleccionando sucursal desde modal:', sucursal.nombre);
    setSucursalActiva(sucursal);
  };

  // Manejar retry si hay error
  const handleRetry = () => {
    loadSucursales();
  };

  const modalContent = (
    <div className="fixed inset-0 z-[99999] overflow-y-auto">
      {/* Backdrop - no clickeable */}
      <div className="fixed inset-0 bg-dark-primary bg-opacity-80 backdrop-blur-sm transition-opacity" />

      {/* Modal Container */}
      <div className="flex min-h-screen items-center justify-center p-4 pt-20">
        <div className="relative bg-dark-surface rounded-card shadow-card-dark max-w-2xl w-full max-h-[80vh] overflow-hidden border border-border-dark-subtle">

          {/* Header */}
          <div className="bg-dark-primary px-6 py-4 border-b border-border-dark-subtle">
            <div className="flex items-center gap-3">
              <BuildingStorefrontIcon className="h-8 w-8 text-accent-cyan" />
              <div>
                <h2 className="text-xl font-display font-semibold text-text-dark-primary">
                  Selecciona una Sucursal
                </h2>
                <p className="text-text-dark-secondary text-sm">
                  Elige la sucursal donde deseas realizar tus operaciones
                </p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">

            {/* Loading State */}
            {isLoading && (
              <div className="flex flex-col items-center justify-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-cyan mb-4"></div>
                <p className="text-text-dark-secondary">Cargando sucursales disponibles...</p>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="flex flex-col items-center justify-center py-8">
                <div className="bg-accent-magenta/10 border border-accent-magenta/30 rounded-lg p-4 mb-4 w-full">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-accent-magenta" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-accent-magenta">
                        Error al cargar sucursales
                      </h3>
                      <div className="mt-2 text-sm text-text-dark-secondary">
                        <p>{error}</p>
                      </div>
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleRetry}
                  className="bg-accent-cyan text-dark-primary px-4 py-2 rounded-lg hover:bg-accent-cyan-hover transition-colors font-medium"
                >
                  Reintentar
                </button>
              </div>
            )}

            {/* No Sucursales */}
            {!isLoading && !error && sucursales.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8">
                <BuildingStorefrontIcon className="h-16 w-16 text-text-dark-secondary mb-4" />
                <h3 className="text-lg font-medium text-text-dark-primary mb-2">
                  No hay sucursales disponibles
                </h3>
                <p className="text-text-dark-secondary text-center mb-4">
                  No se encontraron sucursales activas. Por favor, contacta al administrador.
                </p>
                <button
                  onClick={handleRetry}
                  className="bg-accent-cyan text-dark-primary px-4 py-2 rounded-lg hover:bg-accent-cyan-hover transition-colors font-medium"
                >
                  Recargar
                </button>
              </div>
            )}

            {/* Lista de Sucursales */}
            {!isLoading && !error && sucursales.length > 0 && (
              <div className="space-y-4">
                <p className="text-text-dark-secondary text-sm mb-4">
                  Selecciona la sucursal donde deseas trabajar. Esta configuración se guardará para futuras sesiones.
                </p>

                <div className="grid gap-4 max-h-96 overflow-y-auto">
                  {sucursales.map((sucursal) => (
                    <button
                      key={sucursal.id}
                      onClick={() => handleSelectSucursal(sucursal)}
                      className="text-left p-4 border border-border-dark-subtle rounded-lg hover:border-accent-cyan hover:bg-dark-primary/50 transition-all group hover-lift"
                    >
                      <div className="flex items-start gap-4">

                        {/* Icon */}
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 bg-accent-cyan/10 rounded-lg flex items-center justify-center group-hover:bg-accent-cyan/20 transition-colors">
                            <BuildingStorefrontIcon className="h-6 w-6 text-accent-cyan" />
                          </div>
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          {/* Nombre */}
                          <h3 className="text-lg font-semibold text-text-dark-primary group-hover:text-accent-cyan transition-colors">
                            {sucursal.nombre}
                          </h3>

                          {/* Empresa */}
                          {sucursal.empresa && (
                            <p className="text-sm text-text-dark-secondary mb-2">
                              {sucursal.empresa.nombre}
                            </p>
                          )}

                          {/* Dirección */}
                          {sucursal.domicilio && (
                            <div className="flex items-center gap-1 text-sm text-text-dark-secondary mb-2">
                              <MapPinIcon className="h-4 w-4" />
                              <span>
                                {sucursal.domicilio.calle} {sucursal.domicilio.numero}, {sucursal.domicilio.localidad}
                                {sucursal.domicilio.codigoPostal && ` (${sucursal.domicilio.codigoPostal})`}
                              </span>
                            </div>
                          )}

                          {/* Horarios */}
                          <div className="flex items-center gap-1 text-sm text-text-dark-secondary">
                            <ClockIcon className="h-4 w-4" />
                            <span>
                              {sucursal.horarioApertura} - {sucursal.horarioCierre}
                            </span>
                          </div>
                        </div>

                        {/* Arrow */}
                        <div className="flex-shrink-0">
                          <svg
                            className="h-5 w-5 text-text-dark-secondary group-hover:text-accent-cyan transition-colors"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          {!isLoading && !error && sucursales.length > 0 && (
            <div className="bg-dark-primary px-6 py-4 border-t border-border-dark-subtle">
              <div className="flex items-center gap-2 text-sm text-text-dark-secondary">
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <span>
                  Tu selección se guardará automáticamente y podrás cambiarla después desde el menú superior.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  // Render using portal for better z-index handling
  return createPortal(modalContent, document.body);
};
