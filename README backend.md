# Sabroso Restaurant Backend API

## 📋 Descripción

API REST para el sistema de gestión de restaurante "Sabroso", desarrollada con **NestJS** y **TypeORM**. Incluye gestión completa de pedidos, menús, clientes, inventario, facturación, delivery y pagos con MercadoPago.

## 🚀 Tecnologías

- **Framework**: NestJS 11.x
- **Base de Datos**: PostgreSQL con TypeORM
- **Autenticación**: JWT con Auth0
- **Documentación**: Swagger/OpenAPI
- **Pagos**: MercadoPago SDK
- **Imágenes**: Cloudinary
- **Validación**: class-validator, class-transformer
- **Testing**: Jest

## 📦 Instalación y Configuración

### Prerrequisitos

- Node.js 18+
- PostgreSQL 12+
- Cuenta de Auth0
- Cuenta de MercadoPago
- Cuenta de Cloudinary

### 1. Clonar e instalar dependencias

```bash
git clone <repo-url>
cd sabroso-backend
npm install
```

### 2. Configurar variables de entorno

Crear archivo `.env` en la raíz del proyecto:

```env
# Servidor
PORT=3000
NODE_ENV=development
HOST=localhost

# Base de Datos PostgreSQL
DB_PORT=5432
DB_NAME=sabroso_db
DB_USERNAME=tu_usuario
DB_PASSWORD=tu_password

# Auth0 (para JWT)
AUTH0_DOMAIN=tu-dominio.auth0.com
AUTH0_AUDIENCE=tu-api-audience

# Cloudinary (para imágenes)
CLOUDINARY_CLOUD_NAME=tu_cloud_name
CLOUDINARY_API_KEY=tu_api_key
CLOUDINARY_API_SECRET=tu_api_secret

# MercadoPago
MERCADOPAGO_ACCESS_TOKEN=TEST-tu_access_token_de_mercadopago

# URLs del Frontend
FRONTEND_URL=http://localhost:5173
BACKEND_URL=http://localhost:3000
```

### 3. Configurar base de datos

#### Opción A: Crear base de datos desde SQL (Recomendado)

```bash
# 1. Crear base de datos PostgreSQL
createdb sabroso_db

# 2. Ejecutar el script SQL incluido
psql -d sabroso_db -f sabroso.sql

# 3. Verificar configuración
psql -d sabroso_db -c "\dt"
```

#### Opción B: Usar migraciones automáticas de TypeORM

```bash
# TypeORM creará las tablas automáticamente al iniciar
# Configurar sincronización en desarrollo (solo para testing)
# En production siempre usar el SQL provisto
```

### 4. Datos iniciales y configuración

El archivo `sabroso.sql` incluye datos de ejemplo para testing:

- ✅ **Empresa y sucursales** de prueba
- ✅ **Categorías y rubros** básicos
- ✅ **Unidades de medida** estándar
- ✅ **Artículos manufacturados** de ejemplo
- ✅ **Insumos básicos** para recetas
- ✅ **Usuario administrador** de prueba
- ✅ **Promoción de ejemplo** funcional

**Credenciales de prueba incluidas:**

- Usuario admin con roles completos
- Productos de ejemplo (pizzas, bebidas)
- Promociones configuradas
- Sucursal de ejemplo con horarios

### 5. Ejecutar la aplicación

```bash
# Desarrollo con logs detallados
npm run start:dev

# Verificar que todo funciona
curl http://localhost:3000/api/

# Consultar documentación
open http://localhost:3000/api/docs

# Testing completo del backend
chmod +x test-backend.sh
./test-backend.sh

# Producción
npm run build
npm run start:prod
```

### 6. Verificación inicial

```bash
# Verificar conexión a base de datos
curl http://localhost:3000/api/categorias

# Verificar empresas configuradas
curl http://localhost:3000/api/empresa/info

# Verificar promociones de ejemplo
curl http://localhost:3000/api/promocion/activas

# Verificar configuración MercadoPago
curl http://localhost:3000/api/mercadopago/health
```

## 🗄️ Base de Datos

### Archivo de Base de Datos

El proyecto incluye `sabroso.sql` con la estructura completa de la base de datos PostgreSQL. Este archivo contiene:

- ✅ Todas las tablas y relaciones
- ✅ Índices optimizados
- ✅ Tipos ENUM personalizados
- ✅ Constraints de integridad
- ✅ Datos de ejemplo
- ✅ Funciones UUID automáticas

### Entidades Principales

**🏢 Empresa & Sucursales**

- `empresa`: Información de la empresa principal
- `sucursal`: Múltiples sucursales de la empresa
- `domicilio`: Direcciones de sucursales y clientes

**📦 Productos & Inventario**

- `articulo`: Clase base para artículos
- `articulo_insumo`: Ingredientes y materias primas
- `articulo_manufacturado`: Productos elaborados
- `categoria`: Categorías de productos
- `rubro_articulo`: Rubros de clasificación
- `unidad_medida`: Unidades de medida
- `carga_stock_insumo`: Control de stock de insumos
- `detalle_articulo_manufacturado`: Recetas de productos

