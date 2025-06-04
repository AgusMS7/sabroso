# 📚 Documentación Completa de Endpoints - El Buen Sabroso

## 🎯 Resumen Ejecutivo

Esta documentación especifica todos los endpoints que el frontend del sistema "El Buen Sabroso" requiere del backend. Incluye tipos de datos, interfaces, DTOs y flujos de integración necesarios para una implementación completa.

**Base URL del Backend:** `${BACKEND_URL}/api` (donde BACKEND_URL es configurable)
**Autenticación:** JWT Bearer tokens via Auth0

---

## 🔐 Autenticación y Usuarios

### Endpoints de Usuarios

#### `POST /v1/usuarios`
**Descripción:** Crear un nuevo usuario en el sistema
**Autenticación:** Opcional
**Content-Type:** `application/json`

**Request Body:**
```typescript
interface CreateUsuarioDto {
  auth0Id: string;
  username: string;
  email: string;
  role: 'cliente' | 'admin' | 'empleado';
}
```

**Response:**
```typescript
interface UsuarioDto {
  id: string;
  auth0Id: string;
  username: string;
  email: string;
  role: string;
  fechaAlta?: Date;
  fechaModificacion?: Date;
}
```

#### `GET /v1/usuarios`
**Descripción:** Obtener lista de usuarios (con filtros)
**Autenticación:** Opcional
**Query Parameters:**
- `auth0Id?: string` - Filtrar por Auth0 ID
- `email?: string` - Filtrar por email
- `role?: string` - Filtrar por rol

**Response:** `UsuarioDto[]`

---

## 👥 Gestión de Clientes

### Endpoints de Clientes

#### `POST /clientes`
**Descripción:** Crear un nuevo cliente
**Autenticación:** Opcional
**Content-Type:** `application/json`

**Query Parameters:**
- `usuarioId?: string` - ID del usuario asociado

**Request Body:**
```typescript
interface CreateClienteDto {
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
  fechaNacimiento?: string; // Formato: YYYY-MM-DD
  usuarioId?: string;
  domicilioId?: string;
}
```

**Response:**
```typescript
interface ClienteDto {
  id: string;
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
  fechaNacimiento?: string;
  usuarioId?: string;
  domicilioId?: string;
  fechaAlta?: Date;
  fechaModificacion?: Date;
  usuario?: {
    id: string;
    auth0Id: string;
    username: string;
    email: string;
  };
}
```

#### `GET /clientes/{id}`
**Descripción:** Obtener datos completos de un cliente por ID
**Autenticación:** Opcional

**Response:** `ClienteDto`

#### `GET /clientes/usuario/{usuarioId}`
**Descripción:** Obtener cliente asociado a un usuario
**Autenticación:** Opcional

**Response:** `ClienteDto | null`

#### `GET /clientes/auth/{auth0Id}`
**Descripción:** Obtener cliente por Auth0 ID
**Autenticación:** Opcional

**Response:** `ClienteDto | null`

#### `PUT /clientes/{id}`
**Descripción:** Actualizar datos de un cliente
**Autenticación:** Opcional
**Content-Type:** `application/json`

**Request Body:** `Partial<CreateClienteDto>`

**Response:** `ClienteDto`

#### `DELETE /clientes/{id}`
**Descripción:** Eliminar un cliente (soft delete)
**Autenticación:** Requerida

#### `GET /clientes/{id}/pedidos`
**Descripción:** Obtener todos los pedidos de un cliente
**Autenticación:** Opcional

**Response:** `PedidoDto[]`

#### `PATCH /clientes/{id}/favoritos/{productoId}`
**Descripción:** Agregar/quitar producto de favoritos
**Autenticación:** Requerida
**Query Parameters:**
- `agregar: boolean` - true para agregar, false para quitar

---

## 🏠 Gestión de Domicilios

### Endpoints de Domicilios

#### `POST /domicilios`
**Descripción:** Crear un domicilio básico
**Content-Type:** `application/json`

**Request Body:**
```typescript
interface CreateDomicilioDto {
  calle: string;
  numero: number;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number;
  pisoDpto?: number;
  clienteId?: string;
}
```

