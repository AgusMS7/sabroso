import { DetalleProducto } from '../../../../Interfaces/ABM/DetalleProducto';
import { useEffect, useState } from 'react';
import { deleteDetalle } from '../../../../API/Requests/ProductoRequests/DetalleProductoRequests';
import { notify } from '../../../Toast/ToastAlert';
import { AxiosError } from 'axios';
import { calcularCostoEstimado } from '../../../../Utils/CalculosUtils';
import { Button } from '../../../Botones/Button';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrashCan, faPlusCircle, faListAlt } from '@fortawesome/free-solid-svg-icons';

interface TablaDetallesProps {
  detalles: DetalleProducto[];
  setDetalle: React.Dispatch<React.SetStateAction<DetalleProducto[]>>;
}

const TablaIngredientes = ({ 
  detalles, 
  setDetalle, 
}: TablaDetallesProps) => {
  const [costo, setCosto] = useState<number>(0);
  const navigate = useNavigate();

  function eliminarDetalle(elemento: DetalleProducto) {
    const copiaDetalles = detalles.filter(d => d !== elemento);

    if (elemento.id !== undefined) {
      deleteDetalle({ id: elemento.id })
        .then(() => {
          notify('Ingrediente desvinculado correctamente', 'success');
        })
        .catch((error) => {
          notify(`Error al desvincular ingrediente: ${error.message}`, 'error');
        });
    }
    setDetalle(copiaDetalles);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>, index: number) {
    const { value } = e.target;
    const copiaDetalles = [...detalles];
    copiaDetalles[index].cantidad = Number(value) > 0 ? Number(value) : 0;
    setDetalle(copiaDetalles);
  }

  useEffect(() => {
    try {
      const costoCalculado = calcularCostoEstimado(detalles);
      setCosto(costoCalculado);
    } catch (error) {
      setCosto(0);
    }
  }, [detalles]);

  return (
    <div className="mt-8 bg-dark-surface rounded-xl shadow-card-dark p-4">
      <div className="border-b border-border-dark-subtle px-4 py-3">
        <h2 className="text-xl font-display font-semibold text-text-dark-primary">Ingredientes del Producto</h2>
      </div>
      <div className="overflow-x-auto">
        {detalles.length > 0 ? (
          <table className="min-w-full text-sm">
            <thead className="uppercase">
              <tr className="border-b border-border-dark-subtle">
                <th className="px-4 py-3 text-left font-semibold text-text-dark-secondary">ID Insumo</th>
                <th className="px-4 py-3 text-left font-semibold text-text-dark-secondary">Denominación</th>
                <th className="px-4 py-3 text-center font-semibold text-text-dark-secondary">Cantidad</th>
                <th className="px-4 py-3 text-right font-semibold text-text-dark-secondary">Precio Compra</th>
                <th className="px-4 py-3 text-center font-semibold text-text-dark-secondary">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-dark-subtle">
              {detalles.map((detalle, index) => (
                <tr key={detalle.idArticuloInsumo || `detalle-${index}`} className="hover:bg-dark-surface/30 transition-colors">
                  <td className="px-4 py-2 text-text-dark-secondary whitespace-nowrap">
                    {detalle.articuloInsumo?.id ?? detalle.idArticuloInsumo}
                  </td>
                  <td className="px-4 py-2 text-text-dark-primary whitespace-nowrap">
                    {detalle.articuloInsumo?.denominacion ?? detalle.denominacion}
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      value={detalle.cantidad ?? 0}
                      onChange={(e) => handleChange(e, index)}
                      className="w-20 rounded-md border border-border-dark-subtle bg-dark-surface px-2 py-1.5 text-sm text-text-dark-primary outline-none focus:ring-1 focus:ring-accent-cyan focus:border-accent-cyan text-center"
                      min="0"
                    />
                  </td>
                  <td className="px-4 py-2 text-right text-text-dark-secondary whitespace-nowrap">
                    {typeof detalle.articuloInsumo?.precioCompra === 'number'
                      ? `$${detalle.articuloInsumo.precioCompra.toFixed(2)}`
                      : detalle.articuloInsumo?.precioCompra && !isNaN(parseFloat(String(detalle.articuloInsumo.precioCompra)))
                      ? `$${parseFloat(String(detalle.articuloInsumo.precioCompra)).toFixed(2)}`
                      : '$0.00'}
                  </td>
                  <td className="px-4 py-2 text-center">
                    <Button
                      callback={() => eliminarDetalle(detalle)}
                      type="button"
                      content={<FontAwesomeIcon icon={faTrashCan} />}
                      className="text-accent-magenta hover:text-accent-magenta-hover p-3 w-12 h-12 rounded-md hover:bg-dark-surface/50 transition-colors"
                      title="Quitar Ingrediente"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-6 text-center text-text-dark-secondary">
            <FontAwesomeIcon icon={faPlusCircle} className="text-4xl text-accent-cyan/50 mb-3" />
            <p className="mb-1 text-md font-semibold">Aún no has añadido ingredientes.</p>
            <p className="text-xs">Utiliza la búsqueda de arriba para agregar insumos a este producto.</p>
          </div>
        )}
          
        <div className="flex items-center justify-between border-t border-border-dark-subtle mt-4 px-4 py-3">
          <span className="font-display text-lg font-semibold text-text-dark-primary">Costo Estimado:</span>
          <span
            className="font-body text-xl font-bold text-accent-cyan"
          >
            ${costo.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default TablaIngredientes;
