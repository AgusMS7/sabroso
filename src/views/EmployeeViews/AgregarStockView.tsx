import { useNavigate, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { Button } from '../../components/Botones/Button';
import { AxiosError } from 'axios';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../Utils/NavigationUtils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBoxesStacked, faSpinner, faArrowLeft, faShoppingCart, faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import CargaStockService, { CreateCargaStockDto } from '../../API/Requests/IngredienteRequests/CargaStockService';
import { IngredienteService } from '../../API/Services/IngredienteService';
import { MoonLoader } from 'react-spinners';

interface IngredienteInfo {
  id: string;
  denominacion: string;
  stockActual: number;
  stockMinimo: number;
  precioCompra: number;
  unidadMedida?: {
    denominacion: string;
    abreviatura: string;
  };
}

export const AgregarStockView = () => {
  const { id } = useParams<{ id: string }>();
  const [precio, setPrecio] = useState<number | string>('');
  const [cantidad, setCantidad] = useState<number | string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [ingrediente, setIngrediente] = useState<IngredienteInfo | null>(null);
  const navigate = useNavigate();

  const ingredienteService = IngredienteService.getInstance();

  useEffect(() => {
    const cargarIngrediente = async () => {
      if (!id) {
        notify('ID de ingrediente no válido', 'error');
        navigate('/employee/ABM/Ingredientes');
        return;
      }

      try {
        setIsLoading(true);
        const ingredienteData = await ingredienteService.getIngredienteById(id);
        setIngrediente({
          id: ingredienteData.id,
          denominacion: ingredienteData.denominacion,
          stockActual: Number(ingredienteData.stockActual),
          stockMinimo: Number(ingredienteData.stockMinimo),
          precioCompra: Number(ingredienteData.precioCompra),
          unidadMedida: ingredienteData.unidadMedida
        });
        // Pre-llenar el precio con el precio actual del ingrediente
        setPrecio(Number(ingredienteData.precioCompra));
      } catch (error) {
        console.error('Error al cargar ingrediente:', error);
        notify('Error al cargar la información del ingrediente', 'error');
        navigate('/employee/ABM/Ingredientes');
      } finally {
        setIsLoading(false);
      }
    };

    cargarIngrediente();
  }, [id, navigate, ingredienteService]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    const numPrecio = parseFloat(String(precio));
    const numCantidad = parseFloat(String(cantidad));

    if (isNaN(numPrecio) || numPrecio < 0) {
      notify('Por favor, ingrese un precio válido (mayor o igual a 0).', 'error');
      return;
    }
    if (isNaN(numCantidad) || numCantidad <= 0) {
      notify('Por favor, ingrese una cantidad válida (mayor a 0).', 'error');
      return;
    }
    if (!id) {
      notify('No se pudo obtener el ID del ingrediente.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const cargaStockData: CreateCargaStockDto = {
        cantidad: numCantidad,
        precioCompraMomento: numPrecio
      };

      await CargaStockService.cargarStock(id, cargaStockData);
      notify('Compra registrada y stock actualizado correctamente.', 'success');
      setTimeout(() => {
        navigate('/employee/ABM/Ingredientes');
      }, DELAYED_REDIRECT_COMMON_TIME);
    } catch (error) {
      const axiosError = error as AxiosError;
      const errorMsg = (axiosError.response?.data as { message?: string })?.message || axiosError.message || 'Error al registrar la compra';
      notify(errorMsg, 'error');
      console.error('Error al registrar compra:', error);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="bg-dark-primary py-12 min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <MoonLoader size={60} color="#00E0FF" />
          <p className="text-text-dark-primary text-lg mt-4">Cargando información del ingrediente...</p>
        </div>
      </div>
    );
  }

  if (!ingrediente) {
    return (
      <div className="bg-dark-primary py-12 min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <FontAwesomeIcon icon={faInfoCircle} className="text-accent-red text-5xl mb-4" />
          <h2 className="text-2xl font-display text-text-dark-primary mb-2">Ingrediente no encontrado</h2>
          <p className="text-text-dark-secondary mb-6">No se pudo cargar la información del ingrediente</p>
          <Button
            type="button"
            content="Volver a Ingredientes"
            callback={() => navigate('/employee/ABM/Ingredientes')}
            className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary py-8 min-h-screen px-4">
      <div className="max-w-2xl mx-auto">
        {/* Botón de volver */}
        <div className="mb-6">
          <Button
            type="button"
            content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver a Ingredientes</>}
            callback={() => navigate('/employee/ABM/Ingredientes')}
            className="bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
          />
        </div>

        {/* Información del ingrediente */}
        <div className="bg-dark-surface rounded-xl shadow-card-dark p-6 mb-6">
          <h3 className="text-lg font-semibold text-text-dark-primary mb-4 flex items-center">
            <FontAwesomeIcon icon={faInfoCircle} className="mr-2 text-accent-cyan" />
            Información del Ingrediente
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-text-dark-secondary">Nombre:</span>
              <span className="text-text-dark-primary font-medium ml-2">{ingrediente.denominacion}</span>
            </div>
            <div>
              <span className="text-text-dark-secondary">Stock Actual:</span>
              <span className={`ml-2 font-medium ${ingrediente.stockActual <= ingrediente.stockMinimo ? 'text-accent-red' : 'text-accent-green'}`}>
                {Number(ingrediente.stockActual).toFixed(2)} {ingrediente.unidadMedida?.abreviatura || ''}
              </span>
            </div>
            <div>
              <span className="text-text-dark-secondary">Stock Mínimo:</span>
              <span className="text-text-dark-primary font-medium ml-2">{Number(ingrediente.stockMinimo).toFixed(2)} {ingrediente.unidadMedida?.abreviatura || ''}</span>
            </div>
            <div>
              <span className="text-text-dark-secondary">Precio Actual:</span>
              <span className="text-accent-cyan font-medium ml-2">${Number(ingrediente.precioCompra).toFixed(2)}</span>
            </div>
          </div>
          {ingrediente.stockActual <= ingrediente.stockMinimo && (
            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
              <p className="text-red-300 text-sm flex items-center">
                <FontAwesomeIcon icon={faInfoCircle} className="mr-2" />
                ¡Atención! El stock está por debajo del mínimo requerido
              </p>
            </div>
          )}
        </div>

        {/* Formulario de carga de stock */}
        <div className="bg-dark-surface rounded-xl shadow-card-dark p-8">
          <div className="text-center mb-8">
            <FontAwesomeIcon icon={faShoppingCart} className="text-accent-green text-5xl mb-4" />
            <h2 className="text-3xl font-display text-text-dark-primary">
              Registrar Compra de Stock
            </h2>
            <p className="text-text-dark-secondary mt-2">
              Registra una nueva compra para aumentar el stock del ingrediente
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="precio" className="block text-sm font-semibold text-text-dark-secondary mb-1.5">
                Precio de Compra <span className="text-accent-magenta">*</span>
              </label>
              <input
                type="number"
                name="precio"
                id="precio"
                className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
                placeholder="Ej: 150.75"
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
                step="0.01"
                min="0"
                required
              />
              <p className="text-xs text-text-dark-tertiary mt-1">
                Precio por unidad al momento de la compra
              </p>
            </div>
            
            <div>
              <label htmlFor="cantidad" className="block text-sm font-semibold text-text-dark-secondary mb-1.5">
                Cantidad Comprada <span className="text-accent-magenta">*</span>
              </label>
              <input
                type="number"
                name="cantidad"
                id="cantidad"
                className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
                placeholder={`Ej: 10 ${ingrediente.unidadMedida?.abreviatura || 'unidades'}`}
                required
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                step="0.01"
                min="0.01"
              />
              <p className="text-xs text-text-dark-tertiary mt-1">
                Solo se pueden registrar compras (cantidad positiva)
              </p>
            </div>

            {/* Resumen de la operación */}
            {precio && cantidad && !isNaN(parseFloat(String(precio))) && !isNaN(parseFloat(String(cantidad))) && (
              <div className="bg-accent-cyan/10 border border-accent-cyan/30 rounded-lg p-4">
                <h4 className="text-accent-cyan font-semibold mb-2">Resumen de la Compra</h4>
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-text-dark-secondary">Cantidad:</span>
                    <span className="text-text-dark-primary">{cantidad} {ingrediente.unidadMedida?.abreviatura || 'unidades'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-dark-secondary">Precio unitario:</span>
                    <span className="text-text-dark-primary">${parseFloat(String(precio)).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span className="text-text-dark-secondary">Total:</span>
                    <span className="text-accent-cyan">${(parseFloat(String(precio)) * parseFloat(String(cantidad))).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between mt-2 pt-2 border-t border-accent-cyan/20">
                    <span className="text-text-dark-secondary">Nuevo stock:</span>
                    <span className="text-accent-green font-semibold">
                      {(ingrediente.stockActual + parseFloat(String(cantidad))).toFixed(2)} {ingrediente.unidadMedida?.abreviatura || 'unidades'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-4">
              <Button 
                type="submit" 
                content={
                  isSubmitting ? (
                    <><FontAwesomeIcon icon={faSpinner} className="animate-spin mr-2" /> Registrando Compra...</>
                  ) : (
                    <><FontAwesomeIcon icon={faShoppingCart} className="mr-2" /> Registrar Compra</>
                  )
                } 
                className="w-full bg-accent-green hover:bg-accent-green-hover text-dark-primary font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out disabled:opacity-70"
                disabled={isSubmitting}
              />
            </div>
          </form>
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
