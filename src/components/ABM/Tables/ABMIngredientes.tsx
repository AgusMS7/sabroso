import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCubesStacked,
  faEye,
  faPenToSquare,
  faPlus,
  faTrashCan,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getAll, softDelete } from '../../../API/Requests/BaseRequests';
import { ArticuloInsumo } from '../../../Interfaces/ABM/ArticuloInsumo';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';

export const ABMIngredientes = () => {
  const [insumos, setInsumos] = useState<ArticuloInsumo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const porcentajeStockMinimo = 1.2;

  const getInsumos = async () => {
    setIsLoading(true);
    try {
      const response = await getAll({ endpoint: 'articulos-insumo' });
      if (Array.isArray(response)) {
        setInsumos(response);
      } else if (response && typeof response === 'object') {
        const dataArray = Object.values(response).find(value => Array.isArray(value));
        setInsumos(Array.isArray(dataArray) ? dataArray : []);
      } else {
        setInsumos([]);
      }
    } catch (err) {
      const error = err as AxiosError;
      notify(error.message, 'error');
      setInsumos([]);
    }
    setIsLoading(false);
  };

  const handleDeleteRegister = async (id?: number | string) => {
    if (id === undefined) {
      notify('ID de ingrediente no válido para eliminar', 'error');
      return;
    }
    try {
      await softDelete({
        endpoint: 'articulos-insumo',
        id: id,
      });
      notify('Ingrediente eliminado (soft delete) correctamente', 'success');
      getInsumos();
    } catch (err) {
      const error = err as AxiosError;
      notify(error.message, 'error');
    }
  };

  useEffect(() => {
    getInsumos();
  }, []);

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">
        <div className="flex flex-col sm:flex-row items-center justify-between mb-6 md:mb-8">
          <Button
            content="Volver al Dashboard"
            type="button"
            callback={() => navigate('/employee')}
            className="mb-4 sm:mb-0 bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
          />
          <Link to={`/employee/ABM/Ingredientes/newRegister`}>
            <Button
              content={<FontAwesomeIcon icon={faPlus} />}
              type="button"
              className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 flex items-center gap-2 text-sm"
              title="Añadir Nuevo Insumo"
            />
          </Link>
        </div>
        <div className="flex items-center gap-3 mb-6 md:mb-8">
          <FontAwesomeIcon icon={faCubesStacked} className="text-4xl lg:text-5xl text-accent-cyan drop-shadow-lg" />
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
            Gestión de Insumos CyberChic
          </h1>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
            <MoonLoader size={50} color="#00E0FF" />
            <p className="mt-4 text-text-dark-secondary">Cargando insumos...</p>
          </div>
        ) : (
          <>
            {insumos && insumos.length > 0 ? (
              <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm text-left text-text-dark-secondary">
                    <thead className="bg-dark-primary/50 uppercase font-semibold">
                      <tr className="border-b border-border-dark-subtle">
                        <th className="px-5 py-3">ID</th>
                        <th className="px-5 py-3">Denominación</th>
                        <th className="px-5 py-3">Imagen</th>
                        <th className="px-5 py-3">Unidad</th>
                        <th className="px-5 py-3 text-right">Precio Compra</th>
                        <th className="px-5 py-3 text-center">Stock Actual</th>
                        <th className="px-5 py-3 text-center">Stock Mínimo</th>
                        <th className="px-5 py-3 text-center">Diferencia</th>
                        <th className="px-5 py-3">Categoría</th>
                        <th className="px-5 py-3 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-dark-subtle">
                      {insumos.map((ingrediente) => {
                        const stockActualNum = Number(ingrediente.stockActual);
                        const stockMinimoNum = Number(ingrediente.stockMinimo);
                        const isStockLow = typeof ingrediente.stockActual === 'number' && 
                                         typeof ingrediente.stockMinimo === 'number' && 
                                         stockActualNum <= stockMinimoNum * porcentajeStockMinimo;
                        return (
                          <tr
                            key={ingrediente.id}
                            className={`hover:bg-dark-primary/30 transition-colors duration-150 ${
                              ingrediente.fechaBaja != null ? 'bg-red-900/30 hover:bg-red-800/50 opacity-70' : 'even:bg-dark-primary/10'
                            }`}
                          >
                            <td className="px-5 py-3 font-medium text-text-dark-primary whitespace-nowrap">{ingrediente.id}</td>
                            <td className="px-5 py-3 text-text-dark-primary whitespace-nowrap">{ingrediente.denominacion}</td>
                            <td className="px-5 py-3">
                              <img
                                src={ingrediente.urlImagen?.toString() || '/placeholder-image.svg'}
                                alt={ingrediente.denominacion?.toString()}
                                className="w-16 h-16 object-cover rounded-md bg-dark-primary p-1 border border-border-dark-subtle"
                                onError={(e) => (e.currentTarget.src = '/placeholder-image.svg')}
                              />
                            </td>
                            <td className="px-5 py-3 whitespace-nowrap">{ingrediente.unidadMedida?.denominacion}</td>
                            <td className="px-5 py-3 text-right whitespace-nowrap">
                              {typeof ingrediente.precioCompra === 'number'
                                ? `$${ingrediente.precioCompra.toFixed(2)}`
                                : ingrediente.precioCompra && !isNaN(parseFloat(String(ingrediente.precioCompra)))
                                ? `$${parseFloat(String(ingrediente.precioCompra)).toFixed(2)}`
                                : 'N/A'}
                            </td>
                            <td className={`px-5 py-3 text-center whitespace-nowrap font-medium ${isStockLow ? 'text-accent-magenta' : 'text-text-dark-primary'}`}>
                              {ingrediente.stockActual}
                              {isStockLow && (
                                <FontAwesomeIcon icon={faTriangleExclamation} className="ml-2 text-accent-magenta" title="Stock bajo" />
                              )}
                            </td>
                            <td className="px-5 py-3 text-center whitespace-nowrap">{ingrediente.stockMinimo}</td>
                            <td className="px-5 py-3 text-center whitespace-nowrap">
                              {typeof ingrediente.stockActual === 'number' && typeof ingrediente.stockMinimo === 'number' ? (stockActualNum - stockMinimoNum) : 'N/A'}
                            </td>
                            <td className="px-5 py-3 whitespace-nowrap">{ingrediente.rubroArticulo?.denominacion || 'N/A'}</td>
                            <td className="px-5 py-3">
                              <div className="flex items-center justify-center gap-2">
                                <Link to={`/employee/ABM/Ingredientes/${ingrediente.id}/agregarStock`}>
                                  <Button
                                    content={'Stock'}
                                    type="button"
                                    className="bg-accent-cyan/20 text-accent-cyan hover:bg-accent-cyan hover:text-dark-primary px-2.5 py-1 rounded-md text-xs transition-colors"
                                    title="Ajustar Stock"
                                  />
                                </Link>
                                <Link to={`/employee/ABM/Ingredientes/edit/${ingrediente.id}`}>
                                  <Button
                                    type="button"
                                    content={<FontAwesomeIcon icon={faPenToSquare} />}
                                    className="text-accent-cyan hover:text-accent-cyan-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                    title="Editar Insumo"
                                  />
                                </Link>
                                <Link to={`/employee/ABM/Ingredientes/${ingrediente.id}`}>
                                  <Button
                                    type="button"
                                    content={<FontAwesomeIcon icon={faEye} />}
                                    className="text-text-dark-secondary hover:text-accent-cyan p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                    title="Ver Detalles del Insumo"
                                  />
                                </Link>
                                <Button
                                  type="button"
                                  callback={() => handleDeleteRegister(ingrediente.id)}
                                  content={<FontAwesomeIcon icon={faTrashCan} />}
                                  className={`text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors ${ingrediente.fechaBaja ? 'opacity-50 cursor-not-allowed' : ''}`}
                                  disabled={!!ingrediente.fechaBaja}
                                  title={ingrediente.fechaBaja ? "Ingrediente ya eliminado" : "Eliminar Insumo"}
                                />
                              </div>
                            </td>
                          </tr>
                        )}
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
                <img src="/no-results.svg" alt="No hay insumos" className="mx-auto mb-6 h-32 w-32 opacity-60" />
                <h3 className="text-xl font-display text-text-dark-primary mb-2">Aún no hay Insumos CyberChic</h3>
                <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                  Parece que la despensa digital está vacía. ¡Añade tu primer insumo para empezar!
                </p>
                <Link to={`/employee/ABM/Ingredientes/newRegister`}>
                  <Button
                    content="Añadir Primer Insumo"
                    type="button"
                    className="bg-accent-magenta text-dark-primary hover:bg-accent-magenta-hover px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 font-semibold"
                  />
                </Link>
              </div>
            )}
          </>
        )}
      </div>
      <ToastAlert />
    </div>
  );
};
