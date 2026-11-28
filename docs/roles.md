# Roles y permisos

## Jerarquia

El frontend define la jerarquia en `frontend/src/Utils/Constants/RoleHierarchy.ts`:

| Rol | Nivel | Alcance |
|---|---:|---|
| `administrador` | 4 | Acceso total |
| `cajero` | 3 | Operaciones de caja, pedidos, facturacion, reportes |
| `cocinero` | 3 | Cocina, produccion, pedidos |
| `delivery` | 2 | Entregas y pedidos asignados |
| `cliente` | 1 | Catalogo, carrito, pedidos propios |

`hasRoleAccess` permite que un rol de nivel superior acceda a las funciones de los roles inferiores. Por eso un administrador puede entrar a las vistas de cajero, cocina y delivery.

## Backend

- `JwtAuthGuard` valida el token de Auth0.
- `RolesGuard` valida los roles declarados con `@Roles(...)`.
- `SucursalGuard` valida la sucursal activa.
- `FlexibleAuthGuard` permite la estrategia `jwt-dev` en desarrollo.
- Algunos controllers de ABM y catalogos no tienen `@UseGuards`; es deuda de seguridad.

## Frontend

- `AuthenticationGuard` verifica autenticacion y roles antes de renderizar una vista.
- `UserProvider` obtiene el rol del token o del usuario mock y lo expone como `userRole`.
- Las rutas de empleado se arman en `EmployeeRoutesConfigs.tsx`; las de cliente en `ClientRoutesConfigs.tsx`.
- El header muestra el selector de usuarios de prueba solo en modo desarrollo.

## Usuarios de prueba

`backend/scripts/create-test-users.sql` crea usuarios ficticios:

- `admin` (`administrador`)
- `cajero1` (`cajero`)
- `cocinero1` (`cocinero`)
- `cliente1` (`cliente`)
- `delivery1` (`delivery`)

Se ejecutan con `npm run setup:test-users`. No son usuarios reales.

## Deuda

- Hay rutas y controllers sin guards.
- El rol `logistica` aparece en `allRoles` pero no en la jerarquia.
- La seguridad de permisos esta mas desarrollada en el frontend que en el backend.
