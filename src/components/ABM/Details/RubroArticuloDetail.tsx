import { Link, useParams } from 'react-router-dom';
import { RubroArticulo } from '../../../Interfaces/ABM/RubroArticulo';
import { useEffect, useState } from 'react';
import { getOne } from '../../../API/Requests/BaseRequests';
import { base_category } from '../../../Interfaces/ABM/InterfaceDelivery';
import { AxiosError } from 'axios';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { Loader } from '../../Loader/Loader';

export const RubroArticuloDetail = () => {
  const { id } = useParams();
  const [categoria, setCategoria] = useState<RubroArticulo>(base_category);
  const [loading, setLoading] = useState(false);
  
  const getRegistroRubro = async () => {
    if (!id) return;
    
    setLoading(true);
    try {
      console.log(`Cargando datos del rubro con ID: ${id}`);
      
      const response = await getOne({
        id: id,
        endpoint: 'rubros-articulos',
      });
      
      console.log('Datos recibidos:', response);
      setCategoria(response);
      notify('Datos cargados correctamente', 'success');
    } catch (error) {
      const axiosErr = error as AxiosError;
      console.error('Error al cargar datos:', axiosErr);
      
      if (axiosErr.response?.status === 404) {
        notify('No se encontró el rubro solicitado', 'error');
      } else {
        notify(`Ocurrió un error: ${axiosErr.message}`, 'error');
      }
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    getRegistroRubro();
  }, [id]);

  return (
    <div className="flex w-full px-5 lg:px-0">
      {loading ? (
        <Loader texto="Cargando registro de rubro artículo" closeLoading={setLoading} />
      ) : (
        <div
          className="mx-auto my-10 w-full max-w-4xl rounded-lg border-b-4 border-l-4 border-neutral-300 bg-neutral-100 p-5 py-3 px-4 text-xl shadow-lg 
dark:border-b-neutral-500 dark:border-l-neutral-500 dark:bg-neutral-700 md:text-2xl lg:py-8"
        >
          <div className="mb-6 w-full lg:mb-0 lg:py-6 lg:pr-10">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="title-font text-sm tracking-widest text-neutral-500 dark:text-neutral-200">
                  Rubro Artículo
                </h1>
                <h2 className="title-font mb-4 text-3xl font-medium text-amber-500 dark:text-white">
                  {categoria.denominacion}
                </h2>
              </div>
              <Link to={`/employee/ABM/RubroArticulos`} className="shadow-md">
                <Button content="Volver" color="amarillo" type="button" />
              </Link>{' '}
            </div>

            <div className="flex flex-col gap-3 border-t border-neutral-200 py-2 dark:border-t-neutral-500">
              <p className="fontBebas flex w-full justify-between border-b-2 border-b-neutral-200 dark:border-b-neutral-500">
                <span className="text-neutral-500 dark:text-neutral-100">ID</span>
                <span className="ml-auto text-neutral-900 dark:text-neutral-300">
                  {categoria.id}
                </span>
              </p>
              <p className="fontBebas flex w-full justify-between border-b-2 border-b-neutral-200 dark:border-b-neutral-500">
                <span className="text-neutral-500 dark:text-neutral-100">
                  Categoría Rubro Padre
                </span>
                <span className="ml-auto text-neutral-900 dark:text-neutral-300">
                  {categoria.rubroPadre !== null ? categoria.rubroPadre.denominacion : 'No posee'}
                </span>
              </p>
              {categoria.rubroPadre && (
                <p className="fontBebas flex w-full justify-between border-b-2 border-b-neutral-200 dark:border-b-neutral-500">
                  <span className="text-neutral-500 dark:text-neutral-100">
                    ID Rubro Padre
                  </span>
                  <span className="ml-auto text-neutral-900 dark:text-neutral-300">
                    {categoria.rubroPadre.id}
                  </span>
                </p>
              )}
              {categoria.subRubros && categoria.subRubros.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-lg font-semibold text-neutral-700 dark:text-neutral-200 mb-2">Sub-rubros</h3>
                  <ul className="list-disc pl-5">
                    {categoria.subRubros.map(subrubro => (
                      <li key={subrubro.id} className="text-neutral-800 dark:text-neutral-300 mb-1">
                        {subrubro.denominacion}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
          <ToastAlert />
        </div>
      )}
    </div>
  );
};
