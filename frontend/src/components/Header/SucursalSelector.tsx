import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSucursal, Sucursal } from '../../context/SucursalProvider';
import { useCart } from '../../context/CarritoProvider';
import { ChevronDownIcon, MapPinIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faShoppingCart, faTimes } from '@fortawesome/free-solid-svg-icons';

interface SucursalSelectorProps {
  className?: string;
}

export const SucursalSelector: React.FC<SucursalSelectorProps> = ({ className = '' }) => {
  // Context
  const { 
    sucursalActiva, 
    sucursales, 
    isLoading, 
    error, 
    setSucursalActiva,
    loadSucursales 
  } = useSucursal();
  
  // Estado local
  const [isOpen, setIsOpen] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedSucursal, setSelectedSucursal] = useState<Sucursal | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Carrito context
  const { cart, resetCart } = useCart();

  // Cerrar dropdown al hacer click fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Manejar selección de sucursal
  const handleSucursalSelect = (sucursal: Sucursal) => {
    if (sucursal.id !== sucursalActiva?.id) {
      // Verificar si hay productos en el carrito
      if (cart.length > 0) {
        console.log('⚠�� Hay productos en el carrito, mostrando modal de confirmación');
        setSelectedSucursal(sucursal);
        setShowConfirmModal(true);
        setIsOpen(false);
      } else {
        // No hay productos, cambiar directamente
        console.log('🔄 Cambiando sucursal a:', sucursal.nombre);
        setSucursalActiva(sucursal);
        setIsOpen(false);

        // Recargar página para actualizar todos los datos
        setTimeout(() => {
          window.location.reload();
        }, 100);
      }
    } else {
      setIsOpen(false);
    }
  };


  // Confirmar cambio de sucursal vaciando carrito
  const handleConfirmClearCart = () => {
    if (selectedSucursal) {
      console.log('🛒 Vaciando carrito y cambiando sucursal a:', selectedSucursal.nombre);
      resetCart();
      setSucursalActiva(selectedSucursal);
      setShowConfirmModal(false);
      setSelectedSucursal(null);

      // Recargar página para actualizar todos los datos
      setTimeout(() => {
        window.location.reload();
      }, 100);
    }
  };

  // Cancelar cambio de sucursal
  const handleCancelChange = () => {
    console.log('❌ Cancelando cambio de sucursal');
    setShowConfirmModal(false);
    setSelectedSucursal(null);
  };

  // Manejar retry si hay error
  const handleRetry = () => {
    loadSucursales();
  };

  // Render del estado de carga
  if (isLoading) {
    return (
      <div className={`flex items-center gap-2 px-3 py-2 ${className}`}>
        <MapPinIcon className="h-4 w-4 text-text-dark-secondary animate-spin" />
        <span className="text-sm text-text-dark-secondary">Cargando...</span>
      </div>
    );
  }

  // Render del estado de error
  if (error) {
    return (
      <div className={`flex items-center gap-2 px-3 py-2 ${className}`}>
        <MapPinIcon className="h-4 w-4 text-accent-magenta" />
        <button
          onClick={handleRetry}
          className="text-sm text-accent-magenta hover:text-accent-magenta-hover underline"
          title="Reintentar carga de sucursales"
        >
          Error - Reintentar
        </button>
      </div>
    );
  }

  // Si no hay sucursales disponibles
  if (sucursales.length === 0) {
    return (
      <div className={`flex items-center gap-2 px-3 py-2 ${className}`}>
        <MapPinIcon className="h-4 w-4 text-accent-cyan" />
        <span className="text-sm text-accent-cyan">Sin sucursales</span>
      </div>
    );
  }

  // Si no hay sucursal seleccionada
  if (!sucursalActiva) {
    return (
      <div className={`relative ${className}`} ref={dropdownRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-accent-magenta bg-accent-magenta/10 border border-accent-magenta/30 rounded-lg hover:bg-accent-magenta/20 transition-colors"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
        >
          <MapPinIcon className="h-4 w-4" />
          <span>Seleccionar Sucursal</span>
          <ChevronDownIcon className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute top-full left-0 mt-1 w-64 bg-dark-surface border border-border-dark-subtle rounded-lg shadow-card-dark z-[60]">
            <div className="p-2">
              <div className="text-xs text-text-dark-secondary px-2 py-1 mb-1">
                Selecciona una sucursal para continuar:
              </div>
              {sucursales.map((sucursal) => (
                <button
                  key={sucursal.id}
                  onClick={() => handleSucursalSelect(sucursal)}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-dark-primary rounded-md transition-colors flex items-start gap-2"
                >
                  <MapPinIcon className="h-4 w-4 text-text-dark-secondary mt-0.5" />
                  <div>
                    <div className="font-medium text-text-dark-primary">{sucursal.nombre}</div>
                    {sucursal.domicilio && (
                      <div className="text-xs text-text-dark-secondary">
                        {sucursal.domicilio.calle} {sucursal.domicilio.numero}, {sucursal.domicilio.localidad}
                      </div>
                    )}
                    <div className="text-xs text-text-dark-secondary">
                      {sucursal.horarioApertura} - {sucursal.horarioCierre}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Render normal con sucursal seleccionada
  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-text-dark-primary bg-dark-surface border border-border-dark-subtle rounded-lg hover:bg-dark-primary transition-colors"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        title={`Sucursal actual: ${sucursalActiva.nombre}`}
      >
        <MapPinIcon className="h-4 w-4 text-accent-cyan" />
        <span className="max-w-32 truncate">{sucursalActiva.nombre}</span>
        <ChevronDownIcon className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-64 bg-dark-surface border border-border-dark-subtle rounded-lg shadow-card-dark z-[60]">
          <div className="p-2">
            <div className="text-xs text-text-dark-secondary px-2 py-1 mb-1">
              Sucursales disponibles:
            </div>
            {sucursales.map((sucursal) => {
              const isSelected = sucursal.id === sucursalActiva.id;

              return (
                <button
                  key={sucursal.id}
                  onClick={() => handleSucursalSelect(sucursal)}
                  className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors flex items-start gap-2 ${
                    isSelected
                      ? 'bg-accent-cyan/10 text-accent-cyan'
                      : 'hover:bg-dark-primary'
                  }`}
                  disabled={isSelected}
                >
                  <MapPinIcon className={`h-4 w-4 mt-0.5 ${
                    isSelected ? 'text-accent-cyan' : 'text-text-dark-secondary'
                  }`} />
                  <div className="flex-1">
                    <div className={`font-medium ${
                      isSelected ? 'text-accent-cyan' : 'text-text-dark-primary'
                    }`}>
                      {sucursal.nombre}
                      {isSelected && (
                        <span className="ml-2 text-xs font-normal text-accent-cyan">(Actual)</span>
                      )}
                    </div>
                    {sucursal.domicilio && (
                      <div className={`text-xs ${
                        isSelected ? 'text-accent-cyan/80' : 'text-text-dark-secondary'
                      }`}>
                        {sucursal.domicilio.calle} {sucursal.domicilio.numero}, {sucursal.domicilio.localidad}
                      </div>
                    )}
                    <div className={`text-xs ${
                      isSelected ? 'text-accent-cyan/80' : 'text-text-dark-secondary'
                    }`}>
                      {sucursal.horarioApertura} - {sucursal.horarioCierre}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {sucursales.length > 1 && (
            <div className="border-t border-border-dark-subtle p-2">
              <div className="text-xs text-text-dark-secondary px-2">
                💡 Cambiar de sucursal recargará la página
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal de confirmación para cambio de sucursal */}
      {showConfirmModal && selectedSucursal && createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[99999] p-4">
          <div className="bg-dark-surface rounded-lg shadow-2xl max-w-md w-full p-6 transform transition-all border border-border-dark-subtle">
            {/* Header del modal */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <ExclamationTriangleIcon className="h-6 w-6 text-yellow-400" />
                <h3 className="text-lg font-semibold text-text-dark-primary">
                  Cambiar Sucursal
                </h3>
              </div>
              <button
                onClick={handleCancelChange}
                className="text-text-dark-secondary hover:text-text-dark-primary"
              >
                <FontAwesomeIcon icon={faTimes} className="h-5 w-5" />
              </button>
            </div>

            {/* Contenido del modal */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <FontAwesomeIcon icon={faShoppingCart} className="text-accent-cyan" />
                <span className="text-sm text-text-dark-secondary">
                  Tienes <strong className="text-text-dark-primary">{cart.length} producto{cart.length !== 1 ? 's' : ''}</strong> en tu carrito
                </span>
              </div>

              <p className="text-text-dark-secondary text-sm mb-4">
                Estás cambiando de <strong className="text-text-dark-primary">{sucursalActiva?.nombre}</strong> a{' '}
                <strong className="text-text-dark-primary">{selectedSucursal.nombre}</strong>.
              </p>

              <div className="bg-yellow-400/10 border border-yellow-400/30 rounded-lg p-3 mb-4">
                <p className="text-sm text-yellow-200">
                  ⚠️ Los productos en tu carrito son de la sucursal actual. Al cambiar de sucursal,
                  es recomendable vaciar el carrito para evitar problemas de disponibilidad.
                </p>
              </div>

              <p className="text-text-dark-secondary text-sm">
                Para cambiar de sucursal, debes vaciar tu carrito actual.
              </p>
            </div>

            {/* Botones del modal */}
            <div className="flex flex-col gap-3">
              <button
                onClick={handleConfirmClearCart}
                className="w-full bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary py-3 px-4 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
              >
                <FontAwesomeIcon icon={faTimes} />
                Vaciar carrito y cambiar sucursal
              </button>

              <button
                onClick={handleCancelChange}
                className="w-full bg-dark-hover hover:bg-dark-hover-strong text-text-dark-secondary py-2 px-4 rounded-lg font-medium transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
