import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import { useAuth0 } from '@auth0/auth0-react';
import { useSucursal } from '../../../context/SucursalProvider';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { InsumoDto } from '../../../Interfaces/ABM/Insumo';
import { insumoService } from '../../../API/Services/InsumoService';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faBoxOpen, faExclamationTriangle } from '@fortawesome/free-solid-svg-icons';

export const IngredientesDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { getAccessTokenSilently } = useAuth0();
  const { sucursalActiva } = useSucursal();
  const [insumo, setInsumo] = useState<InsumoDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const getRegisterData = async () => {
      if (!id) {
        setError('ID de insumo no proporcionado.');
        setIsLoading(false);
        return;
      }

      if (!sucursalActiva) {
        setError('Debe seleccionar una sucursal para ver los detalles del insumo.');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        const token = await getAccessTokenSilently();
        const data = await insumoService.getInsumoById(id, token);
        setInsumo(data);
      } catch (err) {
        const axiosErr = err as AxiosError;
        const errorMessage = axiosErr.response?.status === 404 
          ? 'Insumo no encontrado.' 
          : `Error al cargar el insumo: ${axiosErr.message}`;
        setError(errorMessage);
        notify(errorMessage, 'error');
        setInsumo(null);
      } finally {
        setIsLoading(false);
      }
    };

    getRegisterData();
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[calc(100vh-200px)] bg-dark-primary">
        <MoonLoader size={60} color="#00E0FF" />
        <p className="mt-4 text-text-dark-primary text-lg">Cargando detalles del insumo...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[calc(100vh-200px)] bg-dark-primary p-8 text-center">
        <FontAwesomeIcon icon={faExclamationTriangle} className="text-6xl text-accent-red mb-6" />
        <h2 className="text-2xl font-display text-text-dark-primary mb-3">Error</h2>
        <p className="text-text-dark-secondary mb-6">{error}</p>
        <Link to={`/employee/ABM/Ingredientes`}>
          <Button 
            content={<span><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver a Insumos</span>} 
            type="button" 
            className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg shadow-md transition-colors"
          />
        </Link>
      </div>
    );
  }
  
  if (!insumo) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[calc(100vh-200px)] bg-dark-primary p-8 text-center">
        <FontAwesomeIcon icon={faBoxOpen} className="text-6xl text-accent-magenta mb-6" />
        <h2 className="text-2xl font-display text-text-dark-primary mb-3">Insumo no Disponible</h2>
        <p className="text-text-dark-secondary mb-6">Los detalles para el insumo solicitado no están disponibles.</p>
        <Link to={`/employee/ABM/Ingredientes`}>
          <Button 
            content={<span><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver a Insumos</span>} 
            type="button" 
            className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg shadow-md transition-colors"
          />
        </Link>
      </div>
    );
  }
  
  const precioCompraNum = typeof insumo.precioCompra === 'string' 
                          ? parseFloat(insumo.precioCompra) 
                          : insumo.precioCompra;

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-3xl mx-auto bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
        <div className="flex flex-col sm:flex-row items-start justify-between mb-6 pb-6 border-b border-border-dark-subtle">
          <div>
            <h3 className="text-sm font-semibold tracking-wider text-accent-cyan uppercase mb-1">Detalle de Insumo</h3>
            <h1 className="text-3xl lg:text-4xl font-display font-bold text-text-dark-primary">
              {insumo.denominacion}
            </h1>
          </div>
          <Link to={`/employee/ABM/Ingredientes`} className="mt-4 sm:mt-0">
            <Button 
              content={<span><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver</span>} 
              type="button" 
              className="bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
            />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          <div className="md:col-span-2">
            {insumo.urlImagen && (
              <img
                src={insumo.urlImagen.toString()}
                alt={insumo.denominacion?.toString()}
                className="w-full max-h-[400px] object-contain rounded-lg border border-border-dark-subtle bg-dark-primary p-2 mb-6"
                onError={(e) => (e.currentTarget.src = '/placeholder-image.svg')}
              />
            )}
          </div>

          {[ 
            { label: 'ID', value: insumo.id },
            { label: 'Precio de Compra', value: typeof precioCompraNum === 'number' && !isNaN(precioCompraNum) ? `$${precioCompraNum.toFixed(2)}` : 'N/A' },
            { label: 'Stock Actual', value: `${insumo.stockActual ?? 'N/A'} ${insumo.unidadMedida?.abreviatura || ''}`,
              className: typeof insumo.stockActual === 'number' && typeof insumo.stockMinimo === 'number' && insumo.stockActual <= insumo.stockMinimo ? 'text-accent-magenta font-bold' : ''
            },
            { label: 'Stock Mínimo', value: `${insumo.stockMinimo ?? 'N/A'} ${insumo.unidadMedida?.abreviatura || ''}` },
            { label: 'Stock Máximo', value: `${insumo.stockMaximo ?? 'N/A'} ${insumo.unidadMedida?.abreviatura || ''}` },
            { label: 'Para Elaborar', value: insumo.esParaElaborar ? 'Sí' : 'No' },
            { label: 'Unidad de Medida', value: insumo.unidadMedida?.denominacion || 'N/A' },
            { label: 'Categoría (Rubro)', value: insumo.rubroArticulo?.denominacion || 'N/A' },
            { label: 'Fecha de Alta', value: insumo.createdAt ? new Date(insumo.createdAt).toLocaleDateString('es-ES', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            }) : 'N/A' },
            { label: 'Última Modificación', value: insumo.updatedAt ? new Date(insumo.updatedAt).toLocaleDateString('es-ES', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            }) : 'N/A' },
            { label: 'Fecha de Baja', value: insumo.deletedAt ? new Date(insumo.deletedAt).toLocaleDateString('es-ES', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            }) : 'Activo',
              className: insumo.deletedAt ? 'text-accent-magenta' : 'text-green-400'
            }
          ].map(item => (
            <div key={item.label} className="py-3 border-b border-border-dark-subtle">
              <p className="text-xs font-medium text-text-dark-secondary uppercase tracking-wider">{item.label}</p>
              <p className={`text-lg text-text-dark-primary ${item.className || ''}`}>{String(item.value)}</p>
            </div>
          ))}
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
