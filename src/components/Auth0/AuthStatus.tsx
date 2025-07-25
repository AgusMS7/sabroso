import React from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faCheckCircle, 
  faExclamationTriangle, 
  faSpinner, 
  faShield,
  faTools
} from '@fortawesome/free-solid-svg-icons';
import { useDevelopmentContext } from './Auth0ProviderWithNavigate';
import { useUser } from '../../context/UserProvider';

export const AuthStatus: React.FC = () => {
  const { isAuthenticated, isLoading, error, user } = useAuth0();
  const devContext = useDevelopmentContext();
  const { userRole } = useUser();

  // Solo mostrar en desarrollo
  if (!import.meta.env.DEV) {
    return null;
  }

  const getStatusInfo = () => {
    if (devContext?.isDevelopmentMode) {
      return {
        icon: faTools,
        color: 'text-yellow-400',
        bgColor: 'bg-yellow-500/20',
        title: 'Modo Desarrollo',
        subtitle: `Usuario Mock: ${devContext.mockUser?.name || 'No seleccionado'}`,
        details: [
          `Rol: ${userRole}`,
          `Auth0 ID: ${devContext.mockUser?.auth0Id || 'N/A'}`,
          'Autenticación simulada'
        ]
      };
    }

    if (isLoading) {
      return {
        icon: faSpinner,
        color: 'text-blue-400',
        bgColor: 'bg-blue-500/20',
        title: 'Cargando...',
        subtitle: 'Verificando autenticación',
        details: ['Conectando con Auth0...']
      };
    }

    if (error) {
      return {
        icon: faExclamationTriangle,
        color: 'text-red-400',
        bgColor: 'bg-red-500/20',
        title: 'Error de Autenticación',
        subtitle: error.message,
        details: ['Verifica la configuración de Auth0']
      };
    }

    if (isAuthenticated && user) {
      return {
        icon: faCheckCircle,
        color: 'text-green-400',
        bgColor: 'bg-green-500/20',
        title: 'Autenticado con Auth0',
        subtitle: user.name || user.email || 'Usuario autenticado',
        details: [
          `Rol: ${userRole}`,
          `Email: ${user.email}`,
          `Auth0 ID: ${user.sub}`
        ]
      };
    }

    return {
      icon: faShield,
      color: 'text-gray-400',
      bgColor: 'bg-gray-500/20',
      title: 'No Autenticado',
      subtitle: 'Auth0 disponible',
      details: ['Listo para iniciar sesión']
    };
  };

  const status = getStatusInfo();

  return (
    <div className="fixed top-20 left-4 z-40 max-w-xs">
      <div className={`${status.bgColor} rounded-lg p-3 border border-border-dark-subtle shadow-lg`}>
        <div className="flex items-start gap-3">
          <FontAwesomeIcon 
            icon={status.icon} 
            className={`${status.color} w-5 h-5 mt-0.5 ${status.icon === faSpinner ? 'animate-spin' : ''}`}
          />
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-text-dark-primary text-sm">
              {status.title}
            </h4>
            <p className="text-xs text-text-dark-secondary mb-2 truncate">
              {status.subtitle}
            </p>
            <div className="space-y-1">
              {status.details.map((detail, index) => (
                <div key={index} className="text-xs text-text-dark-secondary/80">
                  • {detail}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
