import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEye,
  faPenToSquare,
  faPlus,
  faRulerCombined,
  faTrashCan,
} from '@fortawesome/free-solid-svg-icons';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getAll, softDelete } from '../../../API/Requests/BaseRequests';
import { AxiosError } from 'axios';
import { UnidadDeMedida } from '../../../Interfaces/ABM/UnidadDeMedida';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';

export const ABMUnidadDeMedida = () => {
  const [unidadesMedida, setUnidadesMedida] = useState<UnidadDeMedida[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  const getUnidadesDeMedida = async () => {
    setIsLoading(true);
    try {
      const data = await getAll({ 
        endpoint: 'unidades-medida',
      });
      if (Array.isArray(data)) {
        setUnidadesMedida(data);
      } else if (data && typeof data === 'object') {
        const dataSources = [data.data, data.content, data.items, data.results];
        const foundArray = dataSources.find(Array.isArray);
        setUnidadesMedida(foundArray || []);
      } else {
        setUnidadesMedida([]);
      }
    } catch (err) {
      const error = err as AxiosError;
      if (error.response?.status === 500) {
        notify('Error en el servidor (500). Verifica que el backend esté funcionando.', 'error');
      } else {
        notify(`Error al cargar unidades: ${error.message}`, 'error');
      }
      setUnidadesMedida([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteRegister = async (id?: number | string) => {
    if (id === undefined) return;
    try {
      await softDelete({
        endpoint: 'unidades-medida',
        id: id,
      });
      notify('Unidad de medida eliminada (soft delete) correctamente', 'success');
      getUnidadesDeMedida();
    } catch (err) {
      const error = err as AxiosError;
      notify(error.message, 'error');
    }
  };

  useEffect(() => {
    getUnidadesDeMedida();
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
          <Link to={`/employee/ABM/UnidadDeMedida/newRegister`}>
            <Button
              content={<FontAwesomeIcon icon={faPlus} />}
              type="button"
              className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 flex items-center gap-2 text-sm"
              title="Añadir Nueva Unidad de Medida"
            />
          </Link>
        </div>
        <div className="flex items-center gap-3 mb-6 md:mb-8">
          <FontAwesomeIcon icon={faRulerCombined} className="text-4xl lg:text-5xl text-accent-cyan drop-shadow-lg" />
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
            Gestión de Unidades de Medida CyberChic
          </h1>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
            <MoonLoader size={50} color="#00E0FF" />
            <p className="mt-4 text-text-dark-secondary">Cargando unidades de medida...</p>
          </div>
        ) : (
          <>
            {unidadesMedida && unidadesMedida.length > 0 ? (
              <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm text-left text-text-dark-secondary">
                    <thead className="bg-dark-primary/50 uppercase font-semibold">
                      <tr className="border-b border-border-dark-subtle">
                        <th className="px-5 py-3">ID</th>
                        <th className="px-5 py-3">Denominación</th>
                        <th className="px-5 py-3">Abreviatura</th>
                        <th className="px-5 py-3 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-dark-subtle">
                      {unidadesMedida.map((unidad) => (
                        <tr
                          key={unidad.id != null ? unidad.id : `unidad-${Math.random()}`}
                          className={`hover:bg-dark-primary/30 transition-colors duration-150 ${
                            unidad.fechaBaja != null ? 'bg-red-900/30 hover:bg-red-800/50 opacity-70' : 'even:bg-dark-primary/10'
                          }`}
                        >
                          <td className="px-5 py-3 font-medium text-text-dark-primary whitespace-nowrap">{unidad.id}</td>
                          <td className="px-5 py-3 text-text-dark-primary whitespace-nowrap">{unidad.denominacion}</td>
                          <td className="px-5 py-3 whitespace-nowrap">{unidad.abreviatura}</td>
                          <td className="px-5 py-3">
                            <div className="flex items-center justify-center gap-2">
                              <Link to={`/employee/ABM/UnidadDeMedida/edit/${unidad.id}`}>
                                <Button
                                  type="button"
                                  content={<FontAwesomeIcon icon={faPenToSquare} />}
                                  className="text-accent-cyan hover:text-accent-cyan-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                  title="Editar Unidad de Medida"
                                />
                              </Link>
                              <Link to={`/employee/ABM/UnidadDeMedida/${unidad.id}`}>
                                <Button
                                  type="button"
                                  content={<FontAwesomeIcon icon={faEye} />}
                                  className="text-text-dark-secondary hover:text-accent-cyan p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                  title="Ver Detalles de Unidad de Medida"
                                />
                              </Link>
                              <Button
                                type="button"
                                callback={() => handleDeleteRegister(unidad.id)}
                                content={<FontAwesomeIcon icon={faTrashCan} />}
                                className={`text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors ${unidad.fechaBaja ? 'opacity-50 cursor-not-allowed' : ''}`}
                                disabled={!!unidad.fechaBaja}
                                title={unidad.fechaBaja ? "Unidad ya eliminada" : "Eliminar Unidad de Medida"}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
                <img src="/no-results.svg" alt="No hay unidades" className="mx-auto mb-6 h-32 w-32 opacity-60" />
                <h3 className="text-xl font-display text-text-dark-primary mb-2">Aún no hay Unidades de Medida CyberChic</h3>
                <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                  Define cómo se miden tus insumos y productos. ¡Añade tu primera unidad!
                </p>
                <Link to={`/employee/ABM/UnidadDeMedida/newRegister`}>
                  <Button
                    content="Añadir Primera Unidad"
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
