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
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser, faUserTag, faKey, faInfoCircle } from '@fortawesome/free-solid-svg-icons';

interface UsuarioFormData {
  auth0Id: string;
  username: string;
  role: SystemRole;
}

const initialUsuarioFormData: UsuarioFormData = {
  auth0Id: '',
  username: '',
  role: SystemRole.CLIENTE,
};

export const UsuarioAddOrUpdate = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [formData, setFormData] = useState<UsuarioFormData>(initialUsuarioFormData);
  const [originalData, setOriginalData] = useState<UsuarioFormData>(initialUsuarioFormData);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = !!id;

  useEffect(() => {
    if (id) {
      setIsLoadingPage(true);
      const fetchUsuario = async () => {
        try {
          const data = await UsuarioService.getUsuarioById(id);
          const userData = {
            auth0Id: data.auth0Id,
            username: data.username,
            role: data.role,
          };
          setFormData(userData);
          setOriginalData(userData);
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
      setFormData(initialUsuarioFormData);
      setOriginalData(initialUsuarioFormData);
    }
  }, [id, navigate]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      if (isEditing) {
        // En modo edición, solo enviamos el rol si cambió
        const updatePayload: UpdateUsuarioDto = {
          role: formData.role,
        };
        await UsuarioService.updateUsuario(id, updatePayload);
        notify('Rol del usuario actualizado correctamente', 'success');
      } else {
        // En modo creación, enviamos todos los campos
        const createPayload: CreateUsuarioDto = {
          auth0Id: formData.auth0Id,
          username: formData.username,
          role: formData.role,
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

  const hasChanges = isEditing && formData.role !== originalData.role;
  const canSubmit = isEditing ? hasChanges : (formData.auth0Id && formData.username && formData.role);

  if (isLoadingPage) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen bg-dark-primary">
        <MoonLoader size={60} color="#00E0FF" />
        <p className="ml-4 text-text-dark-primary text-lg mt-4">Cargando datos del usuario...</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary py-8 sm:py-12 lg:py-16 min-h-screen font-body">
      <div className="mx-auto max-w-screen-md px-4 md:px-8">
        <div className="bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
          <div className="mb-6 md:mb-8">
            <h2 className="text-center sm:text-left text-2xl lg:text-3xl font-display font-bold text-text-dark-primary flex items-center">
              <FontAwesomeIcon icon={faUser} className="mr-3 text-accent-cyan" />
              {isEditing ? 'Editar Usuario' : 'Nuevo Usuario'}
            </h2>
            {isEditing && (
              <p className="text-text-dark-secondary mt-2 flex items-center">
                <FontAwesomeIcon icon={faInfoCircle} className="mr-2 text-accent-yellow" />
                Como administrador, solo puedes modificar el rol del usuario
              </p>
            )}
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 text-red-300 rounded-lg">
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Auth0 ID */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <label htmlFor="auth0Id" className="text-sm font-medium text-text-dark-secondary flex items-center">
                <FontAwesomeIcon icon={faKey} className="mr-2 text-accent-cyan" />
                Auth0 ID
              </label>
              <div className="md:col-span-2">
                <input
                  name="auth0Id"
                  id="auth0Id"
                  type="text"
                  placeholder={isEditing ? "" : "ID de Auth0 del usuario"}
                  className="w-full input-form-style"
                  onChange={handleInputChange}
                  value={formData.auth0Id}
                  required={!isEditing}
                  readOnly={isEditing}
                />
                {isEditing && (
                  <p className="text-xs text-text-dark-secondary mt-1">Campo de solo lectura</p>
                )}
              </div>
            </div>

            {/* Username */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <label htmlFor="username" className="text-sm font-medium text-text-dark-secondary flex items-center">
                <FontAwesomeIcon icon={faUser} className="mr-2 text-accent-cyan" />
                Username
              </label>
              <div className="md:col-span-2">
                <input
                  name="username"
                  id="username"
                  type="text"
                  placeholder={isEditing ? "" : "Nombre de usuario único"}
                  className="w-full input-form-style"
                  onChange={handleInputChange}
                  value={formData.username}
                  required={!isEditing}
                  readOnly={isEditing}
                />
                {isEditing && (
                  <p className="text-xs text-text-dark-secondary mt-1">Campo de solo lectura</p>
                )}
              </div>
            </div>

            {/* Rol */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <label htmlFor="role" className="text-sm font-medium text-text-dark-secondary flex items-center">
                <FontAwesomeIcon icon={faUserTag} className="mr-2 text-accent-cyan" />
                Rol *
              </label>
              <div className="md:col-span-2">
                <select
                  name="role"
                  id="role"
                  className="w-full input-form-style"
                  value={formData.role}
                  onChange={handleInputChange}
                  required
                >
                  {Object.values(SystemRole).map(role => (
                    <option key={role} value={role}>
                      {role.replace('_', ' ').toUpperCase()}
                    </option>
                  ))}
                </select>
                {isEditing && (
                  <p className="text-xs text-accent-cyan mt-1">Este es el único campo que puedes modificar</p>
                )}
              </div>
            </div>

            {/* Botones de Acción */}
            <div className="flex flex-col sm:flex-row justify-end items-center gap-3 pt-6 border-t border-border-dark-subtle/50 mt-8">
              <Button
                type="button"
                content="Cancelar"
                callback={() => navigate('/employee/ABM/Usuarios')}
                className="w-full sm:w-auto bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70 px-6 py-2.5 rounded-lg shadow-sm hover:shadow-md transition-all text-sm font-medium border border-border-dark-subtle"
              />
              <Button
                type="submit"
                content={
                  isSubmitting ? (
                    <ClipLoader size={20} color="#121212" />
                  ) : isEditing ? (
                    'Actualizar Rol'
                  ) : (
                    'Crear Usuario'
                  )
                }
                disabled={isSubmitting || isLoadingPage || (isEditing && !hasChanges) || (!isEditing && !canSubmit)}
                className={`w-full sm:w-auto px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all text-sm font-semibold flex items-center justify-center ${
                  (isEditing && !hasChanges) || (!isEditing && !canSubmit)
                    ? 'bg-dark-hover text-text-dark-secondary cursor-not-allowed'
                    : 'bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover'
                }`}
              />
            </div>
            
            {isEditing && !hasChanges && (
              <div className="text-center">
                <p className="text-xs text-text-dark-secondary">No hay cambios para guardar</p>
              </div>
            )}
          </form>
        </div>
      </div>
      <ToastAlert />
      
      <style jsx>{`
        .input-form-style {
          @apply w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all;
        }
        .input-form-style:read-only {
          @apply bg-dark-hover cursor-not-allowed opacity-75;
        }
      `}</style>
    </div>
  );
}; 