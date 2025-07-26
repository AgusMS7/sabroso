import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMapMarkerAlt, faCheck, faGlobe, faStore } from '@fortawesome/free-solid-svg-icons';
import { SucursalDto } from '../../Interfaces/ABM/Sucursal';

interface SucursalMultiSelectorProps {
  sucursales: SucursalDto[];
  selectedSucursales: string[];
  onSelectionChange: (selectedIds: string[]) => void;
  disabled?: boolean;
}

export const SucursalMultiSelector: React.FC<SucursalMultiSelectorProps> = ({
  sucursales,
  selectedSucursales,
  onSelectionChange,
  disabled = false,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const handleSelectAll = () => {
    const allIds = sucursales.map((s) => s.id);
    onSelectionChange(allIds);
  };

  const handleSelectNone = () => {
    onSelectionChange([]);
  };

  const handleToggleSucursal = (sucursalId: string) => {
    if (selectedSucursales.includes(sucursalId)) {
      onSelectionChange(selectedSucursales.filter((id) => id !== sucursalId));
    } else {
      onSelectionChange([...selectedSucursales, sucursalId]);
    }
  };

  const getDisplayText = () => {
    if (selectedSucursales.length === 0) {
      return 'Seleccionar sucursales...';
    }

    // Caso especial: solo hay una sucursal disponible
    if (sucursales.length === 1) {
      const sucursal = sucursales[0];
      return `🏢 ${sucursal?.nombre || 'Sucursal'} (única disponible)`;
    }

    // Múltiples sucursales disponibles
    if (selectedSucursales.length === sucursales.length) {
      return `🌍 Todas las sucursales (${sucursales.length})`;
    }
    if (selectedSucursales.length === 1) {
      const sucursal = sucursales.find((s) => s.id === selectedSucursales[0]);
      return `🏢 ${sucursal?.nombre || 'Sucursal'}`;
    }
    return `🏢 ${selectedSucursales.length} sucursales seleccionadas`;
  };

  return (
    <div className="relative">
      <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
        <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
        Sucursales Aplicables
      </label>

      <div className="relative">
        <button
          type="button"
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          disabled={disabled}
          className={`
            w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3
            text-left text-sm text-text-dark-primary transition-all
            focus:border-accent-cyan focus:outline-none focus:ring-2 focus:ring-accent-cyan/20
            ${disabled ? 'cursor-not-allowed opacity-50' : 'hover:border-accent-cyan/50'}
            ${selectedSucursales.length === 0 ? 'text-text-dark-secondary' : ''}
          `}
        >
          <div className="flex items-center justify-between">
            <span>{getDisplayText()}</span>
            <FontAwesomeIcon
              icon={faMapMarkerAlt}
              className={`text-accent-cyan transition-transform ${
                isDropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>

        {isDropdownOpen && (
          <div className="absolute z-50 mt-1 w-full rounded-lg border border-border-dark-subtle bg-dark-surface shadow-xl">
            {/* Header with actions */}
            <div className="border-b border-border-dark-subtle p-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="flex-1 rounded-md bg-accent-cyan px-3 py-1.5 text-xs font-medium text-dark-primary transition-colors hover:bg-accent-cyan-hover"
                >
                  <FontAwesomeIcon icon={faGlobe} className="mr-1" />
                  Todas
                </button>
                <button
                  type="button"
                  onClick={handleSelectNone}
                  className="flex-1 rounded-md bg-dark-primary px-3 py-1.5 text-xs font-medium text-text-dark-secondary transition-colors hover:bg-dark-primary/80"
                >
                  Ninguna
                </button>
              </div>
            </div>

            {/* Sucursales list */}
            <div className="max-h-60 overflow-y-auto">
              {sucursales.length === 0 ? (
                <div className="p-4 text-center text-sm text-text-dark-secondary">
                  No hay sucursales disponibles
                </div>
              ) : (
                sucursales.map((sucursal) => (
                  <label
                    key={sucursal.id}
                    className="flex cursor-pointer items-center px-4 py-3 transition-colors hover:bg-dark-primary/50"
                  >
                    <input
                      type="checkbox"
                      checked={selectedSucursales.includes(sucursal.id)}
                      onChange={() => handleToggleSucursal(sucursal.id)}
                      className="sr-only"
                    />
                    <div
                      className={`
                      mr-3 flex h-5 w-5 items-center justify-center rounded border-2 transition-all
                      ${
                        selectedSucursales.includes(sucursal.id)
                          ? 'border-accent-cyan bg-accent-cyan text-dark-primary'
                          : 'border-border-dark-subtle bg-transparent'
                      }
                    `}
                    >
                      {selectedSucursales.includes(sucursal.id) && (
                        <FontAwesomeIcon icon={faCheck} className="text-xs" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center">
                        <FontAwesomeIcon icon={faStore} className="mr-2 text-accent-cyan" />
                        <span className="text-sm text-text-dark-primary">{sucursal.nombre}</span>
                      </div>
                    </div>
                  </label>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Info text */}
      <div className="mt-2 rounded-lg bg-dark-surface/30 p-3">
        <p className="text-xs text-text-dark-secondary">
          {sucursales.length === 1 ? (
            <>💡 <strong>Una sucursal disponible:</strong> Selecciona la sucursal para aplicar la promoción específicamente a ella.</>
          ) : selectedSucursales.length === 0 ? (
            <>💡 <strong>Ninguna sucursal seleccionada:</strong> Debes seleccionar al menos una sucursal para continuar.</>
          ) : (
            <>💡 <strong>Alcance de promoción:</strong> Selecciona <strong>todas las sucursales</strong> para una promoción general,
            o selecciona <strong>sucursales específicas</strong> para aplicar solo a esas ubicaciones.</>
          )}
        </p>
      </div>

      {/* Validation error */}
      {selectedSucursales.length === 0 && (
        <div className="mt-2 rounded-lg border border-red-500/20 bg-red-500/10 p-2">
          <p className="text-xs text-red-400">⚠️ Debes seleccionar al menos una sucursal</p>
        </div>
      )}

      {/* Click outside to close */}
      {isDropdownOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setIsDropdownOpen(false)} />
      )}
    </div>
  );
};
