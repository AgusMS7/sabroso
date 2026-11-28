import React, { useState, useEffect, useMemo } from 'react';
import { UnidadDeMedida } from '../../../../Interfaces/ABM/UnidadDeMedida';
import { Button } from '../../../Botones/Button';
import { ToastAlert, notify } from '../../../Toast/ToastAlert';
import { getAllActive } from '../../../../API/Requests/BaseRequests';
import { AxiosError } from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faArrowRight } from '@fortawesome/free-solid-svg-icons';
import { MoonLoader } from 'react-spinners';
import { useAuth0 } from '@auth0/auth0-react';

export interface UnidadDeMedidaModalProps {
  setUnidadDeMedida: React.Dispatch<React.SetStateAction<UnidadDeMedida | null>>;
  id?: string | number;
  triggerContent?: React.ReactNode;
  triggerClassName?: string;
  iconOnly?: boolean;
}

export const UnidadDeMedidaModal = ({ setUnidadDeMedida: unidadMedidaSet, triggerContent, triggerClassName, iconOnly }: UnidadDeMedidaModalProps) => {
  const [unidadesDeMedida, setUnidadesDeMedida] = useState<UnidadDeMedida[]>([]);
  const [visible, toggleVisible] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const itemsPerPage = 12;
  const { getAccessTokenSilently } = useAuth0();

  const fetchUnidades = async () => {
    setLoading(true);
    try {
      const token = await getAccessTokenSilently();
      const data = await getAllActive({ endpoint: 'unidades-medida', token });
      setUnidadesDeMedida(Array.isArray(data) ? data : []);
    } catch (err) {
      const error = err as AxiosError;
      notify(`Error: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (visible) fetchUnidades();
  }, [visible]);

  // Filtrado
  const filtered = useMemo(() => {
    if (!searchTerm) return unidadesDeMedida;
    const q = searchTerm.toLowerCase();
    return unidadesDeMedida.filter(u => (u.denominacion || '').toLowerCase().includes(q));
  }, [unidadesDeMedida, searchTerm]);

  // Reset de página cuando cambia búsqueda o dataset
  useEffect(() => { setCurrentPage(1); }, [searchTerm, filtered.length]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const handlePrevPage = () => setCurrentPage(p => Math.max(1, p - 1));
  const handleNextPage = () => setCurrentPage(p => Math.min(totalPages, p + 1));

  const selectUnidad = (unidad: UnidadDeMedida) => {
    unidadMedidaSet(unidad);
    toggleVisible(false);
  };

  const paginated = () => {
    const start = (currentPage - 1) * itemsPerPage;
    return filtered.slice(start, start + itemsPerPage);
  };

  return (
    <div className="w-full">
      {(triggerContent) ? (
        <Button
          callback={() => toggleVisible(true)}
          content={triggerContent}
          type="button"
          className={triggerClassName || (iconOnly ? 'p-2 w-10 h-10 rounded-md bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/80' : 'bg-accent-magenta text-dark-primary hover:bg-accent-magenta-hover px-4 py-2 rounded-md')}
        />
      ) : (
        <Button
          callback={() => toggleVisible(true)}
          content="Ver Unidades de Medida"
          type="button"
          fullsize
          className="bg-accent-magenta text-dark-primary hover:bg-accent-magenta-hover px-4 py-2 rounded-md"
        />
      )}
      <ToastAlert />
      <div
        className={`${visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'} fixed inset-0 z-50 overflow-y-auto bg-black/80 transition-opacity duration-300`}
        role="dialog" aria-modal="true" aria-labelledby="unidad-modal-title"
      >
        <div className="h-20 top-0 sm:hidden sm:h-0" />
        <div className="flex min-h-full w-full items-center justify-center p-4 text-center">
          <div className="transform overflow-hidden rounded-xl bg-dark-surface p-6 shadow-card-dark w-full max-w-4xl lg:max-w-5xl text-left">
            <div className="flex items-center justify-between pb-4 border-b border-border-dark-subtle mb-4">
              <h2 id="unidad-modal-title" className="text-xl font-display font-semibold text-text-dark-primary">Seleccionar Unidad de Medida</h2>
              <button onClick={() => toggleVisible(false)} type="button" aria-label="Cerrar" className="p-2 rounded-full text-text-dark-secondary hover:text-accent-cyan hover:bg-dark-primary transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="mb-4">
              <label htmlFor="unidad-search" className="sr-only">Buscar unidad</label>
              <input
                id="unidad-search"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Buscar por denominación..."
                className="w-full px-4 py-2 rounded-md bg-dark-primary border border-border-dark-subtle text-text-dark-primary placeholder:text-text-dark-secondary focus:outline-none focus:ring-1 focus:ring-accent-cyan"
              />
              {searchTerm && (
                <p className="mt-1 text-xs text-text-dark-secondary">Mostrando {filtered.length} de {unidadesDeMedida.length} unidades</p>
              )}
            </div>

            <div className="overflow-hidden overflow-x-auto rounded-lg">
              <table className="min-w-full text-left text-sm">
                <thead className="font-semibold uppercase">
                  <tr className="border-b-2 border-border-dark-subtle bg-dark-primary text-text-dark-primary">
                    <th className="px-4 py-4 w-1/5">ID</th>
                    <th className="px-4 py-4 w-2/5">Denominación</th>
                    <th className="px-4 py-4 w-1/5">Abreviatura</th>
                    <th className="px-4 py-4 w-1/5 text-center">Seleccionar</th>
                  </tr>
                </thead>
                <tbody className="bg-dark-surface divide-y divide-border-dark-subtle">
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-text-dark-secondary">
                        <div className="flex justify-center items-center"><MoonLoader size={40} color="#00E0FF" /><span className="ml-3">Cargando...</span></div>
                      </td>
                    </tr>
                  ) : paginated().length > 0 ? (
                    paginated().map(unidad => (
                      <tr key={unidad.id} className="border-b border-border-dark-subtle even:bg-dark-primary hover:bg-dark-surface/70 text-text-dark-secondary transition-colors">
                        <td className="px-4 py-4 text-xs font-mono">{unidad.id ? unidad.id.substring(0,8)+'...' : 'N/A'}</td>
                        <td className="px-4 py-4 text-text-dark-primary font-medium">{unidad.denominacion}</td>
                        <td className="px-4 py-4"><span className="bg-dark-primary px-2 py-1 rounded text-accent-cyan font-semibold text-sm">{unidad.abreviatura}</span></td>
                        <td className="px-4 py-4">
                          <div className="flex justify-center">
                            <Button callback={() => selectUnidad(unidad)} content="Seleccionar" type="button" className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-md text-sm font-medium shadow-sm hover:shadow-md" />
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-text-dark-secondary">No se encontraron unidades</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex w-full justify-between items-center gap-3 mt-6 pt-4 border-t border-border-dark-subtle">
              <div className="flex items-center gap-3">
                <Button
                  callback={currentPage === 1 ? () => {} : handlePrevPage}
                  content={<FontAwesomeIcon icon={faArrowLeft} />}
                  type="button"
                  className={`p-3 rounded-md transition-colors ${currentPage === 1 ? 'bg-dark-primary text-text-dark-secondary/50 cursor-not-allowed' : 'bg-dark-primary text-accent-cyan hover:bg-accent-cyan hover:text-dark-primary'}`}
                  disabled={currentPage === 1}
                />
                <span className="text-sm text-text-dark-secondary">Página {currentPage} de {totalPages}</span>
                <Button
                  callback={currentPage === totalPages ? () => {} : handleNextPage}
                  content={<FontAwesomeIcon icon={faArrowRight} />}
                  type="button"
                  className={`p-3 rounded-md transition-colors ${currentPage === totalPages ? 'bg-dark-primary text-text-dark-secondary/50 cursor-not-allowed' : 'bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover'}`}
                  disabled={currentPage === totalPages}
                />
              </div>
              <div className="text-sm text-text-dark-secondary">Total: {filtered.length} unidades</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
