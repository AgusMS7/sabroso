/**
 * Utilidades para manejo de autenticación
 */

import { User } from '@auth0/auth0-react';

/**
 * Obtiene el auth0Id del usuario autenticado
 * @param user - Usuario de Auth0
 * @returns auth0Id o null si no está disponible
 */
export const getAuth0Id = (user: User | undefined): string | null => {
  if (!user) {
    console.warn('⚠️ [AuthUtils] Usuario no está definido');
    return null;
  }

  if (!user.sub) {
    console.warn('⚠️ [AuthUtils] Usuario no tiene sub (auth0Id)');
    return null;
  }

  return user.sub;
};

/**
 * Valida que el usuario esté autenticado y tenga auth0Id
 * @param user - Usuario de Auth0
 * @param isAuthenticated - Estado de autenticación
 * @returns true si el usuario es válido
 */
export const validateAuthenticatedUser = (
  user: User | undefined, 
  isAuthenticated: boolean
): boolean => {
  if (!isAuthenticated) {
    console.warn('⚠️ [AuthUtils] Usuario no está autenticado');
    return false;
  }

  if (!user) {
    console.warn('⚠️ [AuthUtils] Usuario no está definido pero isAuthenticated es true');
    return false;
  }

  if (!user.sub) {
    console.warn('⚠️ [AuthUtils] Usuario autenticado pero sin auth0Id (sub)');
    return false;
  }

  return true;
};

/**
 * Obtiene el auth0Id de forma segura con validación
 * @param user - Usuario de Auth0
 * @param isAuthenticated - Estado de autenticación
 * @returns auth0Id o lanza error si no es válido
 */
export const requireAuth0Id = (
  user: User | undefined, 
  isAuthenticated: boolean
): string => {
  if (!validateAuthenticatedUser(user, isAuthenticated)) {
    throw new Error('Usuario no autenticado o sin auth0Id válido');
  }

  return user!.sub!;
};

/**
 * Obtiene información básica del usuario para debugging
 * @param user - Usuario de Auth0
 * @returns Información de debug del usuario
 */
export const getUserDebugInfo = (user: User | undefined): Record<string, any> => {
  if (!user) {
    return { status: 'No user' };
  }

  return {
    status: 'User loaded',
    auth0Id: user.sub,
    name: user.name,
    email: user.email,
    hasAuth0Id: !!user.sub,
    userKeys: Object.keys(user),
  };
};