**👥 Clientes & Usuarios**

- `users`: Usuarios del sistema con roles
- `cliente`: Información específica de clientes
- `cliente_favoritos`: Productos favoritos por cliente

**🛒 Pedidos & Ventas**

- `pedido`: Pedidos realizados
- `detalle_pedido`: Items de cada pedido
- `factura`: Facturas generadas
- `detalle_factura`: Items de factura

**🍽️ Menús & Promociones**

- `menus`: Menús disponibles por horarios
- `menu_items`: Items de cada menú
- `promocion`: Promociones activas
- `promocion_detalle`: Artículos y cantidades en promociones
- `promocion_articulo`: Tabla legacy (usar promocion_detalle)

**🚚 Delivery**

- `delivery`: Gestión de repartidores y entregas

### Estructura de Promociones

La base de datos implementa un sistema flexible de promociones:

```sql
-- Tabla principal de promociones
CREATE TABLE promocion (
    id UUID PRIMARY KEY,
    denominacion VARCHAR(255) NOT NULL,
    fecha_desde DATE NOT NULL,
    fecha_hasta DATE NOT NULL,
    hora_desde TIME NOT NULL,
    hora_hasta TIME NOT NULL,
    descripcion TEXT,
    precio_promocional DOUBLE PRECISION,
    "tipoPromocion" promocion_tipopromocion_enum NOT NULL,
    activa BOOLEAN DEFAULT true,
    url_imagen TEXT,
    id_sucursal UUID REFERENCES sucursal(id)
);

-- Detalles con cantidades (actual)
CREATE TABLE promocion_detalle (
    id UUID PRIMARY KEY,
    cantidad INTEGER NOT NULL,
    id_promocion UUID REFERENCES promocion(id),
    id_articulo_manufacturado UUID REFERENCES articulo_manufacturado(id)
);

-- Tipos de promoción disponibles
CREATE TYPE promocion_tipopromocion_enum AS ENUM (
    'DESCUENTO',
    'PRECIO_FIJO'
);
```

## 🔐 Autenticación

La API utiliza **JWT con Auth0**. Para endpoints protegidos:

```typescript
// Header requerido
Authorization: Bearer <jwt_token>

// Roles disponibles
- admin: Acceso completo
- empleado: Gestión operativa
- cliente: Pedidos y consultas
- cajero: Gestión de caja
- cocinero: Gestión de cocina
```

## 📊 API Endpoints

**Base URL**: `http://localhost:3000/api`
**Documentación Swagger**: `http://localhost:3000/api/docs`

### 🍽️ Gestión de Menús

```typescript
GET    /api/menu                    // Obtener menús con filtros
POST   /api/menu                    // Crear nuevo menú
GET    /api/menu/:id                // Obtener menú por ID
PUT    /api/menu/:id                // Actualizar menú
DELETE /api/menu/:id                // Eliminar menú

// Items de menú
POST   /api/menu/:menuId/items      // Agregar item al menú
GET    /api/menu/:menuId/items      // Obtener items del menú
PUT    /api/menu/items/:itemId      // Actualizar item
DELETE /api/menu/items/:itemId      // Eliminar item
```

### 🛒 Gestión de Pedidos

```typescript
// Pedidos básicos
GET    /api/pedidos                 // Listar pedidos con filtros
POST   /api/pedidos/alta           // Crear nuevo pedido
GET    /api/pedidos/:id            // Obtener pedido por ID
GET    /api/pedidos/:id/completo   // Pedido con todos los detalles

// Validación y stock
POST   /api/pedidos/validar-stock  // Validar disponibilidad antes del pedido

// Gestión de estados
PUT    /api/pedidos/:id/estado/:estado  // Cambiar estado del pedido
GET    /api/pedidos/estado/:estado      // Pedidos por estado

// Por cliente/usuario
GET    /api/pedidos/usuario/:auth0Id    // Pedidos de un usuario
GET    /api/pedidos/cliente/:clienteId  // Pedidos de un cliente

// Cola de pedidos (para cocina)
GET    /api/pedidos/queue/stats         // Estadísticas de cola
GET    /api/pedidos/queue/active        // Pedidos activos en cola
GET    /api/pedidos/queue/complete      // Info completa de cola
GET    /api/pedidos/kitchen/capacity    // Capacidad de cocina
GET    /api/pedidos/forecast           // Pronóstico de tiempo de entrega

// Cajero
GET    /api/pedidos/cajero/pendientes  // Pedidos pendientes para cajero
POST   /api/pedidos/:id/confirmar     // Confirmar pedido
GET    /api/pedidos/:id/validar-confirmacion // Validar confirmación

// Delivery
GET    /api/pedidos/pendiente-entrega // Pedidos pendientes de entrega
POST   /api/pedidos/:id/entregar-local    // Marcar como entregado (local)
POST   /api/pedidos/:id/entregar-delivery // Entregar a delivery
```

### 🎉 Gestión de Promociones

