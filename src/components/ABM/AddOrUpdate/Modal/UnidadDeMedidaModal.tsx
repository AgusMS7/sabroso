import { useState, useEffect } from 'react';
import React from 'react';
import { UnidadDeMedida } from '../../../../Interfaces/ABM/UnidadDeMedida';
import { Button } from '../../../Botones/Button';
import { ToastAlert, notify } from '../../../Toast/ToastAlert';
import { getAll, getAllActive } from '../../../../API/Requests/BaseRequests';
import { AxiosError } from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faArrowRight } from '@fortawesome/free-solid-svg-icons';
import { MoonLoader } from 'react-spinners';
import { useAuth0 } from '@auth0/auth0-react';

export interface UnidadDeMedidaModalProps {
  setUnidadDeMedida: React.Dispatch<React.SetStateAction<UnidadDeMedida>>;
  id?: string | number;
}

export const UnidadDeMedidaModal = ({
  setUnidadDeMedida: unidadMedidaSet,
  id,
}: UnidadDeMedidaModalProps) => {
  const [unidadesDeMedida, setUnidadesDeMedida] = useState<UnidadDeMedida[]>([]);
  const [visible, toggleVisible] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;
  const [loading, setLoading] = useState(false);
  const { getAccessTokenSilently } = useAuth0();

  const handleNextPage = () => {
    const totalItems = unidadesDeMedida.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    setCurrentPage((prevPage) => (prevPage < totalPages ? prevPage + 1 : prevPage));
  };

  const handlePrevPage = () => {
    setCurrentPage((prevPage) => (prevPage > 1 ? prevPage - 1 : prevPage));
  };
  
  const getUnidadesDeMedida = async () => {
    setLoading(true);
    try {
      console.log('Obteniendo unidades de medida...');
      const token = await getAccessTokenSilently();
      const data = await getAllActive({ endpoint: 'unidades-medida', token });
      console.log('Unidades de medida obtenidas:', data);
      setUnidadesDeMedida(data);
    } catch (err) {
      console.error('Error al obtener unidades de medida:', err);
      const error = err as AxiosError;
      notify(`Error: ${error.message}`, 'error');
    }
    setLoading(false);
  };
  
  useEffect(() => {
    if (visible) {
      getUnidadesDeMedida();
    }
  }, [visible]);
  
  const setFather = (unidad: UnidadDeMedida) => {
    console.log('Unidad de medida seleccionada:', unidad);
    unidadMedidaSet(unidad);
    toggleVisible(false);
  };
  const renderFilasUnidadDeMedida = (unidades: UnidadDeMedida[]) => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = unidades.slice(indexOfFirstItem, indexOfLastItem);

    return currentItems.map((unidad) => (
      <React.Fragment key={unidad.id}>
        <tr
          className="border-b border-border-dark-subtle even:bg-dark-primary hover:bg-dark-surface/70 text-text-dark-secondary transition-colors"
        >
          <td className="px-4 py-4 text-text-dark-secondary text-xs font-mono">
            {unidad.id ? unidad.id.substring(0, 8) + '...' : 'N/A'}
          </td>
          <td className="px-4 py-4 text-text-dark-primary font-medium">
            {unidad.denominacion}
          </td>
          <td className="px-4 py-4 text-text-dark-secondary">
            <span className="bg-dark-primary px-2 py-1 rounded text-accent-cyan font-semibold text-sm">
              {unidad.abreviatura}
            </span>
          </td>
          <td className="px-4 py-4">
            <div className="flex justify-center">
              <Button 
                callback={() => setFather(unidad)} 
                content="Seleccionar" 
                type="button" 
                className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-md text-sm font-medium transition-all shadow-sm hover:shadow-md"
              />
            </div>
          </td>
        </tr>
      </React.Fragment>
    ));
  };
  const openButton = (
    <Button
      callback={() => toggleVisible(true)}
      content="Ver Unidades de Medida"
      type="button"
      fullsize={true}
      className="bg-accent-magenta text-dark-primary hover:bg-accent-magenta-hover px-4 py-2 rounded-md w-full"
    />
  );
  const closeButton = (
    <button 
      onClick={() => toggleVisible(false)} 
      type="button"
      className="p-2 rounded-full text-text-dark-secondary hover:text-accent-cyan hover:bg-dark-primary transition-colors"
      aria-label="Cerrar modal"
    >
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  );
  return (
    <div className=" flex w-full">
      {openButton}
      <ToastAlert />
      <div
        className={`${
          visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        } fixed inset-0 z-50 overflow-y-auto bg-black/80 transition-opacity duration-300`}
        aria-labelledby="modal-title"
        role="dialog"
        aria-modal={true}
      >
        <div className="top-0 h-20 sm:hidden sm:h-0"></div>
        <div className="flex min-h-full w-full items-center justify-center p-4 text-center">
          <div
            className="h-min transform overflow-hidden rounded-xl bg-dark-surface p-6 shadow-card-dark
          text-left align-middle transition-all sm:my-8 w-full max-w-4xl lg:max-w-5xl"
          >
            <div className="flex items-center justify-between pb-4 border-b border-border-dark-subtle mb-4">
              <h2 id="modal-title" className="text-xl font-display font-semibold text-text-dark-primary">
                Seleccionar Unidad de Medida
              </h2>
              {closeButton}
            </div>
            <div className="overflow-hidden overflow-x-auto rounded-lg">
              <div className="overflow-hidden rounded-lg text-left">
                <table className="min-w-full text-left text-sm">
                  <thead className="font-semibold uppercase">
                    <tr className="border-b-2 border-border-dark-subtle bg-dark-primary text-text-dark-primary">
                      <th scope="col" className="px-4 py-4 w-1/5">
                        ID
                      </th>
                      <th scope="col" className="px-4 py-4 w-2/5">
                        Denominación
                      </th>
                      <th scope="col" className="px-4 py-4 w-1/5">
                        Abreviatura
                      </th>
                      <th scope="col" className="px-4 py-4 w-1/5 text-center">
                        Seleccionar
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-dark-surface divide-y divide-border-dark-subtle">
                    {loading ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-text-dark-secondary">
                           <div className="flex justify-center items-center">
                            <MoonLoader size={40} color="#00E0FF" />
                            <span className="ml-3">Cargando unidades de medida...</span>
                          </div>
                        </td>
                      </tr>
                    ) : unidadesDeMedida && unidadesDeMedida.length > 0 ? (
                      renderFilasUnidadDeMedida(unidadesDeMedida)
                    ) : (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-text-dark-secondary">
                          No hay unidades de medida disponibles
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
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
                <span className="text-sm text-text-dark-secondary">
                  Página {currentPage} de{' '}
                  {Math.ceil(unidadesDeMedida.length / itemsPerPage) || 1}
                </span>
                <Button
                  callback={currentPage === Math.ceil(unidadesDeMedida.length / itemsPerPage) ? () => {} : handleNextPage}
                  content={<FontAwesomeIcon icon={faArrowRight} />}
                  type="button"
                  className={`p-3 rounded-md transition-colors ${currentPage === Math.ceil(unidadesDeMedida.length / itemsPerPage) ? 'bg-dark-primary text-text-dark-secondary/50 cursor-not-allowed' : 'bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover'}`}
                  disabled={currentPage === Math.ceil(unidadesDeMedida.length / itemsPerPage)}
                />
              </div>
              <div className="text-sm text-text-dark-secondary">
                Total: {unidadesDeMedida.length} unidades
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
