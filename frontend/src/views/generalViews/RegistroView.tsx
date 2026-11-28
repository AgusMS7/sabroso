import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { useUser } from '../../context/UserProvider';
import { RegistroFormData } from '../../Interfaces/ClientSide/RegistroUnificado';

const RegistroView: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loginWithRedirect, user } = useAuth0();
  const { 
    registrarUsuario, 
    isLoading, 
    error: userProviderError, 
    tieneClienteAsociado, 
    verificarClienteAsociado, 
  // userId,
    limpiarError 
  } = useUser();
  
  const [formData, setFormData] = useState<RegistroFormData>({
    nombre: user?.given_name || '',
    apellido: user?.family_name || '',
    telefono: '',
    email: user?.email || '',
    calle: '',
    numero: 0,
    codigoPostal: '',
    localidad: '',
    numeroDpto: undefined,
    pisoDpto: undefined,
  });
  
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [successMessage, setSuccessMessage] = useState('');
  const [formStep, setFormStep] = useState(1); // 1: Datos personales, 2: Domicilio
  const [verificandoUsuario, setVerificandoUsuario] = useState(true);
  const [intentosVerificacion, setIntentosVerificacion] = useState(0);
  
  // Efecto para manejar errores del UserProvider
  useEffect(() => {
    if (userProviderError) {
      // No mostrar el error si el usuario ya tiene cliente asociado
      // ya que será redirigido a su perfil
      if (tieneClienteAsociado) {
        console.log('Ignorando error porque el usuario tiene cliente asociado');
        limpiarError();
        return;
      }
      
      setFormErrors(prev => ({
        ...prev,
        general: userProviderError
      }));
      
      // Limpiar el error del Provider después de mostrarlo
      limpiarError();
    }
  }, [userProviderError, limpiarError, tieneClienteAsociado]);
  
  // Verificar si el usuario ya tiene un cliente asociado al cargar
  useEffect(() => {
    // Si ya encontramos que tiene cliente asociado o no está autenticado, no necesitamos verificar
    if (!isAuthenticated || !user) {
      setVerificandoUsuario(false);
      return;
    }
    
    // Si ya sabemos que tiene cliente, redirigir directamente sin verificar nuevamente
    if (tieneClienteAsociado) {
      console.log('Redirigiendo a perfil porque el usuario ya tiene cliente asociado (desde estado)');
      navigate('/perfil');
      return;
    }
    
    // Función que intenta verificar si el usuario tiene cliente asociado
    const verificarCliente = async () => {
      try {
        setVerificandoUsuario(true);
        const tieneCliente = await verificarClienteAsociado();
        
        if (tieneCliente) {
          console.log('Usuario ya tiene cliente asociado, redirigiendo...');
          // Esperar un momento antes de redirigir para asegurar que el estado se actualice
          setTimeout(() => {
            navigate('/perfil');
          }, 100);
          return; // Evitar que se ejecute el código siguiente
        }
        
        // Si llegamos aquí es que no tiene cliente
        setVerificandoUsuario(false);
      } catch (err) {
        console.error('Error al verificar si tiene cliente:', err);
        setVerificandoUsuario(false);
        
        // Si hay muchos errores consecutivos, dejar de intentar
        if (intentosVerificacion >= 2) {
          console.warn('Demasiados intentos fallidos de verificación');
          setFormErrors(prev => ({
            ...prev,
            general: 'No se pudo verificar tu perfil correctamente. Puedes intentar continuar con el registro o recargar la página.'
          }));
        } else {
          setIntentosVerificacion(prev => prev + 1);
        }
      }
    };
    
    // Esperar un breve tiempo antes de verificar
    // Esto da tiempo a que Auth0 y UserProvider completen su inicialización
    const delayId = setTimeout(() => {
      verificarCliente();
    }, 1000);
    
    return () => {
      clearTimeout(delayId);
    };
  }, [isAuthenticated, user, navigate, verificarClienteAsociado, intentosVerificacion, tieneClienteAsociado]);

  // Actualizar formData cuando cambia el usuario
  useEffect(() => {
    if (user) {
      setFormData(prevData => ({
        ...prevData,
        nombre: user.given_name || prevData.nombre,
        apellido: user.family_name || prevData.apellido,
        email: user.email || prevData.email
      }));
    }
  }, [user]);
  
  // Handler optimizado para cambios de formulario
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    let parsedValue: string | number | undefined = value;
    
    // Convertir campos numéricos
    if (type === 'number') {
      if (value === '') {
        parsedValue = undefined;
      } else {
        parsedValue = parseInt(value, 10);
        if (isNaN(parsedValue)) parsedValue = 0;
      }
    }
    
    setFormData(prevData => ({
      ...prevData,
      [name]: parsedValue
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
  
  // Funciones de validación optimizadas
  const validatePersonalData = useCallback((): boolean => {
    const errors: Record<string, string> = {};
    
    // Validar campos obligatorios de datos personales
    if (!formData.nombre?.trim()) errors.nombre = 'El nombre es obligatorio';
    if (!formData.apellido?.trim()) errors.apellido = 'El apellido es obligatorio';
    if (!formData.telefono?.trim()) errors.telefono = 'El teléfono es obligatorio';
    if (!formData.email?.trim()) errors.email = 'El email es obligatorio';
    
    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      errors.email = 'Formato de email inválido';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);
  
  const validateAddressData = useCallback((): boolean => {
    const errors: Record<string, string> = {};
    
    // Validar campos del domicilio
    if (!formData.calle?.trim()) errors.calle = 'La calle es obligatoria';
    if (!formData.numero || formData.numero <= 0) errors.numero = 'El número debe ser mayor a 0';
    if (!formData.codigoPostal?.trim()) errors.codigoPostal = 'El código postal es obligatorio';
    if (!formData.localidad?.trim()) errors.localidad = 'La localidad es obligatoria';
    
    // Validar código postal (4 dígitos)
    if (formData.codigoPostal && !/^\d{4}$/.test(formData.codigoPostal)) {
      errors.codigoPostal = 'El código postal debe tener 4 dígitos';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);
  
  // Manejadores de navegación entre pasos
  const handleNextStep = useCallback(() => {
    if (validatePersonalData()) {
      setFormStep(2);
      
      // Limpiar errores generales al avanzar de paso
      setFormErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.general;
        return newErrors;
      });
    }
  }, [validatePersonalData]);
  
  const handlePrevStep = useCallback(() => {
    setFormStep(1);
    
    // Limpiar errores generales al retroceder
    setFormErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors.general;
      return newErrors;
    });
  }, []);
  
  // Envío de formulario optimizado
  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Si no está autenticado, redirigir a login
    if (!isAuthenticated) {
      loginWithRedirect({
        appState: {
          returnTo: '/registro',
        },
        authorizationParams: {
          screen_hint: 'signup',
          audience: import.meta.env.VITE_AUTH0_AUDIENCE,
          scope: 'openid profile email'
        },
      });
      return;
    }
    
    if (formStep === 1) {
      if (validatePersonalData()) {
        setFormStep(2);
      }
      return;
    }
    
    // Estamos en el paso 2, validar domicilio
    if (!validateAddressData()) {
      return;
    }
    
    try {
      // Limpiar errores previos
      setFormErrors({});
      
      // Mostrar indicador de carga
      setSuccessMessage('Procesando tu registro...');
      
      // Procesar registro
      console.log('Iniciando proceso de registro con datos:', formData);
      const resultado = await registrarUsuario(formData);
      
      console.log('Registro exitoso:', resultado);
      
      // Verificar si el cliente ya existía
      if (resultado.yaExistia) {
        setSuccessMessage('¡Tu perfil ya estaba registrado! Serás redirigido a tu perfil.');
      } 
      // Verificar si hay error en la respuesta (posible error en creación de domicilio)
      else if (resultado.error) {
        console.warn('Registro parcial con advertencia:', resultado.error);
        setSuccessMessage('Registro completado parcialmente. Tu información de perfil fue guardada pero ' + 
          'hubo un problema con tu domicilio. Puedes intentar agregarlo más tarde desde tu perfil.');
      } else {
        setSuccessMessage('¡Registro completado con éxito!');
      }
      
      // Redirigir después de 2 segundos
      setTimeout(() => {
        navigate('/perfil');
      }, 2000);
    } catch (err: any) {
      console.error('Error en registro:', err);
      setSuccessMessage(''); // Limpiar mensaje de éxito si existe
      
      // Extraer mensaje de error para hacerlo más amigable
      let mensajeError = err.message || 'Error al completar el registro';
      
      // Personalizar mensajes de error comunes
      if (mensajeError.includes('Ya existe un usuario')) {
        mensajeError = 'Ya existe un usuario con este nombre o email. Por favor, intenta iniciar sesión.';
      } else if (mensajeError.includes('No se pudo crear o verificar')) {
        mensajeError = 'Hubo un problema al crear tu cuenta. Por favor, intenta nuevamente.';
      } else if (mensajeError.includes('No se pudo obtener un ID de usuario válido')) {
        mensajeError = 'Hubo un problema con tu registro. Inténtalo nuevamente o contacta a soporte si el problema persiste.';
      } else if (mensajeError.includes('No se pudo obtener el token de autenticación')) {
        mensajeError = 'Error de autenticación. Por favor, cierra sesión, vuelve a iniciar sesión e inténtalo nuevamente.';
      } else if (mensajeError.includes('domicilio incompletos')) {
        mensajeError = 'Los datos del domicilio están incompletos. Por favor, revisa todos los campos.';
      } else if (mensajeError.includes('Error de red') || mensajeError.includes('Network Error')) {
        mensajeError = 'Problema de conexión con el servidor. Por favor, verifica tu conexión a internet.';
      } else if (mensajeError.includes('tomó demasiado tiempo') || mensajeError.includes('timeout')) {
        mensajeError = 'La operación está tardando demasiado. Por favor, intenta nuevamente.';
      }
      
      setFormErrors(prev => ({
        ...prev,
        general: mensajeError
      }));
    }
  }, [formStep, validatePersonalData, validateAddressData, isAuthenticated, loginWithRedirect, formData, registrarUsuario, navigate]);
  
  // Renderizar el paso de datos personales
  const renderPersonalDataStep = () => {
    return (
      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-3 text-amber-700 border-b border-amber-200 pb-2">
          Datos Personales
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block mb-2 font-medium text-gray-700">Nombre</label>
            <input
              type="text"
              name="nombre"
              value={formData.nombre || ''}
              onChange={handleChange}
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all text-gray-800 ${
                formErrors.nombre 
                  ? 'border-red-500 bg-red-50' 
                  : 'border-gray-500 bg-gray-50 focus:border-amber-500'
              }`}
              placeholder="Tu nombre"
            />
            {formErrors.nombre && <p className="text-red-500 text-sm mt-1">{formErrors.nombre}</p>}
          </div>
          
          <div>
            <label className="block mb-2 font-medium text-gray-700">Apellido</label>
            <input
              type="text"
              name="apellido"
              value={formData.apellido || ''}
              onChange={handleChange}
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all text-gray-800 ${
                formErrors.apellido 
                  ? 'border-red-500 bg-red-50' 
                  : 'border-gray-500 bg-gray-50 focus:border-amber-500'
              }`}
              placeholder="Tu apellido"
            />
            {formErrors.apellido && <p className="text-red-500 text-sm mt-1">{formErrors.apellido}</p>}
          </div>
          
          <div>
            <label className="block mb-2 font-medium text-gray-700">Teléfono</label>
            <input
              type="text"
              name="telefono"
              value={formData.telefono || ''}
              onChange={handleChange}
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all text-gray-800 ${
                formErrors.telefono 
                  ? 'border-red-500 bg-red-50' 
                  : 'border-gray-500 bg-gray-50 focus:border-amber-500'
              }`}
              placeholder="Tu teléfono"
            />
            {formErrors.telefono && <p className="text-red-500 text-sm mt-1">{formErrors.telefono}</p>}
          </div>
          
          <div>
            <label className="block mb-2 font-medium text-gray-700">Email</label>
            <input
              type="email"
              name="email"
              value={formData.email || ''}
              onChange={handleChange}
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all text-gray-800 ${
                formErrors.email 
                  ? 'border-red-500 bg-red-50' 
                  : 'border-gray-500 bg-gray-50 focus:border-amber-500'
              }`}
              placeholder="tu@email.com"
              disabled={!!user?.email}
            />
            {formErrors.email && <p className="text-red-500 text-sm mt-1">{formErrors.email}</p>}
          </div>
        </div>
        
        <div className="mt-6 text-right">
          <button
            type="button"
            onClick={handleNextStep}
            className="bg-amber-500 hover:bg-amber-600 text-white py-2 px-6 rounded-lg shadow-md transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-opacity-50"
          >
            Siguiente <span className="ml-1">→</span>
          </button>
        </div>
      </div>
    );
  };
  
  // Renderizar el paso de domicilio
  const renderAddressStep = () => {
    return (
      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-3 text-amber-700 border-b border-amber-200 pb-2">
          Domicilio
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block mb-2 font-medium text-gray-700">Calle</label>
            <input
              type="text"
              name="calle"
              value={formData.calle || ''}
              onChange={handleChange}
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all text-gray-800 ${
                formErrors.calle 
                  ? 'border-red-500 bg-red-50' 
                  : 'border-gray-500 bg-gray-50 focus:border-amber-500'
              }`}
              placeholder="Nombre de la calle"
            />
            {formErrors.calle && <p className="text-red-500 text-sm mt-1">{formErrors.calle}</p>}
          </div>
          
          <div>
            <label className="block mb-2 font-medium text-gray-700">Número</label>
            <input
              type="number"
              name="numero"
              value={formData.numero || ''}
              onChange={handleChange}
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all text-gray-800 ${
                formErrors.numero 
                  ? 'border-red-500 bg-red-50' 
                  : 'border-gray-500 bg-gray-50 focus:border-amber-500'
              }`}
              placeholder="123"
            />
            {formErrors.numero && <p className="text-red-500 text-sm mt-1">{formErrors.numero}</p>}
          </div>
          
          <div>
            <label className="block mb-2 font-medium text-gray-700">Código Postal</label>
            <input
              type="text"
              name="codigoPostal"
              value={formData.codigoPostal || ''}
              onChange={handleChange}
              maxLength={4}
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all text-gray-800 ${
                formErrors.codigoPostal 
                  ? 'border-red-500 bg-red-50' 
                  : 'border-gray-500 bg-gray-50 focus:border-amber-500'
              }`}
              placeholder="1234"
            />
            {formErrors.codigoPostal && <p className="text-red-500 text-sm mt-1">{formErrors.codigoPostal}</p>}
          </div>
          
          <div>
            <label className="block mb-2 font-medium text-gray-700">Localidad</label>
            <input
              type="text"
              name="localidad"
              value={formData.localidad || ''}
              onChange={handleChange}
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all text-gray-800 ${
                formErrors.localidad 
                  ? 'border-red-500 bg-red-50' 
                  : 'border-gray-500 bg-gray-50 focus:border-amber-500'
              }`}
              placeholder="Tu localidad"
            />
            {formErrors.localidad && <p className="text-red-500 text-sm mt-1">{formErrors.localidad}</p>}
          </div>
          
          <div>
            <label className="block mb-2 font-medium text-gray-700">
              Número de Departamento <span className="text-sm text-gray-500">(opcional)</span>
            </label>
            <input
              type="number"
              name="numeroDpto"
              value={formData.numeroDpto === undefined ? '' : formData.numeroDpto}
              onChange={handleChange}
              className="w-full p-3 border border-gray-500 bg-gray-50 rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all text-gray-800"
              placeholder="42"
            />
          </div>
          
          <div>
            <label className="block mb-2 font-medium text-gray-700">
              Piso <span className="text-sm text-gray-500">(opcional)</span>
            </label>
            <input
              type="number"
              name="pisoDpto"
              value={formData.pisoDpto === undefined ? '' : formData.pisoDpto}
              onChange={handleChange}
              className="w-full p-3 border border-gray-500 bg-gray-50 rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all text-gray-800"
              placeholder="4"
            />
          </div>
        </div>
        
        <div className="mt-6 flex justify-between">
          <button
            type="button"
            onClick={handlePrevStep}
            className="bg-gray-300 hover:bg-gray-400 text-gray-800 py-2 px-6 rounded-lg shadow-md transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-opacity-50"
          >
            <span className="mr-1">←</span> Atrás
          </button>
          
          <button
            type="submit"
            disabled={isLoading}
            className="bg-amber-500 hover:bg-amber-600 text-white py-2 px-6 rounded-lg shadow-md transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-opacity-50 disabled:bg-gray-400 disabled:transform-none"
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
              'Completar Registro'
            )}
          </button>
        </div>
      </div>
    );
  };
  
  // Si está verificando el usuario, mostrar pantalla de carga
  if (verificandoUsuario) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-white rounded-lg shadow-lg text-center">
        <div className="flex justify-center items-center mb-4">
          <svg className="animate-spin h-10 w-10 text-amber-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
        <p className="text-gray-600">Verificando tu información...</p>
        {intentosVerificacion > 0 && (
          <p className="text-amber-600 mt-2">Reintentando verificación ({intentosVerificacion}/3)...</p>
        )}
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-white rounded-lg shadow-lg">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-amber-700 mb-6">Acceso Requerido</h1>
          <p className="mb-6 text-gray-600">Debes iniciar sesión para completar tu registro</p>
          <button
            onClick={() => 
              loginWithRedirect({
                appState: {
                  returnTo: '/registro',
                },
                authorizationParams: {
                  screen_hint: 'signup',
                  audience: import.meta.env.VITE_AUTH0_AUDIENCE,
                  scope: 'openid profile email'
                },
              })
            }
            className="bg-amber-500 hover:bg-amber-600 text-white py-3 px-6 rounded-lg shadow-md transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-opacity-50"
          >
            Iniciar Sesión / Registrarse
          </button>
        </div>
      </div>
    );
  }
  
  // Si el usuario ya tiene cliente asociado, redirigir (debería hacerse en el useEffect)
  if (tieneClienteAsociado && !verificandoUsuario) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-white rounded-lg shadow-lg text-center">
        <div className="flex justify-center items-center mb-4">
          <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-amber-700 mb-6">¡Ya estás registrado!</h1>
        <p className="mb-6 text-gray-600">Ya has completado tu perfil anteriormente.</p>
        <p className="mb-6 text-gray-600">Serás redirigido a tu perfil en unos segundos...</p>
        <button
          onClick={() => navigate('/perfil')}
          className="bg-amber-500 hover:bg-amber-600 text-white py-3 px-6 rounded-lg shadow-md transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-opacity-50"
        >
          Ver mi Perfil
        </button>
      </div>
    );
  }
  
  return (
    <div className="max-w-3xl mx-auto my-12 p-8 bg-white rounded-lg shadow-lg">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-amber-700 mb-2">Completa tu Registro</h1>
        <p className="text-gray-600">Necesitamos algunos datos para crear tu cuenta en El Buen Sabroso</p>
        
        {/* Indicador de pasos */}
        <div className="flex items-center justify-center mt-6">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
            formStep === 1 ? 'bg-amber-500 text-white' : 'bg-amber-200 text-amber-700'
          }`}>
            1
          </div>
          <div className={`h-1 w-16 ${formStep === 1 ? 'bg-gray-300' : 'bg-amber-500'}`}></div>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
            formStep === 2 ? 'bg-amber-500 text-white' : 'bg-amber-200 text-amber-700'
          }`}>
            2
          </div>
        </div>
        <div className="flex justify-center mt-1 text-sm">
          <span className={`w-24 text-center ${formStep === 1 ? 'text-amber-700 font-medium' : 'text-gray-500'}`}>
            Datos Personales
          </span>
          <span className={`w-24 text-center ${formStep === 2 ? 'text-amber-700 font-medium' : 'text-gray-500'}`}>
            Domicilio
          </span>
        </div>
      </div>
      
      {successMessage && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-6 flex items-start">
          <svg className="h-5 w-5 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          <span>{successMessage}</span>
        </div>
      )}
      
      {userProviderError && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6 flex items-start">
          <svg className="h-5 w-5 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span>{userProviderError}</span>
        </div>
      )}
      
      {formErrors.general && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6 flex items-start">
          <svg className="h-5 w-5 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span>{formErrors.general}</span>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg border border-gray-200">
        {formStep === 1 ? renderPersonalDataStep() : renderAddressStep()}
      </form>
      
      {user && (
        <div className="mt-6 text-center text-sm text-gray-500">
          Registrándote como: <span className="font-semibold">{user.email}</span>
        </div>
      )}
    </div>
  );
};

export default RegistroView;