```typescript
// Promociones básicas
GET    /api/promocion                     // Listar todas las promociones con filtros
POST   /api/promocion                     // Crear nueva promoción
GET    /api/promocion/:id                 // Obtener promoción por ID
PUT    /api/promocion/:id                 // Actualizar promoción
DELETE /api/promocion/:id                 // Eliminar promoción (soft delete)
DELETE /api/promocion/:id/hard            // Eliminar promoción permanentemente

// Promociones por estado
GET    /api/promocion/activas             // Promociones activas
GET    /api/promocion/vigentes            // Promociones vigentes (fechas + horarios)
GET    /api/promocion/productos           // Promociones para mostrar en productos

// Promociones por sucursal
GET    /api/promocion/sucursal/:sucursalId // Promociones de una sucursal específica

// Gestión de estados
PUT    /api/promocion/:id/activar         // Activar promoción
PUT    /api/promocion/:id/desactivar      // Desactivar promoción

// Validaciones
GET    /api/promocion/check-name/:nombre  // Verificar disponibilidad de nombre
GET    /api/promocion/validate-dates      // Validar rango de fechas

// Filtros avanzados
GET    /api/promocion?denominacion=pizza  // Filtrar por nombre
GET    /api/promocion?activa=true         // Filtrar por estado
GET    /api/promocion?sucursalId=uuid     // Filtrar por sucursal
GET    /api/promocion?fechaDesde=2024-01-01&fechaHasta=2024-12-31 // Filtrar por rango
```

### 👥 Gestión de Clientes

```typescript
GET    /api/clientes                // Listar clientes
POST   /api/clientes               // Crear cliente
GET    /api/clientes/:id           // Obtener cliente por ID
PUT    /api/clientes/:id           // Actualizar cliente
DELETE /api/clientes/:id           // Eliminar cliente

// Búsquedas específicas
GET    /api/clientes/usuario/:usuarioId  // Cliente por usuario
GET    /api/clientes/auth/:authId        // Cliente por Auth0 ID

// Funcionalidades adicionales
GET    /api/clientes/:id/pedidos         // Historial de pedidos
PATCH  /api/clientes/:id/domicilio/:domicilioId  // Asignar domicilio
PATCH  /api/clientes/:id/favoritos/:productoId   // Toggle favorito
```

### 🏪 Gestión de Productos

```typescript
// Artículos manufacturados
GET    /api/articulo-manufacturado                    // Listar productos
POST   /api/articulo-manufacturado                    // Crear producto
GET    /api/articulo-manufacturado/:id                // Producto por ID
PUT    /api/articulo-manufacturado/:id                // Actualizar producto
DELETE /api/articulo-manufacturado/:id               // Eliminar producto

// Funcionalidades avanzadas de productos
GET    /api/articulo-manufacturado/ranking           // Ranking de productos más vendidos
GET    /api/articulo-manufacturado/production-capacity/all // Todos con capacidad de producción
GET    /api/articulo-manufacturado/:id/production-capacity // Capacidad específica

// Artículos insumo
GET    /api/articulo-insumo                          // Listar insumos
POST   /api/articulo-insumo                          // Crear insumo
GET    /api/articulo-insumo/:id                      // Insumo por ID
PUT    /api/articulo-insumo/:id                      // Actualizar insumo
DELETE /api/articulo-insumo/:id                     // Eliminar insumo

// Gestión de stock de insumos
GET    /api/articulo-insumo/vendibles               // Insumos disponibles para venta
POST   /api/articulo-insumo/:id/cargar-stock        // Cargar stock de insumo
PATCH  /api/articulo-insumo/:id/stock               // Actualizar stock directo

// Categorías
GET    /api/categoria                               // Listar categorías
POST   /api/categoria                               // Crear categoría
GET    /api/categoria/:id                           // Obtener categoría por ID
PUT    /api/categoria/:id                           // Actualizar categoría
DELETE /api/categoria/:id                          // Eliminar categoría
GET    /api/categoria/check-name/:nombre            // Verificar nombre único

// Rubros de artículos
GET    /api/rubro-articulo                         // Listar rubros
POST   /api/rubro-articulo                         // Crear rubro
GET    /api/rubro-articulo/:id                     // Obtener rubro por ID
GET    /api/rubro-articulo/padres                  // Rubros padre (jerarquía)

// Unidades de medida
GET    /api/unidad-medida                          // Listar unidades
POST   /api/unidad-medida                          // Crear unidad
GET    /api/unidad-medida/:id                      // Obtener unidad por ID
GET    /api/unidad-medida/search                   // Buscar unidades por texto

// Gestión de stock (cargas)
GET    /api/carga-stock-insumo                     // Listar cargas de stock
POST   /api/carga-stock-insumo                     // Registrar carga de stock
GET    /api/carga-stock-insumo/:id                 // Obtener carga específica

// Detalles de artículos manufacturados (recetas)
GET    /api/detalle-articulo-manufacturado         // Listar detalles
POST   /api/detalle-articulo-manufacturado         // Crear detalle
GET    /api/detalle-articulo-manufacturado/by-articulo-manufacturado/:id // Detalles por artículo
```

### 🚚 Sistema de Delivery

