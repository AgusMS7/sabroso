/**
 * Sistema de jerarquía de roles
 * Cada rol tiene acceso a sus propias funciones y a las de los roles inferiores
 */

export const ROLE_HIERARCHY = {
  ADMINISTRADOR: 'administrador',
  CAJERO: 'cajero',
  COCINERO: 'cocinero',
  DELIVERY: 'delivery',
  CLIENTE: 'cliente',
} as const;

// Niveles jerárquicos (mayor número = mayor acceso)
export const ROLE_LEVELS = {
  [ROLE_HIERARCHY.ADMINISTRADOR]: 4, // Máximo acceso
  [ROLE_HIERARCHY.CAJERO]: 3,
  [ROLE_HIERARCHY.COCINERO]: 3,
  [ROLE_HIERARCHY.DELIVERY]: 2,
  [ROLE_HIERARCHY.CLIENTE]: 1, // Mínimo acceso
} as const;

/**
 * Verifica si un rol tiene acceso a una funcionalidad
 * @param userRole - Rol del usuario actual
 * @param requiredRoles - Array de roles que pueden acceder
 * @returns true si el usuario tiene acceso
 */
export const hasRoleAccess = (userRole: string, requiredRoles: readonly string[]): boolean => {
  if (!userRole || !requiredRoles || requiredRoles.length === 0) {
    return false;
  }

  const userLevel = ROLE_LEVELS[userRole as keyof typeof ROLE_LEVELS] || 0;
  
  // Verificar si el usuario tiene acceso directo o por jerarquía
  for (const requiredRole of requiredRoles) {
    const requiredLevel = ROLE_LEVELS[requiredRole as keyof typeof ROLE_LEVELS] || 0;
    
    // Si el nivel del usuario es mayor o igual al requerido, tiene acceso
    if (userLevel >= requiredLevel) {
      return true;
    }
  }
  
  return false;
};

/**
 * Obtiene todos los roles a los que un usuario tiene acceso (incluyendo los inferiores)
 * @param userRole - Rol del usuario actual
 * @returns Array de roles accesibles
 */
export const getAccessibleRoles = (userRole: string): string[] => {
  const userLevel = ROLE_LEVELS[userRole as keyof typeof ROLE_LEVELS] || 0;
  
  return Object.entries(ROLE_LEVELS)
    .filter(([, level]) => userLevel >= level)
    .map(([role]) => role);
};

/**
 * Configuración de permisos por funcionalidad
 */
export const PERMISSIONS = {
  // Administración completa del sistema
  ADMIN_FULL: [ROLE_HIERARCHY.ADMINISTRADOR],
  
  // Gestión de empleados y operaciones
  EMPLOYEE_MANAGEMENT: [ROLE_HIERARCHY.ADMINISTRADOR, ROLE_HIERARCHY.CAJERO, ROLE_HIERARCHY.COCINERO],
  
  // Operaciones de delivery
  DELIVERY_OPERATIONS: [ROLE_HIERARCHY.ADMINISTRADOR, ROLE_HIERARCHY.CAJERO, ROLE_HIERARCHY.COCINERO, ROLE_HIERARCHY.DELIVERY],
  
  // Acceso de cliente
  CLIENT_ACCESS: [ROLE_HIERARCHY.ADMINISTRADOR, ROLE_HIERARCHY.CAJERO, ROLE_HIERARCHY.COCINERO, ROLE_HIERARCHY.DELIVERY, ROLE_HIERARCHY.CLIENTE],
  
  // ABM específicos
  ABM_EMPRESAS: [ROLE_HIERARCHY.ADMINISTRADOR],
  ABM_SUCURSALES: [ROLE_HIERARCHY.ADMINISTRADOR],
  ABM_USUARIOS: [ROLE_HIERARCHY.ADMINISTRADOR],
  ABM_PRODUCTOS: [ROLE_HIERARCHY.ADMINISTRADOR],
  ABM_CATEGORIAS: [ROLE_HIERARCHY.ADMINISTRADOR],
  ABM_DELIVERIES: [ROLE_HIERARCHY.ADMINISTRADOR, ROLE_HIERARCHY.CAJERO, ROLE_HIERARCHY.COCINERO],
  
  // Operaciones específicas
  PEDIDOS_VIEW: [ROLE_HIERARCHY.ADMINISTRADOR, ROLE_HIERARCHY.CAJERO, ROLE_HIERARCHY.COCINERO, ROLE_HIERARCHY.DELIVERY],
  PEDIDOS_MANAGE: [ROLE_HIERARCHY.ADMINISTRADOR, ROLE_HIERARCHY.CAJERO, ROLE_HIERARCHY.COCINERO],
  FACTURAS: [ROLE_HIERARCHY.ADMINISTRADOR, ROLE_HIERARCHY.CAJERO],
  REPORTES: [ROLE_HIERARCHY.ADMINISTRADOR, ROLE_HIERARCHY.CAJERO, ROLE_HIERARCHY.COCINERO],
  DASHBOARD: [ROLE_HIERARCHY.ADMINISTRADOR, ROLE_HIERARCHY.CAJERO, ROLE_HIERARCHY.COCINERO, ROLE_HIERARCHY.DELIVERY],
} as const;

/**
 * Verifica permisos usando las configuraciones predefinidas
 * @param userRole - Rol del usuario actual
 * @param permission - Permiso a verificar
 * @returns true si el usuario tiene el permiso
 */
export const hasPermission = (userRole: string, permission: keyof typeof PERMISSIONS): boolean => {
  return hasRoleAccess(userRole, PERMISSIONS[permission]);
};

/**
 * Obtiene la descripción legible de un rol
 */
export const getRoleDisplayName = (role: string): string => {
  const roleNames = {
    [ROLE_HIERARCHY.ADMINISTRADOR]: 'Administrador',
    [ROLE_HIERARCHY.CAJERO]: 'Cajero',
    [ROLE_HIERARCHY.COCINERO]: 'Cocinero',
    [ROLE_HIERARCHY.DELIVERY]: 'Delivery',
    [ROLE_HIERARCHY.CLIENTE]: 'Cliente',
  };
  
  return roleNames[role as keyof typeof roleNames] || role;
};

/**
 * Obtiene el color asociado a un rol para la UI
 */
export const getRoleColor = (role: string): string => {
  const roleColors = {
    [ROLE_HIERARCHY.ADMINISTRADOR]: 'bg-red-500',
    [ROLE_HIERARCHY.CAJERO]: 'bg-blue-500',
    [ROLE_HIERARCHY.COCINERO]: 'bg-indigo-500',
    [ROLE_HIERARCHY.DELIVERY]: 'bg-yellow-500',
    [ROLE_HIERARCHY.CLIENTE]: 'bg-green-500',
  };
  
  return roleColors[role as keyof typeof roleColors] || 'bg-gray-500';
};
