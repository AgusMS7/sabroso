import React, { useState } from 'react';
import { getRoleColor, getRoleDisplayName, ROLE_LEVELS } from '../../Utils/Constants/RoleHierarchy';

export interface TestUser {
  sub: string;
  name: string;
  email: string;
  role: string;
  auth0Id: string;
  username: string;
  picture?: string;
}

export const TEST_USERS: TestUser[] = [
  {
    sub: 'auth0|admin001',
    auth0Id: 'auth0|admin001',
    username: 'admin',
    name: 'Juan Administrador',
    email: 'admin@sabroso.com',
    role: 'administrador',
    picture: 'https://ui-avatars.com/api/?name=Juan+Admin&background=ef4444&color=fff'
  },
  {
    sub: 'auth0|cajero001',
    auth0Id: 'auth0|cajero001',
    username: 'cajero1',
    name: 'Carlos Cajero',
    email: 'cajero@sabroso.com',
    role: 'cajero',
    picture: 'https://ui-avatars.com/api/?name=Carlos+Cajero&background=3b82f6&color=fff'
  },
  {
    sub: 'auth0|cocinero001',
    auth0Id: 'auth0|cocinero001',
    username: 'cocinero1',
    name: 'Cecilia Cocinera',
    email: 'cocinero@sabroso.com',
    role: 'cocinero',
    picture: 'https://ui-avatars.com/api/?name=Cecilia+Cocinera&background=6366f1&color=fff'
  },
  {
    sub: 'auth0|delivery001',
    auth0Id: 'auth0|delivery001',
    username: 'delivery1',
    name: 'Ana Delivery',
    email: 'delivery@sabroso.com',
    role: 'delivery',
    picture: 'https://ui-avatars.com/api/?name=Ana+Delivery&background=f59e0b&color=fff'
  },
  {
    sub: 'auth0|cliente001',
    auth0Id: 'auth0|cliente001',
    username: 'cliente1',
    name: 'Carlos Cliente',
    email: 'cliente@sabroso.com',
    role: 'cliente',
    picture: 'https://ui-avatars.com/api/?name=Carlos+Cliente&background=10b981&color=fff'
  }
];

interface Props {
  currentUser?: TestUser;
  onUserChange: (user: TestUser) => void;
  onLogout: () => void;
}

export const TestUserSelector: React.FC<Props> = ({ currentUser, onUserChange, onLogout }) => {
  const [isOpen, setIsOpen] = useState(false);

  // Debug log para verificar que se renderiza
  console.log('🔧 TestUserSelector renderizado con usuario:', currentUser?.name || 'ninguno');

  // Usar las funciones del sistema jerárquico
  const getRoleLabel = (role: string) => getRoleDisplayName(role);

  const getRoleColorClass = (role: string) => getRoleColor(role);

  const getRoleLevel = (role: string) => ROLE_LEVELS[role as keyof typeof ROLE_LEVELS] || 0;

  if (!currentUser) {
    return (
      <div className="fixed top-4 right-4 bg-yellow-100 border-2 border-yellow-400 rounded-lg p-4 shadow-lg z-50 max-w-xs">
        <h3 className="font-bold text-yellow-800 mb-3">🔧 Usuarios de Prueba</h3>
        <p className="text-sm text-yellow-700 mb-3">Selecciona un usuario para probar:</p>
        <div className="space-y-2">
          {TEST_USERS.map((user) => (
            <button
              key={user.sub}
              onClick={() => onUserChange(user)}
              className={`w-full text-left p-3 rounded-md text-white text-sm font-medium hover:opacity-80 transition-opacity ${getRoleColorClass(user.role)} flex items-center space-x-2`}
            >
              <img
                src={user.picture}
                alt={user.name}
                className="w-6 h-6 rounded-full"
              />
              <div>
                <div>{user.name}</div>
                <div className="text-xs opacity-90">({getRoleLabel(user.role)})</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed top-4 right-4 z-50">
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center space-x-2 ${getRoleColorClass(currentUser.role)} text-white px-3 py-2 rounded-lg shadow-lg hover:opacity-80 transition-opacity`}
        >
          <img 
            src={currentUser.picture} 
            alt={currentUser.name}
            className="w-8 h-8 rounded-full"
          />
          <div className="text-left">
            <div className="text-sm font-medium">{currentUser.name}</div>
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
          <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 py-2">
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
                  className="w-10 h-10 rounded-full"
                />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900">{user.name}</div>
                  <div className="text-xs text-gray-500">{user.email}</div>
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
    </div>
  );
};