```typescript
// Gestión de deliveries
GET    /api/delivery                  // Listar todos los deliveries
POST   /api/delivery                  // Crear nuevo delivery
GET    /api/delivery/:id              // Obtener delivery por ID
PUT    /api/delivery/:id              // Actualizar delivery
DELETE /api/delivery/:id             // Eliminar delivery

// Estados de delivery
GET    /api/delivery/disponibles      // Deliveries disponibles
PUT    /api/delivery/:id/estado       // Cambiar estado de delivery

// Asignación de pedidos
POST   /api/delivery/asignar-pedido   // Asignar pedido a delivery
GET    /api/delivery/:id/pedidos      // Pedidos asignados a delivery
```

### 💳 Pagos con MercadoPago

```typescript
// Preferencias de pago
POST   /api/mercadopago/create-preference           // Crear preferencia genérica
POST   /api/mercadopago/pedido/:id/create-preference // Preferencia para pedido
POST   /api/pedidos/:id/pagar                       // Crear preferencia para pedido
POST   /api/pedidos/create-preference               // Preferencia desde carrito

// Webhooks y testing
POST   /api/mercadopago/webhook       // Webhook de notificaciones
GET    /api/mercadopago/health        // Health check
GET    /api/mercadopago/check-config  // Verificar configuración

// Testing (desarrollo)
POST   /api/mercadopago/test-simple   // Test básico
POST   /api/mercadopago/test-minimal  // Test mínimo
```

### 🏢 Gestión Empresarial

```typescript
// Empresa
GET    /api/empresa                   // Listar empresas
POST   /api/empresa                   // Crear empresa
GET    /api/empresa/:id               // Obtener empresa por ID
PUT    /api/empresa/:id               // Actualizar empresa
GET    /api/empresa/principal         // Empresa principal
GET    /api/empresa/info              // Información general

// Sucursales
GET    /api/sucursal                  // Listar sucursales
POST   /api/sucursal                  // Crear sucursal
GET    /api/sucursal/:id              // Obtener sucursal por ID
PUT    /api/sucursal/:id              // Actualizar sucursal
DELETE /api/sucursal/:id             // Eliminar sucursal

// Domicilios
GET    /api/domicilio                 // Listar domicilios
POST   /api/domicilio                 // Crear domicilio
GET    /api/domicilio/:id             // Obtener domicilio por ID
PUT    /api/domicilio/:id             // Actualizar domicilio

// Usuarios y roles
GET    /api/user                      // Listar usuarios
POST   /api/user                      // Crear usuario
GET    /api/user/:id                  // Obtener usuario por ID
PUT    /api/user/:id                  // Actualizar usuario
```

### 🧾 Sistema de Facturación Completo

```typescript
// Facturas básicas
GET    /api/factura                   // Listar facturas
POST   /api/factura                   // Crear factura
GET    /api/factura/:id               // Obtener factura por ID
PUT    /api/factura/:id               // Actualizar factura

// Reportes y estadísticas
GET    /api/factura/estadisticas      // Estadísticas generales
GET    /api/factura/ranking/productos // Ranking productos facturados
GET    /api/factura/reportes          // Reportes de facturación
GET    /api/factura/metricas/dia      // Métricas por día
GET    /api/factura/top-clientes      // Top clientes por facturación
GET    /api/factura/dashboard         // Dashboard de facturación

// Detalles de factura
GET    /api/detalle-factura           // Listar detalles
POST   /api/detalle-factura           // Crear detalle
GET    /api/detalle-factura/:id       // Obtener detalle por ID
```

## 📋 Tipos de Datos (DTOs)

### Estados de Pedido

```typescript
enum EstadoPedido {
  PENDIENTE = 'PENDIENTE',
  CONFIRMADO = 'CONFIRMADO',
  PREPARACION = 'PREPARACION',
  PENDIENTE_ENTREGA = 'PENDIENTE_ENTREGA',
  EN_CAMINO = 'EN_CAMINO',
  ENTREGADO = 'ENTREGADO',
  CANCELADO = 'CANCELADO',
  RECHAZADO = 'RECHAZADO',
}
```

### Tipos de Envío

```typescript
enum TipoEnvio {
  TAKE_AWAY = 'TAKE_AWAY',
  DELIVERY = 'DELIVERY',
}
```

### Formas de Pago

```typescript
enum FormaPago {
  EFECTIVO = 'EFECTIVO',
  MERCADO_PAGO = 'MERCADO_PAGO',
  TARJETA = 'TARJETA',
}
```

### Estructura de Pedido

```typescript
interface CreatePedidoDto {
  clienteId: string;
  tipoEnvio: TipoEnvio;
  formaPago: FormaPago;
  observaciones?: string;
  fechaEntrega?: Date;
  domicilioId?: string;
  detallesPedido: DetallePedidoDto[];
}

interface DetallePedidoDto {
  idArticuloManufacturado?: string;
  idArticuloInsumo?: string;
  cantidad: number;
  observaciones?: string;
}
```

### Estructura de Cliente

```typescript
interface CreateClienteDto {
  nombre: string;
  apellido: string;
  email: string;
  telefono?: string;
  fechaNacimiento?: Date;
  usuarioId?: string;
  domicilios?: CreateDomicilioDto[];
}

interface CreateDomicilioDto {
  calle: string;
  numero: string;
  localidad: string;
  provincia: string;
  codigoPostal?: string;
  observaciones?: string;
}
```