**Response:**
```typescript
interface DomicilioDto {
  id: string;
  calle: string;
  numero: number;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number;
  pisoDpto?: number;
  clienteId?: string;
  direccionCompleta?: string;
  fechaAlta?: Date;
  fechaModificacion?: Date;
}
```

#### `POST /domicilios/cliente`
**Descripción:** Crear domicilio asociado a un cliente
**Query Parameters:**
- `clienteId: string` - ID del cliente

**Request Body:** `CreateDomicilioDto` (sin clienteId)
**Response:** `DomicilioDto`

#### `POST /domicilios/cliente/auth`
**Descripción:** Crear domicilio usando Auth0 ID
**Query Parameters:**
- `auth0Id: string` - Auth0 ID del usuario

**Request Body:** `CreateDomicilioDto`
**Response:** `DomicilioDto`

#### `GET /domicilios/cliente`
**Descripción:** Obtener domicilios de un cliente
**Query Parameters:**
- `clienteId: string` - ID del cliente

**Response:** `DomicilioDto[]`

#### `GET /domicilios/cliente/auth`
**Descripción:** Obtener domicilios usando Auth0 ID
**Query Parameters:**
- `auth0Id: string` - Auth0 ID del usuario

**Response:** `DomicilioDto[]`

#### `PUT /domicilios/{id}/cliente`
**Descripción:** Actualizar domicilio de un cliente
**Query Parameters:**
- `auth0Id: string` - Auth0 ID del usuario

**Request Body:** `Partial<CreateDomicilioDto>`
**Response:** `DomicilioDto`

#### `DELETE /domicilios/{id}/cliente`
**Descripción:** Eliminar domicilio de un cliente
**Query Parameters:**
- `auth0Id: string` - Auth0 ID del usuario

#### `GET /domicilios/verify/{id}`
**Descripción:** Verificar si un domicilio pertenece a un usuario
**Query Parameters:**
- `auth0Id: string` - Auth0 ID del usuario

**Response:** `{ valid: boolean }`

#### `GET /domicilios/formatted/{id}`
**Descripción:** Obtener domicilio con dirección formateada
**Response:** `DomicilioDto` con `direccionCompleta`

---

## 🏷️ Gestión de Categorías

### Endpoints de Categorías

#### `GET /categorias`
**Descripción:** Obtener todas las categorías de productos
**Autenticación:** No requerida

**Response:**
```typescript
interface CategoriaDto {
  id: string;
  denominacion: string;
  fechaAlta?: Date;
  fechaModificacion?: Date;
  fechaBaja?: Date;
}[]
```

#### `GET /rubros-articulos`
**Descripción:** Obtener rubros de artículos (sinónimo de categorías)
**Autenticación:** No requerida

**Response:** `CategoriaDto[]`

#### `GET /rubros-articulos/padres`
**Descripción:** Obtener categorías padre
**Autenticación:** No requerida

**Response:** `CategoriaDto[]`

#### `GET /rubros-articulos/{id}`
**Descripción:** Obtener detalles completos de una categoría
**Autenticación:** No requerida

**Response:** `CategoriaDto`

#### `POST /rubros-articulos`
**Descripción:** Crear nueva categoría
**Autenticación:** Requerida (Admin)

**Request Body:**
```typescript
interface CreateCategoriaDto {
  denominacion: string;
}
```

#### `PUT /rubros-articulos/{id}`
**Descripción:** Actualizar categoría
**Autenticación:** Requerida (Admin)

**Request Body:** `Partial<CreateCategoriaDto>`

#### `DELETE /rubros-articulos/{id}`
**Descripción:** Eliminar categoría (soft delete)
**Autenticación:** Requerida (Admin)

---

## 🍕 Gestión de Productos (Artículos Manufacturados)

### Endpoints de Productos

#### `GET /articulos-manufacturados`
**Descripción:** Obtener lista de productos con paginación y filtros
**Autenticación:** No requerida

**Query Parameters:**
- `page?: number` - Número de página (default: 1)
- `limit?: number` - Elementos por página (default: 10)
- `nombre?: string` - Filtrar por nombre

