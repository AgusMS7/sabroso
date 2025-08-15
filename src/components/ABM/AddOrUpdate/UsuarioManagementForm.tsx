import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useAuth0Enhanced } from '../../Auth0/Auth0ProviderWithNavigate';
import {
  faSave,
  faArrowLeft,
  faUser,
  faIdCard,
  faUserTag,
  faUsers,
  faEnvelope,
  faPhone,
  faBirthdayCake,
  faTruck,
  faCalendar,
  faInfoCircle,
  faExclamationTriangle,
  faCrown,
  faUserCheck
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { notify } from '../../Toast/ToastAlert';
import UsuarioManagementService from '../../../API/Services/UsuarioManagementService';
import {
  CreateUsuarioCompletoDto,
  UpdateUsuarioCompletoDto,
  UsuarioCompletoDto,
  SystemRole,
  ClienteInfo,
  DeliveryInfo
} from '../../../Interfaces/ABM/Usuario';

const roleDisplayNames = {
  [SystemRole.ADMINISTRADOR]: 'Administrador',
  [SystemRole.CAJERO]: 'Cajero',
  [SystemRole.COCINERO]: 'Cocinero',
  [SystemRole.DELIVERY]: 'Delivery',
  [SystemRole.CLIENTE]: 'Cliente'
};

interface FormData {
  // Datos básicos del usuario
  auth0Id: string;
  username: string;
  role: SystemRole;
  
  // Datos adicionales para cliente
  clienteInfo: {
    nombre: string;
    apellido: string;
    telefono: string;
    email: string;
    fechaNacimiento: string;
  };
  
  // Datos adicionales para delivery
  deliveryInfo: {
    nombre: string;
    apellido: string;
    telefono: string;
    dni: string;
    email: string;
    estado: 'DISPONIBLE' | 'OCUPADO' | 'INACTIVO';
    vehiculo: string;
    patente: string;
    fechaInicio: string;
  };
}

const initialFormData: FormData = {
  auth0Id: '',
  username: '',
  role: SystemRole.CLIENTE,
  clienteInfo: {
    nombre: '',
    apellido: '',
    telefono: '',
    email: '',
    fechaNacimiento: ''
  },
  deliveryInfo: {
    nombre: '',
    apellido: '',
    telefono: '',
    dni: '',
    email: '',
    estado: 'DISPONIBLE',
    vehiculo: '',
    patente: '',
    fechaInicio: new Date().toISOString().split('T')[0]
  }
};

export const UsuarioManagementForm = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getAccessTokenSilently } = useAuth0Enhanced();
  const isEditing = !!id;

  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [originalData, setOriginalData] = useState<UsuarioCompletoDto | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(isEditing);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isEditing && id) {
      fetchUsuarioData(id);
    }
  }, [id, isEditing]);

  const fetchUsuarioData = async (userId: string) => {
    setIsLoadingData(true);
    try {
      const token = await getAccessTokenSilently();
      const usuario = await UsuarioManagementService.getUsuarioCompleto(userId, token);
      setOriginalData(usuario);
      
      setFormData({
        auth0Id: usuario.auth0Id,
        username: usuario.username,
        role: usuario.role,
        clienteInfo: {
          nombre: usuario.clienteInfo?.nombre || '',
          apellido: usuario.clienteInfo?.apellido || '',
          telefono: usuario.clienteInfo?.telefono || '',
          email: usuario.clienteInfo?.email || '',
          fechaNacimiento: usuario.clienteInfo?.fechaNacimiento || ''
        },
        deliveryInfo: {
          nombre: usuario.deliveryInfo?.nombre || '',
          apellido: usuario.deliveryInfo?.apellido || '',
          telefono: usuario.deliveryInfo?.telefono || '',
          dni: usuario.deliveryInfo?.dni || '',
          email: usuario.deliveryInfo?.email || '',
          estado: usuario.deliveryInfo?.estado || 'DISPONIBLE',
          vehiculo: usuario.deliveryInfo?.vehiculo || '',
          patente: usuario.deliveryInfo?.patente || '',
          fechaInicio: usuario.deliveryInfo?.fechaInicio || new Date().toISOString().split('T')[0]
        }
      });
    } catch (error) {
      console.error('❌ Error al cargar datos del usuario:', error);
      notify('Error al cargar los datos del usuario', 'error');
      navigate('/employee/ABM/Usuarios');
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleInputChange = (field: string, value: any, section?: string) => {
    setFormData(prev => {
      if (section) {
        return {
          ...prev,
          [section]: {
            ...prev[section as keyof FormData],
            [field]: value
          }
        };
      }
      return {
        ...prev,
        [field]: value
      };
    });
    
    // Limpiar error del campo
    if (errors[`${section ? section + '.' : ''}${field}`]) {
      setErrors(prev => ({
        ...prev,
        [`${section ? section + '.' : ''}${field}`]: ''
      }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Validaciones básicas
    if (!formData.auth0Id.trim()) {
      newErrors['auth0Id'] = 'El Auth0 ID es requerido';
    } else if (!formData.auth0Id.includes('|')) {
      newErrors['auth0Id'] = 'Formato inválido. Debe contener el provider (ej: auth0|123...)';
    }

    if (!formData.username.trim()) {
      newErrors['username'] = 'El username es requerido';
    } else if (formData.username.length < 3) {
      newErrors['username'] = 'El username debe tener al menos 3 caracteres';
    }

    // Validaciones específicas por rol
    if (formData.role === SystemRole.CLIENTE) {
      if (formData.clienteInfo.nombre && formData.clienteInfo.nombre.length < 2) {
        newErrors['clienteInfo.nombre'] = 'El nombre debe tener al menos 2 caracteres';
      }
      if (formData.clienteInfo.apellido && formData.clienteInfo.apellido.length < 2) {
        newErrors['clienteInfo.apellido'] = 'El apellido debe tener al menos 2 caracteres';
      }
      if (formData.clienteInfo.email && !/^[^@]+@[^@]+\.[^@]+$/.test(formData.clienteInfo.email)) {
        newErrors['clienteInfo.email'] = 'Email inválido';
      }
      if (formData.clienteInfo.telefono && !/^[\d\s\-\+\(\)]+$/.test(formData.clienteInfo.telefono)) {
        newErrors['clienteInfo.telefono'] = 'Teléfono inválido';
      }
    }

    if (formData.role === SystemRole.DELIVERY) {
      if (!formData.deliveryInfo.nombre.trim()) {
        newErrors['deliveryInfo.nombre'] = 'El nombre es requerido para delivery';
      }
      if (!formData.deliveryInfo.apellido.trim()) {
        newErrors['deliveryInfo.apellido'] = 'El apellido es requerido para delivery';
      }
      if (!formData.deliveryInfo.dni.trim()) {
        newErrors['deliveryInfo.dni'] = 'El DNI es requerido para delivery';
      } else if (!/^[\d]{7,8}$/.test(formData.deliveryInfo.dni)) {
        newErrors['deliveryInfo.dni'] = 'DNI inválido (7-8 dígitos)';
      }
      if (!formData.deliveryInfo.email.trim()) {
        newErrors['deliveryInfo.email'] = 'El email es requerido para delivery';
      } else if (!/^[^@]+@[^@]+\.[^@]+$/.test(formData.deliveryInfo.email)) {
        newErrors['deliveryInfo.email'] = 'Email inválido';
      }
      if (!formData.deliveryInfo.telefono.trim()) {
        newErrors['deliveryInfo.telefono'] = 'El teléfono es requerido para delivery';
      }
      if (!formData.deliveryInfo.fechaInicio) {
        newErrors['deliveryInfo.fechaInicio'] = 'La fecha de inicio es requerida';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      notify('Por favor, corrija los errores en el formulario', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const token = await getAccessTokenSilently();

      if (isEditing && id) {
        // Actualizar usuario existente
        const updateData: UpdateUsuarioCompletoDto = {
          username: formData.username !== originalData?.username ? formData.username : undefined,
          role: formData.role !== originalData?.role ? formData.role : undefined
        };

        // Agregar información adicional según el rol
        if (formData.role === SystemRole.CLIENTE) {
          const hasClienteChanges = formData.clienteInfo.nombre || formData.clienteInfo.apellido || 
                                   formData.clienteInfo.email || formData.clienteInfo.telefono ||
                                   formData.clienteInfo.fechaNacimiento;
          if (hasClienteChanges) {
            updateData.clienteInfo = formData.clienteInfo;
          }
        } else if (formData.role === SystemRole.DELIVERY) {
          updateData.deliveryInfo = formData.deliveryInfo;
        }

        await UsuarioManagementService.updateUsuarioCompleto(id, updateData, token);
        notify('Usuario actualizado exitosamente', 'success');
      } else {
        // Crear nuevo usuario
        const createData: CreateUsuarioCompletoDto = {
          auth0Id: formData.auth0Id,
          username: formData.username,
          role: formData.role
        };

        // Agregar información adicional según el rol
        if (formData.role === SystemRole.CLIENTE) {
          const hasClienteInfo = formData.clienteInfo.nombre || formData.clienteInfo.apellido ||
                                 formData.clienteInfo.email || formData.clienteInfo.telefono ||
                                 formData.clienteInfo.fechaNacimiento;
          if (hasClienteInfo) {
            createData.clienteInfo = formData.clienteInfo;
          }
        } else if (formData.role === SystemRole.DELIVERY) {
          createData.deliveryInfo = formData.deliveryInfo;
        }

        await UsuarioManagementService.createUsuarioCompleto(createData, token);
        notify('Usuario creado exitosamente', 'success');
      }

      navigate('/employee/ABM/Usuarios');
    } catch (error: any) {
      console.error('❌ Error al guardar usuario:', error);
      const errorMessage = error?.response?.data?.message || error?.message || 'Error desconocido';
      notify(`Error al ${isEditing ? 'actualizar' : 'crear'} usuario: ${errorMessage}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const renderRoleSpecificFields = () => {
    if (formData.role === SystemRole.CLIENTE) {
      return (
        <div className="rounded-lg bg-green-500/10 border border-green-500/20 p-6">
          <h3 className="mb-4 flex items-center text-lg font-semibold text-text-dark-primary">
            <FontAwesomeIcon icon={faUser} className="mr-2 text-green-400" />
            Información del Cliente (Opcional)
          </h3>
          
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                Nombre
              </label>
              <input
                type="text"
                value={formData.clienteInfo.nombre}
                onChange={(e) => handleInputChange('nombre', e.target.value, 'clienteInfo')}
                className={`w-full rounded-lg border ${errors['clienteInfo.nombre'] ? 'border-red-500' : 'border-border-dark-subtle'} bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan`}
                placeholder="Nombre del cliente"
              />
              {errors['clienteInfo.nombre'] && (
                <p className="mt-1 text-sm text-red-400">{errors['clienteInfo.nombre']}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                Apellido
              </label>
              <input
                type="text"
                value={formData.clienteInfo.apellido}
                onChange={(e) => handleInputChange('apellido', e.target.value, 'clienteInfo')}
                className={`w-full rounded-lg border ${errors['clienteInfo.apellido'] ? 'border-red-500' : 'border-border-dark-subtle'} bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan`}
                placeholder="Apellido del cliente"
              />
              {errors['clienteInfo.apellido'] && (
                <p className="mt-1 text-sm text-red-400">{errors['clienteInfo.apellido']}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                Email
              </label>
              <div className="relative">
                <FontAwesomeIcon icon={faEnvelope} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dark-secondary" />
                <input
                  type="email"
                  value={formData.clienteInfo.email}
                  onChange={(e) => handleInputChange('email', e.target.value, 'clienteInfo')}
                  className={`w-full rounded-lg border ${errors['clienteInfo.email'] ? 'border-red-500' : 'border-border-dark-subtle'} bg-dark-primary px-4 py-3 pl-10 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan`}
                  placeholder="cliente@email.com"
                />
              </div>
              {errors['clienteInfo.email'] && (
                <p className="mt-1 text-sm text-red-400">{errors['clienteInfo.email']}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                Teléfono
              </label>
              <div className="relative">
                <FontAwesomeIcon icon={faPhone} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dark-secondary" />
                <input
                  type="tel"
                  value={formData.clienteInfo.telefono}
                  onChange={(e) => handleInputChange('telefono', e.target.value, 'clienteInfo')}
                  className={`w-full rounded-lg border ${errors['clienteInfo.telefono'] ? 'border-red-500' : 'border-border-dark-subtle'} bg-dark-primary px-4 py-3 pl-10 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan`}
                  placeholder="+54 123 456 7890"
                />
              </div>
              {errors['clienteInfo.telefono'] && (
                <p className="mt-1 text-sm text-red-400">{errors['clienteInfo.telefono']}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                Fecha de Nacimiento
              </label>
              <div className="relative">
                <FontAwesomeIcon icon={faBirthdayCake} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dark-secondary" />
                <input
                  type="date"
                  value={formData.clienteInfo.fechaNacimiento}
                  onChange={(e) => handleInputChange('fechaNacimiento', e.target.value, 'clienteInfo')}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 pl-10 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                />
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (formData.role === SystemRole.DELIVERY) {
      return (
        <div className="rounded-lg bg-yellow-500/10 border border-yellow-500/20 p-6">
          <h3 className="mb-4 flex items-center text-lg font-semibold text-text-dark-primary">
            <FontAwesomeIcon icon={faTruck} className="mr-2 text-yellow-400" />
            Información del Delivery (Requerido)
          </h3>
          
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                Nombre *
              </label>
              <input
                type="text"
                value={formData.deliveryInfo.nombre}
                onChange={(e) => handleInputChange('nombre', e.target.value, 'deliveryInfo')}
                className={`w-full rounded-lg border ${errors['deliveryInfo.nombre'] ? 'border-red-500' : 'border-border-dark-subtle'} bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan`}
                placeholder="Nombre del delivery"
                required
              />
              {errors['deliveryInfo.nombre'] && (
                <p className="mt-1 text-sm text-red-400">{errors['deliveryInfo.nombre']}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                Apellido *
              </label>
              <input
                type="text"
                value={formData.deliveryInfo.apellido}
                onChange={(e) => handleInputChange('apellido', e.target.value, 'deliveryInfo')}
                className={`w-full rounded-lg border ${errors['deliveryInfo.apellido'] ? 'border-red-500' : 'border-border-dark-subtle'} bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan`}
                placeholder="Apellido del delivery"
                required
              />
              {errors['deliveryInfo.apellido'] && (
                <p className="mt-1 text-sm text-red-400">{errors['deliveryInfo.apellido']}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                DNI *
              </label>
              <input
                type="text"
                value={formData.deliveryInfo.dni}
                onChange={(e) => handleInputChange('dni', e.target.value.replace(/\D/g, ''), 'deliveryInfo')}
                className={`w-full rounded-lg border ${errors['deliveryInfo.dni'] ? 'border-red-500' : 'border-border-dark-subtle'} bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan`}
                placeholder="12345678"
                maxLength={8}
                required
              />
              {errors['deliveryInfo.dni'] && (
                <p className="mt-1 text-sm text-red-400">{errors['deliveryInfo.dni']}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                Email *
              </label>
              <div className="relative">
                <FontAwesomeIcon icon={faEnvelope} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dark-secondary" />
                <input
                  type="email"
                  value={formData.deliveryInfo.email}
                  onChange={(e) => handleInputChange('email', e.target.value, 'deliveryInfo')}
                  className={`w-full rounded-lg border ${errors['deliveryInfo.email'] ? 'border-red-500' : 'border-border-dark-subtle'} bg-dark-primary px-4 py-3 pl-10 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan`}
                  placeholder="delivery@email.com"
                  required
                />
              </div>
              {errors['deliveryInfo.email'] && (
                <p className="mt-1 text-sm text-red-400">{errors['deliveryInfo.email']}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                Teléfono *
              </label>
              <div className="relative">
                <FontAwesomeIcon icon={faPhone} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dark-secondary" />
                <input
                  type="tel"
                  value={formData.deliveryInfo.telefono}
                  onChange={(e) => handleInputChange('telefono', e.target.value, 'deliveryInfo')}
                  className={`w-full rounded-lg border ${errors['deliveryInfo.telefono'] ? 'border-red-500' : 'border-border-dark-subtle'} bg-dark-primary px-4 py-3 pl-10 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan`}
                  placeholder="+54 123 456 7890"
                  required
                />
              </div>
              {errors['deliveryInfo.telefono'] && (
                <p className="mt-1 text-sm text-red-400">{errors['deliveryInfo.telefono']}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                Estado
              </label>
              <select
                value={formData.deliveryInfo.estado}
                onChange={(e) => handleInputChange('estado', e.target.value as 'DISPONIBLE' | 'OCUPADO' | 'INACTIVO', 'deliveryInfo')}
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
              >
                <option value="DISPONIBLE">Disponible</option>
                <option value="OCUPADO">Ocupado</option>
                <option value="INACTIVO">Inactivo</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                Vehículo
              </label>
              <input
                type="text"
                value={formData.deliveryInfo.vehiculo}
                onChange={(e) => handleInputChange('vehiculo', e.target.value, 'deliveryInfo')}
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                placeholder="Moto Honda CB 150"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                Patente
              </label>
              <input
                type="text"
                value={formData.deliveryInfo.patente}
                onChange={(e) => handleInputChange('patente', e.target.value.toUpperCase(), 'deliveryInfo')}
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                placeholder="ABC123"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                Fecha de Inicio *
              </label>
              <div className="relative">
                <FontAwesomeIcon icon={faCalendar} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dark-secondary" />
                <input
                  type="date"
                  value={formData.deliveryInfo.fechaInicio}
                  onChange={(e) => handleInputChange('fechaInicio', e.target.value, 'deliveryInfo')}
                  className={`w-full rounded-lg border ${errors['deliveryInfo.fechaInicio'] ? 'border-red-500' : 'border-border-dark-subtle'} bg-dark-primary px-4 py-3 pl-10 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan`}
                  required
                />
              </div>
              {errors['deliveryInfo.fechaInicio'] && (
                <p className="mt-1 text-sm text-red-400">{errors['deliveryInfo.fechaInicio']}</p>
              )}
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  if (isLoadingData) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8 shadow-card-dark">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando datos del usuario...</p>
      </div>
    );
  }

  return (
    <div className="font-body min-h-screen bg-dark-primary py-8 sm:py-12 lg:py-16">
      <div className="container mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="mb-2 flex items-center text-3xl font-bold text-text-dark-primary">
              <FontAwesomeIcon icon={faUsers} className="mr-3 text-accent-cyan" />
              {isEditing ? 'Editar Usuario' : 'Nuevo Usuario'}
            </h1>
            <p className="text-text-dark-secondary">
              {isEditing 
                ? 'Modifica los datos del usuario y su información adicional'
                : 'Crea un nuevo usuario en el sistema con sus datos específicos según el rol'
              }
            </p>
          </div>
          <Button
            type="button"
            content={
              <>
                <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
                Volver
              </>
            }
            callback={() => navigate('/employee/ABM/Usuarios')}
            className="bg-dark-hover hover:bg-dark-hover-strong text-text-dark-secondary"
          />
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Información básica del usuario */}
          <div className="rounded-xl bg-dark-surface p-6 shadow-card-dark">
            <h2 className="mb-6 flex items-center text-xl font-semibold text-text-dark-primary">
              <FontAwesomeIcon icon={faUser} className="mr-2 text-accent-cyan" />
              Información Básica del Usuario
            </h2>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                  <FontAwesomeIcon icon={faIdCard} className="mr-2 text-accent-cyan" />
                  Auth0 ID *
                </label>
                <input
                  type="text"
                  value={formData.auth0Id}
                  onChange={(e) => handleInputChange('auth0Id', e.target.value)}
                  disabled={isEditing}
                  className={`w-full rounded-lg border ${errors['auth0Id'] ? 'border-red-500' : 'border-border-dark-subtle'} bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan ${isEditing ? 'opacity-60 cursor-not-allowed' : ''}`}
                  placeholder="auth0|1234567890abcdef"
                  required
                />
                {errors['auth0Id'] && (
                  <p className="mt-1 text-sm text-red-400">{errors['auth0Id']}</p>
                )}
                {isEditing && (
                  <p className="mt-1 text-xs text-text-dark-secondary">
                    <FontAwesomeIcon icon={faInfoCircle} className="mr-1" />
                    El Auth0 ID no se puede modificar
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                  <FontAwesomeIcon icon={faUser} className="mr-2 text-accent-cyan" />
                  Username *
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => handleInputChange('username', e.target.value)}
                  className={`w-full rounded-lg border ${errors['username'] ? 'border-red-500' : 'border-border-dark-subtle'} bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan`}
                  placeholder="usuario123"
                  required
                />
                {errors['username'] && (
                  <p className="mt-1 text-sm text-red-400">{errors['username']}</p>
                )}
              </div>

              <div className="lg:col-span-2">
                <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                  <FontAwesomeIcon icon={faUserTag} className="mr-2 text-accent-cyan" />
                  Rol del Usuario *
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => handleInputChange('role', e.target.value as SystemRole)}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-3 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                  required
                >
                  {Object.entries(roleDisplayNames).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                
                {(formData.role === SystemRole.ADMINISTRADOR || formData.role === SystemRole.CAJERO || formData.role === SystemRole.COCINERO) && (
                  <div className="mt-3 rounded-lg bg-blue-500/10 border border-blue-500/20 p-3">
                    <p className="flex items-center text-sm text-blue-400">
                      <FontAwesomeIcon icon={faInfoCircle} className="mr-2" />
                      Los roles {formData.role === SystemRole.ADMINISTRADOR ? 'Administrador' : (formData.role === SystemRole.CAJERO ? 'Cajero' : 'Cocinero')} no requieren información adicional.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Información específica por rol */}
          {renderRoleSpecificFields()}

          {/* Botones de acción */}
          <div className="flex flex-col gap-4 border-t border-border-dark-subtle pt-6 sm:flex-row">
            <Button
              type="submit"
              content={
                isLoading ? (
                  <>
                    <MoonLoader size={16} color="#000" className="mr-2" />
                    {isEditing ? 'Actualizando...' : 'Creando...'}
                  </>
                ) : (
                  <>
                    <FontAwesomeIcon icon={faSave} className="mr-2" />
                    {isEditing ? 'Actualizar Usuario' : 'Crear Usuario'}
                  </>
                )
              }
              disabled={isLoading}
              className="flex-1 bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
            />
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
                  Cancelar
                </>
              }
              callback={() => navigate('/employee/ABM/Usuarios')}
              disabled={isLoading}
              className="bg-dark-hover hover:bg-dark-hover-strong flex-1 text-text-dark-secondary disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
            />
          </div>
        </form>
      </div>
    </div>
  );
};

export default UsuarioManagementForm;
