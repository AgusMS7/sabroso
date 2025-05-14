import { useState, FormEvent, useEffect } from 'react';
import { throttle } from 'lodash';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHome, faInfoCircle, faUser } from '@fortawesome/free-solid-svg-icons';
import { Domicilio } from '../../Interfaces/ClientSide/Domicilio';
import { base_domicilio } from '../../Interfaces/ABM/InterfaceDelivery';
import { handleChange, handleCheckboxChange } from '../../Utils/FormUtils';
import { Button } from '../Botones/Button';
import { notify } from '../../components/Toast/ToastAlert';
import { 
  postDomicilioWithClienteId, 
  getClienteId, 
  extractErrorMessage,
  crearUsuarioDomicilioCliente
} from '../../API/Requests/DomicilioRequests/DomicilioRequests';
import { THROTTLE_DELAY_SAVE_UPDATE, throttleConfig } from '../../API/Requests/BaseRequests';

interface DomicilioFormProps {
  onSuccess?: (domicilioId?: number, clienteId?: string) => void;
  onError?: (error: Error) => void;
  className?: string;
  clienteId?: string; // ID de cliente opcional, si no se proporciona se obtendrá automáticamente
  usarFlujoCompleto?: boolean; // Nueva prop para indicar si usar el flujo completo
}

