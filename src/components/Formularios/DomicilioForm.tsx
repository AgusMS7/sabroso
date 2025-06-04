import { useState, FormEvent, useEffect } from 'react';
import { throttle } from 'lodash';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHome, faInfoCircle, faUser, faSpinner, faExclamationTriangle } from '@fortawesome/free-solid-svg-icons';
import { Domicilio } from '../../Interfaces/ClientSide/Domicilio';
import { base_domicilio } from '../../Interfaces/ABM/InterfaceDelivery';
import { handleChange, handleCheckboxChange } from '../../Utils/FormUtils';
import { Button } from '../Botones/Button';
import { notify } from '../../components/Toast/ToastAlert';
import { 
  extractErrorMessage,
} from '../../API/Requests/DomicilioRequests/DomicilioRequests';
import { THROTTLE_DELAY_SAVE_UPDATE, throttleConfig } from '../../API/Requests/BaseRequests';
import { useAuth0 } from '@auth0/auth0-react';
import axios from 'axios';
import { backend_url } from '../../Utils/ConstUtils';

interface DomicilioFormProps {
  onSuccess?: (domicilioId?: number, clienteId?: string) => void;
  onError?: (error: Error) => void;
  className?: string;
  clienteId?: string;
  usarFlujoCompleto?: boolean;
  onCancel?: () => void;
}

