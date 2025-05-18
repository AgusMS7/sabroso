import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../Utils/NavigationUtils';
import { notify } from '../../components/Toast/ToastAlert';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser, faHome, faIdCard, faCheck, faSpinner, faExclamationTriangle } from '@fortawesome/free-solid-svg-icons';
import axios from 'axios';
import { getApiUrl } from '../../API/Requests/BaseRequests';

// Componente para mostrar el progreso del registro
const RegistroProgressBar = ({ 
  usuarioCreado, 
  domicilioCreado, 
  clienteCreado,
  error
}: { 
  usuarioCreado: boolean; 
  domicilioCreado: boolean; 
  clienteCreado: boolean;
  error: string | null;
}) => {
  return (
    <div className="mb-8 mt-4">
      <div className="flex items-center justify-between">
        <div className="flex w-1/3 flex-col items-center">
          <div className={`mb-2 flex h-12 w-12 items-center justify-center rounded-full ${
            usuarioCreado ? 'bg-green-500' : 'bg-gray-300'
          }`}>
            {usuarioCreado ? 
              <FontAwesomeIcon icon={faCheck} className="text-white" /> : 
              <FontAwesomeIcon icon={faUser} className="text-gray-600" />
            }
          </div>
          <span className={`text-center text-sm ${usuarioCreado ? 'text-green-500 font-bold' : 'text-gray-500'}`}>
            Usuario
          </span>
        </div>

        <div className="flex w-1/3 flex-col items-center">
          <div className={`mb-2 flex h-12 w-12 items-center justify-center rounded-full ${
            domicilioCreado ? 'bg-green-500' : usuarioCreado ? 'bg-blue-400' : 'bg-gray-300'
          }`}>
            {domicilioCreado ? 
              <FontAwesomeIcon icon={faCheck} className="text-white" /> : 
              usuarioCreado && !domicilioCreado ? 
                <FontAwesomeIcon icon={faSpinner} className="text-white fa-spin" /> :
                <FontAwesomeIcon icon={faHome} className="text-gray-600" />
            }
          </div>
          <span className={`text-center text-sm ${
            domicilioCreado ? 'text-green-500 font-bold' : 
            usuarioCreado && !domicilioCreado ? 'text-blue-500' : 'text-gray-500'
          }`}>
            Domicilio
          </span>
        </div>

        <div className="flex w-1/3 flex-col items-center">
          <div className={`mb-2 flex h-12 w-12 items-center justify-center rounded-full ${
            clienteCreado ? 'bg-green-500' : domicilioCreado ? 'bg-blue-400' : 'bg-gray-300'
          }`}>
            {clienteCreado ? 
              <FontAwesomeIcon icon={faCheck} className="text-white" /> : 
              domicilioCreado && !clienteCreado ? 
                <FontAwesomeIcon icon={faSpinner} className="text-white fa-spin" /> :
                <FontAwesomeIcon icon={faIdCard} className="text-gray-600" />
            }
          </div>
          <span className={`text-center text-sm ${
            clienteCreado ? 'text-green-500 font-bold' : 
            domicilioCreado && !clienteCreado ? 'text-blue-500' : 'text-gray-500'
          }`}>
            Cliente
          </span>
        </div>
      </div>

      {/* Líneas conectoras */}
      <div className="relative mt-2">
        <div className="absolute left-1/6 right-1/6 top-1/2 h-1 -translate-y-1/2 bg-gray-300"></div>
        <div className={`absolute left-1/6 top-1/2 h-1 -translate-y-1/2 bg-green-500 ${
          usuarioCreado && domicilioCreado ? 'w-1/3' : usuarioCreado ? 'w-1/6' : 'w-0'
        } transition-all duration-500`}></div>
        <div className={`absolute left-1/2 top-1/2 h-1 -translate-y-1/2 bg-green-500 ${
          domicilioCreado && clienteCreado ? 'w-1/3' : domicilioCreado ? 'w-1/6' : 'w-0'
        } transition-all duration-500`}></div>
      </div>
      
      {/* Mensaje de error */}
      {error && (
        <div className="mt-4 rounded-md bg-red-50 p-3 text-center text-red-600">
          <FontAwesomeIcon icon={faExclamationTriangle} className="mr-2" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};

const DomicilioStandaloneView: React.FC = () => {
  const navigate = useNavigate();
  const [usuarioCreado, setUsuarioCreado] = useState(false);
  const [domicilioCreado, setDomicilioCreado] = useState(false);
  const [clienteCreado, setClienteCreado] = useState(false);
  const [registroError, setRegistroError] = useState<string | null>(null);
  const [registroInProgress, setRegistroInProgress] = useState(false);
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [domicilioId, setDomicilioId] = useState<string | null>(null);
  const [clienteId, setClienteId] = useState<string | null>(null);

  const crearUsuario = async (userData: any) => {
    try {
      // 1. Crear usuario
      const timestamp = Date.now();
      const usuarioData = {
        username: `${userData.nombre.toLowerCase()}_${timestamp}`,
        role: 'cliente',
        email: userData.email || `${userData.nombre.toLowerCase()}_${timestamp}@ejemplo.com`
      };
      
      console.log('1. Creando usuario con datos:', usuarioData);
      const usuarioResponse = await axios.post(
        getApiUrl('v1/usuarios'),
        usuarioData
      );
      
      console.log('Respuesta de creación de usuario:', usuarioResponse);
      
      // Extraer ID del usuario
      const newUsuarioId = usuarioResponse.data?.id || usuarioResponse.data?._id;
      if (!newUsuarioId) {
        throw new Error('No se pudo obtener el ID del usuario creado');
      }
      
      setUsuarioId(newUsuarioId);
      setUsuarioCreado(true);
      
      return newUsuarioId;
    } catch (error) {
      console.error('Error al crear usuario:', error);
      throw error;
    }
  };
  
  const crearDomicilio = async (domicilioData: any) => {
    try {
      // 2. Crear domicilio
      const domicilioRequestData = {
        calle: domicilioData.calle,
        numero: domicilioData.numero,
        codigoPostal: domicilioData.codigoPostal,
        localidad: domicilioData.localidad,
        numeroDpto: domicilioData.numeroDpto,
        pisoDpto: domicilioData.pisoDpto
      };
      
      console.log('2. Creando domicilio con datos:', domicilioRequestData);
      const domicilioResponse = await axios.post(
        getApiUrl('domicilios'),
        domicilioRequestData
      );
      
      console.log('Respuesta de creación de domicilio:', domicilioResponse);
      
      // Extraer ID del domicilio
      const newDomicilioId = domicilioResponse.data?.id || domicilioResponse.data?._id;
      if (!newDomicilioId) {
        throw new Error('No se pudo obtener el ID del domicilio creado');
      }
      
      setDomicilioId(newDomicilioId);
      setDomicilioCreado(true);
      
      return newDomicilioId;
    } catch (error) {
      console.error('Error al crear domicilio:', error);
      throw error;
    }
  };
  
  const crearCliente = async (clienteData: any, usuarioId: string, domicilioId: string) => {
    try {
      // 3. Crear cliente vinculando usuario y domicilio
      const clienteRequestData = {
        nombre: clienteData.nombre,
        apellido: clienteData.apellido,
        telefono: clienteData.telefono,
        email: clienteData.email,
        fechaNacimiento: clienteData.fechaNacimiento,
        nombreCompleto: `${clienteData.nombre} ${clienteData.apellido}`,
        usuarioId: usuarioId,
        domicilioId: domicilioId,
        cantidadPedidos: 0
      };
      
      console.log('3. Creando cliente con datos:', clienteRequestData);
      const clienteResponse = await axios.post(
        getApiUrl('clientes'),
        clienteRequestData
      );
      
      console.log('Respuesta de creación de cliente:', clienteResponse);
      
      // Extraer ID del cliente
      const newClienteId = clienteResponse.data?.id || clienteResponse.data?._id;
      if (!newClienteId) {
        throw new Error('No se pudo obtener el ID del cliente creado');
      }
      
      setClienteId(newClienteId);
      setClienteCreado(true);
      
      return newClienteId;
    } catch (error) {
      console.error('Error al crear cliente:', error);
      throw error;
    }
  };
  const handleRegistroCompleto = () => {
    console.log('Registro completado con éxito');
    notify('Cliente y domicilio registrados correctamente', 'success');
    
    // Verificar si hay información de pedido en localStorage
    const pedidoInfo = localStorage.getItem('informacionPedido');
    
    setTimeout(() => {
      // Si venimos del flujo de compra, volver a la selección de domicilio
      if (pedidoInfo) {
        navigate('/seleccion-domicilio');
      } else {
        // Si no, redireccionar a la página principal
        navigate('/');
      }
    }, DELAYED_REDIRECT_COMMON_TIME);
  };

  const handleRegistroError = (error: any) => {
    console.error('Error en el proceso de registro:', error);
    setRegistroError(error.message || 'Error desconocido en el proceso de registro');
    setRegistroInProgress(false);
    notify('Error: ' + (error.message || 'Error desconocido'), 'error');
  };

  const iniciarProceso = async (datos: any) => {
    setUsuarioCreado(false);
    setDomicilioCreado(false);
    setClienteCreado(false);
    setRegistroError(null);
    setRegistroInProgress(true);
    
    try {
      // Primero crear usuario
      const usuarioId = await crearUsuario(datos);
      
      // Luego crear domicilio
      const domicilioId = await crearDomicilio(datos);
      
      // Finalmente crear cliente vinculando ambos IDs
      await crearCliente(datos, usuarioId, domicilioId);
      
      // Si todo sale bien, notificar éxito
      handleRegistroCompleto();
    } catch (error) {
      handleRegistroError(error);
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    // Recopilar datos del formulario
    const datos = {
      nombre: formData.get('nombre') as string,
      apellido: formData.get('apellido') as string,
      telefono: formData.get('telefono') as string,
      email: formData.get('email') as string,
      fechaNacimiento: formData.get('fechaNacimiento') as string,
      calle: formData.get('calle') as string,
      numero: parseInt(formData.get('numero') as string, 10),
      codigoPostal: formData.get('codigoPostal') as string,
      localidad: formData.get('localidad') as string,
      numeroDpto: formData.get('esDepartamento') === 'on' ? 
        parseInt(formData.get('numeroDpto') as string || '0', 10) : undefined,
      pisoDpto: formData.get('esDepartamento') === 'on' ? 
        parseInt(formData.get('pisoDpto') as string || '0', 10) : undefined,
    };
    
    console.log('Datos del formulario recopilados:', datos);
    
    // Validar datos obligatorios
    if (!datos.nombre || !datos.apellido || !datos.telefono) {
      setRegistroError('Por favor complete los datos personales obligatorios');
      return;
    }
    
    if (!datos.calle || !datos.numero || !datos.codigoPostal || !datos.localidad) {
      setRegistroError('Por favor complete los datos del domicilio obligatorios');
      return;
    }
    
    // Iniciar el proceso de registro
    iniciarProceso(datos);
  };

  return (
    <div className="container mx-auto my-8 px-4">
      <h1 className="mb-6 text-3xl font-bold">Registro de Cliente y Domicilio</h1>
      
      {registroInProgress && (
        <RegistroProgressBar 
          usuarioCreado={usuarioCreado}
          domicilioCreado={domicilioCreado}
          clienteCreado={clienteCreado}
          error={registroError}
        />
      )}
      
      <div className="rounded-md bg-white shadow-md">
        {!registroInProgress ? (
          <div className="p-6">
            <p className="mb-4">Complete el formulario para registrar un nuevo cliente con su domicilio.</p>
            <form onSubmit={handleFormSubmit} className="mx-auto max-w-3xl">
              {/* Sección de datos del cliente */}
              <div className="mb-6">
                <div className="mb-4 flex items-center">
                  <FontAwesomeIcon icon={faUser} className="mr-2 text-blue-500" />
                  <h3 className="text-xl font-bold">Datos del cliente</h3>
                </div>
                
                <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label htmlFor="nombre" className="mb-2 block font-bold">Nombre *</label>
                    <input 
                      type="text" 
                      id="nombre" 
                      name="nombre" 
                      required
                      className="w-full rounded-md border border-gray-300 p-2" 
                      placeholder="Ingrese su nombre"
                    />
                  </div>
                  <div>
                    <label htmlFor="apellido" className="mb-2 block font-bold">Apellido *</label>
                    <input 
                      type="text" 
                      id="apellido" 
                      name="apellido" 
                      required
                      className="w-full rounded-md border border-gray-300 p-2" 
                      placeholder="Ingrese su apellido"
                    />
                  </div>
                </div>
                
                <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label htmlFor="telefono" className="mb-2 block font-bold">Teléfono *</label>
                    <input 
                      type="tel" 
                      id="telefono" 
                      name="telefono" 
                      required
                      className="w-full rounded-md border border-gray-300 p-2" 
                      placeholder="Número de teléfono"
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="mb-2 block font-bold">Email</label>
                    <input 
                      type="email" 
                      id="email" 
                      name="email" 
                      className="w-full rounded-md border border-gray-300 p-2" 
                      placeholder="correo@ejemplo.com"
                    />
                  </div>
                </div>
                
                <div>
                  <label htmlFor="fechaNacimiento" className="mb-2 block font-bold">Fecha de Nacimiento</label>
                  <input 
                    type="date" 
                    id="fechaNacimiento" 
                    name="fechaNacimiento" 
                    className="w-full rounded-md border border-gray-300 p-2"
                  />
                </div>
              </div>
              
              {/* Sección de datos del domicilio */}
              <div className="mb-6">
                <div className="mb-4 flex items-center">
                  <FontAwesomeIcon icon={faHome} className="mr-2 text-blue-500" />
                  <h3 className="text-xl font-bold">Datos del domicilio</h3>
                </div>
                
                <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label htmlFor="calle" className="mb-2 block font-bold">Calle *</label>
                    <input 
                      type="text" 
                      id="calle" 
                      name="calle" 
                      required
                      className="w-full rounded-md border border-gray-300 p-2" 
                      placeholder="Nombre de la calle"
                    />
                  </div>
                  <div>
                    <label htmlFor="numero" className="mb-2 block font-bold">Número *</label>
                    <input 
                      type="number" 
                      id="numero" 
                      name="numero" 
                      required
                      className="w-full rounded-md border border-gray-300 p-2" 
                      placeholder="123"
                    />
                  </div>
                </div>
                
                <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label htmlFor="localidad" className="mb-2 block font-bold">Localidad *</label>
                    <input 
                      type="text" 
                      id="localidad" 
                      name="localidad" 
                      required
                      className="w-full rounded-md border border-gray-300 p-2" 
                      placeholder="Ciudad o localidad"
                    />
                  </div>
                  <div>
                    <label htmlFor="codigoPostal" className="mb-2 block font-bold">Código Postal *</label>
                    <input 
                      type="text" 
                      id="codigoPostal" 
                      name="codigoPostal" 
                      required
                      className="w-full rounded-md border border-gray-300 p-2" 
                      placeholder="5500"
                    />
                  </div>
                </div>
                
                <div className="mb-4">
                  <div className="flex items-center">
                    <input 
                      type="checkbox" 
                      id="esDepartamento" 
                      name="esDepartamento" 
                      className="mr-2 h-5 w-5"
                    />
                    <label htmlFor="esDepartamento" className="font-bold">Es departamento</label>
                  </div>
                </div>
                
                <div className="departamento-fields mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label htmlFor="numeroDpto" className="mb-2 block font-bold">Número de Departamento</label>
                    <input 
                      type="number" 
                      id="numeroDpto" 
                      name="numeroDpto" 
                      className="w-full rounded-md border border-gray-300 p-2" 
                      placeholder="101"
                    />
                  </div>
                  <div>
                    <label htmlFor="pisoDpto" className="mb-2 block font-bold">Piso</label>
                    <input 
                      type="number" 
                      id="pisoDpto" 
                      name="pisoDpto" 
                      className="w-full rounded-md border border-gray-300 p-2" 
                      placeholder="1"
                    />
                  </div>
                </div>
              </div>
              
              <div className="mt-6 text-center">
                <button 
                  type="submit" 
                  className="rounded-md bg-blue-600 px-6 py-2 text-white hover:bg-blue-700"
                >
                  Registrar Cliente y Domicilio
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="p-6 text-center">
            <h2 className="mb-4 text-xl">Procesando su registro...</h2>
            {clienteCreado && (
              <div className="mt-4 rounded-md bg-green-100 p-4 text-green-700">
                <FontAwesomeIcon icon={faCheck} className="mr-2" />
                Registro completado correctamente. Redireccionando...
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DomicilioStandaloneView; 