import React from 'react';
import { Loader } from '../Loader/Loader';
import { useUser } from '../../context/UserProvider';
import { useAuth0Enhanced } from './Auth0ProviderWithNavigate';
import { Navigate } from 'react-router-dom';
import { hasRoleAccess, getRoleDisplayName, getRoleColor } from '../../Utils/Constants/RoleHierarchy';

type Props = {
  component: React.ElementType;
  roles?: string[];
};

/**
 * Componente de protección de rutas con verificación de autenticación y roles
 */
export const AuthenticationGuard = ({ component, roles }: Props) => {
  const { userRole, isLoading } = useUser();
  const { isAuthenticated, user } = useAuth0Enhanced();

  // Debug logging
  console.log('🔐 [AuthenticationGuard] Verificando acceso:', {
    userRole,
    requiredRoles: roles,
    isAuthenticated,
    userName: user?.name,
    isLoading
  });

  // Mostrar loader mientras se verifica autenticación
  if (isLoading) {
    return <Loader />;
  }

  // Si no está autenticado, redirigir al login
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  // Si se especifican roles, verificar usando el sistema jerárquico
  if (roles && roles.length > 0) {
    const hasRequiredRole = hasRoleAccess(userRole, roles);

    console.log('🔐 [AuthenticationGuard] Verificación de rol:', {
      userRole,
      requiredRoles: roles,
      hasAccess: hasRequiredRole
    });

    if (!hasRequiredRole) {
      // Mostrar página de acceso denegado
      return (
        <div className="flex items-center justify-center min-h-screen bg-dark-primary">
          <div className="bg-dark-surface rounded-xl p-8 shadow-card-dark text-center max-w-md">
            <div className="text-red-500 text-6xl mb-4">🚫</div>
            <h2 className="text-2xl font-bold text-text-dark-primary mb-4">
              Acceso Denegado
            </h2>
            <p className="text-text-dark-secondary mb-6">
              No tienes permisos para acceder a esta sección.
            </p>
            <p className="text-sm text-text-dark-secondary mb-4">
              Tu rol actual: <span className={`inline-block px-2 py-1 rounded text-white text-xs ${getRoleColor(userRole)}`}>
                {getRoleDisplayName(userRole)}
              </span>
            </p>
            <p className="text-sm text-text-dark-secondary">
              Roles con acceso: <span className="font-semibold text-accent-magenta">
                {roles.map(role => getRoleDisplayName(role)).join(', ')}
              </span>
            </p>
            <p className="text-xs text-text-dark-secondary mt-2 opacity-75">
              💡 Recuerda: Los roles superiores tienen acceso a funciones de roles inferiores
            </p>
            <button
              onClick={() => window.history.back()}
              className="mt-6 px-6 py-2 bg-accent-cyan text-dark-primary rounded-lg hover:bg-accent-cyan/80 transition-colors"
            >
              Volver
            </button>
          </div>
        </div>
      );
    }
  }

  // Si pasa todas las verificaciones, renderizar el componente
  const Component = component;
  return <Component />;
};
