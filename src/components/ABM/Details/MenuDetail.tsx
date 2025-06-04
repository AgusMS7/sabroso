import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import MenuService from '../../../API/Requests/MenuRequests/MenuService';
import { MenuDto, MenuItemDto, EstadoMenu } from '../../../Interfaces/ABM/Menu';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCalendarAlt, faClock, faEdit, faListAlt, faStore, 
  faTag, faTimesCircle, faArrowLeft, faClipboardList, 
  faImage, faDollarSign, faCheckCircle, faBan, 
  faSortNumericDown, faUsers 
} from '@fortawesome/free-solid-svg-icons';
import { formatearSoloFecha, formatearHora } from '../../../Utils/DateUtils';
import { notify, ToastAlert } from '../../Toast/ToastAlert';

export const MenuDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [menu, setMenu] = useState<MenuDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      const fetchMenu = async () => {
        setIsLoading(true);
        setError(null);
        try {
          const data = await MenuService.getMenuById(id);
          setMenu(data);
        } catch (err) {
          const axiosError = err as AxiosError;
          const errorMsg = (axiosError.response?.data as { message?: string })?.message || axiosError.message || 'Error al cargar el detalle del menú.';
          setError(errorMsg);
          notify(errorMsg, 'error');
        } finally {
          setIsLoading(false);
        }
      };
      fetchMenu();
    } else {
      setError('No se proporcionó un ID de menú.');
      setIsLoading(false);
      notify('ID de menú no válido', 'error');
    }
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-dark-primary">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando detalle del menú...</p>
      </div>
    );
  }

  if (error || !menu) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-dark-primary text-center p-4">
        <FontAwesomeIcon icon={faTimesCircle} className="text-5xl text-accent-red mb-4" />
        <h2 className="text-xl font-semibold text-text-dark-primary mb-2">Error al Cargar Menú</h2>
        <p className="text-text-dark-secondary mb-6">{error || 'No se pudo encontrar el menú.'}</p>
        <Button 
          type="button"
          content="Volver a Menús"
          callback={() => navigate('/employee/ABM/Menus')} 
          className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-lg"
        />
      </div>
    );
  }

  const getEstadoClass = (estado: EstadoMenu) => {
    switch (estado) {
      case EstadoMenu.ACTIVO:
        return 'bg-green-500/20 text-green-300';
      case EstadoMenu.INACTIVO:
        return 'bg-red-500/20 text-red-300';
      case EstadoMenu.PAUSADO:
        return 'bg-yellow-500/20 text-yellow-300';
      case EstadoMenu.PROGRAMADO:
        return 'bg-blue-500/20 text-blue-300';
      default:
        return 'bg-gray-500/20 text-gray-300';
    }
  };

  const formatPossibleDateToString = (dateInput: string | Date | undefined | null): string | null => {
    if (dateInput === undefined || dateInput === null) return null;
    if (dateInput instanceof Date) return dateInput.toISOString();
    return dateInput;
  };

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 font-body text-text-dark-primary">
      <div className="max-w-4xl mx-auto bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 pb-4 border-b border-border-dark-subtle">
          <div>
            <Button
                type="button"
                callback={() => navigate('/employee/ABM/Menus')}
                content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Volver a la Lista</>}
                className="mb-4 sm:mb-0 bg-dark-primary text-text-dark-secondary hover:bg-dark-surface-hover px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
            />
            <h1 className="text-3xl font-bold font-display mt-2 text-accent-cyan flex items-center">
              <FontAwesomeIcon icon={faListAlt} className="mr-3" /> {menu.nombre}
            </h1>
          </div>
          <Link to={`/employee/ABM/Menus/edit/${menu.id}`}>
            <Button
              type="button"
              content={<><FontAwesomeIcon icon={faEdit} className="mr-2" /> Editar Menú</>}
              className="bg-accent-purple text-dark-primary hover:bg-accent-purple-hover whitespace-nowrap mt-2 sm:mt-0 px-4 py-2 rounded-lg shadow-sm"
            />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 mb-8">
          <div>
            <p className="text-sm text-text-dark-secondary">Descripción</p>
            <p className="text-text-dark-primary mt-1 min-h-[40px]">{menu.descripcion || '-'}</p>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-center">
              <FontAwesomeIcon icon={faTag} className="text-accent-cyan mr-3 w-5 text-center" />
              <span className="text-sm text-text-dark-secondary mr-2">Tipo:</span>
              <span className="font-semibold">{menu.tipo}</span>
            </div>
            <div className="flex items-center">
              <FontAwesomeIcon icon={menu.estado === EstadoMenu.ACTIVO ? faCheckCircle : faBan} className={`mr-3 w-5 text-center ${(getEstadoClass(menu.estado).split(' ')[1] || '')}`} />
              <span className="text-sm text-text-dark-secondary mr-2">Estado:</span>
              <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getEstadoClass(menu.estado)}`}>
                {menu.estado}
              </span>
            </div>
            <div className="flex items-center">
              <FontAwesomeIcon icon={faStore} className="text-accent-cyan mr-3 w-5 text-center" />
              <span className="text-sm text-text-dark-secondary mr-2">Sucursal:</span>
              <span className="font-semibold">{menu.sucursal?.nombre || menu.sucursalId || 'No especificada'}</span>
            </div>
            <div className="flex items-center">
              <FontAwesomeIcon icon={faSortNumericDown} className="text-accent-cyan mr-3 w-5 text-center" />
              <span className="text-sm text-text-dark-secondary mr-2">Orden:</span>
              <span className="font-semibold">{menu.orden}</span>
            </div>
             <div className="flex items-center">
              <FontAwesomeIcon icon={menu.disponible ? faCheckCircle : faBan} className={`mr-3 w-5 text-center ${menu.disponible ? 'text-green-400' : 'text-red-400'}`} />
              <span className="text-sm text-text-dark-secondary mr-2">Disponible para venta:</span>
              <span className={`font-semibold ${menu.disponible ? 'text-green-400' : 'text-red-400'}`}>{menu.disponible ? 'Sí' : 'No'}</span>
            </div>
          </div>
        </div>

        {menu.imagen && (
            <div className="mb-8 text-center">
                <p className="text-sm text-text-dark-secondary mb-2 font-semibold"><FontAwesomeIcon icon={faImage} className="mr-2"/>Imagen del Menú</p>
                <img 
                    src={menu.imagen} 
                    alt={`Imagen de ${menu.nombre}`} 
                    className="max-w-xs w-full max-h-60 object-cover rounded-lg border border-border-dark-subtle bg-dark-primary p-1 mx-auto shadow-md"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
            </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 mb-8">
          <div>
            <h3 className="text-md font-semibold text-text-dark-primary mb-2 flex items-center">
              <FontAwesomeIcon icon={faCalendarAlt} className="mr-2 text-accent-cyan"/> Vigencia
            </h3>
            <p className="text-sm ml-6">
              <span className="text-text-dark-secondary">Desde:</span> {formatearSoloFecha(formatPossibleDateToString(menu.fechaInicio))}
              {menu.fechaFin && <> <span className="text-text-dark-secondary ml-2">Hasta:</span> {formatearSoloFecha(formatPossibleDateToString(menu.fechaFin))}</>}
            </p>
          </div>
          <div>
            <h3 className="text-md font-semibold text-text-dark-primary mb-2 flex items-center">
              <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan"/> Horario
            </h3>
            <p className="text-sm ml-6">
              {(menu.horaInicio && menu.horaFin) ? 
                <>{formatearHora(menu.horaInicio ?? null)} - {formatearHora(menu.horaFin ?? null)}</> : 'No especificado'}
            </p>
          </div>
        </div>

        {(menu.diasSemana && menu.diasSemana.length > 0) && (
          <div className="mb-8">
            <h3 className="text-md font-semibold text-text-dark-primary mb-2 flex items-center">
              <FontAwesomeIcon icon={faUsers} className="mr-2 text-accent-cyan"/> Días Disponible
            </h3>
            <div className="flex flex-wrap gap-2 ml-6">
              {menu.diasSemana!.map(dia => (
                <span key={dia} className="px-3 py-1 bg-dark-hover text-text-dark-secondary text-xs rounded-full font-medium">
                  {dia}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-border-dark-subtle">
          <h2 className="text-xl font-semibold text-text-dark-primary mb-4 flex items-center">
            <FontAwesomeIcon icon={faClipboardList} className="mr-3 text-accent-cyan" /> Artículos del Menú
          </h2>
          {(menu.menuItems && menu.menuItems.length > 0) ? (
            <div className="overflow-x-auto rounded-lg border border-border-dark-subtle">
              <table className="min-w-full text-sm text-left text-text-dark-secondary">
                <thead className="bg-dark-primary/50 uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-3">Artículo</th>
                    <th className="px-4 py-3 text-right">Precio</th>
                    <th className="px-4 py-3 text-center">Disponible</th>
                    <th className="px-4 py-3 text-center">Orden</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {menu.menuItems!.map(item => (
                    <tr key={item.id} className="hover:bg-dark-primary/30 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap text-text-dark-primary">
                        {item.articuloManufacturado?.denominacion || item.articuloManufacturadoId}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <FontAwesomeIcon icon={faDollarSign} className="mr-1 text-green-400" /> 
                        {(item.precioVentaMenuItem || 0).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${item.disponible ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                          {item.disponible ? 'Sí' : 'No'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">{item.orden}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-text-dark-secondary italic text-center py-4">Este menú no tiene artículos asignados.</p>
          )}
        </div>
      </div>
      <ToastAlert />
    </div>
  );
}; 