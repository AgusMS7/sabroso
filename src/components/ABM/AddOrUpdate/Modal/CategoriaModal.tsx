import { useState, useEffect } from 'react';
import React from 'react';
import { RubroArticulo } from '../../../../Interfaces/ABM/RubroArticulo';
import { Button } from '../../../Botones/Button';
import { ToastAlert, notify } from '../../../Toast/ToastAlert';
import { getAll } from '../../../../API/Requests/BaseRequests';
import { AxiosError } from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faArrowRight } from '@fortawesome/free-solid-svg-icons';
import { getAllFathers } from '../../../../API/Requests/CategoriaRequests/CategoriaRequests';
import { MoonLoader } from 'react-spinners';

export interface CategoryModalProps {
  setRubroArticuloPadre?: React.Dispatch<React.SetStateAction<RubroArticulo>>;
  setRubroArticulo?: React.Dispatch<React.SetStateAction<RubroArticulo>>;
  id?: string | number;
}

export const CategoryModal = ({ setRubroArticuloPadre, setRubroArticulo, id }: CategoryModalProps) => {
  const [categorias, setCategorias] = useState<RubroArticulo[]>([]);
  const [visible, toggleVisible] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const itemsPerPage = 8;

  const handleNextPage = () => {
    const totalItems = categorias.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    setCurrentPage((prevPage) => (prevPage < totalPages ? prevPage + 1 : prevPage));
  };

  const handlePrevPage = () => {
    setCurrentPage((prevPage) => (prevPage > 1 ? prevPage - 1 : prevPage));
  };
  
  const getCategorias = async () => {
    setLoading(true);
    try {
      console.log('Obteniendo categorías...');
      console.log('ID actual:', id);
      
      // Intentar usar getAllFathers si está disponible, sino usar getAll normal
      let data;
      try {
        data = await getAllFathers();
        console.log('Categorías padres obtenidas:', data);
      } catch (error) {
        console.warn('Error al obtener categorías padre, intentando con getAll', error);
        data = await getAll({ endpoint: 'rubros-articulos' });
        console.log('Todas las categorías obtenidas:', data);
      }
      
      if (!data || !Array.isArray(data)) {
        console.error('Datos inválidos recibidos:', data);
        notify('No se pudieron obtener las categorías', 'error');
        setCategorias([]);
        setLoading(false);
        return;
      }
      
      // Filtrar la categoría actual si estamos editando
      if (id && id !== 'undefined') {
        console.log(`Filtrando categoría con ID: ${id}`);
        const filteredCategorias = data.filter((cat: RubroArticulo) => cat.id !== id);
        setCategorias(filteredCategorias);
      } else {
        setCategorias(data);
      }
    } catch (err) {
      console.error('Error al obtener categorías:', err);
      const error = err as AxiosError;
      notify(`Error: ${error.message}`, 'error');
      setCategorias([]);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    if (visible) {
      getCategorias();
    }
  }, [visible]);
  
  const setCategory = (categoria: RubroArticulo) => {
    console.log('Categoría seleccionada:', categoria);
    
    // Actualizar la categoría padre en el formulario principal
    // Comprobar qué función de actualización está disponible
    if (setRubroArticuloPadre) {
      setRubroArticuloPadre((prev) => ({
        ...prev,
        idRubroPadre: categoria.id,
        rubroPadre: categoria
      }));
    } else if (setRubroArticulo) {
      setRubroArticulo(categoria);
    } else {
      console.error('No se proporcionó una función para actualizar la categoría');
      notify('Error al seleccionar la categoría', 'error');
    }
    
    toggleVisible(false);
  };

  const renderFilasCategorias = (categorias: RubroArticulo[]) => {
    if (categorias.length === 0) {
      return (
        <tr>
          <td colSpan={4} className="py-4 text-center text-text-dark-secondary">
            No hay categorías disponibles
          </td>
        </tr>
      );
    }
    
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = categorias.slice(indexOfFirstItem, indexOfLastItem);

    return currentItems.map((categoria) => (
      <tr
        key={categoria.id || `cat-${Math.random()}`}
        className="border-b border-border-dark-subtle even:bg-dark-primary hover:bg-dark-surface/70 text-text-dark-secondary"
      >
         <td className="whitespace-nowrap px-3 py-4 md:px-6 hidden md:block">{categoria.id}</td>
        <td className="whitespace-nowrap px-3 py-4 md:px-6 text-text-dark-primary">{categoria.denominacion}</td>
        <td className="hidden whitespace-nowrap px-3 py-4 md:block md:px-6">
          {categoria.idRubroPadre ? categoria.idRubroPadre : 'No posee'}
        </td>
        <td className="px-3 py-4 md:px-6">
          <div className="flex justify-end px-1">
            <Button
              callback={() => {
                setCategory(categoria);
              }}
              content="Seleccionar"
              type="button"
              fullsize={true}
              className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-md"
            />
          </div>
        </td>
      </tr>
    ));
  };
  
  const openButton = (
    <Button
      callback={() => toggleVisible(true)}
      content="Ver categorias"
      type="button"
      fullsize={true}
      className="bg-accent-magenta text-dark-primary hover:bg-accent-magenta-hover px-4 py-2 rounded-md"
    />
  );
  
  const closeButton = (
    <button 
      onClick={() => toggleVisible(false)} 
      type="button"
      className="p-2 rounded-full text-text-dark-secondary hover:text-accent-cyan hover:bg-dark-surface transition-colors"
      aria-label="Cerrar modal"
    >
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  );
  
  return (
    <div className="w-full">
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
        <div className='h-20 top-0 sm:hidden sm:h-0'></div>
        <div className="flex min-h-full w-full items-center justify-center p-4 text-center">
          <div
            className="transform overflow-hidden rounded-xl bg-dark-surface p-6 shadow-card-dark
            text-left align-middle transition-all sm:my-8 w-full max-w-2xl lg:max-w-3xl"
          >
            <div className="flex items-center justify-between pb-4 border-b border-border-dark-subtle mb-4">
              <h2 id="modal-title" className="text-xl font-display font-semibold text-text-dark-primary">
                Elige la categoría padre
              </h2>
              {closeButton}
            </div>
            <div className="overflow-hidden overflow-x-auto rounded-lg ">
              <div className="overflow-hidden rounded-lg text-left">
                <table className="min-w-full text-left text-sm">
                  <thead className="font-semibold uppercase">
                    <tr className="border-b-2 border-border-dark-subtle bg-dark-primary text-text-dark-primary">
                      <th scope="col" className="px-6 py-3 hidden md:table-cell">
                        ID
                      </th>
                      <th scope="col" className="px-6 py-3">
                        Denominación
                      </th>
                      <th
                        scope="col"
                        className="hidden px-6 py-3 md:table-cell"
                      >
                        ID Rubro Padre
                      </th>
                      <th
                        scope="col"
                        className="px-6 py-3 text-center"
                      >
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
                          </div>
                        </td>
                      </tr>
                    ) : (
                      renderFilasCategorias(categorias)
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="flex w-full justify-end gap-3 mt-6 pt-4 border-t border-border-dark-subtle">
              {currentPage !== 1 && categorias.length > 0 && (
                <Button
                  callback={() => handlePrevPage()}
                  content={<FontAwesomeIcon icon={faArrowLeft} />}
                  type="button"
                  className="bg-dark-primary text-accent-cyan hover:bg-accent-cyan hover:text-dark-primary p-2 rounded-md"
                />
              )}
              {categorias.length > itemsPerPage && (
                <Button
                  callback={() => handleNextPage()}
                  content={<FontAwesomeIcon icon={faArrowRight} />}
                  type="button"
                  className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover p-2 rounded-md"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