**Response:**
```typescript
interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ArticuloManufacturadoDto {
  id: string;
  denominacion: string;
  descripcion?: string;
  precioVenta: number;
  urlImagen?: string;
  tiempoEstimadoCocina: number;
  categoriaId: string;
  costo?: number;
  fechaAlta?: Date;
  fechaModificacion?: Date;
  fechaBaja?: Date;
  categoria?: {
    id: string;
    denominacion: string;
  };
}
```

#### `GET /articulos-manufacturados/{id}`
**Descripción:** Obtener detalles de un producto específico
**Autenticación:** No requerida

**Response:** `ArticuloManufacturadoDto`

#### `GET /articulos-manufacturados/{id}/completo`
**Descripción:** Obtener producto con sus ingredientes (insumos)
**Autenticación:** No requerida

**Response:**
```typescript
interface ArticuloManufacturadoCompletoDto extends ArticuloManufacturadoDto {
  insumos: Array<{
    id: string;
    nombre: string;
    cantidad: number;
    unidadMedida?: string;
  }>;
}
```

#### `GET /articulos-manufacturados/{id}/details`
**Descripción:** Endpoint alternativo para obtener detalles completos
**Autenticación:** No requerida

**Response:** `ArticuloManufacturadoCompletoDto`

#### `POST /articulos-manufacturados`
**Descripción:** Crear producto simple
**Autenticación:** Requerida (Admin)
**Content-Type:** `multipart/form-data` o `application/json`

**Request Body (multipart/form-data):**
```typescript
denominacion: string
descripcion?: string
tiempoEstimadoCocina: number
precioVenta: number
categoriaId: string
imagen?: File
```

**Request Body (application/json):**
```typescript
interface CreateArticuloDto {
  denominacion: string;
  descripcion?: string;
  tiempoEstimadoCocina: number;
  precioVenta: number;
  categoriaId: string;
  urlImagen?: string;
}
```

#### `POST /articulos-manufacturados/completo`
**Descripción:** Crear producto con ingredientes
**Autenticación:** Requerida (Admin)
**Content-Type:** `multipart/form-data`

**Request Body:**
```typescript
// Datos básicos del producto
denominacion: string
descripcion?: string
tiempoEstimadoCocina: number
precioVenta: number
categoriaId: string
imagen?: File

// Ingredientes (JSON stringificado)
insumos?: string // JSON.stringify(Array<{insumoId: string, cantidad: number}>)
```

#### `POST /articulos-manufacturados/with-url`
**Descripción:** Crear producto con URL de imagen
**Autenticación:** Requerida (Admin)
**Content-Type:** `application/json`

**Request Body:** `CreateArticuloDto`

#### `POST /articulos-manufacturados/completo/with-url`
**Descripción:** Crear producto completo con URL de imagen
**Autenticación:** Requerida (Admin)
**Content-Type:** `application/json`

**Request Body:**
```typescript
interface CreateArticuloCompletoDto extends CreateArticuloDto {
  insumos?: Array<{
    insumoId: string;
    cantidad: number;
  }>;
}
```

#### `PUT /articulos-manufacturados/{id}`
**Descripción:** Actualizar producto
**Autenticación:** Requerida (Admin)
**Content-Type:** `multipart/form-data` o `application/json`

**Request Body:** Similar a POST con campos opcionales

#### `PUT /articulos-manufacturados/{id}/with-url`
**Descripción:** Actualizar producto con URL de imagen
**Autenticación:** Requerida (Admin)
**Content-Type:** `application/json`

#### `PUT /articulos-manufacturados/upload/{id}`
**Descripción:** Actualizar solo imagen del producto
**Autenticación:** Requerida (Admin)
**Content-Type:** `multipart/form-data`

**Request Body:**
```typescript
imagen: File
```

#### `PUT /articulos-manufacturados/upload-url/{id}`
**Descripción:** Actualizar imagen con URL
**Autenticación:** Requerida (Admin)
**Content-Type:** `application/json`

**Request Body:**
```typescript
{ urlImagen: string }
```