### Estructura de Promoción

```typescript
enum TipoPromocion {
  DESCUENTO = 'DESCUENTO',
  PRECIO_FIJO = 'PRECIO_FIJO',
}

interface CreatePromocionDto {
  denominacion: string; // Nombre único de la promoción
  fechaDesde: string; // Fecha inicio (YYYY-MM-DD)
  fechaHasta: string; // Fecha fin (YYYY-MM-DD)
  horaDesde: string; // Hora inicio (HH:mm:ss)
  horaHasta: string; // Hora fin (HH:mm:ss)
  descripcion?: string; // Descripción detallada
  precioPromocional?: number; // Precio promocional (requerido para PRECIO_FIJO)
  tipoPromocion: TipoPromocion; // Tipo de promoción
  sucursalId: string; // UUID de la sucursal
  urlImagen?: string; // URL de imagen promocional
  detalles?: PromocionDetalleDto[]; // Artículos con cantidades
  // Deprecated: usar detalles en su lugar
  articulosIds?: string[]; // IDs de artículos (legacy)
}

interface PromocionDetalleDto {
  articuloManufacturadoId: string; // UUID del artículo
  cantidad: number; // Cantidad (1-999)
}

interface PromocionResponseDto {
  id: string;
  denominacion: string;
  fechaDesde: string;
  fechaHasta: string;
  horaDesde: string;
  horaHasta: string;
  descripcion?: string;
  precioPromocional?: number;
  tipoPromocion: TipoPromocion;
  activa: boolean;
  urlImagen?: string;
  sucursal: {
    id: string;
    nombre: string;
  };
  detalles: Array<{
    id: string;
    cantidad: number;
    articuloManufacturado: {
      id: string;
      denominacion: string;
      precioVenta: number;
      urlImagen?: string;
    };
  }>;
  // Deprecated: mantiene retrocompatibilidad
  articulos: Array<{
    id: string;
    denominacion: string;
    precioVenta: number;
  }>;
  createdAt: Date;
  updatedAt: Date;
}
```

### Respuesta de Validación de Stock

```typescript
interface ValidacionStockResponseDto {
  esValido: boolean;
  errores: string[];
  advertencias: string[];
  mensaje: string;
}
```

### Estadísticas de Cola

```typescript
interface QueueStatsDto {
  totalPedidosEnCola: number;
  tiempoEsperaPromedio: number;
  tiempoEstimadoProximoEntrega: number;
  capacidadCocina: number;
  pedidosEnPreparacion: number;
  pedidosPendienteEntrega: number;
}
```

## 🔄 Flujo de Estados de Pedido

```
PENDIENTE → CONFIRMADO → PREPARACION → PENDIENTE_ENTREGA → EN_CAMINO/ENTREGADO
    ↓           ↓            ↓               ↓
 CANCELADO   RECHAZADO   CANCELADO      CANCELADO
```

**Transiciones válidas:**

- `PENDIENTE` → `CONFIRMADO` (cajero confirma y descuenta stock)
- `CONFIRMADO` → `PREPARACION` (automático al confirmar)
- `PREPARACION` → `PENDIENTE_ENTREGA` (cocina completa)
- `PENDIENTE_ENTREGA` → `ENTREGADO` (take away local)
- `PENDIENTE_ENTREGA` → `EN_CAMINO` (entrega a delivery)
- `EN_CAMINO` → `ENTREGADO` (delivery completa)
- Cualquier estado → `CANCELADO` (con validaciones)

## 🧪 Testing

### Tests Unitarios

```bash
# Tests unitarios
npm run test

# Tests con coverage
npm run test:cov

# Tests e2e
npm run test:e2e

# Tests en modo watch
npm run test:watch
```

### Testing Funcional Completo

El proyecto incluye `test-backend.sh` que realiza testing exhaustivo de toda la API:

```bash
# Hacer ejecutable el script
chmod +x test-backend.sh

# Ejecutar testing completo
./test-backend.sh

# El script probará automáticamente:
# ✅ Conectividad del servidor
# ✅ Todas las entidades CRUD
# ✅ Validaciones de negocio
# ✅ Estados de pedidos
# ✅ Sistema de promociones
# ✅ Integración MercadoPago
# ✅ Sistema de delivery
# ✅ Cola de pedidos
# ✅ Casos edge y errores
```

**Resultados del Testing:**

- 🎯 Testing exhaustivo de +150 endpoints
- ⚡ Validación de reglas de negocio
- 🔍 Detección de errores de implementación
- 📊 Reporte detallado de éxito/fallos
- 🧹 Limpieza automática de datos de prueba

## 🔍 Health Checks

### Endpoints de Verificación

```typescript
// Verificar estado general
GET    /api/                        // Status básico del servidor

// Verificar módulo de pagos
GET    /api/mercadopago/health       // Estado MercadoPago
GET    /api/mercadopago/check-config // Configuración MercadoPago

// Verificar promociones
GET    /api/promocion/check-name/:nombre    // Validar nombre único
GET    /api/promocion/validate-dates        // Validar fechas

// Verificar base de datos
GET    /api/categorias             // Test conectividad BD
GET    /api/empresa/info           // Info general sistema
```

