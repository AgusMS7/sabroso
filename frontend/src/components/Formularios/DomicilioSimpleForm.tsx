import { useState, FormEvent } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMapMarkerAlt, faInfoCircle, faSpinner } from '@fortawesome/free-solid-svg-icons';
import { Domicilio } from '../../Interfaces/ClientSide/Domicilio';
import { base_domicilio } from '../../Interfaces/ABM/InterfaceDelivery';
import { handleChange, handleCheckboxChange } from '../../Utils/FormUtils';
import { notify } from '../Toast/ToastAlert';
import { useAuth0 } from '@auth0/auth0-react';
import axios, { AxiosError } from 'axios';
import { backend_url } from '../../Utils/ConstUtils';
import { Button } from '../Botones/Button';

interface DomicilioSimpleFormProps {
  onSuccess?: (domicilio: Domicilio) => void;
  onCancel?: () => void;
  className?: string;
}

export const DomicilioSimpleForm = ({ 
  onSuccess, 
  onCancel,
  className = ''
}: DomicilioSimpleFormProps) => {
  const { user, getAccessTokenSilently } = useAuth0();
  const [domicilio, setDomicilio] = useState<Domicilio>({
    ...base_domicilio,
    auth0Id: user?.sub
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    }
  };
  
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    setError(null);
    
    try {
      if (!domicilio.calle || !domicilio.numero || !domicilio.localidad || !domicilio.codigoPostal) {
        throw new Error('Por favor complete todos los campos obligatorios señalados con *');
      }
      
      let currentAuth0Id = domicilio.auth0Id;
      if (!currentAuth0Id) {
        currentAuth0Id = user?.sub;
      }
      
      if (!currentAuth0Id) {
        throw new Error('No se pudo obtener el ID de usuario. Por favor, inicia sesión nuevamente.');
      }
      
      const accessToken = await getAccessTokenSilently({
        authorizationParams: {
          // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
        },
        timeoutInSeconds: 10, // Agregar timeout
      });
      
      const domicilioDto = {
        calle: domicilio.calle,
        numero: parseInt(String(domicilio.numero), 10),
        localidad: domicilio.localidad,
        codigoPostal: domicilio.codigoPostal,
        esDepartamento: domicilio.esDepartamento || false,
        pisoDpto: domicilio.esDepartamento && domicilio.pisoDpto ? parseInt(String(domicilio.pisoDpto), 10) : null,
        numeroDpto: domicilio.esDepartamento && domicilio.numeroDpto ? parseInt(String(domicilio.numeroDpto), 10) : null,
      };

      if (isNaN(domicilioDto.numero)) {
        throw new Error('El campo Número debe ser un valor numérico.');
      }
      if (domicilio.esDepartamento) {
        if (domicilio.pisoDpto && isNaN(domicilioDto.pisoDpto as any)) {
            throw new Error('El campo Piso (Dpto) debe ser un valor numérico.');
        }
        if (domicilio.numeroDpto && isNaN(domicilioDto.numeroDpto as any)) {
            throw new Error('El campo Número (Dpto) debe ser un valor numérico.');
        }
      }
      
      const response = await axios.post(
        `${backend_url}/domicilios/cliente/auth?auth0Id=${currentAuth0Id}`,
        domicilioDto,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      
      if (!response.data || (response.status !== 200 && response.status !== 201)) {
        throw new Error(response.data?.message || 'Error al guardar el domicilio');
      }
      
      notify('Domicilio guardado correctamente', 'success');
      
      if (onSuccess) {
        onSuccess({
          ...base_domicilio,
          ...response.data,
          id: response.data.id || response.data._id,
          auth0Id: currentAuth0Id
        });
      }
    } catch (error: any) { // Tipar el error
      if (error.message === 'Timeout') {
        notify('La solicitud de autenticación tardó demasiado. Inténtalo de nuevo.', 'error');
      } else {
        notify('Error al obtener el token de autenticación.', 'error');
      }
      console.error('Error en getAccessTokenSilently:', error);
      let errorMessage = 'Error desconocido al procesar la solicitud.';
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<any>;
        if (axiosError.response) {
          console.error('Respuesta del servidor:', axiosError.response.data);
          console.error('Estado:', axiosError.response.status);
          if (axiosError.response.data && axiosError.response.data.message) {
            errorMessage = Array.isArray(axiosError.response.data.message) ? axiosError.response.data.message.join(', ') : axiosError.response.data.message;
          } else if (typeof axiosError.response.data === 'string') {
            errorMessage = axiosError.response.data;
          } else {
            errorMessage = `Error ${axiosError.response.status}`;
          }
        } else if (axiosError.request) {
          errorMessage = 'No se recibió respuesta del servidor. Verifica tu conexión.';
        } else {
          errorMessage = axiosError.message || 'Error al configurar la solicitud.';
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      setError(errorMessage);
      notify(errorMessage, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`bg-dark-surface rounded-xl shadow-card-dark ${className}`}>
      <div className="bg-dark-primary/50 p-5 rounded-t-xl border-b border-border-dark-subtle">
        <h2 className="text-2xl font-display text-accent-cyan flex items-center">
          <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-3 text-xl" /> 
          Agregar Nuevo Domicilio CyberChic
        </h2>
        <p className="text-sm text-text-dark-secondary ml-9">Completa los datos para tu próxima entrega futurista.</p>
      </div>
      
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        {error && (
          <div className="bg-accent-magenta/10 border-l-4 border-accent-magenta p-4 rounded-md">
            <div className="flex items-center">
                <FontAwesomeIcon icon={faInfoCircle} className="text-accent-magenta mr-3" />
                <p className="text-accent-magenta font-medium text-sm">{error}</p>
            </div>
          </div>
        )}
        
        <div>
          <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="calle">
            Calle <span className="text-accent-magenta">*</span>
          </label>
          <input
            type="text"
            id="calle"
            name="calle"
            value={domicilio.calle || ''}
            onChange={(e) => handleChange(e, domicilio, setDomicilio)}
            className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
            required
            placeholder='Ej: Av. del Futuro'
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="numero">
              Número <span className="text-accent-magenta">*</span>
            </label>
            <input
              type="text"
              id="numero"
              name="numero"
              value={domicilio.numero || ''}
              onChange={(e) => handleChange(e, domicilio, setDomicilio)}
              className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
              required
              placeholder='Ej: 1234'
            />
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="codigoPostal">
              Código Postal <span className="text-accent-magenta">*</span>
            </label>
            <input
              type="text"
              id="codigoPostal"
              name="codigoPostal"
              value={domicilio.codigoPostal || ''}
              onChange={(e) => handleChange(e, domicilio, setDomicilio)}
              className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
              required
              placeholder='Ej: C1P4TR0N'
            />
          </div>
        </div>
        
        <div>
          <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="localidad">
            Localidad <span className="text-accent-magenta">*</span>
          </label>
          <input
            type="text"
            id="localidad"
            name="localidad"
            value={domicilio.localidad || ''}
            onChange={(e) => handleChange(e, domicilio, setDomicilio)}
            className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
            required
            placeholder='Ej: Neo-Distrito Capital'
          />
        </div>
        
        <div className="pt-2">
          <div className="flex items-center mb-3">
            <input
              type="checkbox"
              id="esDepartamento"
              name="esDepartamento"
              checked={domicilio.esDepartamento || false}
              onChange={(e) => handleCheckboxChange(e, domicilio, setDomicilio)}
              className="h-4 w-4 rounded border-border-dark-text-input bg-dark-input text-accent-cyan focus:ring-accent-cyan focus:ring-offset-dark-surface transition-colors duration-300"
            />
            <label htmlFor="esDepartamento" className="ml-2 text-sm font-semibold text-text-dark-secondary">
              Es departamento / Unidad funcional
            </label>
          </div>
          
          {domicilio.esDepartamento && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pl-6 border-l-2 border-accent-cyan/30 ml-1 py-4 space-y-0">
              <div>
                <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="pisoDpto">
                  Piso
                </label>
                <input
                  type="text"
                  id="pisoDpto"
                  name="pisoDpto"
                  value={domicilio.pisoDpto || ''}
                  onChange={(e) => handleChange(e, domicilio, setDomicilio)}
                  className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
                  placeholder='Ej: 42'
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="numeroDpto">
                  Número Depto / Unidad
                </label>
                <input
                  type="text"
                  id="numeroDpto"
                  name="numeroDpto"
                  value={domicilio.numeroDpto || ''}
                  onChange={(e) => handleChange(e, domicilio, setDomicilio)}
                  className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
                  placeholder='Ej: C-8'
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row justify-end gap-4 pt-6 border-t border-border-dark-subtle">
          {onCancel && (
            <Button
              type="button"
              callback={handleCancel}
              content="Cancelar"
              className="bg-dark-primary hover:bg-dark-primary/70 text-text-dark-secondary font-medium py-2.5 px-6 rounded-lg transition-colors w-full sm:w-auto order-2 sm:order-1"
              disabled={isSubmitting}
            />
          )}
          <Button
            type="submit"
            content={isSubmitting ? <><FontAwesomeIcon icon={faSpinner} className="animate-spin mr-2" /> Procesando...</> : "Guardar Domicilio"}
            className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2.5 px-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out w-full sm:w-auto order-1 sm:order-2"
            disabled={isSubmitting}
          />
        </div>
      </form>
    </div>
  );
};
