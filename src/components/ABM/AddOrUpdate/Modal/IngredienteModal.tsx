import { useState, useEffect } from 'react';
import React from 'react';
import { ArticuloInsumo } from '../../../../Interfaces/ABM/ArticuloInsumo';
import { Button } from '../../../Botones/Button';
import { ToastAlert, notify } from '../../../Toast/ToastAlert';
import { getAll, getAllActive, getOne, getApiUrl } from '../../../../API/Requests/BaseRequests';
import { AxiosError } from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faArrowRight } from '@fortawesome/free-solid-svg-icons';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useAuth0 } from '@auth0/auth0-react';

export interface IngredienteModalProps {
  setInsumo: React.Dispatch<React.SetStateAction<ArticuloInsumo>>;
}

export const IngredienteModal = ({ setInsumo: setInsumo }: IngredienteModalProps) => {
  const [ingredientes, setIngredientes] = useState<ArticuloInsumo[]>([]);
  const [visible, toggleVisible] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [isLoading, setIsLoading] = useState(false);

  const handleNextPage = () => {
    const totalItems = ingredientes.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    setCurrentPage((prevPage) => (prevPage < totalPages ? prevPage + 1 : prevPage));
  };

  const handlePrevPage = () => {
    setCurrentPage((prevPage) => (prevPage > 1 ? prevPage - 1 : prevPage));
  };

  useEffect(() => {
    getIngredientes();
  }, []);
  
  const getIngredientes = async () => {
    try {
      console.log('Obteniendo lista de ingredientes...');
      const data = await getAllActive({ endpoint: 'articulos-insumo' });
      console.log('Ingredientes obtenidos:', data);
      setIngredientes(data);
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
      console.log(`Obteniendo detalles para ID: ${id}`);
      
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
          className="border-b border-b-neutral-200 odd:bg-neutral-100
             even:bg-neutral-100 hover:bg-neutral-200 dark:border-neutral-500 
              dark:border-b-neutral-400 dark:bg-neutral-500
              dark:text-white dark:odd:bg-neutral-600 dark:even:bg-neutral-500 dark:hover:bg-neutral-700"
        >
          <td className="hidden whitespace-nowrap px-6 py-4 md:block">{ingrediente.id}</td>
          <td className="whitespace-nowrap px-6 py-4">{ingrediente.denominacion}</td>
          <td className="px-6 py-4">
            <div className="flex justify-end gap-2">
              <Button
                callback={() => getSetInsumo(ingrediente)}
                content="Seleccionar"
                type="button"
              />
              <Button
                callback={() => ingrediente.id ? getDetallesIngrediente(ingrediente.id) : undefined}
                content={isLoading ? "Cargando..." : "Ver Detalles"}
                type="button"
                color="info"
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
      content="Ver Ingredientes"
      type="button"
      color="amarillo"
      fullsize={true}
    />
  );
  
  const closeButton = <Button callback={() => toggleVisible(false)} content="x" type="button" />;
  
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
          visible ? 'visible' : 'hidden'
        } fixed inset-0 z-10 overflow-y-auto bg-neutral-400 bg-opacity-75 transition-opacity dark:bg-neutral-700 dark:bg-opacity-75`}
      >
        <div className="flex min-h-screen items-center justify-center px-4 pt-4 pb-20 text-center sm:block sm:p-0">
          <div
            className="inline-block transform overflow-hidden rounded-lg bg-white p-5 text-left align-bottom shadow-xl transition-all 
                    dark:bg-neutral-800 sm:my-8 sm:w-full sm:max-w-3xl sm:align-middle"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-headline"
          >
            <div className="border-grey-100 rounded bg-white dark:bg-neutral-800">
              <div className="flex items-center border-b border-b-neutral-200 p-3 dark:border-b-neutral-500">
                <div className="flex-grow">
                  <h1 className="text-center text-lg font-bold text-neutral-800 dark:text-neutral-100">
                    Seleccionar Ingrediente
                  </h1>
                </div>
                <div>{closeButton}</div>
              </div>
              <div className="my-3 mx-3 h-96 overflow-y-auto">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm font-light">
                    <thead className="border-b border-b-neutral-200 font-medium dark:border-neutral-500">
                      <tr>
                        <th scope="col" className="hidden px-6 py-4 md:block">
                          ID
                        </th>
                        <th scope="col" className="px-6 py-4">
                          DENOMINACIÓN
                        </th>
                        <th scope="col" className="px-6 py-4">
                          ACCIONES
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {ingredientes.length > 0 ? (
                        renderFilasIngredientes(ingredientes)
                      ) : (
                        <tr>
                          <td colSpan={3} className="py-4 text-center">
                            No hay ingredientes disponibles
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="flex justify-between border-t border-t-neutral-200 p-3 dark:border-t-neutral-500">
                <Button
                  callback={currentPage === 1 ? () => {} : handlePrevPage}
                  content={
                    <FontAwesomeIcon
                      icon={faArrowLeft}
                      className="text-lg font-bold text-neutral-100"
                    />
                  }
                  type="button"
                  color={currentPage === 1 ? "gris" : "primario"}
                />
                <span className="flex items-center justify-center text-neutral-800 dark:text-neutral-100">
                  Página {currentPage} de{' '}
                  {Math.ceil(ingredientes.length / itemsPerPage)}
                </span>
                <Button
                  callback={currentPage === Math.ceil(ingredientes.length / itemsPerPage) ? () => {} : handleNextPage}
                  content={
                    <FontAwesomeIcon
                      icon={faArrowRight}
                      className="text-lg font-bold text-neutral-100"
                    />
                  }
                  type="button"
                  color={currentPage === Math.ceil(ingredientes.length / itemsPerPage) ? "gris" : "primario"}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};