import { useState, FormEvent } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMapMarkerAlt, faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import { Domicilio } from '../../Interfaces/ClientSide/Domicilio';
import { base_domicilio } from '../../Interfaces/ABM/InterfaceDelivery';
import { handleChange, handleCheckboxChange } from '../../Utils/FormUtils';
import { Button } from '../Botones/Button';
import { notify } from '../Toast/ToastAlert';
import { postDomicilio } from '../../API/Requests/DomicilioRequests/DomicilioRequests';
import { useAuth0 } from '@auth0/auth0-react';
import axios, { AxiosError } from 'axios';
import { backend_url } from '../../Utils/ConstUtils';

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
  const { user } = useAuth0();
  const [domicilio, setDomicilio] = useState<Domicilio>({
    ...base_domicilio,
    auth0Id: user?.sub
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
    const { getAccessTokenSilently } = useAuth0();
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
      // Validar campos requeridos
      if (!domicilio.calle || !domicilio.numero || !domicilio.localidad || !domicilio.codigoPostal) {
        throw new Error('Por favor complete todos los campos obligatorios');
      }
      
      // Asegurar que tenemos el ID del usuario
      if (!domicilio.auth0Id) {
        domicilio.auth0Id = user?.sub;
      }
      
      if (!domicilio.auth0Id) {
        throw new Error('No se pudo obtener el ID de usuario. Por favor, inicia sesión nuevamente.');
      }
        // Obtener token de autenticación
      const accessToken = await getAccessTokenSilently();
      
      // Crear un DTO limpio sin el auth0Id en el body (ya que va como parámetro en la URL)
      const domicilioDto = {
        calle: domicilio.calle,
        numero: domicilio.numero,
        localidad: domicilio.localidad,
        codigoPostal: domicilio.codigoPostal,
        esDepartamento: domicilio.esDepartamento || false,
        pisoDpto: domicilio.pisoDpto || null,
        numeroDpto: domicilio.numeroDpto || null
      };
      
      console.log('Enviando domicilio:', domicilioDto);
      console.log('Auth0Id:', domicilio.auth0Id);
      
      // Enviar datos al servidor con el token de autenticación
      const response = await axios.post(
        `${backend_url}/domicilios/cliente/auth?auth0Id=${domicilio.auth0Id}`,
        domicilioDto,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      
      // Verificar la respuesta
      if (!response.data) {
        throw new Error('Error al guardar el domicilio');
      }
      
      notify('Domicilio guardado correctamente', 'success');
      
      // Llamar al callback de éxito si existe
      if (onSuccess) {
        onSuccess({
          ...domicilio,
          id: response.data.id || response.data._id
        });
      }    } catch (err) {
      console.error('Error al guardar domicilio:', err);
      
      if (axios.isAxiosError(err)) {
        const axiosError = err as AxiosError;
        
        if (axiosError.response) {
          console.error('Respuesta del servidor:', axiosError.response.data);
          console.error('Estado:', axiosError.response.status);
          
          // Extraer mensaje de error detallado
          const errorMessage = typeof axiosError.response.data === 'string'
            ? axiosError.response.data
            : axiosError.response.data?.message || 'Error desconocido';
          
          setError(`Error ${axiosError.response.status}: ${errorMessage}`);
          notify(`Error ${axiosError.response.status}: ${errorMessage}`, 'error');
        } else if (axiosError.request) {
          setError('No se recibió respuesta del servidor');
          notify('Error de conexión: No se recibió respuesta del servidor', 'error');
        } else {
          setError(axiosError.message || 'Error al configurar la solicitud');
          notify(`Error: ${axiosError.message}`, 'error');
        }
      } else {
        setError(err instanceof Error ? err.message : 'Error al guardar el domicilio');
        notify('Error: ' + (err instanceof Error ? err.message : 'Error desconocido'), 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`bg-white dark:bg-neutral-800 rounded-lg shadow-lg ${className}`}>
      <div className="bg-amber-500 p-4 text-white rounded-t-lg">
        <h2 className="text-xl font-bold flex items-center">
          <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2" /> 
          Nuevo Domicilio
        </h2>
        <p className="text-sm opacity-90">Agrega un nuevo domicilio de entrega</p>
      </div>
      
      <form onSubmit={handleSubmit} className="p-5">
        {error && (
          <div className="bg-red-50 dark:bg-red-900/30 border-l-4 border-red-500 p-4 mb-4">
            <p className="text-red-700 dark:text-red-400">{error}</p>
          </div>
        )}
        
        <div className="mb-4">
          <label className="block text-gray-700 dark:text-gray-300 font-bold mb-2" htmlFor="calle">
            Calle *
          </label>
          <input
            type="text"
            id="calle"
            name="calle"
            value={domicilio.calle || ''}
            onChange={(e) => handleChange(e, domicilio, setDomicilio)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 dark:bg-neutral-700 dark:text-white"
            required
          />
        </div>
        
        <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-gray-700 dark:text-gray-300 font-bold mb-2" htmlFor="numero">
              Número *
            </label>
            <input
              type="text"
              id="numero"
              name="numero"
              value={domicilio.numero || ''}
              onChange={(e) => handleChange(e, domicilio, setDomicilio)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 dark:bg-neutral-700 dark:text-white"
              required
            />
          </div>
          
          <div>
            <label className="block text-gray-700 dark:text-gray-300 font-bold mb-2" htmlFor="codigoPostal">
              Código Postal *
            </label>
            <input
              type="text"
              id="codigoPostal"
              name="codigoPostal"
              value={domicilio.codigoPostal || ''}
              onChange={(e) => handleChange(e, domicilio, setDomicilio)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 dark:bg-neutral-700 dark:text-white"
              required
            />
          </div>
        </div>
        
        <div className="mb-4">
          <label className="block text-gray-700 dark:text-gray-300 font-bold mb-2" htmlFor="localidad">
            Localidad *
          </label>
          <input
            type="text"
            id="localidad"
            name="localidad"
            value={domicilio.localidad || ''}
            onChange={(e) => handleChange(e, domicilio, setDomicilio)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 dark:bg-neutral-700 dark:text-white"
            required
          />
        </div>
        
        <div className="mb-4">
          <div className="flex items-center mb-2">
            <input
              type="checkbox"
              id="esDepartamento"
              name="esDepartamento"
              checked={domicilio.esDepartamento || false}
              onChange={(e) => handleCheckboxChange(e, domicilio, setDomicilio)}
              className="mr-2 h-4 w-4 text-amber-500"
            />
            <label htmlFor="esDepartamento" className="text-gray-700 dark:text-gray-300 font-bold">
              Es departamento
            </label>
          </div>
          
          {domicilio.esDepartamento && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-6 border-l-2 border-amber-200 dark:border-amber-700">
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-bold mb-2" htmlFor="pisoDpto">
                  Piso
                </label>
                <input
                  type="text"
                  id="pisoDpto"
                  name="pisoDpto"
                  value={domicilio.pisoDpto || ''}
                  onChange={(e) => handleChange(e, domicilio, setDomicilio)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 dark:bg-neutral-700 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-bold mb-2" htmlFor="numeroDpto">
                  Número de Departamento
                </label>
                <input
                  type="text"
                  id="numeroDpto"
                  name="numeroDpto"
                  value={domicilio.numeroDpto || ''}
                  onChange={(e) => handleChange(e, domicilio, setDomicilio)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 dark:bg-neutral-700 dark:text-white"
                />
              </div>
            </div>
          )}
        </div>
        
        <div className="flex justify-between mt-6">          {onCancel && (
            <Button
              color="negro"
              content="Cancelar"
              callback={handleCancel}
              type="button"
            />
          )}
          
          <Button
            color="verde"
            content={isSubmitting ? "Guardando..." : "Guardar Domicilio"}
            type="submit"
            disabled={isSubmitting}
          />
        </div>
      </form>
    </div>
  );
};