export const DomicilioForm = ({ 
  onSuccess, 
  onError, 
  className = '', 
  clienteId: propClienteId,
  usarFlujoCompleto = true,
  onCancel
}: DomicilioFormProps) => {
  const { user, getAccessTokenSilently } = useAuth0();
  const [domicilio, setDomicilio] = useState<Domicilio>(base_domicilio);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clienteIdState, setClienteIdState] = useState<string | undefined>(propClienteId);
  const [isLoadingClienteId, setIsLoadingClienteId] = useState(!propClienteId && !usarFlujoCompleto);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  
  const [datosCliente, setDatosCliente] = useState({
    nombre: '',
    apellido: '',
    telefono: '',
    email: '',
    fechaNacimiento: ''
  });

  useEffect(() => {
    if (propClienteId || usarFlujoCompleto) {
      setClienteIdState(propClienteId || undefined);
      setIsLoadingClienteId(false);
      return;
    }

    const obtenerClienteAuto = async () => {
      if (!user?.sub) {
        setErrorDetail('Usuario no autenticado. No se puede obtener el cliente.');
        setIsLoadingClienteId(false);
        return;
      }
      try {
        setIsLoadingClienteId(true);
        setErrorDetail(null);
        const accessToken = await getAccessTokenSilently({
          authorizationParams: {
            // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
          },
          timeoutInSeconds: 10, // Agregar timeout
        });
        const response = await axios.get(`${backend_url}/clientes/auth/${user.sub}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (response.data && response.data.id) {
          console.log('Se obtuvo clienteId automáticamente:', response.data.id);
          setClienteIdState(response.data.id);
        } else {
          console.warn('No se encontró un cliente existente para este usuario. Se procederá a crear uno si es necesario.');
        }
      } catch (error: any) { // Tipar el error
        if (error.message === 'Timeout') {
          notify('La solicitud de autenticación tardó demasiado. Inténtalo de nuevo.', 'error');
        } else {
          notify('Error al obtener el token de autenticación.', 'error');
        }
        console.error('Error en getAccessTokenSilently:', error);
        const errorMsg = extractErrorMessage(error);
        setErrorDetail(`Error obteniendo cliente: ${errorMsg}`);
        if (onError && error instanceof Error) onError(error);
      } finally {
        setIsLoadingClienteId(false);
      }
    };

    obtenerClienteAuto();
  }, [propClienteId, usarFlujoCompleto, user?.sub, getAccessTokenSilently, onError]);

  const handleClienteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setDatosCliente(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmitFlujoCompleto = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    setErrorDetail(null);
    
    try {
      if (!datosCliente.nombre || !datosCliente.apellido || !datosCliente.telefono || !datosCliente.email) {
        throw new Error('Por favor complete Nombre, Apellido, Teléfono y Email del cliente.');
      }
      if (!domicilio.calle || !domicilio.numero || !domicilio.localidad || !domicilio.codigoPostal) {
        throw new Error('Por favor complete Calle, Número, Localidad y Código Postal del domicilio.');
      }

      const accessToken = await getAccessTokenSilently({
        authorizationParams: {
          // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
        },
        timeoutInSeconds: 10, // Agregar timeout
      });
      const payload = {
        cliente: {
            nombre: datosCliente.nombre,
            apellido: datosCliente.apellido,
            telefono: datosCliente.telefono,
            email: datosCliente.email,
            fechaNacimiento: datosCliente.fechaNacimiento || undefined,
            auth0Id: user?.sub
        },
        domicilio: {
            calle: domicilio.calle || '',
            numero: parseInt(String(domicilio.numero), 10),
            codigoPostal: domicilio.codigoPostal || '',
            localidad: domicilio.localidad || '',
            numeroDpto: domicilio.esDepartamento && domicilio.numeroDpto ? parseInt(String(domicilio.numeroDpto), 10) : undefined,
            pisoDpto: domicilio.esDepartamento && domicilio.pisoDpto ? parseInt(String(domicilio.pisoDpto), 10) : undefined,
            esDepartamento: domicilio.esDepartamento || false,
        }
      };

      if (isNaN(payload.domicilio.numero)) throw new Error('El Número del domicilio debe ser un valor numérico.');
      if (payload.domicilio.esDepartamento) {
        if (payload.domicilio.pisoDpto && isNaN(payload.domicilio.pisoDpto)) throw new Error('El Piso (Dpto) debe ser un valor numérico.');
        if (payload.domicilio.numeroDpto && isNaN(payload.domicilio.numeroDpto)) throw new Error('El Número (Dpto) debe ser un valor numérico.');
      }
      
      const response = await axios.post(`${backend_url}/clientes/domicilio-completo`, payload, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      
      console.log('Flujo completo ejecutado con éxito:', response.data);
      notify('Cliente y domicilio registrados correctamente', 'success');
      
      setDomicilio(base_domicilio);
      setDatosCliente({ nombre: '', apellido: '', telefono: '', email: '', fechaNacimiento: '' });
      
      if (onSuccess) {
        const newClienteId = response.data?.cliente?.id || response.data?.clienteId;
        const newDomicilioId = response.data?.domicilio?.id || response.data?.domicilioId;
        onSuccess(newDomicilioId ? Number(newDomicilioId) : undefined, newClienteId);
      }
    } catch (error) {
      console.error('Error en el flujo completo de registro:', error);
      const errorMsg = extractErrorMessage(error);
      setErrorDetail(errorMsg);
      notify('Error al registrar: ' + errorMsg, 'error');
      if (onError && error instanceof Error) onError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitDomicilio = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting || !clienteIdState) {
      if(!clienteIdState) setErrorDetail("No se pudo determinar el ID del cliente para asociar el domicilio.");
      return;
    }
    
    setIsSubmitting(true);
    setErrorDetail(null);
    
    try {
      if (!domicilio.calle || !domicilio.numero || !domicilio.localidad || !domicilio.codigoPostal) {
        throw new Error('Por favor complete Calle, Número, Localidad y Código Postal del domicilio.');
      }
      const accessToken = await getAccessTokenSilently({
        authorizationParams: {
          // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
        },
        timeoutInSeconds: 10, // Agregar timeout
      });
      const payload = {
        calle: domicilio.calle || '',
        numero: parseInt(String(domicilio.numero), 10),
        codigoPostal: domicilio.codigoPostal || '',
        localidad: domicilio.localidad || '',
        numeroDpto: domicilio.esDepartamento && domicilio.numeroDpto ? parseInt(String(domicilio.numeroDpto), 10) : undefined,
        pisoDpto: domicilio.esDepartamento && domicilio.pisoDpto ? parseInt(String(domicilio.pisoDpto), 10) : undefined,
        esDepartamento: domicilio.esDepartamento || false,
        clienteId: clienteIdState
      };

      if (isNaN(payload.numero)) throw new Error('El Número del domicilio debe ser un valor numérico.');
      if (payload.esDepartamento) {
        if (payload.pisoDpto && isNaN(payload.pisoDpto)) throw new Error('El Piso (Dpto) debe ser un valor numérico.');
        if (payload.numeroDpto && isNaN(payload.numeroDpto)) throw new Error('El Número (Dpto) debe ser un valor numérico.');
      }

      const response = await axios.post(`${backend_url}/domicilios`, payload, { 
          headers: { Authorization: `Bearer ${accessToken}` }
      });
      
      notify('Domicilio registrado correctamente', 'success');
      setDomicilio(base_domicilio);
      
      if (onSuccess) {
        const domicilioId = response.data?.id ? Number(response.data.id) : undefined;
        onSuccess(domicilioId, clienteIdState);
      }
    } catch (error) {
      console.error('Error al registrar domicilio:', error);
      const errorMsg = extractErrorMessage(error);
      setErrorDetail(errorMsg);
      notify('Error al registrar domicilio: ' + errorMsg, 'error');
      if (onError && error instanceof Error) onError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = usarFlujoCompleto ? handleSubmitFlujoCompleto : handleSubmitDomicilio;

  const submitThrottled = throttle(handleSubmit, THROTTLE_DELAY_SAVE_UPDATE, throttleConfig);

  const formTitle = usarFlujoCompleto ? "Registro Completo CyberChic" : "Agregar Nuevo Domicilio";
  const formSubtitle = usarFlujoCompleto 
    ? "Ingresa tus datos y el domicilio para una experiencia futurista."
    : "Completa los datos de tu nuevo punto de entrega.";

  if (isLoadingClienteId && !usarFlujoCompleto) {
    return (
      <div className={`bg-dark-surface rounded-xl shadow-card-dark p-8 ${className} flex flex-col items-center justify-center min-h-[300px]`}>
        <FontAwesomeIcon icon={faSpinner} className="animate-spin text-accent-cyan text-4xl mb-4" />
        <p className="text-text-dark-secondary">Verificando información del cliente...</p>
      </div>
    );
  }

  return (
    <div className={`bg-dark-surface rounded-xl shadow-card-dark ${className}`}>
      <div className="bg-dark-primary/50 p-6 rounded-t-xl border-b border-border-dark-subtle">
        <h2 className="text-2xl font-display text-accent-cyan flex items-center">
          <FontAwesomeIcon icon={usarFlujoCompleto ? faUser : faHome} className="mr-3 text-xl" /> 
          {formTitle}
        </h2>
        <p className="text-sm text-text-dark-secondary ml-9">{formSubtitle}</p>
      </div>
      
      <form onSubmit={submitThrottled} className="p-6 space-y-6">
        {errorDetail && (
          <div className="bg-accent-magenta/10 border-l-4 border-accent-magenta p-4 rounded-md flex items-start">
            <FontAwesomeIcon icon={faExclamationTriangle} className="text-accent-magenta mr-3 mt-1 text-xl" />
            <div>
                <h4 className="font-semibold text-accent-magenta">Error en la Operación</h4>
                <p className="text-accent-magenta/90 text-sm">{errorDetail}</p>
            </div>
          </div>
        )}

        {usarFlujoCompleto && (
          <section className="space-y-6 p-5 rounded-lg border border-border-dark-subtle bg-dark-primary/20">
            <h3 className="text-xl font-display text-accent-magenta flex items-center mb-5">
              <FontAwesomeIcon icon={faUser} className="mr-2" />
              Datos del Cliente
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="nombre">
                  Nombre <span className="text-accent-magenta">*</span>
                </label>
                <input
                  type="text"
                  id="nombre"
                  name="nombre"
                  value={datosCliente.nombre}
                  onChange={handleClienteChange}
                  className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
                  required
                  placeholder='Ej: Alex'
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="apellido">
                  Apellido <span className="text-accent-magenta">*</span>
                </label>
                <input
                  type="text"
                  id="apellido"
                  name="apellido"
                  value={datosCliente.apellido}
                  onChange={handleClienteChange}
                  className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
                  required
                  placeholder='Ej: Ryder'
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="telefono">
                Teléfono <span className="text-accent-magenta">*</span>
              </label>
              <input
                type="tel"
                id="telefono"
                name="telefono"
                value={datosCliente.telefono}
                onChange={handleClienteChange}
                className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
                required
                placeholder='Ej: 261-555-CYBR'
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="email">
                    Email <span className="text-accent-magenta">*</span>
                    </label>
                    <input
                    type="email"
                    id="email"
                    name="email"
                    value={datosCliente.email}
                    onChange={handleClienteChange}
                    className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
                    required
                    placeholder='ej: alex.ryder@mail.com'
                    />
                </div>
                <div>
                    <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="fechaNacimiento">
                    Fecha de Nacimiento
                    </label>
                    <input
                    type="date"
                    id="fechaNacimiento"
                    name="fechaNacimiento"
                    value={datosCliente.fechaNacimiento}
                    onChange={handleClienteChange}
                    className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300 appearance-none"
                    />
                </div>
            </div>
          </section>
        )}

        <section className={`space-y-6 ${usarFlujoCompleto ? 'pt-6 mt-6 border-t border-border-dark-subtle' : ''}`}>
            {usarFlujoCompleto && (
                 <h3 className="text-xl font-display text-accent-cyan flex items-center mb-1">
                    <FontAwesomeIcon icon={faHome} className="mr-2" />
                    Datos del Domicilio
                </h3>
            )}
          <div>
            <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="calle-dom">
              Calle <span className="text-accent-magenta">*</span>
            </label>
            <input
              type="text"
              id="calle-dom"
              name="calle"
              value={domicilio.calle || ''}
              onChange={(e) => handleChange(e, domicilio, setDomicilio)}
              className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
              required
              placeholder='Ej: Av. Cyberpunk'
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="numero-dom">
                Número <span className="text-accent-magenta">*</span>
              </label>
              <input
                type="text" 
                id="numero-dom"
                name="numero"
                value={domicilio.numero || ''}
                onChange={(e) => handleChange(e, domicilio, setDomicilio)}
                className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
                required
                placeholder='Ej: 2077'
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="codigoPostal-dom">
                Código Postal <span className="text-accent-magenta">*</span>
              </label>
              <input
                type="text"
                id="codigoPostal-dom"
                name="codigoPostal"
                value={domicilio.codigoPostal || ''}
                onChange={(e) => handleChange(e, domicilio, setDomicilio)}
                className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
                required
                placeholder='Ej: N1GHT C1TY'
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="localidad-dom">
              Localidad <span className="text-accent-magenta">*</span>
            </label>
            <input
              type="text"
              id="localidad-dom"
              name="localidad"
              value={domicilio.localidad || ''}
              onChange={(e) => handleChange(e, domicilio, setDomicilio)}
              className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
              required
              placeholder='Ej: Distrito Watson'
            />
          </div>
          
          <div className="pt-2">
            <div className="flex items-center mb-3">
              <input
                type="checkbox"
                id="esDepartamento-dom"
                name="esDepartamento"
                checked={domicilio.esDepartamento || false}
                onChange={(e) => handleCheckboxChange(e, domicilio, setDomicilio)}
                className="h-4 w-4 rounded border-border-dark-text-input bg-dark-input text-accent-cyan focus:ring-accent-cyan focus:ring-offset-dark-surface transition-colors duration-300"
              />
              <label htmlFor="esDepartamento-dom" className="ml-2 text-sm font-semibold text-text-dark-secondary">
                Es departamento / Unidad funcional
              </label>
            </div>
            
            {domicilio.esDepartamento && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pl-6 border-l-2 border-accent-cyan/30 ml-1 py-4 space-y-0">
                <div>
                  <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="pisoDpto-dom">
                    Piso
                  </label>
                  <input
                    type="text"
                    id="pisoDpto-dom"
                    name="pisoDpto"
                    value={domicilio.pisoDpto || ''}
                    onChange={(e) => handleChange(e, domicilio, setDomicilio)}
                    className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
                    placeholder='Ej: 77'
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-text-dark-secondary mb-1.5" htmlFor="numeroDpto-dom">
                    Número Depto / Unidad
                  </label>
                  <input
                    type="text"
                    id="numeroDpto-dom"
                    name="numeroDpto"
                    value={domicilio.numeroDpto || ''}
                    onChange={(e) => handleChange(e, domicilio, setDomicilio)}
                    className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300"
                    placeholder='Ej: BLCK-01'
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        <div className="flex flex-col sm:flex-row justify-end gap-4 pt-6 border-t border-border-dark-subtle">
          {onCancel && (
              <Button
                type="button"
                callback={onCancel}
                content="Cancelar"
                className="bg-dark-primary hover:bg-dark-primary/70 text-text-dark-secondary font-medium py-2.5 px-6 rounded-lg transition-colors w-full sm:w-auto order-2 sm:order-1"
                disabled={isSubmitting}
              />
          )}
          <Button
            type="submit"
            content={isSubmitting ? <><FontAwesomeIcon icon={faSpinner} className="animate-spin mr-2" /> Procesando Solicitud...</> : (usarFlujoCompleto ? "Registrar Cliente y Domicilio" : "Guardar Domicilio")}
            className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2.5 px-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out w-full sm:w-auto order-1 sm:order-2"
            disabled={isSubmitting || (isLoadingClienteId && !usarFlujoCompleto)}
          />
        </div>
      </form>
    </div>
  );
}; 