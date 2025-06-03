import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import UsuarioService from '../../../API/Requests/UsuarioRequests/UsuarioService';
import {
  UsuarioDto,
  CreateUsuarioDto,
  UpdateUsuarioDto,
  SystemRole,
} from '../../../Interfaces/ABM/Usuario';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { ClipLoader, MoonLoader } from 'react-spinners';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../../Utils/NavigationUtils';

interface UsuarioFormData {
  auth0Id: string; // Requerido para creación, no editable después
  username: string;
  email: string;
  nombre?: string;
  apellido?: string;
  role: SystemRole;
  activo: boolean;
}

const initialUsuarioFormData: UsuarioFormData = {
  auth0Id: '',
  username: '',
  email: '',
  nombre: '',
  apellido: '',
  role: SystemRole.EMPLEADO, // Default role
  activo: true,
};

export const UsuarioAddOrUpdate = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [formData, setFormData] = useState<UsuarioFormData>(initialUsuarioFormData);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      setIsLoadingPage(true);
      const fetchUsuario = async () => {
        try {
          const data = await UsuarioService.getUsuarioById(id);
          setFormData({
            auth0Id: data.auth0Id,
            username: data.username,
            email: data.email,
            nombre: data.nombre || '',
            apellido: data.apellido || '',
            role: data.role,
            activo: data.activo,
          });
        } catch (err) {
          const axiosError = err as AxiosError;
          const errorMsg = axiosError.response?.data?.message || axiosError.message || 'Error al cargar datos del usuario.';
          setError(errorMsg);
          notify(errorMsg, 'error');
          setTimeout(() => navigate('/employee/ABM/Usuarios'), DELAYED_REDIRECT_COMMON_TIME);
        } finally {
          setIsLoadingPage(false);
        }
      };
      fetchUsuario();
    } else {
      setFormData(initialUsuarioFormData); // Reset for new user
    }
  }, [id, navigate]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      if (id) {
        const updatePayload: UpdateUsuarioDto = {
          username: formData.username,
          email: formData.email,
          nombre: formData.nombre,
          apellido: formData.apellido,
          role: formData.role,
          activo: formData.activo,
        };
        await UsuarioService.updateUsuario(id, updatePayload);
        notify('Usuario actualizado correctamente', 'success');
      } else {
        const createPayload: CreateUsuarioDto = {
          auth0Id: formData.auth0Id,
          username: formData.username,
          email: formData.email,
          nombre: formData.nombre,
          apellido: formData.apellido,
          role: formData.role,
          // 'activo' generalmente se maneja en backend por defecto o se puede añadir aquí si es necesario
        };
        await UsuarioService.createUsuario(createPayload);
        notify('Usuario creado correctamente', 'success');
      }
      setTimeout(() => {
        navigate('/employee/ABM/Usuarios'); 
      }, DELAYED_REDIRECT_COMMON_TIME);

    } catch (err) {
      const axiosError = err as AxiosError;
      const errorMsg = axiosError.response?.data?.message || axiosError.message || 'Error al guardar el usuario.';
      setError(errorMsg);
      notify(errorMsg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingPage) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-dark-primary">
        <MoonLoader size={60} color="#00E0FF" />
        <p className="ml-4 text-text-dark-primary text-lg">Cargando datos del usuario...</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary py-8 sm:py-12 lg:py-16 min-h-screen font-body">
      <div className="mx-auto max-w-screen-md px-4 md:px-8">
        <div className="bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
          <div className="mb-6 md:mb-8">
            <h2 className="text-center sm:text-left text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
              {id ? 'Editar Usuario' : 'Nuevo Usuario'}
            </h2>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-500/10 border border-red-500/30 text-red-300 rounded-md">
              <p>{error}</p>
            </div>
          )}

          <form
            className={`grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 items-start text-text-dark-secondary`}
            onSubmit={handleSubmit}
          >
            {/* Auth0 ID (solo para creación, no editable) */}
            {!id && (
              <>
                <label htmlFor="auth0Id" className="sm:col-span-2 sm:text-right text-sm font-medium self-center">Auth0 ID</label>
                <input
                  name="auth0Id"
                  id="auth0Id"
                  type="text"
                  placeholder="ID de Auth0 del usuario"
                  className="sm:col-span-2 w-full input-form-style"
                  onChange={handleInputChange}
                  value={formData.auth0Id}
                  required={!id} // Requerido solo en creación
                  readOnly={!!id} // No editable
                />
              </>
            )}
             <label htmlFor="username" className="sm:col-span-1 sm:text-right text-sm font-medium self-center">Username</label>
            <input
              name="username"
              id="username"
              type="text"
              placeholder="Nombre de usuario (login)"
              className="sm:col-span-1 w-full input-form-style"
              onChange={handleInputChange}
              value={formData.username}
              required
            />

            <label htmlFor="email" className="sm:col-span-1 sm:text-right text-sm font-medium self-center">Email</label>
            <input
              name="email"
              id="email"
              type="email"
              placeholder="correo@ejemplo.com"
              className="sm:col-span-1 w-full input-form-style"
              onChange={handleInputChange}
              value={formData.email}
              required
            />

            <label htmlFor="nombre" className="sm:col-span-1 sm:text-right text-sm font-medium self-center">Nombre</label>
            <input
              name="nombre"
              id="nombre"
              type="text"
              placeholder="Nombre de pila"
              className="sm:col-span-1 w-full input-form-style"
              onChange={handleInputChange}
              value={formData.nombre || ''}
            />

            <label htmlFor="apellido" className="sm:col-span-1 sm:text-right text-sm font-medium self-center">Apellido</label>
            <input
              name="apellido"
              id="apellido"
              type="text"
              placeholder="Apellido del usuario"
              className="sm:col-span-1 w-full input-form-style"
              onChange={handleInputChange}
              value={formData.apellido || ''}
            />

            <label htmlFor="role" className="sm:col-span-1 sm:text-right text-sm font-medium self-center">Rol</label>
            <select
              name="role"
              id="role"
              className="sm:col-span-1 w-full input-form-style"
              value={formData.role}
              onChange={handleInputChange}
              required
            >
              {Object.values(SystemRole).map(role => (
                <option key={role} value={role}>{role.replace('_', ' ')}</option>
              ))}
            </select>
            
            {id && (
                <>
                    <label htmlFor="activo" className="sm:col-span-1 sm:text-right text-sm font-medium self-center">Estado</label>
                    <div className="sm:col-span-1 flex items-center">
                        <input 
                            type="checkbox" 
                            name="activo" 
                            id="activo"
                            className="h-4 w-4 rounded border-gray-300 text-accent-cyan focus:ring-accent-cyan mr-2"
                            checked={formData.activo}
                            onChange={handleInputChange}
                        />
                        <label htmlFor="activo" className="text-sm font-medium">Usuario Activo</label>
                    </div>
                </>
            )}

            {/* Botones de Acción */}
            <div className="sm:col-span-2 flex flex-col sm:flex-row justify-end items-center gap-3 pt-4 border-t border-border-dark-subtle/50 mt-6">
              <Button
                type="button"
                content="Cancelar"
                callback={() => navigate('/employee/ABM/Usuarios')}
                className="w-full sm:w-auto bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70 px-6 py-2.5 rounded-lg shadow-sm hover:shadow-md transition-all text-sm font-medium"
              />
              <Button
                type="submit"
                content={isSubmitting ? <ClipLoader size={20} color="#121212" /> : (id ? 'Actualizar Usuario' : 'Crear Usuario')}
                disabled={isSubmitting || isLoadingPage}
                className="w-full sm:w-auto bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all text-sm font-semibold flex items-center justify-center"
              />
            </div>
          </form>
        </div>
      </div>
      <ToastAlert />
      <style jsx>{`
        .input-form-style {
            @apply w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all;
        }
      `}</style>
    </div>
  );
}; 