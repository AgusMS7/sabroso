import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faPlus, faBuilding, faFilter } from '@fortawesome/free-solid-svg-icons';
import { Button } from '../../Botones/Button';
import { useSucursal } from '../../../context/SucursalProvider';

interface ABMPageHeaderProps {
  title: string;
  subtitle?: string;
  addLink?: string;
  addTitle?: string;
  totalLabel?: string;
  icon?: any;
  backPath?: string;
  searchValue?: string;
  onSearchChange?: (v: string) => void;
  filtersContent?: JSX.Element | null;
  rightContent?: JSX.Element | null;
  noBorder?: boolean;
  noTopDivider?: boolean;
}

export const ABMPageHeader = ({
  title,
  subtitle,
  addLink,
  addTitle,
  totalLabel,
  icon,
  backPath,
  searchValue,
  onSearchChange,
  filtersContent,
  rightContent,
  noBorder = false,
  noTopDivider = false,
}: ABMPageHeaderProps) => {
  const navigate = useNavigate();
  const { sucursalActiva } = useSucursal();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const handleBack = () => {
    if (backPath) navigate(backPath);
    else navigate(-1);
  };

  return (
    <div className="mb-6 md:mb-8">
      <div className={`bg-dark-surface ${noBorder ? '' : 'border border-border-dark-subtle'} rounded-2xl p-0 shadow-card-dark`}>
        {/* Grid 3x2: botones laterales ocupan toda la altura, centro con 2 cajas */}
        <div className="grid grid-cols-[auto,1fr,auto] grid-rows-[auto,auto] items-stretch">
          {/* Izquierda: Volver (ocupa 2 filas) */}
          <div className="row-span-2 flex items-stretch justify-center pr-0">
            <Button
              type="button"
              content={<FontAwesomeIcon icon={faChevronLeft} />}
              callback={handleBack}
              className="h-full w-12 sm:w-12 md:w-14 rounded-l-2xl bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70 hover:text-accent-cyan border-r border-border-dark-subtle flex items-center justify-center"
              title="Volver"
            />
          </div>

          {/* Caja superior: título + chips */}
          <div className={`px-4 md:px-5 py-3 md:py-3 ${noTopDivider ? '' : 'border-b border-border-dark-subtle'}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {icon && <FontAwesomeIcon icon={icon} className="text-2xl md:text-3xl text-accent-cyan shrink-0" />}
                <div className="min-w-0">
                  <h1 className="truncate text-xl md:text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">{title}</h1>
                  {subtitle && <p className="truncate text-sm md:text-base text-text-dark-secondary">{subtitle}</p>}
                </div>
              </div>
              <div className="flex flex-col items-end bg-dark-primary border border-border-dark-subtle rounded-lg px-3 py-2">
                <div className="flex items-center gap-2">
                  {sucursalActiva ? (
                    <>
                      <FontAwesomeIcon icon={faBuilding} className="text-accent-cyan" />
                      <span className="text-xs font-medium text-text-dark-primary truncate max-w-[200px]">{sucursalActiva.nombre}</span>
                    </>
                  ) : (
                    <span className="text-xs text-accent-magenta">Sin sucursal</span>
                  )}
                </div>
                {totalLabel && (
                  <span className="text-xs text-text-dark-secondary mt-1">{totalLabel}</span>
                )}
              </div>
            </div>
          </div>

          {/* Derecha: Crear o contenido personalizado (ocupa 2 filas) */}
          <div className="row-span-2 flex items-stretch justify-center pl-0">
            {rightContent ? (
              rightContent
            ) : (
              addLink && (
                <Link to={addLink}>
                  <Button
                    type="button"
                    content={<FontAwesomeIcon icon={faPlus} />}
                    className="h-full w-12 sm:w-12 md:w-14 rounded-r-2xl bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover border-l border-border-dark-subtle flex items-center justify-center"
                    title={addTitle || 'Nuevo'}
                  />
                </Link>
              )
            )}
          </div>

          {/* Caja inferior: búsqueda + filtros desplegables */}
          <div className="px-4 md:px-5 py-3 md:py-3">
            <div className="flex flex-wrap items-center gap-3">
              {onSearchChange && (
                <input
                  type="text"
                  value={searchValue || ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Buscar..."
                  className="w-full sm:w-auto flex-1 min-w-[240px] px-4 py-2 bg-dark-primary border border-border-dark-subtle rounded-lg text-text-dark-primary placeholder:text-text-dark-secondary focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-transparent"
                />
              )}
              {filtersContent && (
                <Button
                  type="button"
                  content={<FontAwesomeIcon icon={faFilter} />}
                  callback={() => setFiltersOpen((v) => !v)}
                  className="p-2 rounded-full bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70 hover:text-accent-cyan border border-border-dark-subtle"
                  title={filtersOpen ? 'Ocultar filtros' : 'Mostrar filtros'}
                />
              )}
              {filtersOpen && filtersContent && (
                <div className="flex flex-wrap items-center gap-3 w-full">
                  {filtersContent}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