### Monitoreo en Producción

```bash
# Verificar que el servidor responde
curl http://localhost:3000/api/

# Verificar base de datos
curl http://localhost:3000/api/categorias

# Verificar MercadoPago
curl http://localhost:3000/api/mercadopago/health

# Ver logs en tiempo real
tail -f logs/application.log
```

## 📝 Ejemplos de Uso

### Crear un nuevo pedido

```typescript
// POST /api/pedidos/alta
{
  "clienteId": "uuid-del-cliente",
  "tipoEnvio": "DELIVERY",
  "formaPago": "MERCADO_PAGO",
  "observaciones": "Sin cebolla",
  "domicilioId": "uuid-del-domicilio",
  "detallesPedido": [
    {
      "idArticuloManufacturado": "uuid-producto-1",
      "cantidad": 2,
      "observaciones": "Poco cocido"
    },
    {
      "idArticuloManufacturado": "uuid-producto-2",
      "cantidad": 1
    }
  ]
}
```

### Validar stock antes del pedido

```typescript
// POST /api/pedidos/validar-stock
{
  "productos": [
    {
      "idArticuloManufacturado": "uuid-producto-1",
      "cantidad": 2
    },
    {
      "idArticuloManufacturado": "uuid-producto-2",
      "cantidad": 1
    }
  ]
}

// Respuesta
{
  "esValido": true,
  "errores": [],
  "advertencias": ["Stock bajo para producto X"],
  "mensaje": "Stock disponible para todos los productos"
}
```

### Crear una nueva promoción

```typescript
// POST /api/promocion
{
  "denominacion": "Promo Pizza Familiar 2x1",
  "fechaDesde": "2024-02-01",
  "fechaHasta": "2024-02-29",
  "horaDesde": "18:00:00",
  "horaHasta": "23:00:00",
  "descripcion": "Promoción especial: llevá 2 pizzas familiares por el precio de 1",
  "precioPromocional": 850.00,
  "tipoPromocion": "PRECIO_FIJO",
  "sucursalId": "123e4567-e89b-12d3-a456-426614174000",
  "detalles": [
    {
      "articuloManufacturadoId": "987fcdeb-51f2-43a1-b789-123456789abc",
      "cantidad": 2
    }
  ]
}

// Respuesta
{
  "id": "456e7890-e89b-12d3-a456-426614174001",
  "denominacion": "Promo Pizza Familiar 2x1",
  "fechaDesde": "2024-02-01",
  "fechaHasta": "2024-02-29",
  "horaDesde": "18:00:00",
  "horaHasta": "23:00:00",
  "descripcion": "Promoción especial: llevá 2 pizzas familiares por el precio de 1",
  "precioPromocional": 850.00,
  "tipoPromocion": "PRECIO_FIJO",
  "activa": true,
  "sucursal": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "nombre": "Sucursal Centro"
  },
  "detalles": [
    {
      "id": "789e1234-e89b-12d3-a456-426614174002",
      "cantidad": 2,
      "articuloManufacturado": {
        "id": "987fcdeb-51f2-43a1-b789-123456789abc",
        "denominacion": "Pizza Familiar Margherita",
        "precioVenta": 850.00
      }
    }
  ],
  "createdAt": "2024-01-15T10:30:00.000Z",
  "updatedAt": "2024-01-15T10:30:00.000Z"
}
```

### Validar datos antes de crear promoción

```typescript
// GET /api/promocion/check-name/Promo%20Pizza%20Familiar%202x1
{
  "disponible": false,
  "mensaje": "Ya existe una promoción con este nombre"
}

// GET /api/promocion/validate-dates?fechaDesde=2024-02-01&fechaHasta=2024-02-29
{
  "valido": true,
  "errores": []
}

// Ejemplo de validación fallida
// GET /api/promocion/validate-dates?fechaDesde=2024-02-29&fechaHasta=2024-02-01
{
  "valido": false,
  "errores": ["La fecha desde debe ser anterior o igual a la fecha hasta"]
}
```

### Obtener promociones vigentes para productos

```typescript
// GET /api/promocion/productos?sucursalId=123e4567-e89b-12d3-a456-426614174000
[
  {
    id: '456e7890-e89b-12d3-a456-426614174001',
    denominacion: 'Promo Pizza Familiar 2x1',
    fechaDesde: '2024-02-01',
    fechaHasta: '2024-02-29',
    horaDesde: '18:00:00',
    horaHasta: '23:00:00',
    precioPromocional: 850.0,
    tipoPromocion: 'PRECIO_FIJO',
    activa: true,
    detalles: [
      {
        cantidad: 2,
        articuloManufacturado: {
          id: '987fcdeb-51f2-43a1-b789-123456789abc',
          denominacion: 'Pizza Familiar Margherita',
          precioVenta: 850.0,
        },
      },
    ],
  },
];
```

### Crear preferencia de MercadoPago

