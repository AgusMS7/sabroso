import { Link, useParams } from 'react-router-dom';
import { RubroArticulo } from '../../../Interfaces/ABM/RubroArticulo';
import { useEffect, useState } from 'react';
import { getOne } from '../../../API/Requests/BaseRequests';
import { base_category } from '../../../Interfaces/ABM/InterfaceDelivery';
import { AxiosError } from 'axios';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTags, faSitemap, faTag } from '@fortawesome/free-solid-svg-icons';
import { ABMFormHeader } from '../Common/ABMFormHeader';

export const RubroArticuloDetail = () => {
  const { id } = useParams();
  const [categoria, setCategoria] = useState<RubroArticulo>(base_category);
  const [isLoading, setIsLoading] = useState(true);
  
  const getRegistroRubro = async () => {
    if (!id) {
      notify("ID de rubro no encontrado", "error");
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    try {
      const response = await getOne({
        id: id,
        endpoint: 'rubros-articulos',
      });
      setCategoria(response);
    } catch (error) {
      const axiosErr = error as AxiosError;
      if (axiosErr.response?.status === 404) {
        notify('No se encontró el rubro solicitado', 'error');
      } else {
        notify(`Ocurrió un error: ${axiosErr.message}`, 'error');
      }
      setCategoria(base_category);
    } finally {
      setIsLoading(false);
    }
  };
  
  useEffect(() => {
    getRegistroRubro();
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center py-16">
        <MoonLoader size={60} color="#00E0FF" />
        <p className="mt-4 text-text-dark-primary text-lg">Cargando detalles del rubro...</p>
      </div>
    );
  }

  if (!categoria || !categoria.id) {
    return (
      <div className="flex flex-col justify-center items-center p-8 text-center">
        <FontAwesomeIcon icon={faTags} className="text-6xl text-accent-magenta mb-6" />
        <h2 className="text-2xl font-display text-text-dark-primary mb-3">Rubro no Encontrado</h2>
        <p className="text-text-dark-secondary mb-6">No pudimos encontrar los detalles para el rubro solicitado.</p>
        <Link to={`/employee/ABM/RubroArticulos`}>
          <Button
            content={<span>Volver a Rubros</span>}
            type="button"
            className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg shadow-md transition-colors"
          />
        </Link>
      </div>
    );
  }

  const infoItems = [
    { label: 'ID', value: categoria.id },
    { 
      label: 'Rubro Padre', 
      value: categoria.rubroPadre ? 
             `${categoria.rubroPadre.denominacion} (ID: ${categoria.rubroPadre.id})` : 
             'No posee',
      icon: faSitemap
    },
    { label: 'Fecha de Alta', value: categoria.createdAt ? new Date(categoria.createdAt).toLocaleDateString('es-ES', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }) : 'N/A' },
    { label: 'Fecha de Modificación', value: categoria.updatedAt ? new Date(categoria.updatedAt).toLocaleDateString('es-ES', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }) : 'N/A' },
    { label: 'Estado', value: categoria.deletedAt ? 'Eliminado' : 'Activo',
      className: categoria.deletedAt ? 'text-accent-magenta' : 'text-green-400'
    }
  ];

  return (
    <div className="p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-md mx-auto">
        <ABMFormHeader
          title={categoria.denominacion || 'Detalle de Rubro'}
          backPath={'/employee/ABM/RubroArticulos'}
          icon={faTags}
          onSave={() => {}}
          hideRight
        />

        <div className="bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {infoItems.map(item => (
              <div key={item.label} className="rounded-lg border border-border-dark-subtle bg-dark-primary p-4">
                <p className="text-xs font-medium text-text-dark-secondary uppercase tracking-wider flex items-center mb-1">
                  {item.icon && <FontAwesomeIcon icon={item.icon} className="mr-2 text-accent-cyan/80" />}
                  {item.label}
                </p>
                <p className={`text-lg font-medium text-text-dark-primary ${item.className || ''}`}>{String(item.value)}</p>
              </div>
            ))}
          </div>

          {categoria.subRubros && categoria.subRubros.length > 0 && (
            <div className="pt-2">
              <h2 className="text-xl font-display font-semibold text-text-dark-primary mb-4 flex items-center">
                <FontAwesomeIcon icon={faSitemap} className="mr-3 text-accent-magenta transform rotate-90" />
                Sub-Rubros CyberChic
              </h2>
              <ul className="space-y-2 pl-0">
                {categoria.subRubros.map(subrubro => (
                  <li key={subrubro.id} className="flex items-center p-2.5 bg-dark-primary rounded-md border border-border-dark-subtle hover:shadow-md transition-shadow">
                    <FontAwesomeIcon icon={faTag} className="mr-3 text-accent-cyan/70" />
                    <span className="text-text-dark-primary">{subrubro.denominacion} (ID: {subrubro.id})</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