#### `DELETE /articulos-manufacturados/{id}`
**Descripción:** Eliminar producto (soft delete)
**Autenticación:** Requerida (Admin)

#### `DELETE /articulos-manufacturados/{id}/hard`
**Descripción:** Eliminar producto definitivamente
**Autenticación:** Requerida (Admin)

#### `PATCH /articulos-manufacturados/{id}/restore`
**Descripción:** Restaurar producto eliminado
**Autenticación:** Requerida (Admin)

#### `GET /articulos-manufacturados/ranking`
**Descripción:** Obtener ranking de productos más vendidos
**Autenticación:** Requerida (Admin)

**Query Parameters:**
- `desde: string` - Fecha inicio (YYYY-MM-DD)
- `hasta: string` - Fecha fin (YYYY-MM-DD)

**Response:**
```typescript
interface RankingProductoDto {
  producto: ArticuloManufacturadoDto;
  cantidadVendida: number;
  ingresoTotal: number;
}[]
```

#### `GET /articulos-manufacturados/deleted`
**Descripción:** Obtener productos eliminados
**Autenticación:** Requerida (Admin)
**Query Parameters:** Similar a GET principal

---

## 🥬 Gestión de Ingredientes (Artículos Insumo)

### Endpoints de Ingredientes

#### `GET /articulos-insumo`
**Descripción:** Obtener lista de ingredientes
**Autenticación:** No requerida

**Response:**
```typescript
interface ArticuloInsumoDto {
  id: string;
  denominacion: string;
  urlImagen?: string;
  precioCompra: number;
  stockActual: number;
  stockMinimo: number;
  unidadMedidaId?: string;
  rubroArticuloId?: string;
  fechaAlta?: Date;
  fechaModificacion?: Date;
  fechaBaja?: Date;
  unidadMedida?: {
    id: string;
    denominacion: string;
  };
  rubroArticulo?: {
    id: string;
    denominacion: string;
  };
}[]
```

#### `GET /articulos-insumo/{id}`
**Descripción:** Obtener detalles de un ingrediente
**Autenticación:** No requerida

#### `POST /articulos-insumo`
**Descripción:** Crear nuevo ingrediente
**Autenticación:** Requerida (Admin)
**Content-Type:** `multipart/form-data`

**Request Body:**
```typescript
denominacion: string
precioCompra: number
stockActual: number
stockMinimo: number
unidadMedidaId?: string
rubroArticuloId?: string
imagen?: File
```

#### `PUT /articulos-insumo/{id}`
**Descripción:** Actualizar ingrediente
**Autenticación:** Requerida (Admin)

#### `DELETE /articulos-insumo/{id}`
**Descripción:** Eliminar ingrediente (soft delete)
**Autenticación:** Requerida (Admin)

---

## 🍴 Gestión de Detalles de Productos

### Endpoints de Detalles (Relación Producto-Ingrediente)

#### `GET /detalles-articulos-manufacturados/by-articulo-manufacturado/{articuloId}`
**Descripción:** Obtener ingredientes de un producto específico
**Autenticación:** No requerida

**Response:**
```typescript
interface DetalleProductoDto {
  id: string;
  cantidad: number;
  articuloInsumoId: string;
  articuloManufacturadoId: string;
  articuloInsumo?: {
    id: string;
    denominacion: string;
    precioCompra: number;
    unidadMedida?: {
      denominacion: string;
    };
  };
}[]
```

#### `POST /detalles-articulos-manufacturados`
**Descripción:** Crear relación producto-ingrediente
**Autenticación:** Requerida (Admin)

**Request Body:**
```typescript
interface CreateDetalleDto {
  cantidad: number;
  articuloInsumoId: string;
  articuloManufacturadoId: string;
}
```

#### `PUT /detalles-articulos-manufacturados/{id}`
**Descripción:** Actualizar cantidad de ingrediente en producto
**Autenticación:** Requerida (Admin)

#### `DELETE /detalles-articulos-manufacturados/hard/{id}`
**Descripción:** Eliminar relación producto-ingrediente
**Autenticación:** Requerida (Admin)

