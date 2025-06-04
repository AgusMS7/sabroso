import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import axios from 'axios';
import { backend_url } from '../../Utils/ConstUtils';
import { notify } from '../../components/Toast/ToastAlert';
import { Button } from '../../components/Botones/Button';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../Utils/NavigationUtils';
import { DomicilioForm } from '../../components/Formularios/DomicilioForm';
import { getApiUrl } from '../../API/Requests/BaseRequests';

const CargaDomicilioView: React.FC = () => {
  const navigate = useNavigate();
  const [paso, setPaso] = useState<'cliente' | 'domicilio'>('cliente');
  const [isLoading, setIsLoading] = useState(false);
  const [datosCliente, setDatosCliente] = useState({
    nombre: '',
    apellido: '',
    telefono: '',
    email: '',
    fechaNacimiento: '',
    createdClienteId: ''
  });

  const handleClienteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setDatosCliente(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmitCliente = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      // Validar datos
      if (!datosCliente.nombre || !datosCliente.apellido || !datosCliente.telefono) {
        throw new Error('Por favor completa todos los campos obligatorios');
      }
      
      // Crear timestamp único para usernames
      const timestamp = Date.now();
      const email = datosCliente.email || `${datosCliente.nombre.toLowerCase()}.${datosCliente.apellido.toLowerCase()}_${timestamp}@ejemplo.com`;
      
      // 1. Crear un usuario primero
      console.log('Creando usuario...');
      const usuarioData = {
        username: `${datosCliente.nombre.toLowerCase()}_${timestamp}`,
        role: 'cliente',
        email: email
      };
      
      // Usar getApiUrl para formatear la URL correctamente
      const usuarioResponse = await axios.post(getApiUrl('v1/usuarios'), usuarioData);

      console.log('Respuesta completa del usuario:', usuarioResponse);
      
      // Intentar obtener el ID del usuario
      let usuarioId = null;
      
      // Verificar la estructura de la respuesta directamente
      if (usuarioResponse.data && usuarioResponse.data.id) {
        usuarioId = usuarioResponse.data.id;
      } else if (usuarioResponse.data && usuarioResponse.data._id) {
        usuarioId = usuarioResponse.data._id;
      } else if (usuarioResponse.data) {
        // Buscar cualquier propiedad que podría ser un ID
        // Imprimir toda la respuesta para depuración
        console.log('Respuesta completa para depuración:', JSON.stringify(usuarioResponse.data));
        
        if (typeof usuarioResponse.data === 'object') {
          for (const key in usuarioResponse.data) {
            if (key.toLowerCase().includes('id') && usuarioResponse.data[key]) {
              usuarioId = usuarioResponse.data[key];
              console.log('Encontrado ID en campo:', key, 'valor:', usuarioId);
              break;
            }
          }
        }
        
        // Si la respuesta es un string, puede ser el ID directamente
        if (!usuarioId && typeof usuarioResponse.data === 'string') {
          usuarioId = usuarioResponse.data;
          console.log('Usando la respuesta directa como ID:', usuarioId);
        }
      }
      
      console.log('Usuario creado con ID:', usuarioId);

      if (!usuarioId) {
        throw new Error('No se pudo obtener el ID del usuario creado. Por favor, contacta con soporte técnico.');
      }

      // 2. Crear cliente con el usuarioId
      console.log('Creando cliente con usuarioId:', usuarioId);
      const clienteData = {
        nombre: datosCliente.nombre,
        apellido: datosCliente.apellido,
        telefono: datosCliente.telefono,
        email: email,
        fechaNacimiento: datosCliente.fechaNacimiento || undefined,
        nombreCompleto: `${datosCliente.nombre} ${datosCliente.apellido}`,
        usuarioId: usuarioId
      };
      
      const clienteResponse = await axios.post(
        getApiUrl('clientes'),
        clienteData
      );
      
      console.log('Respuesta completa del cliente:', clienteResponse);
      
      // Intentar obtener el ID del cliente de diferentes formas
      let clienteId = null;
      
      if (clienteResponse.data && clienteResponse.data.id) {
        clienteId = clienteResponse.data.id;
      } else if (clienteResponse.data && clienteResponse.data._id) {
        clienteId = clienteResponse.data._id;
      } else if (clienteResponse.data) {
        // Imprimir la respuesta completa para depuración
        console.log('Respuesta completa del cliente para depuración:', JSON.stringify(clienteResponse.data));
        
        if (typeof clienteResponse.data === 'object') {
          for (const key in clienteResponse.data) {
            if (key.toLowerCase().includes('id') && key.toLowerCase() !== 'usuarioid' && clienteResponse.data[key]) {
              clienteId = clienteResponse.data[key];
              console.log('Encontrado ID de cliente en campo:', key, 'valor:', clienteId);
              break;
            }
          }
        }
        
        // Si la respuesta es un string, puede ser el ID directamente
        if (!clienteId && typeof clienteResponse.data === 'string') {
          clienteId = clienteResponse.data;
          console.log('Usando la respuesta directa como ID de cliente:', clienteId);
        }
      }
      
      console.log('Cliente creado con ID:', clienteId);
      
      if (!clienteId) {
        throw new Error('No se pudo obtener el ID del cliente creado. Por favor, contacta con soporte técnico.');
      }
      
      // Guardar el ID del cliente para usarlo en el formulario de domicilio
      setDatosCliente(prev => ({
        ...prev,
        createdClienteId: clienteId
      }));
      
      notify('Cliente registrado correctamente', 'success');
      
      // Avanzar al formulario de domicilio
      setPaso('domicilio');
    } catch (err) {
      console.error('Error al registrar cliente:', err);
      notify('Error al registrar datos del cliente: ' + (err instanceof Error ? err.message : 'Error desconocido'), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDomicilioSuccess = () => {
    notify('Registro completado correctamente', 'success');
    setTimeout(() => {
      navigate('/');
    }, DELAYED_REDIRECT_COMMON_TIME);
  };

  const handleDomicilioError = (error: Error) => {
    console.error('Error al registrar domicilio:', error);
    notify('Error al registrar domicilio: ' + error.message, 'error');
  };

  return (
    <>
      <div className="grid grid-cols-1 bg-neutral-100 p-6 dark:bg-neutral-800">
        <div className="mx-auto px-4 md:px-8">
          {paso === 'cliente' ? (
            <>
              <div className="flex items-center gap-1 py-3 text-neutral-800 dark:text-zinc-100">
                <h2 className="m-0 self-end p-0 text-2xl">Datos Personales</h2>
              </div>
              
              <form className="w-full max-w-lg" onSubmit={handleSubmitCliente}>
                <div className="-mx-3 mb-6 flex flex-wrap">
                  <div className="mb-6 w-full px-3 md:mb-0 md:w-1/2">
                    <label className="mb-2 block text-xl font-bold text-neutral-700">
                      Nombre *
                    </label>
                    <input
                      className="block w-full appearance-none rounded border bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:bg-neutral-100 focus:outline-none"
                      type="text"
                      name="nombre"
                      required
                      value={datosCliente.nombre}
                      onChange={handleClienteChange}
                      disabled={isLoading}
                    />
                  </div>
                  <div className="w-full px-3 md:w-1/2">
                    <label className="mb-2 block text-xl font-bold text-neutral-700">
                      Apellido *
                    </label>
                    <input
                      className="block w-full appearance-none rounded border bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:bg-neutral-100 focus:outline-none"
                      type="text"
                      name="apellido"
                      required
                      value={datosCliente.apellido}
                      onChange={handleClienteChange}
                      disabled={isLoading}
                    />
                  </div>
                </div>
                
                <div className="-mx-3 mb-6 flex flex-wrap">
                  <div className="mb-6 w-full px-3 md:mb-0 md:w-1/2">
                    <label className="mb-2 block text-xl font-bold text-neutral-700">
                      Teléfono *
                    </label>
                    <input
                      className="block w-full appearance-none rounded border bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:bg-neutral-100 focus:outline-none"
                      type="tel"
                      name="telefono"
                      required
                      value={datosCliente.telefono}
                      onChange={handleClienteChange}
                      disabled={isLoading}
                    />
                  </div>
                  <div className="w-full px-3 md:w-1/2">
                    <label className="mb-2 block text-xl font-bold text-neutral-700">
                      Email
                    </label>
                    <input
                      className="block w-full appearance-none rounded border bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:bg-neutral-100 focus:outline-none"
                      type="email"
                      name="email"
                      placeholder="correo@ejemplo.com"
                      value={datosCliente.email}
                      onChange={handleClienteChange}
                      disabled={isLoading}
                    />
                  </div>
                </div>
                
                <div className="-mx-3 mb-6 flex flex-wrap">
                  <div className="w-full px-3">
                    <label className="mb-2 block text-xl font-bold text-neutral-700">
                      Fecha de Nacimiento
                    </label>
                    <input
                      className="block w-full appearance-none rounded border bg-neutral-200 py-3 px-4 leading-tight text-neutral-700 focus:bg-neutral-100 focus:outline-none"
                      type="date"
                      name="fechaNacimiento"
                      value={datosCliente.fechaNacimiento}
                      onChange={handleClienteChange}
                      disabled={isLoading}
                    />
                  </div>
                </div>
                
                <div className="my-6 flex flex-wrap items-center gap-3">
                  <Button 
                    type="submit" 
                    color="negro" 
                    fullsize={true} 
                    content={isLoading ? "Procesando..." : "Continuar"} 
                  />
                </div>
              </form>
            </>
          ) : (
            <>
              {datosCliente.createdClienteId ? (
                <DomicilioForm 
                  onSuccess={handleDomicilioSuccess}
                  onError={handleDomicilioError}
                  clienteId={datosCliente.createdClienteId}
                  usarFlujoCompleto={false}
                />
              ) : (
                <div className="p-6 text-center">
                  <p className="text-red-500">No se pudo obtener un ID de cliente válido. Por favor, intente de nuevo.</p>
                  <button 
                    onClick={() => setPaso('cliente')} 
                    className="mt-4 rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
                  >
                    Volver
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default CargaDomicilioView;