export const DomicilioForm = ({ 
  onSuccess, 
  onError, 
  className = '', 
  clienteId: propClienteId,
  usarFlujoCompleto = true // Por defecto usar el flujo completo
}: DomicilioFormProps) => {
  const [domicilio, setDomicilio] = useState<Domicilio>(base_domicilio);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clienteIdState, setClienteIdState] = useState<string | null>(propClienteId || null);
  const [isLoadingClienteId, setIsLoadingClienteId] = useState(!propClienteId && !usarFlujoCompleto);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  
  // Datos de cliente para el flujo completo
  const [datosCliente, setDatosCliente] = useState({
    nombre: '',
    apellido: '',
    telefono: '',
    email: '',
    fechaNacimiento: ''
  });

  // Si no se proporciona clienteId y no estamos usando el flujo completo, intentamos obtener uno
  useEffect(() => {
    if (propClienteId || usarFlujoCompleto) {
      setClienteIdState(propClienteId || null);
      return;
    }

    const obtenerCliente = async () => {
      try {
        setIsLoadingClienteId(true);
        setErrorDetail(null);
        const id = await getClienteId();
        console.log('Se obtuvo clienteId automáticamente:', id);
        setClienteIdState(id);
      } catch (error) {
        console.error('Error al obtener clienteId automático:', error);
        setErrorDetail(error instanceof Error ? error.message : 'Error desconocido');
        if (onError && error instanceof Error) {
          onError(error);
        }
      } finally {
        setIsLoadingClienteId(false);
      }
    };

    obtenerCliente();
  }, [propClienteId, onError, usarFlujoCompleto]);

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
      // Verificar datos requeridos
      if (!datosCliente.nombre || !datosCliente.apellido || !datosCliente.telefono) {
        throw new Error('Por favor complete todos los campos obligatorios del cliente');
      }
      
      if (!domicilio.calle || !domicilio.numero || !domicilio.localidad || !domicilio.codigoPostal) {
        throw new Error('Por favor complete todos los campos obligatorios del domicilio');
      }
      
      const resultado = await crearUsuarioDomicilioCliente({
        nombre: datosCliente.nombre,
        apellido: datosCliente.apellido,
        telefono: datosCliente.telefono,
        email: datosCliente.email,
        fechaNacimiento: datosCliente.fechaNacimiento,
        calle: domicilio.calle || '',
        numero: parseInt(domicilio.numero || "0", 10),
        codigoPostal: domicilio.codigoPostal || '',
        localidad: domicilio.localidad || '',
        numeroDpto: domicilio.esDepartamento ? parseInt(domicilio.numeroDpto || "0", 10) : undefined,
        pisoDpto: domicilio.esDepartamento ? parseInt(domicilio.pisoDpto || "0", 10) : undefined
      });
      
      console.log('Flujo completo ejecutado con éxito:', resultado);
      notify('Cliente y domicilio registrados correctamente', 'success');
      
      // Resetear formularios
      setDomicilio(base_domicilio);
      setDatosCliente({
        nombre: '',
        apellido: '',
        telefono: '',
        email: '',
        fechaNacimiento: ''
      });
      
      // Llamar callback de éxito si existe
      if (onSuccess) {
        const domicilioId = parseInt(resultado.domicilioId, 10) || undefined;
        onSuccess(domicilioId, resultado.clienteId);
      }
    } catch (error) {
      console.error('Error en el flujo completo de registro:', error);
      
      // Extraer mensaje de error más legible
      const errorMsg = extractErrorMessage(error);
      setErrorDetail(errorMsg);
      
      notify('Error al registrar: ' + errorMsg, 'error');
      if (onError && error instanceof Error) {
        onError(error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitDomicilio = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting || !clienteIdState) return;
    
    setIsSubmitting(true);
    setErrorDetail(null);
    
    try {
      console.log('Usando clienteId:', clienteIdState);
      
      // Enviar petición para crear domicilio con clienteId
      const response = await postDomicilioWithClienteId({
        calle: domicilio.calle,
        numero: parseInt(domicilio.numero || "0", 10),
        codigoPostal: domicilio.codigoPostal,
        localidad: domicilio.localidad,
        numeroDpto: domicilio.esDepartamento ? parseInt(domicilio.numeroDpto || "0", 10) : undefined,
        pisoDpto: domicilio.esDepartamento ? parseInt(domicilio.pisoDpto || "0", 10) : undefined,
        clienteId: clienteIdState
      });
      
      notify('Domicilio registrado correctamente', 'success');
      
      // Resetear formulario
      setDomicilio(base_domicilio);
      
      // Llamar callback de éxito si existe
      if (onSuccess) {
        const domicilioId = response.data?.id || null;
        onSuccess(domicilioId);
      }
    } catch (error) {
      console.error('Error al registrar domicilio:', error);
      
      // Extraer mensaje de error más legible
      const errorMsg = extractErrorMessage(error);
      setErrorDetail(errorMsg);
      
      notify('Error al registrar domicilio: ' + errorMsg, 'error');
      if (onError && error instanceof Error) {
        onError(error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = usarFlujoCompleto ? handleSubmitFlujoCompleto : handleSubmitDomicilio;

  const submitDomicilioThrottled = throttle(
    handleSubmit,
    THROTTLE_DELAY_SAVE_UPDATE,
    throttleConfig
  );

  const handleTestDirectApi = async () => {
    if (!clienteIdState && !usarFlujoCompleto) return;
    
    try {
      setIsSubmitting(true);
      setErrorDetail(null);
      
      if (usarFlujoCompleto) {
        // Probar flujo completo
        const testResult = await crearUsuarioDomicilioCliente({
          nombre: "Usuario Test",
          apellido: "Prueba",
          telefono: "123456789",
          email: `test${Date.now()}@ejemplo.com`,
          calle: "Calle Test",
          numero: 123,
          codigoPostal: "5500",
          localidad: "Test City"
        });
        
        console.log('Respuesta de prueba directa (flujo completo):', testResult);
        notify('Prueba exitosa (flujo completo)', 'success');
      } else {
        // Probar solo la creación de domicilio
        const testData = {
          calle: "Calle Test",
          numero: 123,
          codigoPostal: "5500",
          localidad: "Test City",
          clienteId: clienteIdState!
        };
        
        console.log('Probando API directamente con:', testData);
        const response = await postDomicilioWithClienteId(testData);
        console.log('Respuesta de prueba directa:', response);
        notify('Prueba exitosa', 'success');
      }
    } catch (error) {
      console.error('Error en prueba directa:', error);
      
      // Extraer mensaje de error más legible
      const errorMsg = extractErrorMessage(error);
      setErrorDetail(errorMsg);
      
      notify('Error en prueba directa: ' + errorMsg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingClienteId) {
    return (
      <div className={`bg-neutral-100 p-6 text-center dark:bg-neutral-800 ${className}`}>
        <p className="text-xl">Preparando formulario...</p>
      </div>
    );
  }

  if (!clienteIdState && !usarFlujoCompleto) {
    return (
      <div className={`bg-neutral-100 p-6 text-center dark:bg-neutral-800 ${className}`}>
        <p className="text-red-500">No se pudo obtener un ID de cliente válido.</p>
        {errorDetail && (
          <div className="mt-2 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            <p className="font-bold">Detalle del error:</p>
            <p>{errorDetail}</p>
          </div>
        )}
        <button 
          onClick={() => window.location.reload()} 
          className="mt-4 rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className={`bg-neutral-100 p-6 dark:bg-neutral-800 ${className}`}>
      <div className="mx-auto">
        <div className="flex items-center gap-1 py-3 text-neutral-800 dark:text-zinc-100">
          <FontAwesomeIcon icon={faHome} size="lg" />
          <h2 className="m-0 self-end p-0 text-2xl">Registro {usarFlujoCompleto ? "de cliente y domicilio" : "de domicilio"}</h2>
          
          {/* Botón para probar API directamente */}
          <button
            onClick={handleTestDirectApi}
            className="ml-2 rounded bg-gray-800 px-2 py-1 text-xs text-white hover:bg-gray-700"
            title="Probar API directamente"
            disabled={isSubmitting}
          >
            Test API
          </button>
          
          {/* Mostrar ClienteID actual si no estamos en flujo completo */}
          {!usarFlujoCompleto && clienteIdState && (
            <div className="ml-auto text-xs">
              <span className="text-gray-500">ClienteID:</span>
              <span className="ml-1 font-mono text-gray-700" title={clienteIdState}>
                {clienteIdState ? `${clienteIdState.substring(0, 8)}...` : 'N/A'}
              </span>
            </div>
          )}
        </div>

        {errorDetail && (
          <div className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            <div className="flex items-start">
              <FontAwesomeIcon icon={faInfoCircle} className="mt-1 mr-2" />
              <div>
                <p className="font-bold">Error al procesar la solicitud:</p>
                <p>{errorDetail}</p>
              </div>
            </div>
          </div>
        )}

        <form className="w-full max-w-lg" onSubmit={(e) => submitDomicilioThrottled(e)}>
          {/* Sección de datos del cliente (solo para flujo completo) */}
          {usarFlujoCompleto && (
            <>
              <div className="mb-4 flex items-center">
                <FontAwesomeIcon icon={faUser} className="mr-2" />
                <h3 className="text-xl font-bold">Datos del cliente</h3>
              </div>
              
              <div className="-mx-3 mb-6 flex flex-wrap">
                <div className="mb-6 w-full px-3 md:mb-0 md:w-1/2">
                  <label
                    className="mb-2 block text-lg font-bold uppercase tracking-wide text-neutral-700"
                    htmlFor="nombre"
                  >
                    Nombre *
                  </label>
                  <input
                    className="block w-full appearance-none rounded border border-neutral-200 bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:border-neutral-500 focus:bg-neutral-100 focus:outline-none"
                    type="text"
                    id="nombre"
                    name="nombre"
                    placeholder="Tu nombre..."
                    required
                    value={datosCliente.nombre}
                    onChange={handleClienteChange}
                    disabled={isSubmitting}
                  />
                </div>
                <div className="w-full px-3 md:w-1/2">
                  <label
                    className="mb-2 block text-lg font-bold uppercase tracking-wide text-neutral-700"
                    htmlFor="apellido"
                  >
                    Apellido *
                  </label>
                  <input
                    className="block w-full appearance-none rounded border border-neutral-200 bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:border-neutral-500 focus:bg-neutral-100 focus:outline-none"
                    type="text"
                    id="apellido"
                    name="apellido"
                    placeholder="Tu apellido..."
                    required
                    value={datosCliente.apellido}
                    onChange={handleClienteChange}
                    disabled={isSubmitting}
                  />
                </div>
              </div>
              
              <div className="-mx-3 mb-6 flex flex-wrap">
                <div className="mb-6 w-full px-3 md:mb-0 md:w-1/2">
                  <label
                    className="mb-2 block text-lg font-bold uppercase tracking-wide text-neutral-700"
                    htmlFor="telefono"
                  >
                    Teléfono *
                  </label>
                  <input
                    className="block w-full appearance-none rounded border border-neutral-200 bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:border-neutral-500 focus:bg-neutral-100 focus:outline-none"
                    type="text"
                    id="telefono"
                    name="telefono"
                    placeholder="Tu teléfono..."
                    required
                    value={datosCliente.telefono}
                    onChange={handleClienteChange}
                    disabled={isSubmitting}
                  />
                </div>
                <div className="w-full px-3 md:w-1/2">
                  <label
                    className="mb-2 block text-lg font-bold uppercase tracking-wide text-neutral-700"
                    htmlFor="email"
                  >
                    Email
                  </label>
                  <input
                    className="block w-full appearance-none rounded border border-neutral-200 bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:border-neutral-500 focus:bg-neutral-100 focus:outline-none"
                    type="email"
                    id="email"
                    name="email"
                    placeholder="tu@email.com"
                    value={datosCliente.email}
                    onChange={handleClienteChange}
                    disabled={isSubmitting}
                  />
                </div>
              </div>
              
              <div className="-mx-3 mb-6 flex flex-wrap">
                <div className="w-full px-3">
                  <label
                    className="mb-2 block text-lg font-bold uppercase tracking-wide text-neutral-700"
                    htmlFor="fechaNacimiento"
                  >
                    Fecha de Nacimiento
                  </label>
                  <input
                    className="block w-full appearance-none rounded border border-neutral-200 bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:border-neutral-500 focus:bg-neutral-100 focus:outline-none"
                    type="date"
                    id="fechaNacimiento"
                    name="fechaNacimiento"
                    value={datosCliente.fechaNacimiento}
                    onChange={handleClienteChange}
                    disabled={isSubmitting}
                  />
                </div>
              </div>
              
              <div className="mb-4 flex items-center">
                <FontAwesomeIcon icon={faHome} className="mr-2" />
                <h3 className="text-xl font-bold">Datos del domicilio</h3>
              </div>
            </>
          )}

          {/* Sección de datos del domicilio (para ambos flujos) */}
          <div className="-mx-3 mb-6 flex flex-wrap">
            <div className="mb-6 w-full px-3 md:mb-0 md:w-1/2">
              <label
                className="mb-2 block text-xl font-bold uppercase tracking-wide text-neutral-700 lg:text-2xl"
                htmlFor="calle"
              >
                Calle *
              </label>
              <input
                className="block w-full appearance-none rounded border border-neutral-200 bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:border-neutral-500 focus:bg-neutral-100 focus:outline-none"
                type="text"
                id="calle"
                placeholder="Calle..."
                required
                aria-errormessage="Debe ingresar el nombre de la calle."
                name="calle"
                onChange={(e) => handleChange(e, domicilio, setDomicilio)}
                value={domicilio.calle || ''}
                disabled={isSubmitting}
              />
            </div>
            <div className="w-full px-3 md:w-1/2">
              <label
                className="mb-2 block text-xl font-bold uppercase tracking-wide text-neutral-700 lg:text-2xl"
                htmlFor="numero"
              >
                Número *
              </label>
              <input
                className="block w-full appearance-none rounded border border-neutral-200 bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:border-neutral-500 focus:bg-neutral-100 focus:outline-none"
                id="numero"
                type="text"
                placeholder="123..."
                required
                aria-errormessage="Debe ingresar el numero de la calle."
                name="numero"
                onChange={(e) => handleChange(e, domicilio, setDomicilio)}
                value={domicilio.numero || ''}
                disabled={isSubmitting}
              />
            </div>
          </div>
          <div className="-mx-3 mb-2 flex flex-wrap">
            <div className="mb-6 w-full px-3 md:mb-0 md:w-1/2">
              <label
                className="mb-2 block text-xl font-bold uppercase tracking-wide text-neutral-700 lg:text-2xl"
                htmlFor="localidad"
              >
                Localidad *
              </label>
              <input
                className="block w-full appearance-none rounded border border-neutral-200 bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:border-neutral-500 focus:bg-neutral-100 focus:outline-none"
                id="localidad"
                type="text"
                placeholder="4ta sección..."
                required
                aria-errormessage="Debe ingresar la localidad."
                name="localidad"
                onChange={(e) => handleChange(e, domicilio, setDomicilio)}
                value={domicilio.localidad || ''}
                disabled={isSubmitting}
              />
            </div>
            <div className="mb-6 w-full px-3 md:mb-0 md:w-1/2">
              <label
                className="mb-2 block text-xl font-bold uppercase tracking-wide text-neutral-700 lg:text-2xl"
                htmlFor="codigoPostal"
              >
                Código Postal *
              </label>
              <input
                className="block w-full appearance-none rounded border border-neutral-200 bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:border-neutral-500 focus:bg-neutral-100 focus:outline-none"
                id="codigoPostal"
                type="text"
                required
                aria-errormessage="Debe ingresar el código postal."
                placeholder="5500..."
                name="codigoPostal"
                onChange={(e) => handleChange(e, domicilio, setDomicilio)}
                value={domicilio.codigoPostal || ''}
                disabled={isSubmitting}
              />
            </div>
          </div>
          <div className="my-6 flex flex-wrap items-center gap-3">
            <label
              className="block text-xl font-bold uppercase tracking-wide text-neutral-700 lg:text-2xl"
              htmlFor="esDepartamento"
            >
              Departamento
            </label>
            <input
              id="esDepartamento"
              type="checkbox"
              name="esDepartamento"
              className="border-neutral-300 bg-neutral-100 text-amber-400 focus:ring-amber-500 dark:border-neutral-600 dark:bg-neutral-700"
              onChange={(e) => handleCheckboxChange(e, domicilio, setDomicilio)}
              checked={domicilio.esDepartamento || false}
              disabled={isSubmitting}
            />
          </div>

          <div
            className={`-mx-3 mb-6 flex flex-wrap ${
              domicilio.esDepartamento ? 'visible' : 'hidden'
            }`}
          >
            <div className="mb-6 w-full px-3 md:mb-0 md:w-1/2">
              <label
                className="mb-2 block text-xl font-bold uppercase tracking-wide text-neutral-700 lg:text-2xl"
                htmlFor="numeroDpto"
              >
                Número Departamento
              </label>
              <input
                className="block w-full appearance-none rounded border border-neutral-200 bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:border-neutral-500 focus:bg-neutral-100 focus:outline-none"
                type="text"
                id="numeroDpto"
                placeholder="Departamento 1..."
                aria-errormessage="Debe ingresar el departamento."
                name="numeroDpto"
                onChange={(e) => handleChange(e, domicilio, setDomicilio)}
                value={domicilio.numeroDpto || ''}
                disabled={isSubmitting}
              />
            </div>
            <div className="w-full px-3 md:w-1/2">
              <label
                className="mb-2 block text-xl font-bold uppercase tracking-wide text-neutral-700 lg:text-2xl"
                htmlFor="pisoDpto"
              >
                Piso
              </label>
              <input
                className="block w-full appearance-none rounded border border-neutral-200 bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:border-neutral-500 focus:bg-neutral-100 focus:outline-none"
                id="pisoDpto"
                type="text"
                placeholder="Primer piso..."
                aria-errormessage="Debe ingresar el piso."
                name="pisoDpto"
                onChange={(e) => handleChange(e, domicilio, setDomicilio)}
                value={domicilio.pisoDpto || ''}
                disabled={isSubmitting}
              />
            </div>
          </div>
          <div className="my-6 flex flex-wrap items-center gap-3">
            <Button 
              type="submit" 
              color="negro" 
              fullsize={true} 
              content={isSubmitting ? "Procesando..." : (usarFlujoCompleto ? "Registrar cliente y domicilio" : "Agregar domicilio")}
            />
          </div>
        </form>
      </div>
    </div>
  );
}; 