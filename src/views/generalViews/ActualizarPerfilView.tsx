import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { useUser } from '../../context/UserProvider';
import { getCliente, updateClienteThrottled } from '../../API/Requests/ClienteRequests/ClienteRequests';
import { notify } from '../../components/Toast/ToastAlert';

const ActualizarPerfilView: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, loginWithRedirect, getAccessTokenSilently } = useAuth0();
  const { clienteId, isLoading: userContextLoading } = useUser();
  
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    telefono: '',
    email: '',
    fechaNacimiento: ''
  });
  
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [successMessage, setSuccessMessage] = useState('');
  
  // Cargar datos del cliente al iniciar
  useEffect(() => {
    const fetchClienteData = async () => {
      if (!clienteId || !isAuthenticated) {
        setIsLoading(false);
        return;
      }
      
      setIsLoading(true);
      try {        // Obtener token si está autenticado
        let token: string | undefined = undefined;
        if (isAuthenticated) {
          try {
            token = await getAccessTokenSilently({
              authorizationParams: {
                // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
              },
              timeoutInSeconds: 10, // Agregar timeout
            });
          } catch (tokenErr) {
            console.error('Error al obtener token:', tokenErr);
          }
        }        // Obtener datos del cliente
        const clienteData = await getCliente(clienteId, token);
          // Formatear fecha de nacimiento si existe
        let fechaNacimientoFormateada = '';
        if (clienteData.fechaNacimiento) {
          // Extraer directamente la fecha sin crear un objeto Date para evitar problemas de zona horaria
          // Si ya viene en formato ISO, tomamos solo la parte de la fecha
          if (typeof clienteData.fechaNacimiento === 'string') {
            fechaNacimientoFormateada = clienteData.fechaNacimiento.split('T')[0];
          } else {
            // Si es un objeto Date, lo convertimos a UTC para evitar problemas de zona horaria
            const fecha = new Date(clienteData.fechaNacimiento);
            const year = fecha.getFullYear();
            const month = String(fecha.getMonth() + 1).padStart(2, '0');
            const day = String(fecha.getDate()).padStart(2, '0');
            fechaNacimientoFormateada = `${year}-${month}-${day}`;
          }
        }
        
        setFormData({
          nombre: clienteData.nombre || '',
          apellido: clienteData.apellido || '',
          telefono: clienteData.telefono || '',
          email: clienteData.email || user?.email || '',
          fechaNacimiento: fechaNacimientoFormateada
        });
        
        notify('Datos cargados correctamente', 'success');
      } catch (err) {
        console.error('Error al cargar datos del cliente:', err);
        notify('Error al cargar tus datos. Intenta nuevamente.', 'error');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchClienteData();
  }, [clienteId, isAuthenticated, getAccessTokenSilently, user?.email]);

  // Handler para cambios en el formulario
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    setFormData(prevData => ({
      ...prevData,
      [name]: value
    }));
    
    // Limpiar error al editar
    if (formErrors[name]) {
      setFormErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  }, [formErrors]);

  // Validación del formulario
  const validateForm = useCallback((): boolean => {
    const errors: Record<string, string> = {};
    
    if (!formData.nombre?.trim()) errors.nombre = 'El nombre es obligatorio';
    if (!formData.apellido?.trim()) errors.apellido = 'El apellido es obligatorio';
    if (!formData.telefono?.trim()) errors.telefono = 'El teléfono es obligatorio';
    
    // Validar formato de email si se proporciona uno
    if (formData.email?.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        errors.email = 'Formato de email inválido';
      }
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);

  // Manejo del envío del formulario
  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isAuthenticated) {
      loginWithRedirect({
        appState: {
          returnTo: '/perfil/actualizar',
        },
      });
      return;
    }
    
    if (!validateForm()) {
      return;
    }
    
    if (!clienteId) {
      notify('No se encontró información de tu perfil', 'error');
      return;
    }
    
    setIsLoading(true);
    setFormErrors({});
    
    try {
      // Mostrar indicador de carga
      setSuccessMessage('Actualizando tu perfil...');
      
      // Obtener token si está autenticado
      let token: string | undefined = undefined;
      if (isAuthenticated) {
        try {
          token = await getAccessTokenSilently({
            authorizationParams: {
              // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
            },
            timeoutInSeconds: 10, // Agregar timeout
          });
        } catch (error: any) {
          if (error.message === 'Timeout') {
            notify('La solicitud de autenticación tardó demasiado. Inténtalo de nuevo.', 'error');
          } else {
            notify('Error al obtener el token de autenticación.', 'error');
          }
          console.error('Error en getAccessTokenSilently:', error);
        }
      }
        // Preparar datos para actualizar
      const clienteData = {
        nombre: formData.nombre,
        apellido: formData.apellido,
        telefono: formData.telefono,
        email: formData.email || undefined,
        fechaNacimiento: formData.fechaNacimiento ? formData.fechaNacimiento : undefined
      };
      
      // Eliminar campos vacíos para no sobrescribir con valores vacíos
      Object.keys(clienteData).forEach(key => {
        if (clienteData[key as keyof typeof clienteData] === '' || 
            clienteData[key as keyof typeof clienteData] === undefined) {
          delete clienteData[key as keyof typeof clienteData];
        }
      });
      
      console.log('Enviando actualización de cliente:', clienteData);
      
      // Actualizar cliente
      await updateClienteThrottled({
        clienteId,
        clienteData,
        token
      });
      
      setSuccessMessage('¡Perfil actualizado con éxito!');
      
      // Redirigir después de 1.5 segundos
      setTimeout(() => {
        navigate('/perfil');
      }, 1500);
    } catch (err: any) {
      console.error('Error al actualizar perfil:', err);
      setSuccessMessage(''); // Limpiar mensaje de éxito si existe
      
      // Extraer mensaje de error
      let mensajeError = err.message || 'Error al actualizar el perfil';
      
      setFormErrors(prev => ({
        ...prev,
        general: mensajeError
      }));
    } finally {
      setIsLoading(false);
    }
  }, [formData, validateForm, clienteId, isAuthenticated, loginWithRedirect, getAccessTokenSilently, navigate]);

  // Redirigir al login si no está autenticado
  if (!isAuthenticated && !userContextLoading) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-white rounded-lg shadow-lg">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-amber-700 mb-6">Acceso Requerido</h1>
          <p className="mb-6 text-gray-600">Debes iniciar sesión para actualizar tu perfil</p>
          <button
            onClick={() => 
              loginWithRedirect({
                appState: {
                  returnTo: '/perfil/actualizar',
                },
              })
            }
            className="bg-amber-500 hover:bg-amber-600 text-white py-3 px-6 rounded-lg shadow-md transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-opacity-50"
          >
            Iniciar Sesión
          </button>
        </div>
      </div>
    );
  }
  
  // Mostrar indicador de carga mientras se cargan los datos
  if (isLoading || userContextLoading) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-white rounded-lg shadow-lg">
        <div className="animate-pulse space-y-4 text-center">
          <div className="h-8 bg-slate-200 rounded w-1/2 mx-auto"></div>
          <div className="h-4 bg-slate-200 rounded w-3/4 mx-auto"></div>
          <div className="h-32 bg-slate-200 rounded mx-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto my-12 p-8 bg-white dark:bg-neutral-800 rounded-lg shadow-lg">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-amber-700 dark:text-amber-400 mb-2">Actualizar Perfil</h1>
        <p className="text-gray-600 dark:text-gray-300">Actualiza tus datos personales</p>
      </div>
      
      {successMessage && (
        <div className="bg-green-100 border border-green-400 text-green-700 dark:bg-green-900 dark:border-green-700 dark:text-green-200 px-4 py-3 rounded mb-6 flex items-start">
          <svg className="h-5 w-5 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          <span>{successMessage}</span>
        </div>
      )}
      
      {formErrors.general && (
        <div className="bg-red-100 border border-red-400 text-red-700 dark:bg-red-900 dark:border-red-700 dark:text-red-200 px-4 py-3 rounded mb-6 flex items-start">
          <svg className="h-5 w-5 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span>{formErrors.general}</span>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="bg-white dark:bg-neutral-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block mb-2 font-medium text-gray-700 dark:text-gray-300">Nombre</label>
              <input
                type="text"
                name="nombre"
                value={formData.nombre || ''}
                onChange={handleChange}
                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all dark:bg-neutral-700 dark:border-neutral-600 dark:text-white ${
                  formErrors.nombre 
                    ? 'border-red-500 bg-red-50 dark:bg-red-900/20' 
                    : 'border-gray-300 focus:border-amber-500 dark:border-gray-600'
                }`}
                placeholder="Tu nombre"
              />
              {formErrors.nombre && <p className="text-red-500 text-sm mt-1 dark:text-red-400">{formErrors.nombre}</p>}
            </div>
            
            <div>
              <label className="block mb-2 font-medium text-gray-700 dark:text-gray-300">Apellido</label>
              <input
                type="text"
                name="apellido"
                value={formData.apellido || ''}
                onChange={handleChange}
                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all dark:bg-neutral-700 dark:border-neutral-600 dark:text-white ${
                  formErrors.apellido 
                    ? 'border-red-500 bg-red-50 dark:bg-red-900/20' 
                    : 'border-gray-300 focus:border-amber-500 dark:border-gray-600'
                }`}
                placeholder="Tu apellido"
              />
              {formErrors.apellido && <p className="text-red-500 text-sm mt-1 dark:text-red-400">{formErrors.apellido}</p>}
            </div>
            
            <div>
              <label className="block mb-2 font-medium text-gray-700 dark:text-gray-300">Teléfono</label>
              <input
                type="text"
                name="telefono"
                value={formData.telefono || ''}
                onChange={handleChange}
                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all dark:bg-neutral-700 dark:border-neutral-600 dark:text-white ${
                  formErrors.telefono 
                    ? 'border-red-500 bg-red-50 dark:bg-red-900/20' 
                    : 'border-gray-300 focus:border-amber-500 dark:border-gray-600'
                }`}
                placeholder="Tu teléfono"
              />
              {formErrors.telefono && <p className="text-red-500 text-sm mt-1 dark:text-red-400">{formErrors.telefono}</p>}
            </div>
            
            <div>
              <label className="block mb-2 font-medium text-gray-700 dark:text-gray-300">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email || ''}
                onChange={handleChange}
                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all dark:bg-neutral-700 dark:border-neutral-600 dark:text-white ${
                  formErrors.email 
                    ? 'border-red-500 bg-red-50 dark:bg-red-900/20' 
                    : 'border-gray-300 focus:border-amber-500 dark:border-gray-600'
                }`}
                placeholder="tu@email.com"
                disabled={!!user?.email}
              />
              {formErrors.email && <p className="text-red-500 text-sm mt-1 dark:text-red-400">{formErrors.email}</p>}
            </div>
            
            <div>
              <label className="block mb-2 font-medium text-gray-700 dark:text-gray-300">
                Fecha de nacimiento <span className="text-sm text-gray-500 dark:text-gray-400">(opcional)</span>
              </label>
              <input
                type="date"
                name="fechaNacimiento"
                value={formData.fechaNacimiento || ''}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all dark:bg-neutral-700 dark:border-neutral-600 dark:text-white"
              />
            </div>
          </div>
        </div>
        
        <div className="flex justify-between">
          <button
            type="button"
            onClick={() => navigate('/perfil')}
            className="bg-gray-300 hover:bg-gray-400 text-gray-800 py-2 px-6 rounded-lg shadow-md transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-opacity-50 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
          >
            Cancelar
          </button>
          
          <button
            type="submit"
            disabled={isLoading}
            className="bg-amber-500 hover:bg-amber-600 text-white py-2 px-6 rounded-lg shadow-md transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-opacity-50 disabled:bg-gray-400 disabled:transform-none dark:disabled:bg-gray-700"
          >
            {isLoading ? (
              <span className="flex items-center">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Procesando...
              </span>
            ) : (
              'Guardar Cambios'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ActualizarPerfilView;
