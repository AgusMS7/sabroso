import React, { useState } from 'react';
import { TestUser, TEST_USERS } from '../Auth0/TestUserSelector';
import { getRoleColor, getRoleDisplayName, ROLE_LEVELS } from '../../Utils/Constants/RoleHierarchy';
import { useDevelopmentContext } from '../Auth0/Auth0ProviderWithNavigate';

interface Props {
  currentUser?: TestUser;
  onUserChange: (user: TestUser) => void;
  onLogout: () => void;
}

export const HeaderTestUserSelector: React.FC<Props> = ({ currentUser, onUserChange, onLogout }) => {
  const [isOpen, setIsOpen] = useState(false);
  const devContext = useDevelopmentContext();

  // Solo mostrar cuando dev mode esté activo
  if (!devContext?.isDevelopmentMode) {
    return null;
  }

  // Usar las funciones del sistema jerárquico
  const getRoleLabel = (role: string) => getRoleDisplayName(role);
  const getRoleColorClass = (role: string) => getRoleColor(role);
  const getRoleLevel = (role: string) => ROLE_LEVELS[role as keyof typeof ROLE_LEVELS] || 0;

  if (!currentUser) {
    return (
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center space-x-2 bg-yellow-500 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-yellow-600 transition-colors"
        >
          🔧 Test Users
        </button>

        {isOpen && (
          <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
            <div className="px-4 py-2 border-b border-gray-100">
              <p className="text-xs text-gray-500 font-medium">🔧 MODO DESARROLLO</p>
              <p className="text-sm text-gray-700">Seleccionar Usuario</p>
            </div>
            
            {TEST_USERS.map((user) => (
              <button
                key={user.sub}
                onClick={() => {
                  onUserChange(user);
                  setIsOpen(false);
                }}
                className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center space-x-3"
              >
                <img 
                  src={user.picture} 
                  alt={user.name}
                  className="w-8 h-8 rounded-full"
                />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900">{user.name}</div>
                  <div className={`inline-block px-2 py-1 rounded-full text-xs text-white mt-1 ${getRoleColorClass(user.role)}`}>
                    {getRoleLabel(user.role)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center space-x-2 ${getRoleColorClass(currentUser.role)} text-white px-3 py-2 rounded-lg hover:opacity-90 transition-opacity`}
      >
        <img 
          src={currentUser.picture} 
          alt={currentUser.name}
          className="w-6 h-6 rounded-full"
        />
        <div className="text-left hidden sm:block">
          <div className="text-xs font-medium">{currentUser.name}</div>
          <div className="text-xs opacity-90">{getRoleLabel(currentUser.role)}</div>
        </div>
        <svg 
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
          <div className="px-4 py-2 border-b border-gray-100">
            <p className="text-xs text-gray-500 font-medium">🔧 MODO DESARROLLO</p>
            <p className="text-sm text-gray-700">Cambiar Usuario</p>
          </div>
          
          {TEST_USERS.map((user) => (
            <button
              key={user.sub}
              onClick={() => {
                onUserChange(user);
                setIsOpen(false);
              }}
              className={`w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center space-x-3 ${
                currentUser.sub === user.sub ? 'bg-blue-50' : ''
              }`}
            >
              <img 
                src={user.picture} 
                alt={user.name}
                className="w-8 h-8 rounded-full"
              />
              <div className="flex-1">
                <div className="text-sm font-medium text-gray-900">{user.name}</div>
                <div className={`inline-block px-2 py-1 rounded-full text-xs text-white mt-1 ${getRoleColorClass(user.role)}`}>
                  {getRoleLabel(user.role)}
                </div>
              </div>
              {currentUser.sub === user.sub && (
                <svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          ))}
          
          <div className="border-t border-gray-100 mt-2 pt-2">
            <button
              onClick={() => {
                onLogout();
                setIsOpen(false);
              }}
              className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
            >
              🚪 Cerrar Sesión
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
