import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faTags,
  faEye,
  faPenToSquare,
  faPlus,
  faTrashCan,
  faSearch,
  faBuilding,
} from '@fortawesome/free-solid-svg-icons';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState, useCallback } from 'react';
import { RubroArticulo } from '../../../Interfaces/ABM/RubroArticulo';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { useAuth0 } from '@auth0/auth0-react';
import { useSucursal } from '../../../context/SucursalProvider';
import { apiService } from '../../../API/Services/ApiService';

export const ABMRubroArticulos = () => {
  const { sucursalActiva } = useSucursal();
  const [rubros, setRubros] = useState<RubroArticulo[]>([]);
  const [filteredRubros, setFilteredRubros] = useState<RubroArticulo[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const { getAccessTokenSilently } = useAuth0();

  const getRubros = useCallback(async () => {
    // No cargar si no hay sucursal activa
    if (!sucursalActiva) {
      console.log('⏳ ABMRubros: No hay sucursal activa, esperando...');
      setIsLoading(false);
      setRubros([]);
      setFilteredRubros([]);
      return;
    }

    setIsLoading(true);
    try {
      console.log('🔍 ABMRubros: Cargando rubros para sucursal:', sucursalActiva.nombre);

      const token = await getAccessTokenSilently();
      const response = await apiService.get<RubroArticulo[]>(
        'rubros-articulos',
        undefined,
        { token }
      );

      console.log('✅ ABMRubros: Rubros cargados:', response.length);
      setRubros(response);
      setFilteredRubros(response);
    } catch (err: any) {
      console.error('❌ ABMRubros: Error al cargar rubros:', err);
      if (err.response?.status === 500) {
        notify('Error en el servidor (500). Verifica que el backend esté funcionando.', 'error');
      } else {
        notify(`Error al cargar rubros: ${err.message}`, 'error');
      }
      setRubros([]);
      setFilteredRubros([]);
    } finally {
      setIsLoading(false);
    }
  }, [sucursalActiva, getAccessTokenSilently]);

  const handleDeleteRegister = async (id?: string | number) => {
    if (id === undefined) return;
    try {
      const token = await getAccessTokenSilently();
      await apiService.delete<void>(
        `rubros-articulos/${id}`,
        { token }
      );
      notify('Rubro eliminado (soft delete) correctamente', 'success');
      getRubros();
    } catch (err: any) {
      console.error('❌ ABMRubros: Error al eliminar rubro:', err);
      notify(err.message || 'Error al eliminar rubro', 'error');
    }
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    if (term.trim() === '') {
      setFilteredRubros(rubros);
    } else {
      const filtered = rubros.filter(rubro =>
        rubro.denominacion?.toLowerCase().includes(term.toLowerCase())
      );
      setFilteredRubros(filtered);
    }
  };

  useEffect(() => {
    getRubros();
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
          <Link to={`/employee/ABM/RubroArticulos/newRegister`}>
            <Button
              content={<FontAwesomeIcon icon={faPlus} />}
              type="button"
              className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 flex items-center gap-2 text-sm"
              title="Añadir Nuevo Rubro"
            />
          </Link>
        </div>

        {/* Título */}
        <div className="flex flex-col gap-3 mb-6 md:mb-8">
          <div className="flex items-center gap-3">
            <FontAwesomeIcon icon={faTags} className="text-3xl lg:text-4xl text-accent-cyan" />
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
              Gestión de Rubros CyberChic
            </h1>
          </div>

          {/* Indicador de sucursal activa */}
          {sucursalActiva ? (
            <div className="flex items-center gap-2 bg-dark-surface px-4 py-2 rounded-lg border border-accent-cyan/30">
              <FontAwesomeIcon icon={faBuilding} className="text-accent-cyan" />
              <span className="text-sm text-text-dark-secondary">Sucursal activa:</span>
              <span className="text-sm font-semibold text-accent-cyan">{sucursalActiva.nombre}</span>
              <span className="text-xs text-text-dark-secondary bg-dark-primary px-2 py-1 rounded">
                {rubros.length} rubro{rubros.length !== 1 ? 's' : ''}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-dark-surface px-4 py-2 rounded-lg border border-accent-magenta/30">
              <FontAwesomeIcon icon={faBuilding} className="text-accent-magenta" />
              <span className="text-sm text-accent-magenta">No hay sucursal activa - Selecciona una sucursal</span>
            </div>
          )}
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <FontAwesomeIcon icon={faSearch} className="text-text-dark-secondary" />
            </div>
            <input
              type="text"
              placeholder="Buscar por denominación..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-dark-surface border border-border-dark-subtle rounded-lg text-text-dark-primary placeholder-text-dark-secondary focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-transparent transition-colors"
            />
          </div>
          {searchTerm && (
            <p className="mt-2 text-sm text-text-dark-secondary">
              Mostrando {filteredRubros.length} de {rubros.length} rubros
            </p>
          )}
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
            <MoonLoader size={50} color="#00E0FF" />
            <p className="mt-4 text-text-dark-secondary">Cargando rubros...</p>
          </div>
        ) : (
          <>
            {filteredRubros && filteredRubros.length > 0 ? (
              <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm text-left text-text-dark-secondary">
                    <thead className="bg-dark-primary/50 uppercase font-semibold">
                      <tr className="border-b border-border-dark-subtle">
                        <th className="px-5 py-3">ID</th>
                        <th className="px-5 py-3">Denominación</th>
                        <th className="px-5 py-3">Denominación Padre</th>
                        <th className="px-5 py-3 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-dark-subtle">
                      {filteredRubros.map((rubro, index) => (
                        <tr
                          key={rubro.id || `rubro-${index}`}
                          className={`hover:bg-dark-primary/30 transition-colors duration-150 ${
                            rubro.deletedAt != null ? 'bg-red-900/30 hover:bg-red-800/50 opacity-70' : 'even:bg-dark-primary/10'
                          }`}
                        >
                          <td className="px-5 py-3 font-medium text-text-dark-primary whitespace-nowrap">{rubro.id}</td>
                          <td className="px-5 py-3 text-text-dark-primary whitespace-nowrap">{rubro.denominacion}</td>
                          <td className="px-5 py-3 whitespace-nowrap">
                            {rubro.rubroPadre?.denominacion ? rubro.rubroPadre.denominacion : <span>No posee categoria padre</span>}
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex items-center justify-center gap-2">
                              <Link to={`/employee/ABM/RubroArticulos/edit/${rubro.id}`} key={`edit-${rubro.id || index}`}>
                                <Button
                                  type="button"
                                  content={<FontAwesomeIcon icon={faPenToSquare} />}
                                  className="text-accent-cyan hover:text-accent-cyan-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                  title="Editar Rubro"
                                />
                              </Link>
                              <Link to={`/employee/ABM/RubroArticulos/${rubro.id}`} key={`view-${rubro.id || index}`}>
                                <Button
                                  type="button"
                                  content={<FontAwesomeIcon icon={faEye} />}
                                  className="text-text-dark-secondary hover:text-accent-cyan p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                  title="Ver Detalles"
                                />
                              </Link>
                              <Button
                                type="button"
                                callback={() => handleDeleteRegister(rubro.id)}
                                content={<FontAwesomeIcon icon={faTrashCan} />}
                                className={`text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors ${rubro.deletedAt ? 'opacity-50 cursor-not-allowed' : ''}`}
                                disabled={!!rubro.deletedAt}
                                title={rubro.deletedAt ? "Rubro ya eliminado" : "Eliminar"}
                                key={`delete-${rubro.id || index}`}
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
                {searchTerm ? (
                  <>
                    <h3 className="text-xl font-display text-text-dark-primary mb-2">No se encontraron rubros</h3>
                    <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                      No hay rubros que coincidan con "{searchTerm}". Intenta con otro término de búsqueda.
                    </p>
                    <Button
                      content="Limpiar búsqueda"
                      type="button"
                      callback={() => handleSearch('')}
                      className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 font-semibold"
                    />
                  </>
                ) : (
                  <>
                    <h3 className="text-xl font-display text-text-dark-primary mb-2">Aún no hay Rubros CyberChic</h3>
                    <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                      Define las categorías para tus creaciones futuristas. ¡Añade tu primer rubro!
                    </p>
                    <Link to={`/employee/ABM/RubroArticulos/newRegister`}>
                      <Button
                        content="Añadir Primer Rubro"
                        type="button"
                        className="bg-accent-magenta text-dark-primary hover:bg-accent-magenta-hover px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 font-semibold"
                      />
                    </Link>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
      <ToastAlert />
    </div>
  );
};
