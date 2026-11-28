# Arquitectura

## Propósito

El Buen Sabroso es un sistema de gestión para restaurantes con múltiples sucursales. Esta página describe cómo se organiza la solución, qué responsabilidad tiene cada capa y cómo se conectan las integraciones externas. El modelo de datos se detalla en `docs/data-model.md` y los procesos operativos en `docs/domain-flows.md`.

## Vista general

```mermaid
flowchart LR
  U[Usuario] --> F[React SPA]
  F -->|REST /api| B[NestJS]
  B -->|TypeORM| DB[(PostgreSQL)]
  B --> A[Auth0]
  B --> MP[MercadoPago]
  B --> CL[Cloudinary]
```

La aplicación se organiza como un monorepo:

```text
backend/    API REST, entidades y lógica de negocio
frontend/   SPA React con rutas por rol
docs/       arquitectura, modelo, flujos, configuración y API
```

## Capas y módulos

### Backend

NestJS concentra la lógica de negocio en módulos por dominio. Cada módulo agrupa controller, service, DTO y entidades.

| Módulo | Responsabilidad |
|---|---|
| `auth` | Estrategias JWT, guards y extracción de roles. |
| `user`, `cliente` | Usuarios del sistema y datos del cliente. |
| `empresa`, `sucursal`, `domicilio` | Estructura de la empresa y sus sucursales. |
| `articulo`, `articulo-insumo`, `articulo-manufacturado` | Catálogo, stock y composición de productos. |
| `rubro-articulo`, `categoria`, `unidad-medida` | Clasificación y unidades del catálogo. |
| `carga-stock-insumo` | Cargas de stock de insumos. |
| `pedido`, `detalle-pedido` | Alta, estados y detalle de pedidos. |
| `factura`, `detalle-factura` | Facturación, pagos y comprobantes. |
| `delivery` | Repartidores, asignación y cierre de entregas. |
| `promocion` | Promociones, vigencia y validaciones. |
| `menu` | Menús y sus ítems. |
| `produccion` | Capacidad, ranking y ganancias por sucursal. |
| `mercadopago` | Preferencias de pago y retorno del checkout. |

La API expone el prefijo global `/api`. La documentación interactiva está en `/api/docs`.

### Frontend

La SPA se organiza por responsabilidad:

- `components/`: interfaz reutilizable, formularios, tablas y modales.
- `views/`: pantallas de cliente, caja, cocina, delivery y administración.
- `routes/`: rutas de cliente y de empleado, con guards de autenticación.
- `context/`: usuario, sucursal, carrito y tema.
- `API/`: servicios y tipos que consumen la API.
- `Utils/`: constantes, roles, formatos y utilidades.

`ApiService` centraliza las llamadas HTTP, agrega el token de Auth0 y el header `X-Sucursal-Id` cuando hay una sucursal activa.

## Flujo de una petición

1. El usuario interactúa con una vista de la SPA.
2. La vista llama a un servicio de `src/API/`.
3. `ApiService` arma la URL, el token y el contexto de sucursal.
4. NestJS valida el token, el rol y la sucursal cuando corresponde.
5. El service consulta PostgreSQL con TypeORM y devuelve la respuesta.
6. La SPA actualiza la vista y el estado local.

## Multi-sucursal

La sucursal es una dimensión del dominio, no un filtro cosmético:

- El catálogo, el stock y las promociones pertenecen a una sucursal.
- Los pedidos se registran con `id_sucursal`.
- El frontend envía `X-Sucursal-Id` en las peticiones que lo requieren.
- El usuario elige la sucursal activa al iniciar la sesión y puede cambiarla desde el header.

## Autenticación y roles

Auth0 administra la identidad. El backend valida el token y extrae los roles; el frontend los usa para construir la navegación y proteger las rutas.

| Rol | Alcance |
|---|---|
| `administrador` | Configuración, ABM, reportes y operación completa. |
| `cajero` | Caja, pedidos, facturación y consulta de catálogo. |
| `cocinero` | Cocina, producción y pedidos en preparación. |
| `delivery` | Entregas asignadas y estado de reparto. |
| `cliente` | Catálogo, carrito, pedidos y perfil. |

La jerarquía de roles permite que un rol superior acceda a las funciones de los roles inferiores. El detalle de permisos está en `docs/domain-flows.md`.

## Integraciones

- **Auth0:** login, sesión y roles.
- **MercadoPago:** creación de preferencias, checkout y retorno al sistema.
- **Cloudinary:** almacenamiento de imágenes del catálogo.
- **PDFKit + Puppeteer:** generación de comprobantes PDF.

## Decisiones de arquitectura

- **Monorepo:** una sola versión para backend, frontend y documentación.
- **Módulos por dominio:** cada área del restaurante tiene límites claros.
- **PostgreSQL + TypeORM:** modelo relacional con entidades y repositorios.
- **Contexto de sucursal explícito:** cada operación declara sobre qué sucursal trabaja.
- **Máquina de estados:** el pedido no avanza por caminos inválidos.
- **Borrado lógico:** el catálogo conserva historial y permite restaurar registros.

## Documentación relacionada

- [Modelo de datos](data-model.md)
- [Flujos de negocio](domain-flows.md)
- [Configuración](configuration.md)
- [API](api.md)
- [Caso de estudio](case-study.md)
