import { useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { updateStock } from '../../API/Requests/IngredienteRequests/IngredienteRequests';
import { Button } from '../../components/Botones/Button';
import { useAuth0 } from '@auth0/auth0-react';
import { AxiosError } from 'axios';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../Utils/NavigationUtils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBoxesStacked, faSpinner } from '@fortawesome/free-solid-svg-icons';

export const AgregarStockView = () => {
  const { id } = useParams<{ id: string }>();
  const [precio, setPrecio] = useState<number | string>(''); // Permitir string para input vacío inicial
  const [cantidad, setCantidad] = useState<number | string>(''); // Permitir string para input vacío inicial
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { getAccessTokenSilently } = useAuth0();
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    const numPrecio = parseFloat(String(precio));
    const numCantidad = parseInt(String(cantidad), 10);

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
      const token = await getAccessTokenSilently({
        authorizationParams: {
          // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
        },
        timeoutInSeconds: 10, // Agregar timeout
      });
      await updateStock(Number(id), numCantidad, numPrecio, token);
      notify('Stock actualizado correctamente.', 'success');
      setTimeout(() => {
        navigate('/employee/ABM/Ingredientes');
      }, DELAYED_REDIRECT_COMMON_TIME);
    } catch (error: any) { // Tipar el error
      if (error.message === 'Timeout') {
        notify('La solicitud de autenticación tardó demasiado. Inténtalo de nuevo.', 'error');
      } else {
        notify('Error al obtener el token de autenticación.', 'error');
      }
      console.error('Error en getAccessTokenSilently:', error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="bg-dark-primary py-12 min-h-screen flex items-center justify-center px-4">
      <div className="bg-dark-surface rounded-xl shadow-card-dark p-8 w-full max-w-lg">
        <div className="text-center mb-8">
          <FontAwesomeIcon icon={faBoxesStacked} className="text-accent-cyan text-5xl mb-4" />
          <h2 className="text-3xl font-display text-text-dark-primary">
            Actualizar Stock de Ingrediente
          </h2>
          <p className="text-text-dark-secondary mt-1">Ajusta el precio de compra y la cantidad del stock actual.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="precio" className="block text-sm font-semibold text-text-dark-secondary mb-1.5">
              Nuevo Precio de Compra (opcional)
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
            />
             <p className="text-xs text-text-dark-tertiary mt-1">Si no se especifica, el precio de compra no se modificará.</p>
          </div>
          
          <div>
            <label htmlFor="cantidad" className="block text-sm font-semibold text-text-dark-secondary mb-1.5">
              Cantidad a Agregar/Quitar <span className="text-accent-magenta">*</span>
            </label>
            <input
              type="number"
              name="cantidad"
              id="cantidad"
              className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
              placeholder="Ej: 10 (positivo para agregar, negativo para quitar)"
              required
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
            />
            <p className="text-xs text-text-dark-tertiary mt-1">Ingresa un número positivo para sumar stock, o negativo para restar.</p>
          </div>

          <div className="pt-4">
            <Button 
              type="submit" 
              content={isSubmitting ? <><FontAwesomeIcon icon={faSpinner} className="animate-spin mr-2" /> Procesando...</> : "Actualizar Stock"} 
              className="w-full bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out disabled:opacity-70"
              disabled={isSubmitting}
            />
          </div>
        </form>
      </div>
      <ToastAlert />
    </div>
  );
};