#### `DELETE /detalles-articulos-manufacturados/by-articulo-manufacturado/{articuloId}`
**Descripción:** Eliminar todos los ingredientes de un producto
**Autenticación:** Requerida (Admin)

---

## 🛍️ Gestión de Pedidos

### Endpoints de Pedidos

#### `POST /pedidos/alta`
**Descripción:** Crear un nuevo pedido
**Autenticación:** Opcional
**Content-Type:** `application/json`

**Request Body:**
```typescript
interface AltaPedidoDto {
  auth0Id: string;
  tipoEnvio: 'DELIVERY' | 'TAKE_AWAY';
  idDomicilioEntrega?: string; // Requerido si tipoEnvio es DELIVERY
  tiempoEstimadoFinalizacion: number; // minutos
  factura: {
    formaPago: 'EFECTIVO' | 'MERCADO_PAGO';
  };
  productos: Array<{
    idArticuloManufacturado: string;
    cantidad: number;
  }>;
}
```

**Response:**
```typescript
interface PedidoDto {
  id: string;
  estado: 'PENDIENTE' | 'EN_COCINA' | 'LISTO' | 'ENTREGADO' | 'CANCELADO';
  fechaPedido: Date;
  tipoEnvio: 'DELIVERY' | 'TAKE_AWAY';
  tiempoEstimadoFinalizacion: number;
  total: number;
  clienteId: string;
  domicilioEntregaId?: string;
  facturaId?: string;
}
```

#### `GET /pedidos`
**Descripción:** Obtener lista de pedidos con filtros
**Autenticación:** Opcional

**Query Parameters:**
- `estado?: string` - Filtrar por estado del pedido

**Response:** `PedidoDto[]`

#### `GET /pedidos/{id}`
**Descripción:** Obtener detalles de un pedido específico
**Autenticación:** Opcional

**Response:** `PedidoDto`

#### `GET /pedidos/{id}/detalles`
**Descripción:** Obtener productos de un pedido
**Autenticación:** Opcional

**Response:**
```typescript
interface DetallePedidoDto {
  id: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  articuloManufacturadoId: string;
  pedidoId: string;
  articuloManufacturado?: {
    id: string;
    denominacion: string;
    descripcion?: string;
    urlImagen?: string;
  };
}[]
```

#### `GET /pedidos/{id}/completo`
**Descripción:** Obtener información completa del pedido
**Autenticación:** Opcional

**Response:**
```typescript
interface PedidoCompletoDto extends PedidoDto {
  cliente?: {
    id: string;
    nombre: string;
    apellido: string;
    telefono: string;
    email: string;
  };
  domicilioEntrega?: {
    id: string;
    direccionCompleta: string;
  };
  detalles: DetallePedidoDto[];
  factura?: {
    id: string;
    formaPago: string;
    total: number;
  };
}
```

#### `GET /pedidos/usuario/{userId}`
**Descripción:** Obtener pedidos de un usuario específico
**Autenticación:** Opcional

**Response:** `PedidoDto[]`

#### `PUT /pedidos/{id}`
**Descripción:** Actualizar datos generales de un pedido
**Autenticación:** Requerida

#### `PUT /pedidos/{id}/estado`
**Descripción:** Cambiar estado de un pedido
**Autenticación:** Requerida

**Request Body:**
```typescript
{ estado: 'PENDIENTE' | 'EN_COCINA' | 'LISTO' | 'ENTREGADO' | 'CANCELADO' }
```

#### `PUT /pedidos/{id}/estado/{estado}`
**Descripción:** Endpoint alternativo para cambiar estado
**Autenticación:** Requerida

#### `DELETE /pedidos/{id}`
**Descripción:** Cancelar/eliminar pedido
**Autenticación:** Requerida

---

## 🧾 Gestión de Facturas

### Endpoints de Facturas

#### `POST /factura/alta-pedido/{pedidoId}`
**Descripción:** Crear factura para un pedido
**Autenticación:** Requerida

**Request Body:**
```typescript
interface AltaPedidoFacturaDto {
  formaPago: 'EFECTIVO' | 'MERCADO_PAGO';
  // Otros campos de facturación
}
```

