import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faUtensils, // Icono para menús
  faEye,
  faPenToSquare,
  faPlus,
  faTrashCan,
  faTriangleExclamation, // Para errores o estados de alerta
} from '@fortawesome/free-solid-svg-icons';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { MenuDto, TipoMenu, EstadoMenu } from '../../../Interfaces/ABM/Menu';
import MenuService from '../../../API/Requests/MenuRequests/MenuService';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';
import { formatearSoloFecha } from '../../../Utils/DateUtils'; // Asumiendo que tienes un helper para formatear fechas

export const ABMMenus = () => {
  const [menus, setMenus] = useState<MenuDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchMenus = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await MenuService.getMenus(); // Podrías pasar filtros si los necesitas
      setMenus(data);
    } catch (err) {
      const axiosError = err as AxiosError;
      const errorMsg = axiosError.message || 'Error al cargar los menús.';
      setError(errorMsg);
      notify(errorMsg, 'error');
      setMenus([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMenus();
  }, []);

  const handleDeleteMenu = async (id: string) => {
    if (!id) {
      notify('ID de menú no válido para eliminar', 'error');
      return;
    }
    // Considerar una confirmación antes de eliminar, ej: if (window.confirm('¿Estás seguro?'))
    try {
      await MenuService.deleteMenu(id);
      notify('Menú eliminado correctamente', 'success');
      fetchMenus(); // Recargar la lista de menús
    } catch (err) {
      const axiosError = err as AxiosError;
      notify(axiosError.message || 'Error al eliminar el menú', 'error');
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando menús...</p>
      </div>
    );
  }
  
  // Podrías tener un componente de ErrorDisplay más genérico
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8 text-center">
        <FontAwesomeIcon icon={faTriangleExclamation} className="text-5xl text-accent-red mb-4" />
        <h2 className="text-xl font-semibold text-text-dark-primary mb-2">Error al Cargar Menús</h2>
        <p className="text-text-dark-secondary mb-4">{error}</p>
        <Button type="button" content="Reintentar" callback={fetchMenus} />
      </div>
    );
  }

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
          <Link to={`/employee/ABM/Menus/newRegister`}> {/* Actualiza esta ruta si es diferente */}
            <Button
              content={<FontAwesomeIcon icon={faPlus} />}
              type="button"
              className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 flex items-center gap-2 text-sm"
              title="Añadir Nuevo Menú"
            />
          </Link>
        </div>
        <div className="flex items-center gap-3 mb-6 md:mb-8">
          <FontAwesomeIcon icon={faUtensils} className="text-4xl lg:text-5xl text-accent-cyan drop-shadow-lg" />
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
            Gestión de Menús
          </h1>
        </div>

        {menus.length > 0 ? (
          <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left text-text-dark-secondary">
                <thead className="bg-dark-primary/50 uppercase font-semibold">
                  <tr className="border-b border-border-dark-subtle">
                    <th className="px-5 py-3">Nombre</th>
                    <th className="px-5 py-3">Tipo</th>
                    <th className="px-5 py-3">Estado</th>
                    <th className="px-5 py-3">Desde</th>
                    <th className="px-5 py-3">Hasta</th>
                    <th className="px-5 py-3 text-center">Disponible</th>
                    <th className="px-5 py-3 text-center">Sucursal</th>
                    <th className="px-5 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {menus.map((menu) => (
                    <tr
                      key={menu.id}
                      className={`hover:bg-dark-primary/30 transition-colors duration-150 ${
                        menu.deletedAt ? 'bg-red-900/30 hover:bg-red-800/50 opacity-70' : 'even:bg-dark-primary/10'
                      }`}
                    >
                      <td className="px-5 py-3 font-medium text-text-dark-primary whitespace-nowrap">
                        {menu.nombre}
                        {menu.deletedAt && <span className="ml-2 text-xs text-red-400">(Eliminado)</span>}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">{menu.tipo}</td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${ 
                            menu.estado === EstadoMenu.ACTIVO ? 'bg-green-500/20 text-green-300' : 
                            menu.estado === EstadoMenu.INACTIVO ? 'bg-red-500/20 text-red-300' : 
                            menu.estado === EstadoMenu.PAUSADO ? 'bg-yellow-500/20 text-yellow-300' : 
                            menu.estado === EstadoMenu.PROGRAMADO ? 'bg-blue-500/20 text-blue-300' : 'bg-gray-500/20 text-gray-300' 
                        }`}>
                          {menu.estado}
                        </span>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">{menu.fechaInicio instanceof Date ? menu.fechaInicio.toISOString() : menu.fechaInicio}</td>
                      <td className="px-5 py-3 whitespace-nowrap">{menu.fechaFin ? (menu.fechaFin instanceof Date ? menu.fechaFin.toISOString() : menu.fechaFin) : '-'}</td>
                      <td className="px-5 py-3 text-center">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${menu.disponible ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                          {menu.disponible ? 'Sí' : 'No'}
                        </span>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-center">{menu.sucursal?.nombre || menu.sucursalId}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <Link to={`/employee/ABM/Menus/edit/${menu.id}`}> {/* Actualiza esta ruta si es diferente */}
                            <Button
                              type="button"
                              content={<FontAwesomeIcon icon={faPenToSquare} />}
                              className="text-accent-cyan hover:text-accent-cyan-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                              title="Editar Menú"
                              disabled={!!menu.deletedAt}
                            />
                          </Link>
                          <Link to={`/employee/ABM/Menus/${menu.id}`}> {/* Actualiza esta ruta si es diferente */}
                            <Button
                              type="button"
                              content={<FontAwesomeIcon icon={faEye} />}
                              className="text-text-dark-secondary hover:text-accent-cyan p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                              title="Ver Detalles del Menú"
                              disabled={!!menu.deletedAt}
                            />
                          </Link>
                          <Button
                            type="button"
                            callback={() => {
                              if (menu.id) {
                                handleDeleteMenu(menu.id);
                              }
                            }}
                            content={<FontAwesomeIcon icon={faTrashCan} />}
                            className={`text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors ${menu.deletedAt ? 'opacity-50 cursor-not-allowed' : ''}`}
                            disabled={!!menu.deletedAt}
                            title={menu.deletedAt ? "Menú ya eliminado" : "Eliminar Menú"}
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
            <img src="/no-results.svg" alt="No hay menús" className="mx-auto mb-6 h-32 w-32 opacity-60" />
            <h3 className="text-xl font-display text-text-dark-primary mb-2">Aún no hay Menús Cargados</h3>
            <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
              Empieza por añadir tu primer menú para organizar tus productos y promociones.
            </p>
            <Link to={`/employee/ABM/Menus/newRegister`}> {/* Actualiza esta ruta */}
              <Button
                content="Añadir Primer Menú"
                type="button"
                className="bg-accent-magenta text-dark-primary hover:bg-accent-magenta-hover px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 font-semibold"
              />
            </Link>
          </div>
        )}
      </div>
      <ToastAlert />
    </div>
  );
}; 