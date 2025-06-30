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

### 3. Ejecutar migraciones y seeds

```bash
# Desarrollo
npm run start:dev

# Producción
npm run build
npm run start:prod
```

## 🗄️ Base de Datos

### Entidades Principales

**Empresa & Sucursales**

- `empresa`: Información de la empresa principal
- `sucursal`: Múltiples sucursales de la empresa

**Productos & Inventario**

- `articulo`: Clase base para artículos
- `articulo_insumo`: Ingredientes y materias primas
- `articulo_manufacturado`: Productos elaborados
- `categoria`: Categorías de productos
- `rubro_articulo`: Rubros de clasificación
- `unidad_medida`: Unidades de medida
- `carga_stock_insumo`: Control de stock de insumos

**Clientes & Usuarios**

- `user`: Usuarios del sistema
- `cliente`: Información específica de clientes
- `domicilio`: Direcciones de entrega

**Pedidos & Ventas**

- `pedido`: Pedidos realizados
- `detalle_pedido`: Items de cada pedido
- `factura`: Facturas generadas
- `detalle_factura`: Items de factura

**Menús & Promociones**

- `menu`: Menús disponibles
- `menu_item`: Items de cada menú
- `promocion`: Promociones activas
- `promocion_detalle`: Detalles de promociones

**Delivery**

- `delivery`: Gestión de repartidores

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
GET    /api/articulo-manufacturado     // Listar productos
POST   /api/articulo-manufacturado     // Crear producto
GET    /api/articulo-manufacturado/:id // Producto por ID
PUT    /api/articulo-manufacturado/:id // Actualizar producto

// Artículos insumo
GET    /api/articulo-insumo           // Listar insumos
POST   /api/articulo-insumo           // Crear insumo
GET    /api/articulo-insumo/:id       // Insumo por ID

// Categorías
GET    /api/categoria                 // Listar categorías
POST   /api/categoria                 // Crear categoría

// Stock
GET    /api/carga-stock-insumo        // Listar cargas de stock
POST   /api/carga-stock-insumo        // Registrar carga de stock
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
GET    /api/empresa                   // Información de la empresa
PUT    /api/empresa/:id               // Actualizar información

// Sucursales
GET    /api/sucursal                  // Listar sucursales
POST   /api/sucursal                  // Crear sucursal

// Usuarios y roles
GET    /api/user                      // Listar usuarios
POST   /api/user                      // Crear usuario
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

- Cambiar `NODE_ENV=production`
- Configurar URL de base de datos PostgreSQL de producción
- Configurar tokens de producción de MercadoPago
- Configurar dominio real en `FRONTEND_URL` y `BACKEND_URL`
- Configurar credenciales de producción de Auth0 y Cloudinary

### Build para producción:

```bash
npm run build
npm run start:prod
```

## 📞 Soporte

Para problemas o consultas:

- Revisar logs del servidor en consola
- Verificar configuración de variables de entorno
- Consultar documentación de Swagger en `/api/docs`
- Verificar estados de base de datos y conectividad

## 🔍 Monitoreo

**Health checks disponibles:**

- `GET /api/mercadopago/health` - Estado del módulo de pagos
- `GET /api/mercadopago/check-config` - Verificación de configuración
- Logs automáticos en consola para debugging

La API incluye logging automático de todas las operaciones importantes y manejo centralizado de errores para facilitar el debugging y monitoreo en producción.
