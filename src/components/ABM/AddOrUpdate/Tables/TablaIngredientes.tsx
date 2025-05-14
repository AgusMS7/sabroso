import { DetalleProducto } from '../../../../Interfaces/ABM/DetalleProducto';
import { useEffect, useState } from 'react';
import { deleteDetalle } from '../../../../API/Requests/ProductoRequests/DetalleProductoRequests';
import { useAuth0 } from '@auth0/auth0-react';
import { notify } from '../../../Toast/ToastAlert';
import { AxiosError } from 'axios';
import { calcularCostoEstimado } from '../../../../Utils/CalculosUtils';
import { Button } from '../../../Botones/Button';
import { useNavigate } from 'react-router-dom';

interface TablaDetallesProps {
  detalles: DetalleProducto[];
  setDetalle: React.Dispatch<React.SetStateAction<DetalleProducto[]>>;
  isLoading?: boolean;
  setLoading?: React.Dispatch<React.SetStateAction<boolean>>;
}

const TablaIngredientes = ({ 
  detalles, 
  setDetalle, 
  isLoading = false, 
  setLoading = () => {} 
}: TablaDetallesProps) => {
  const { loginWithRedirect } = useAuth0();
  const [costo, setCosto] = useState<number>(0);
  const navigate = useNavigate();

  function eliminarDetalle(detalles: DetalleProducto[], elemento: DetalleProducto) {
    try {
      const copiaDetalles = [...detalles];
      const indice = copiaDetalles.indexOf(elemento);
      copiaDetalles.splice(indice, 1);

      // Intentar eliminar en la API si tiene ID definido
      if (elemento.id !== undefined) {
        console.log(`Intentando eliminar detalle con ID: ${elemento.id}`);
        deleteDetalle({ id: elemento.id })
          .then(() => {
            console.log(`Detalle con ID ${elemento.id} eliminado correctamente`);
            notify('Detalle eliminado correctamente', 'success');
          })
          .catch((error) => {
            console.error(`Error al eliminar detalle con ID ${elemento.id}:`, error);
            notify(`Error al eliminar detalle: ${error.message}`, 'error');
          });
      } else {
        console.log('Eliminando detalle local (sin ID)');
      }

      // Actualizamos el estado de detalles
      setDetalle(copiaDetalles);
      // El costo se actualizará automáticamente gracias al useEffect
    } catch (err) {
      const error = err as AxiosError;
      notify(`Error al eliminar ingrediente: ${error.message}`, 'error');
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>, index: number) {
    const { value } = e.target;
    const copiaDetalles = [...detalles];
    copiaDetalles[index].cantidad = Number(value);
    console.log('index: ' + index + ' detalle: ', copiaDetalles[index]);
    setDetalle(copiaDetalles);
    // El costo se actualizará automáticamente gracias al useEffect
  }

  // Recalcular el costo cada vez que cambian los detalles
  useEffect(() => {
    try {
      console.log('Recalculando costo con detalles:', detalles);
      const costoCalculado = calcularCostoEstimado(detalles);
      console.log('Nuevo costo calculado:', costoCalculado);
      setCosto(costoCalculado);
    } catch (error) {
      console.error('Error al calcular costo:', error);
      setCosto(0);
    }
  }, [detalles]);

  return (
    <div className="mt-16 rounded-md bg-neutral-100 shadow-md dark:bg-neutral-700">
      <div className="rounded-t-md bg-neutral-200 px-4 py-2 dark:bg-neutral-600">
        <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100">Ingredientes del producto</h2>
      </div>
      <div className="overflow-x-auto">
        {detalles.length > 0 ? (
          <>
            <table className="min-w-full table-auto">
              <thead>
                <tr>
                  <th className="bg-neutral-200 px-4 py-2 text-left font-bold text-neutral-700 dark:bg-neutral-600 dark:text-neutral-100">
                    <h5>ID Articulo Insumo</h5>
                  </th>
                  <th className="bg-neutral-200 px-4 py-2 text-left font-bold text-neutral-700 dark:bg-neutral-600 dark:text-neutral-100">
                    <h5>Denominacion</h5>
                  </th>
                  <th className="bg-neutral-200 px-4 py-2 text-left font-bold text-neutral-700 dark:bg-neutral-600 dark:text-neutral-100">
                    <h5>Cantidad</h5>
                  </th>
                  <th className="bg-neutral-200 px-4 py-2 text-left font-bold text-neutral-700 dark:bg-neutral-600 dark:text-neutral-100">
                    <h5>Precio</h5>
                  </th>
                  <th className="bg-neutral-200 px-4 py-2 text-left font-bold text-neutral-700 dark:bg-neutral-600 dark:text-neutral-100">
                    <h5>Quitar Ingrediente</h5>
                  </th>
                </tr>
              </thead>
              <tbody>
                {detalles.map((detalle, index) => (
                  <tr key={index} className={index % 2 === 0 ? 'bg-neutral-100 dark:bg-neutral-700' : 'bg-neutral-200 dark:bg-neutral-600'}>
                    <td className="px-4 py-2 dark:text-neutral-100">
                      {detalle.articuloInsumo?.id
                        ? detalle.articuloInsumo?.id
                        : detalle.idArticuloInsumo}
                    </td>
                    <td className="px-4 py-2 dark:text-neutral-100">
                      {detalle.articuloInsumo?.denominacion
                        ? detalle.articuloInsumo?.denominacion
                        : detalle.denominacion}
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number"
                        value={detalle.cantidad ?? 0}
                        onChange={(e) => handleChange(e, index)}
                        className="text-grey-darker w-full rounded border py-2 px-3 dark:bg-neutral-700 dark:text-neutral-100"
                      />
                    </td>
                    <td className="px-4 py-2 dark:text-neutral-100">
                      ${detalle.articuloInsumo?.precioCompra ?? 'N/A'}
                    </td>
                    <td className="px-4 py-2">
                      <button
                        onClick={() => eliminarDetalle(detalles, detalle)}
                        type="button"
                        className="col-start-2 inline-block h-full w-full rounded bg-black px-6 py-2 text-xs font-medium uppercase leading-normal text-neutral-100 shadow-black transition
                         duration-150 ease-in-out hover:bg-neutral-700 hover:shadow-neutral-700 focus:bg-neutral-800 focus:shadow-neutral-800 focus:outline-none focus:ring-0 active:bg-neutral-800
                         active:shadow-neutral-800 dark:bg-neutral-100 dark:text-black dark:shadow-neutral-100 dark:hover:bg-neutral-300 dark:hover:shadow-neutral-300 dark:focus:bg-neutral-100 dark:focus:shadow-neutral-100
                         dark:active:bg-neutral-100 dark:active:shadow-neutral-100"
                      >
                        <h5 className="lg:text-lg">Quitar ingrediente</h5>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <div className="p-6 text-center dark:text-neutral-100">
            <p className="mb-4 text-lg">No hay ingredientes asociados a este producto.</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Usa el botón "Ver Ingredientes" arriba para agregar ingredientes al producto.</p>
          </div>
        )}
          
        <div className="flex text-lg">
          <span className="fontBebas w-1/2 py-2 px-3 dark:text-neutral-100">Costo Estimado</span>
          <span
            className="fontBebas w-1/2 bg-amber-400 px-3 py-2 text-start text-gray-800 outline-none
              ring-amber-400 transition duration-100 focus:ring dark:bg-amber-500 dark:text-neutral-100"
          >
            ${costo.toFixed(2)}
          </span>
        </div>
        <div className="flex justify-center items-center p-4">
          <div className="flex gap-4">
            <Button
              callback={() => {
                navigate('/employee/ABM/Productos');
              }}
              type="button"
              content="Volver a la lista"
              color="amarillo"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TablaIngredientes;