#### `POST /factura/pago-efectivo/{pedidoId}`
**Descripción:** Procesar pago en efectivo
**Autenticación:** Requerida

#### `POST /factura/nota-credito/{pedidoId}`
**Descripción:** Generar nota de crédito
**Autenticación:** Requerida

#### `GET /factura/estado/{estado}`
**Descripción:** Obtener facturas por estado
**Autenticación:** Requerida

#### `GET /factura/pedido/{pedidoId}`
**Descripción:** Obtener factura de un pedido específico
**Autenticación:** Requerida

#### `GET /factura/usuario/{userId}`
**Descripción:** Obtener facturas de un usuario
**Autenticación:** Opcional

#### `GET /facturas/{id}`
**Descripción:** Obtener detalles de una factura
**Autenticación:** Requerida

#### `POST /facturas`
**Descripción:** Crear factura independiente
**Autenticación:** Requerida

#### `PUT /facturas/{id}`
**Descripción:** Actualizar factura
**Autenticación:** Requerida

#### `DELETE /facturas/{id}`
**Descripción:** Anular factura
**Autenticación:** Requerida

---

## 🏢 Gestión de Sucursales (Opcional)

### Endpoints de Sucursales

#### `GET /sucursal`
**Descripción:** Obtener todas las sucursales
**Autenticación:** No requerida

#### `GET /sucursal/{id}`
**Descripción:** Obtener detalles de una sucursal
**Autenticación:** No requerida

#### `POST /sucursal`
**Descripción:** Crear nueva sucursal
**Autenticación:** Requerida (Admin)

**Request Body:**
```typescript
interface CreateSucursalDto {
  nombre: string;
  horarioApertura: string; // HH:mm
  horarioCierre: string; // HH:mm
  empresaId: string;
  domicilioId: string;
  activa?: boolean;
}
```

#### `PUT /sucursal/{id}`
**Descripción:** Actualizar sucursal
**Autenticación:** Requerida (Admin)

#### `DELETE /sucursal/{id}`
**Descripción:** Eliminar sucursal
**Autenticación:** Requerida (Admin)

#### `GET /sucursal/empresa/{empresaId}`
**Descripción:** Obtener sucursales de una empresa
**Autenticación:** No requerida

---

## 🧪 Endpoints de Testing y Utilidades

### Endpoints Públicos y de Prueba

#### `GET /public`
**Descripción:** Endpoint público para testing de conectividad
**Autenticación:** No requerida

**Response:**
```typescript
{ message: string }
```

#### `GET /admin-only`
**Descripción:** Endpoint protegido para testing de autenticación admin
**Autenticación:** Requerida (Admin)

**Response:**
```typescript
{ message: string }
```

---

## 📋 Configuraciones y Estándares

### Códigos de Estado HTTP

- **200 OK** - Operación exitosa
- **201 Created** - Recurso creado exitosamente
- **400 Bad Request** - Datos inválidos en la solicitud
- **401 Unauthorized** - Token de autenticación inválido o faltante
- **403 Forbidden** - Permisos insuficientes
- **404 Not Found** - Recurso no encontrado
- **409 Conflict** - Conflicto (ej. email duplicado)
- **422 Unprocessable Entity** - Error de validación
- **500 Internal Server Error** - Error interno del servidor

### Estructura de Errores

```typescript
interface ErrorResponse {
  message: string;
  error?: string;
  statusCode: number;
  timestamp?: string;
  path?: string;
}
```

### Headers Requeridos

**Para endpoints con autenticación:**
```
Authorization: Bearer <jwt_token>
```

**Para endpoints con JSON:**
```
Content-Type: application/json
```

**Para endpoints con archivos:**
```
Content-Type: multipart/form-data
```

### Paginación

Para endpoints que soporten paginación:

**Query Parameters:**
- `page?: number` - Número de página (inicia en 1)
- `limit?: number` - Elementos por página (default: 10, max: 100)

**Response:**
```typescript
interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
```

---

## 🔄 Flujos de Integración Críticos

### 1. Flujo de Registro de Usuario Completo

