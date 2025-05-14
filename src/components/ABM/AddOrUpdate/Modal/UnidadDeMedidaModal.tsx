import { useState, useEffect } from 'react';
import React from 'react';
import { UnidadDeMedida } from '../../../../Interfaces/ABM/UnidadDeMedida';
import { Button } from '../../../Botones/Button';
import { ToastAlert, notify } from '../../../Toast/ToastAlert';
import { getAll, getAllActive } from '../../../../API/Requests/BaseRequests';
import { AxiosError } from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faArrowRight } from '@fortawesome/free-solid-svg-icons';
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
  const itemsPerPage = 8;

  const handleNextPage = () => {
    const totalItems = unidadesDeMedida.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    setCurrentPage((prevPage) => (prevPage < totalPages ? prevPage + 1 : prevPage));
  };

  const handlePrevPage = () => {
    setCurrentPage((prevPage) => (prevPage > 1 ? prevPage - 1 : prevPage));
  };
  
  const getUnidadesDeMedida = async () => {
    try {
      console.log('Obteniendo unidades de medida...');
      const data = await getAllActive({ endpoint: 'unidades-medida' });
      console.log('Unidades de medida obtenidas:', data);
      setUnidadesDeMedida(data);
    } catch (err) {
      console.error('Error al obtener unidades de medida:', err);
      const error = err as AxiosError;
      notify(`Error: ${error.message}`, 'error');
    }
  };
  
  useEffect(() => {
    getUnidadesDeMedida();
  }, []);
  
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
          className="border-b border-b-neutral-200 odd:bg-neutral-100
             even:bg-neutral-100 hover:bg-neutral-200 dark:border-neutral-500 
              dark:border-b-neutral-400 dark:bg-neutral-500
              dark:text-neutral-100 dark:odd:bg-neutral-600 dark:even:bg-neutral-500 dark:hover:bg-neutral-700"
        >
          <td className="hidden whitespace-nowrap px-6 py-4 md:block">{unidad.id}</td>
          <td className="whitespace-nowrap px-6 py-4">{unidad.denominacion}</td>
          <td className="hidden whitespace-nowrap px-6 py-4 md:block">{unidad.abreviatura}</td>
          <td className="px-6 py-4">
            <div className="flex justify-end">
              <Button callback={() => setFather(unidad)} content="Seleccionar" type="button" />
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
      color="amarillo"
      fullsize={true}
    />
  );
  const closeButton = <Button callback={() => toggleVisible(false)} content="x" type="button" />;
  return (
    <div className=" flex w-full">
      {openButton}
      <ToastAlert />
      <div
        className={`${
          visible ? 'visible' : 'hidden'
        } fixed inset-0 z-10 overflow-y-auto bg-neutral-400 bg-opacity-75 transition-opacity dark:bg-neutral-700 dark:bg-opacity-75 `}
        aria-labelledby="modal-title"
        role="dialog"
        aria-modal={true}
      >
        <div className="top-0 h-20 sm:hidden sm:h-0"></div>
        <div className=" imtes-start flex h-full  w-full justify-center scroll-auto  text-center  sm:items-center ">
          {/*Modal panel : This is where you put the pop-up's content, the div on top this coment is the wrapper */}
          <div
            className="  h-min transform overflow-hidden rounded-lg  bg-neutral-900 p-5 py-10
          text-left align-bottom shadow-2xl transition-all sm:top-auto sm:my-8 md:mx-32 lg:mx-52"
          >
            <div className="flex   gap-16">
              <h2 className="w-full flex-grow text-2xl text-neutral-100">
                Elige la unidad de medida
              </h2>
              {closeButton}
            </div>
            <div className="overflow-hidden overflow-x-auto rounded-lg px-1 sm:-mx-6 sm:px-4 md:px-6 lg:-mx-8 lg:px-10">
              <div className="mt-3 overflow-hidden  rounded-lg text-left">
                <table className="min-w-full bg-neutral-100 text-left text-sm font-light dark:bg-neutral-900 ">
                  <thead className="rounded-t-md font-medium uppercase">
                    <tr className="rounded-t-md border-b-4 border-b-neutral-500 bg-neutral-100  dark:border-b-white dark:bg-neutral-800 ">
                      <th
                        scope="col"
                        className="hidden px-6 py-4 text-neutral-900 dark:text-neutral-100 md:block"
                      >
                        ID
                      </th>
                      <th scope="col" className="px-6 py-4 text-neutral-900 dark:text-neutral-100">
                        Denominación
                      </th>
                      <th
                        scope="col"
                        className="hidden px-6 py-4 text-neutral-900 dark:text-neutral-100 md:block"
                      >
                        Abreviatura
                      </th>
                      <th
                        scope="col"
                        className="px-6 py-4 text-center text-neutral-900 dark:text-neutral-100"
                      >
                        Seleccionar
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {unidadesDeMedida && unidadesDeMedida.length > 0 &&
                      renderFilasUnidadDeMedida(unidadesDeMedida)}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="flex w-full justify-end gap-5 mt-5 px-2">
              {currentPage !== 1 && (
                <Button
                  callback={() => handlePrevPage()}
                  content={<FontAwesomeIcon icon={faArrowLeft} />}
                  type="button"
                  color='amarillo'
                />
              )}
              <Button
                callback={() => handleNextPage()}
                content={<FontAwesomeIcon icon={faArrowRight} />}
                type="button"
                color='amarillo'
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