```typescript
// POST /api/pedidos/create-preference
{
  "total": 2500.50,
  "productos": [
    {
      "nombre": "Pizza Margherita",
      "cantidad": 2,
      "precio": 1200.25
    }
  ]
}

// Respuesta
{
  "preferenceId": "123456789-abcd-1234-efgh-123456789012",
  "init_point": "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=...",
  "sandbox_init_point": "https://sandbox.mercadopago.com.ar/checkout/v1/redirect?pref_id=..."
}
```

### Obtener estadísticas de cola

```typescript
// GET /api/pedidos/queue/stats
{
  "totalPedidosEnCola": 8,
  "tiempoEsperaPromedio": 25,
  "tiempoEstimadoProximoEntrega": 35,
  "capacidadCocina": 10,
  "pedidosEnPreparacion": 5,
  "pedidosPendienteEntrega": 3
}
```

## 🚨 Manejo de Errores

La API retorna errores en formato estándar:

```typescript
{
  "statusCode": 400,
  "message": "Descripción del error",
  "error": "Bad Request",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "path": "/api/endpoint"
}
```

**Códigos de error comunes:**

- `400`: Datos inválidos
- `401`: No autenticado
- `403`: No autorizado (rol insuficiente)
- `404`: Recurso no encontrado
- `409`: Conflicto (ej: email duplicado)
- `500`: Error interno del servidor

## 📋 Reglas de Validación para Promociones

### Validaciones de Datos

**Denominación:**

- Longitud: 3-255 caracteres
- Debe ser única en el sistema
- Se permite texto y números

**Fechas:**

- Formato: YYYY-MM-DD
- fechaDesde ≤ fechaHasta
- fechaDesde ≥ fecha actual
- Duración máxima: 2 años

**Horarios:**

- Formato: HH:mm:ss (24 horas)
- Para mismo día: horaDesde < horaHasta
- Válido: 00:00:00 - 23:59:59

**Precios:**

- Rango: $0.01 - $999,999.99
- Requerido para tipoPromocion = "PRECIO_FIJO"
- Opcional para tipoPromocion = "DESCUENTO"

**Artículos:**

- Mínimo: 1 artículo por promoción
- Máximo: 20 artículos por promoción
- Cantidad por artículo: 1-999
- No se permiten duplicados

**Imágenes:**

- Tamaño máximo: 10MB
- Formatos: jpg, jpeg, png, gif, webp, bmp
- Solo URL o archivo, no ambos

### Estados de Promoción

```typescript
interface EstadosPromocion {
  activa: boolean; // Si la promoción está habilitada
  vigente: boolean; // Si está dentro del rango de fechas
  enHorario: boolean; // Si está dentro del horario actual
  disponible: boolean; // activa && vigente && enHorario
}
```

### Errores Comunes y Soluciones

**Error: "Ya existe una promoción con este nombre"**

- Solución: Usar un nombre único
- Verificar con: `GET /api/promocion/check-name/:nombre`

**Error: "La fecha desde debe ser anterior a la fecha hasta"**

- Solución: Verificar orden correcto de fechas
- Validar con: `GET /api/promocion/validate-dates`

**Error: "La promoción debe incluir al menos un artículo"**

- Solución: Agregar al menos un artículo en `detalles` o `articulosIds`

**Error: "El precio promocional es requerido para PRECIO_FIJO"**

- Solución: Incluir `precioPromocional` para promociones de precio fijo

**Error: "La imagen no puede superar los 10MB"**

- Solución: Redimensionar o comprimir la imagen

## 🔧 Configuración para Frontend

### Variables requeridas en el frontend:

```env
# Frontend (.env)
VITE_API_BASE_URL=http://localhost:3000/api
VITE_AUTH0_DOMAIN=tu-dominio.auth0.com
VITE_AUTH0_CLIENT_ID=tu_client_id
VITE_AUTH0_AUDIENCE=tu-api-audience
VITE_MERCADOPAGO_PUBLIC_KEY=TEST-tu_public_key
```

### Configuración de CORS

El backend está configurado para aceptar requests desde cualquier origen en desarrollo. Para producción, configurar `FRONTEND_URL` en las variables de entorno.

### Headers requeridos

```typescript
// Para endpoints autenticados
{
  'Authorization': 'Bearer <jwt_token>',
  'Content-Type': 'application/json'
}

// Para algunos endpoints específicos
{
  'auth0Id': '<auth0_user_id>'
}
```

## 🚀 Deployment

### Variables de entorno para producción:

```env
# Servidor
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# Base de Datos PostgreSQL (Producción)
DB_HOST=tu-servidor-postgresql.com
DB_PORT=5432
DB_NAME=sabroso_db_prod
DB_USERNAME=sabroso_user_prod
DB_PASSWORD=password_seguro_produccion

# Auth0 (Producción)
AUTH0_DOMAIN=tu-dominio-prod.auth0.com
AUTH0_AUDIENCE=tu-api-audience-prod

# Cloudinary (Producción)
CLOUDINARY_CLOUD_NAME=tu_cloud_name_prod
CLOUDINARY_API_KEY=tu_api_key_prod
CLOUDINARY_API_SECRET=tu_api_secret_prod

# MercadoPago (Producción)
MERCADOPAGO_ACCESS_TOKEN=APP-tu_access_token_produccion

# URLs (Producción)
FRONTEND_URL=https://tu-dominio-frontend.com
BACKEND_URL=https://tu-dominio-backend.com
```

