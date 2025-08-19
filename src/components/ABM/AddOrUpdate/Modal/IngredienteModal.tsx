import { useState, useEffect } from 'react';
import React from 'react';
import { ArticuloInsumo } from '../../../../Interfaces/ABM/ArticuloInsumo';
import { Button } from '../../../Botones/Button';
import { ToastAlert, notify } from '../../../Toast/ToastAlert';
import { getAll, getAllActive, getOne, getApiUrl } from '../../../../API/Requests/BaseRequests';
import { AxiosError } from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faArrowRight, faSearch } from '@fortawesome/free-solid-svg-icons';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useAuth0 } from '@auth0/auth0-react';
import { MoonLoader } from 'react-spinners';

export interface IngredienteModalProps {
  setInsumo: React.Dispatch<React.SetStateAction<ArticuloInsumo>>;
}

export const IngredienteModal = ({ setInsumo: setInsumo }: IngredienteModalProps) => {
  const [ingredientes, setIngredientes] = useState<ArticuloInsumo[]>([]);
  const [filteredIngredientes, setFilteredIngredientes] = useState<ArticuloInsumo[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [visible, toggleVisible] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [isLoading, setIsLoading] = useState(false);
  const { getAccessTokenSilently } = useAuth0();

  const handleNextPage = () => {
    const totalItems = filteredIngredientes.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    setCurrentPage((prevPage) => (prevPage < totalPages ? prevPage + 1 : prevPage));
  };

  const handlePrevPage = () => {
    setCurrentPage((prevPage) => (prevPage > 1 ? prevPage - 1 : prevPage));
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    setCurrentPage(1); // Reset to first page when searching
    if (term.trim() === '') {
      setFilteredIngredientes(ingredientes);
    } else {
      const filtered = ingredientes.filter(ingrediente =>
        ingrediente.denominacion?.toLowerCase().includes(term.toLowerCase())
      );
      setFilteredIngredientes(filtered);
    }
  };

  useEffect(() => {
    getIngredientes();
  }, []);
  
  const getIngredientes = async () => {
    try {
      console.log('Obteniendo lista de ingredientes...');
      const token = await getAccessTokenSilently();
      const data = await getAllActive({ endpoint: 'articulos-insumo', token });
      console.log('Ingredientes obtenidos:', data);
      setIngredientes(data);
      setFilteredIngredientes(data);
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al obtener ingredientes:', error);
      notify(`Error al obtener ingredientes: ${error.message}`, 'error');
    }
  };
  
  const getSetInsumo = (ingrediente: ArticuloInsumo) => {
    console.log('Seleccionando ingrediente:', ingrediente);
    setInsumo(ingrediente);
    toggleVisible(false);
  };
  
  const fetchWithTimeout = async <T,>(promise: Promise<T>, timeout = 10000): Promise<T> => {
    let timer;
    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("La solicitud excedió el tiempo límite")), timeout);
    });
    
    try {
      const result = await Promise.race([promise, timeoutPromise]) as T;
      clearTimeout(timer);
      return result;
    } catch (error) {
      clearTimeout(timer);
      throw error;
    }
  };

  const getDetallesIngrediente = async (id: number | string) => {
    setIsLoading(true);
    try {
      
      // Hacemos la solicitud sin token de autenticación
      const detalles = await fetchWithTimeout(
        getOne({ 
          id, 
          endpoint: 'articulos-insumo'
        })
      );
      
      console.log('Detalles obtenidos:', detalles);
      
      if (!detalles) {
        notify('No se encontraron detalles para este ingrediente', 'error');
        return;
      }
      
      setInsumo(detalles);
      toggleVisible(false);
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al obtener detalles:', error);
      console.error('Estado de la respuesta:', error.response?.status);
      console.error('Datos de la respuesta:', error.response?.data);
      notify(`Error al obtener detalles: ${error.message}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };
  
  const renderFilasIngredientes = (ingredientes: ArticuloInsumo[]) => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = ingredientes.slice(indexOfFirstItem, indexOfLastItem);

    return currentItems.map((ingrediente) => (
      <React.Fragment key={ingrediente.id}>
        <tr
          className="border-b border-border-dark-subtle even:bg-dark-primary hover:bg-dark-surface/70 text-text-dark-secondary"
        >
          <td className="whitespace-nowrap px-6 py-4 text-text-dark-primary">{ingrediente.denominacion}</td>
          <td className="px-6 py-4 text-center">
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
              (ingrediente.stockActual ?? 0) <= (ingrediente.stockMinimo ?? 0)
                ? 'bg-red-100 text-red-800 border border-red-300'
                : (ingrediente.stockActual ?? 0) <= ((ingrediente.stockMinimo ?? 0) * 1.5)
                ? 'bg-yellow-100 text-yellow-800 border border-yellow-300'
                : 'bg-green-100 text-green-800 border border-green-300'
            }`}>
              {ingrediente.stockActual ?? 0} {ingrediente.unidadMedida?.denominacion || ingrediente.unidadMedidaNombre || ''}
            </span>
          </td>
          <td className="px-6 py-4 text-center text-text-dark-primary">
            <span className="font-medium">
              ${Number(ingrediente.precioCompra).toFixed(2) ?? '0.00'} / {ingrediente.unidadMedida?.denominacion || ingrediente.unidadMedidaNombre || ''}
            </span>
          </td>
          <td className="px-6 py-4">
            <div className="flex justify-end gap-2">
              <Button
                callback={() => getSetInsumo(ingrediente)}
                content="Seleccionar"
                type="button"
                className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-3 py-1.5 rounded-md text-xs font-medium shadow-sm hover:shadow-md transition-all"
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
      content="Buscar Ingredientes"
      type="button"
      className="bg-accent-magenta text-dark-primary hover:bg-accent-magenta-hover px-4 py-2 rounded-lg w-full font-medium transition-all shadow-md hover:shadow-lg"
    />
  );
  
  const closeButton = (
    <button 
      onClick={() => toggleVisible(false)} 
      type="button"
      className="p-2 rounded-full text-text-dark-secondary hover:text-accent-cyan hover:bg-dark-primary/70 transition-colors"
      aria-label="Cerrar modal"
    >
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  );
  
  return (
    <div className="flex w-full">
      {openButton}
      <ToastAlert />
      <ToastContainer
        draggable={false}
        closeOnClick={false}
      />
      <div
        className={`${
          visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        } fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm transition-opacity duration-300`}
      >
        <div className="flex min-h-screen items-center justify-center px-4 py-6 text-center sm:p-0">
          <div
            className="inline-block transform overflow-hidden rounded-xl bg-dark-surface border border-border-dark-subtle p-6 text-left align-bottom shadow-2xl transition-all 
                    sm:my-8 sm:w-full sm:max-w-3xl lg:max-w-4xl sm:align-middle"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-headline"
          >
            <div className="bg-dark-surface rounded-t-lg">
              <div className="flex items-center justify-between border-b border-border-dark-subtle p-4 mb-4">
                <h1 id="modal-headline" className="text-xl font-display font-semibold text-text-dark-primary">
                   Seleccionar Ingrediente
                </h1>
                {closeButton}
              </div>

              {/* Search Bar */}
              <div className="px-4 mb-4">
                <div className="relative max-w-md">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                    <FontAwesomeIcon icon={faSearch} className="text-text-dark-secondary" />
                  </div>
                  <input
                    type="text"
                    placeholder="Buscar ingrediente por denominación..."
                    value={searchTerm}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-dark-primary border border-border-dark-subtle rounded-lg text-text-dark-primary placeholder-text-dark-secondary focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-transparent transition-colors text-sm"
                  />
                </div>
                {searchTerm && (
                  <p className="mt-2 text-sm text-text-dark-secondary">
                    Mostrando {filteredIngredientes.length} de {ingredientes.length} ingredientes
                  </p>
                )}
              </div>

              <div className="my-3 h-96 overflow-y-auto px-1 custom-scrollbar">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="font-semibold uppercase">
                      <tr className="border-b-2 border-border-dark-subtle bg-dark-primary/50 text-text-dark-secondary">
                       
                        <th scope="col" className="px-6 py-4">
                          INGREDIENTE
                        </th>
                        <th scope="col" className="px-6 py-4 text-center">
                          STOCK ACTUAL
                        </th>
                        <th scope="col" className="px-6 py-4 text-center">
                          PRECIO COMPRA
                        </th>
                        <th scope="col" className="px-6 py-4 text-center">
                          ACCIONES
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-dark-subtle">
                      {isLoading && filteredIngredientes.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-12 text-center">
                            <div className="flex flex-col justify-center items-center">
                              <MoonLoader size={40} color="#00E0FF" />
                              <p className="mt-3 text-text-dark-secondary">Cargando ingredientes...</p>
                            </div>
                          </td>
                        </tr>
                      ) : filteredIngredientes.length > 0 ? (
                        renderFilasIngredientes(filteredIngredientes)
                      ) : (
                        <tr>
                          <td colSpan={4} className="py-12 text-center">
                            <div className="text-text-dark-secondary">
                              {searchTerm ? (
                                <>
                                  <p className="text-lg font-medium mb-2">No se encontraron ingredientes</p>
                                  <p className="text-sm mb-4">No hay ingredientes que coincidan con "{searchTerm}".</p>
                                  <Button
                                    type="button"
                                    content="Limpiar búsqueda"
                                    callback={() => handleSearch('')}
                                    className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-lg text-sm font-medium"
                                  />
                                </>
                              ) : (
                                <>
                                  <p className="text-lg font-medium mb-2">Sin ingredientes disponibles</p>
                                  <p className="text-sm">No se encontraron ingredientes en el sistema.</p>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="flex justify-between items-center border-t border-border-dark-subtle p-4 mt-4 bg-dark-primary/30 rounded-b-lg">
                <Button
                  callback={currentPage === 1 ? () => {} : handlePrevPage}
                  content={
                    <span className="flex items-center gap-2">
                      <FontAwesomeIcon icon={faArrowLeft} className="text-sm" />
                      <span className="hidden sm:inline">Anterior</span>
                    </span>
                  }
                  type="button"
                  className={`px-3 py-2 rounded-md transition-colors text-sm ${currentPage === 1 ? 'bg-dark-primary text-text-dark-secondary/50 cursor-not-allowed' : 'bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover shadow-md'}`}
                  disabled={currentPage === 1}
                />
                <span className="text-sm text-text-dark-secondary bg-dark-primary px-3 py-1 rounded-md">
                  Página {currentPage} de{' '}
                  {Math.ceil(filteredIngredientes.length / itemsPerPage) || 1}
                </span>
                <Button
                  callback={currentPage === Math.ceil(filteredIngredientes.length / itemsPerPage) ? () => {} : handleNextPage}
                  content={
                    <span className="flex items-center gap-2">
                      <span className="hidden sm:inline">Siguiente</span>
                      <FontAwesomeIcon icon={faArrowRight} className="text-sm" />
                    </span>
                  }
                  type="button"
                  className={`px-3 py-2 rounded-md transition-colors text-sm ${currentPage === Math.ceil(filteredIngredientes.length / itemsPerPage) ? 'bg-dark-primary text-text-dark-secondary/50 cursor-not-allowed' : 'bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover shadow-md'}`}
                  disabled={currentPage === Math.ceil(filteredIngredientes.length / itemsPerPage)}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
