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
          <td colSpan={4} className="py-4 text-center text-neutral-700 dark:text-neutral-300">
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
        className="border-b border-b-neutral-200 odd:bg-neutral-100
           even:bg-neutral-100 hover:bg-neutral-200 dark:border-neutral-500 
            dark:border-b-neutral-400 dark:bg-neutral-500
            dark:text-neutral-100 dark:odd:bg-neutral-600 dark:even:bg-neutral-500 dark:hover:bg-neutral-700"
      >
         <td className="whitespace-nowrap px-3 py-4 md:px-6 hidden md:block">{categoria.id}</td>
        <td className="whitespace-nowrap px-3 py-4 md:px-6">{categoria.denominacion}</td>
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
      color="amarillo"
      fullsize={true}
    />
  );
  
  const closeButton = <Button callback={() => toggleVisible(false)} content="x" type="button" />;
  
  return (
    <div className="w-full">
      {openButton}
      <ToastAlert />
      <div
        className={`${
          visible ? 'visible' : 'hidden'
        } fixed inset-0 z-10 overflow-y-auto bg-neutral-400 bg-opacity-75 transition-opacity dark:bg-neutral-700 dark:bg-opacity-75`}
        aria-labelledby="modal-title"
        role="dialog"
        aria-modal={true}
      >
        <div className='h-20 top-0 sm:hidden sm:h-0'></div>
        <div className="flex h-full w-full items-start md:items-center justify-center text-center top-10 right-10 scroll-auto">
          {/*Modal panel : This is where you put the pop-up's content, the div on top this coment is the wrapper */}
          <div
            className="h-min transform overflow-hidden rounded-lg bg-neutral-900 p-5 py-10
          text-left align-bottom shadow-2xl transition-all sm:top-auto sm:my-8 md:mx-32 lg:mx-52"
          >
            <div className="flex gap-16">
              <h2 className="w-full flex-grow text-2xl text-neutral-100">
                Elige la categoría padre
              </h2>
              {closeButton}
            </div>
            <div className="overflow-hidden overflow-x-auto rounded-lg px-1 sm:-mx-6 sm:px-4 md:px-6 lg:-mx-8 lg:px-10">
              <div className="mt-3 overflow-hidden rounded-lg text-left">
                <table className="min-w-full bg-neutral-100 text-left text-sm font-light dark:bg-neutral-900">
                  <thead className="rounded-t-md font-medium uppercase">
                    <tr className="rounded-t-md border-b-4 border-b-neutral-500 bg-neutral-100 dark:border-b-white dark:bg-neutral-800">
                      <th scope="col" className="px-6 py-4 text-neutral-900 dark:text-neutral-100 hidden md:block">
                        ID
                      </th>
                      <th scope="col" className="px-6 py-4 text-neutral-900 dark:text-neutral-100">
                        Denominación
                      </th>
                      <th
                        scope="col"
                        className="hidden px-3 py-4 text-neutral-900 dark:text-neutral-100 md:block md:px-6"
                      >
                        ID Rubro Padre
                      </th>
                      <th
                        scope="col"
                        className="px-3 py-4 text-center text-neutral-900 dark:text-neutral-100 md:px-6"
                      >
                        Seleccionar
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={4} className="py-4 text-center">
                          Cargando categorías...
                        </td>
                      </tr>
                    ) : (
                      renderFilasCategorias(categorias)
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="flex w-full justify-end gap-5 mt-5 px-2">
              {currentPage !== 1 && categorias.length > 0 && (
                <Button
                  callback={() => handlePrevPage()}
                  content={<FontAwesomeIcon icon={faArrowLeft} />}
                  type="button"
                />
              )}
              {categorias.length > itemsPerPage && (
                <Button
                  callback={() => handleNextPage()}
                  content={<FontAwesomeIcon icon={faArrowRight} />}
                  type="button"
                  color='amarillo'
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