```typescript
// 1. Crear usuario
POST /v1/usuarios
{
  auth0Id: "auth0|123456",
  username: "usuario@email.com",
  email: "usuario@email.com",
  role: "cliente"
}

// 2. Crear cliente
POST /clientes
{
  nombre: "Juan",
  apellido: "Pérez",
  telefono: "+54911234567",
  email: "usuario@email.com",
  fechaNacimiento: "1990-01-01",
  usuarioId: "user_id_from_step_1"
}

// 3. Crear domicilio
POST /domicilios/cliente?clienteId=client_id_from_step_2
{
  calle: "Av. Corrientes",
  numero: 1234,
  codigoPostal: "1001",
  localidad: "CABA",
  numeroDpto: 5,
  pisoDpto: 2
}
```

### 2. Flujo de Creación de Producto con Ingredientes

```typescript
// 1. Crear producto base
POST /articulos-manufacturados/completo
FormData {
  denominacion: "Pizza Margarita",
  descripcion: "Pizza clásica con tomate y mozzarella",
  tiempoEstimadoCocina: 15,
  precioVenta: 1500,
  categoriaId: "categoria_id",
  imagen: File,
  insumos: JSON.stringify([
    { insumoId: "tomate_id", cantidad: 200 },
    { insumoId: "mozzarella_id", cantidad: 150 }
  ])
}
```

### 3. Flujo de Creación de Pedido

```typescript
// 1. Crear pedido
POST /pedidos/alta
{
  auth0Id: "auth0|123456",
  tipoEnvio: "DELIVERY",
  idDomicilioEntrega: "domicilio_id",
  tiempoEstimadoFinalizacion: 30,
  factura: {
    formaPago: "MERCADO_PAGO"
  },
  productos: [
    { idArticuloManufacturado: "pizza_id", cantidad: 2 },
    { idArticuloManufacturado: "bebida_id", cantidad: 1 }
  ]
}

// 2. El backend automáticamente:
//    - Crea los detalles del pedido
//    - Calcula el total
//    - Crea la factura
//    - Asigna estado inicial "PENDIENTE"
```

### 4. Flujo de Actualización de Estado de Pedido

```typescript
// Cambiar estado paso a paso
PUT /pedidos/{id}/estado
{ estado: "EN_COCINA" }

PUT /pedidos/{id}/estado  
{ estado: "LISTO" }

PUT /pedidos/{id}/estado
{ estado: "ENTREGADO" }
```

---

## ⚠️ Consideraciones Importantes

### Seguridad
1. **Tokens JWT**: Todos los endpoints sensibles requieren autenticación
2. **Validación**: El backend debe validar todos los datos de entrada
3. **CORS**: Configurar correctamente para el frontend en puerto 5173
4. **Rate Limiting**: Implementar límites de velocidad para APIs públicas

### Performance
1. **Paginación**: Implementar en todos los endpoints de listado
2. **Caching**: Cache para categorías y productos frecuentemente consultados
3. **Índices**: Crear índices en campos de búsqueda frecuente
4. **Lazy Loading**: Para relaciones complejas (cliente -> pedidos -> detalles)

### Compatibilidad
1. **Formatos de Fecha**: Usar ISO 8601 (YYYY-MM-DD) para fechas
2. **IDs**: Usar strings para IDs (compatibilidad con UUID y ObjectId)
3. **Imágenes**: Soportar tanto archivos como URLs
4. **Campos Opcionales**: Marcar claramente campos requeridos vs opcionales

### Logging y Monitoreo
1. **Request/Response**: Log de todas las operaciones críticas
2. **Errores**: Log detallado de errores con stack traces
3. **Métricas**: Tracking de performance de endpoints
4. **Auditoría**: Log de cambios en datos sensibles

---

## 📞 Contacto y Soporte

Para consultas sobre la implementación de estos endpoints:

- **Documentación Frontend**: Revisar archivos en `src/API/Requests/`
- **Interfaces TypeScript**: Revisar archivos en `src/Interfaces/`
- **Contexto Adicional**: Revisar `context/context.md` para detalles específicos

---

**Última actualización:** Diciembre 2024
**Versión:** 1.0.0
**Estado:** Documentación completa para implementación backend
