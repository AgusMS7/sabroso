import { useState, useEffect, useMemo } from 'react';
import { Button } from '../../Botones/Button';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes, faTriangleExclamation, faSitemap, faBoxArchive } from '@fortawesome/free-solid-svg-icons';
import { RubroArticuloService } from '../../../API/Services/RubroArticuloService';
import { useAuth0 } from '@auth0/auth0-react';

interface RubroDeleteConfirmProps {
  rubroId: string;
  rubroNombre?: string;
  cantidadArticulos?: number; // Insumos/artículos asociados (si está disponible)
  onConfirm: () => void | Promise<void>;
  triggerContent: JSX.Element;
  triggerClassName?: string;
  disabled?: boolean;
}

export const RubroDeleteConfirm = ({
  rubroId,
  rubroNombre,
  cantidadArticulos = 0,
  onConfirm,
  triggerContent,
  triggerClassName,
  disabled,
}: RubroDeleteConfirmProps) => {
  const [open, setOpen] = useState(false);
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [childrenCount, setChildrenCount] = useState<number>(0);
  const [manufacturados, setManufacturados] = useState<{id:string; denominacion:string}[]>([]);
  const [insumos, setInsumos] = useState<{id:string; denominacion:string}[]>([]);
  const { getAccessTokenSilently } = useAuth0();

  useEffect(() => {
    const fetchInfo = async () => {
      if (!open) return;
      try {
        setLoadingInfo(true);
        const token = await getAccessTokenSilently();
  const detalle = await RubroArticuloService.getRubroArticuloById(rubroId, token);
  const count = Array.isArray(detalle.subRubros) ? detalle.subRubros.length : 0;
  setChildrenCount(count);
  const deps = await RubroArticuloService.getRubroDependencies(rubroId, token);
  setManufacturados(deps.manufacturados || []);
  setInsumos(deps.insumos || []);
      } catch (e) {
        setChildrenCount(0);
  setManufacturados([]);
  setInsumos([]);
      } finally {
        setLoadingInfo(false);
      }
    };
    fetchInfo();
  }, [open, rubroId, getAccessTokenSilently]);

  const hasChildren = childrenCount > 0;
  const hasInsumos = ((cantidadArticulos || 0) > 0) || insumos.length > 0;
  const hasManufacturados = manufacturados.length > 0;

  const summaryChips = useMemo(() => (
    <div className="flex flex-wrap gap-2 mt-2">
      <span className={`px-2.5 py-1 rounded-full text-xs border ${hasChildren ? 'border-accent-magenta text-accent-magenta' : 'border-border-dark-subtle text-text-dark-secondary'}`}>
        <FontAwesomeIcon icon={faSitemap} className="mr-1" /> {childrenCount} rubros hijos
      </span>
      <span className={`px-2.5 py-1 rounded-full text-xs border ${hasInsumos ? 'border-accent-cyan text-accent-cyan' : 'border-border-dark-subtle text-text-dark-secondary'}`}>
        <FontAwesomeIcon icon={faBoxArchive} className="mr-1" /> {cantidadArticulos || 0} insumos/artículos
      </span>
    </div>
  ), [childrenCount, hasChildren, hasInsumos, cantidadArticulos]);

  return (
    <>
      <Button
        type="button"
        disabled={disabled}
        className={triggerClassName || ''}
        content={triggerContent}
        callback={() => setOpen(true)}
      />

      {open && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-dark-primary/80 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal={true}
          onClick={() => setOpen(false)}
        >
          <div
            className="relative w-full max-w-lg transform flex flex-col gap-6 overflow-hidden rounded-xl bg-dark-surface p-6 sm:p-8 text-left shadow-card-dark"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start gap-4">
              <h2 className="flex-grow text-2xl font-display text-text-dark-primary">
                ¿Eliminar este rubro?
              </h2>
              <Button
                type="button"
                content={<FontAwesomeIcon icon={faTimes} />}
                callback={() => setOpen(false)}
                className="text-text-dark-secondary hover:text-accent-cyan p-1 -m-1 rounded-md"
                title="Cerrar"
              />
            </div>

            <div className="text-text-dark-secondary text-sm">
              <p>
                Esta acción eliminará el rubro{rubroNombre ? ` "${rubroNombre}"` : ''}.
              </p>
              {loadingInfo ? (
                <p className="mt-2 text-text-dark-secondary">Cargando información relacionada...</p>
              ) : (
                <>
                  {summaryChips}
                  {(hasChildren || hasInsumos || hasManufacturados) ? (
                    <div className="mt-4 rounded-md border border-accent-magenta/40 bg-dark-primary p-3 text-sm">
                      <p className="text-accent-magenta font-medium flex items-center">
                        <FontAwesomeIcon icon={faTriangleExclamation} className="mr-2" />
                        Advertencia
                      </p>
                      <ul className="list-disc list-inside text-text-dark-secondary mt-1 space-y-1">
                        {hasChildren && <li>Se eliminarán también los rubros hijos asociados.</li>}
                        {hasInsumos && <li>Se eliminarán también los insumos/artículos asociados.</li>}
                        {hasManufacturados && <li>Se darán de baja los artículos manufacturados que usan estos insumos.</li>}
                      </ul>
                      {(insumos.length > 0 || manufacturados.length > 0) && (
                        <div className="mt-3 grid gap-3 max-h-56 overflow-y-auto pr-2">
                          {insumos.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold text-accent-cyan mb-1">Insumos afectados ({insumos.length}):</p>
                              <ul className="text-xs space-y-0.5">
                                {insumos.slice(0,25).map(i => <li key={i.id} className="truncate">• {i.denominacion}</li>)}
                                {insumos.length > 25 && <li className="italic text-text-dark-secondary">... y {insumos.length - 25} más</li>}
                              </ul>
                            </div>
                          )}
                          {manufacturados.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold text-accent-magenta mb-1">Manufacturados afectados ({manufacturados.length}):</p>
                              <ul className="text-xs space-y-0.5">
                                {manufacturados.slice(0,25).map(m => <li key={m.id} className="truncate">• {m.denominacion}</li>)}
                                {manufacturados.length > 25 && <li className="italic text-text-dark-secondary">... y {manufacturados.length - 25} más</li>}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="mt-3 text-text-dark-secondary">No tiene rubros hijos ni insumos asociados.</p>
                  )}
                </>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-end pt-4 border-t border-border-dark-subtle">
              <Button
                type="button"
                content="Cancelar"
                callback={() => setOpen(false)}
                className="bg-dark-primary hover:bg-dark-primary/70 text-text-dark-secondary font-medium py-2.5 px-5 rounded-lg w-full sm:w-auto"
              />
              <Button
                type="button"
                content="Eliminar"
                callback={async () => {
                  await onConfirm();
                  setOpen(false);
                }}
                className="bg-accent-magenta hover:bg-accent-magenta-hover text-white font-semibold py-2.5 px-5 rounded-lg shadow-md w-full sm:w-auto"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default RubroDeleteConfirm;