### Pasos para Deploy en Producción:

1. **Preparar Base de Datos:**

   ```bash
   # Crear BD de producción
   createdb sabroso_db_prod

   # Ejecutar estructura
   psql -d sabroso_db_prod -f sabroso.sql

   # Verificar tablas
   psql -d sabroso_db_prod -c "\dt"
   ```

2. **Configurar Variables:**
   - Cambiar todas las variables a valores de producción
   - Usar tokens REALES de MercadoPago (no TEST)
   - Configurar dominios reales

### Build para producción:

```bash
npm run build
npm run start:prod
```

## 🛠️ Troubleshooting

### Problemas Comunes y Soluciones

**🔴 Error: "Cannot connect to database"**

```bash
# Verificar que PostgreSQL esté corriendo
sudo systemctl status postgresql

# Verificar credenciales en .env
psql -h $DB_HOST -p $DB_PORT -U $DB_USERNAME -d $DB_NAME

# Recrear base de datos si es necesario
dropdb sabroso_db && createdb sabroso_db
psql -d sabroso_db -f sabroso.sql
```

**🔴 Error: "MercadoPago configuration failed"**

```bash
# Verificar token MercadoPago
curl -X GET "https://api.mercadopago.com/v1/account/settings" \
  -H "Authorization: Bearer $MERCADOPAGO_ACCESS_TOKEN"

# Verificar endpoint de salud
curl http://localhost:3000/api/mercadopago/health
```

**🔴 Error: "Auth0 token validation failed"**

```bash
# Verificar configuración Auth0
curl https://$AUTH0_DOMAIN/.well-known/jwks.json

# Verificar que audience coincida
# Verificar que el token no haya expirado
```

**🔴 Error: "Cloudinary upload failed"**

```bash
# Verificar credenciales Cloudinary
# Verificar límites de storage
# Verificar formato de archivo (max 10MB)
```

**🔴 Error: "Promocion validation failed"**

```bash
# Verificar estructura de datos
curl -X GET "http://localhost:3000/api/promocion/check-name/mi-promocion"

# Verificar fechas
curl -X GET "http://localhost:3000/api/promocion/validate-dates?fechaDesde=2024-01-01&fechaHasta=2024-12-31"

# Verificar que la sucursal existe
curl -X GET "http://localhost:3000/api/sucursal"
```

**🔴 Error: "Failed to decode param" en check-name**

```bash
# Problema: Caracteres especiales en URL
# Solución: Usar encoding correcto o evitar acentos
curl -X GET "http://localhost:3000/api/promocion/check-name/Promocion%20Test"
# En lugar de: Promoción Test (con acento)
```

**🔴 Error 500 en validación de menús**

```bash
# Problema: Formato de hora inválido
# Solución: Usar formato HH:mm correcto
{
  "horaInicio": "09:30",
  "horaFin": "18:00"
}
# NO usar: "25:00" o formatos inválidos
```

### Logs y Debugging

```bash
# Ver logs en desarrollo
npm run start:dev

# Ver logs en producción
pm2 logs sabroso-backend

# Habilitar debug detallado
DEBUG=typeorm:* npm run start:dev

# Testing completo del sistema
./test-backend.sh
```

### Verificación de Salud del Sistema

```bash
# Script de verificación rápida
#!/bin/bash
echo "🔍 Verificando estado del sistema..."

# Verificar servidor
curl -s http://localhost:3000/api/ || echo "❌ Servidor no responde"

# Verificar base de datos
curl -s http://localhost:3000/api/categorias > /dev/null && echo "✅ BD conectada" || echo "❌ BD desconectada"

# Verificar MercadoPago
curl -s http://localhost:3000/api/mercadopago/health > /dev/null && echo "✅ MercadoPago OK" || echo "❌ MercadoPago Error"

echo "✅ Verificación completada"
```

## 📞 Soporte

### Información de Debug

Antes de reportar un problema, incluir:

- 📋 Logs completos del error
- 🔧 Configuración de variables de entorno (sin secrets)
- 🌐 Versión de Node.js y PostgreSQL
- 📊 Resultado de `./test-backend.sh`
- 🔍 Output de health checks

### Recursos de Ayuda

- 📚 Documentación Swagger: `http://localhost:3000/api/docs`
- 🧪 Script de testing: `./test-backend.sh`
- 🔍 Health checks: `/api/mercadopago/health`
- 📊 Estado de BD: `/api/categorias`

## 🔍 Monitoreo

**Health checks disponibles:**

- `GET /api/mercadopago/health` - Estado del módulo de pagos
- `GET /api/mercadopago/check-config` - Verificación de configuración
- Logs automáticos en consola para debugging

La API incluye logging automático de todas las operaciones importantes y manejo centralizado de errores para facilitar el debugging y monitoreo en producción.
