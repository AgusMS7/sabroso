# 📚 Documentación API - El Buen Sabroso

## 🔐 Autenticación y Usuarios
ENDPOINT API: http://localhost:3000/api
### Endpoints de Usuario
```typescript
POST /v1/usuarios
Body: CreateUserDto {
  auth0Id: string;
  username: string;
  role: Role;
}

GET /v1/usuarios
Query: {
  page?: string;
  limit?: string;
}

GET /v1/usuarios/:id

PATCH /v1/usuarios/:id
Body: UpdateUserDto {
  auth0Id?: string;
  username?: string;
  role?: Role;
}

DELETE /v1/usuarios/:id

POST /v1/usuarios/recover/:id
```

## 📏 Unidades de Medida

### Endpoints
```typescript
POST /unidades-medida
Body: CreateUnidadMedidaDto {
  denominacion: string;
  abreviatura: string;
  activa?: boolean;
}

PUT /unidades-medida/:id
Body: UpdateUnidadMedidaDto {
  denominacion?: string;
  abreviatura?: string;
  activa?: boolean;
}

DELETE /unidades-medida/:id

GET /unidades-medida

GET /unidades-medida/search?text=string

GET /unidades-medida/:id
```

## 🏪 Sucursales

### Endpoints
```typescript
POST /sucursal
Body: CreateSucursalDto {
  nombre: string;
  horarioApertura: string;
  horarioCierre: string;
  empresaId: string;
  domicilioId: string;
  activa?: boolean;
}

PUT /sucursal/:id
Body: UpdateSucursalDto {
  nombre?: string;
  horarioApertura?: string;
  horarioCierre?: string;
  empresaId?: string;
  domicilioId?: string;
  activa?: boolean;
}

DELETE /sucursal/:id

GET /sucursal

GET /sucursal/:id

GET /sucursal/empresa/:empresaId
```

## 📦 Rubros de Artículos

### Endpoints
```typescript
POST /rubros-articulos
Body: CreateRubroArticuloDto {
  denominacion: string;
  rubroPadreId?: string;
  activo?: boolean;
}

PUT /rubros-articulos/:id
Body: UpdateRubroArticuloDto {
  denominacion?: string;
  rubroPadreId?: string;
  activo?: boolean;
}

DELETE /rubros-articulos/:id

GET /rubros-articulos

GET /rubros-articulos/padres

GET /rubros-articulos/:id
```

## 🎯 Promociones

### Endpoints
```typescript
POST /promocion
Body: CreatePromocionDto {
  denominacion: string;
  fechaDesde: string;
  fechaHasta: string;
  horaDesde: string;
  horaHasta: string;
  descripcion?: string;
  precioPromocional?: number;
  tipoPromocion: TipoPromocion;
  sucursalId: string;
  articulosIds?: string[];
}

PUT /promocion/:id
Body: UpdatePromocionDto {
  // Mismos campos que CreatePromocionDto pero opcionales
}

GET /promocion/activas

GET /promocion/vigentes

GET /promocion/sucursal/:sucursalId

PUT /promocion/:id/activar

PUT /promocion/:id/desactivar
```

## 🛍️ Pedidos

### Endpoints
```typescript
POST /pedidos/alta
Body: AltaPedidoDto {
  // Detalles del pedido
}

PUT /pedidos/:id/estado/:estado

GET /pedidos/estado/:estado

GET /pedidos/usuario/:auth0Id

GET /pedidos/:id/detalles
```

## 📄 Facturas

### Endpoints
```typescript
POST /factura/alta-pedido/:pedidoId
Body: AltaPedidoFacturaDto {
  // Detalles de la factura
}

POST /factura/pago-efectivo/:pedidoId

POST /factura/nota-credito/:pedidoId

GET /factura/estado/:estado

GET /factura/pedido/:pedidoId
```

## 🏢 Empresa

### Endpoints
```typescript
GET /empresa/principal

GET /empresa/info

GET /empresa/:id/sucursales

PUT /empresa/:id/configuracion
Body: UpdateEmpresaDto {
  nombre?: string;
  razonSocial?: string;
  cuil?: string;
  email?: string;
  telefono?: string;
  sitioWeb?: string;
  descripcion?: string;
  logoUrl?: string;
}
```

## 🏠 Domicilios

### Endpoints
```typescript
POST /domicilios/cliente?auth0Id=string
Body: CreateDomicilioDto {
  calle: string;
  numero: number;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number;
  pisoDpto?: number;
  clienteId: string;
}

PUT /domicilios/:id/cliente?auth0Id=string
Body: UpdateDomicilioDto {
  // Mismos campos que CreateDomicilioDto pero opcionales
}

DELETE /domicilios/:id/cliente?auth0Id=string

GET /domicilios/cliente?auth0Id=string

GET /domicilios/verify/:id?auth0Id=string

GET /domicilios/formatted/:id
```

## 📝 Detalles de Pedido

### Endpoints
```typescript
GET /detalle-pedido/pedido/:pedidoId

POST /detalle-pedido/bulk
Body: CreateDetallePedidoDto[]

PUT /detalle-pedido/actualizar-cantidad/:id
Body: { cantidad: number }

GET /detalle-pedido/calcular-totales/:pedidoId

DELETE /detalle-pedido/eliminar-por-pedido/:pedidoId
```

## 📊 Detalles de Factura

### Endpoints
```typescript
POST /detalle-factura/crear
Body: CreateDetalleFacturaDto {
  cantidad: number;
  subtotal: number;
  subtotalCosto?: number;
  facturaId: string;
  articuloInsumoId?: string;
  articuloManufacturadoId?: string;
}

GET /detalle-factura/by-factura/:id
```

## 🍽️ Artículos Manufacturados

### Endpoints
```typescript
POST /articulos-manufacturados/upload
Body: CreateArticuloManufacturadoDto {
  denominacion: string;
  descripcion: string;
  tiempoEstimadoCocina: number;
  costo?: number;
  urlImagen?: string;
  precioVenta?: number;
}

GET /articulos-manufacturados/ranking
Query: {
  desde?: Date;
  hasta?: Date;
}
```

## 🛒 Artículos Insumo

### Endpoints
```typescript
POST /articulos-insumo
Body: CreateArticuloInsumoDto {
  denominacion: string;
  urlImagen?: string;
  precioCompra: number;
  stockActual: number;
  stockMinimo: number;
  unidadMedidaId: number;
  rubroArticuloId: number;
}

GET /articulos-insumo

GET /articulos-insumo/:id

PUT /articulos-insumo/:id
Body: UpdateArticuloInsumoDto {
  // Mismos campos que CreateArticuloInsumoDto pero opcionales
}

PATCH /articulos-insumo/:id/stock
Query: {
  cantidad: number;
  precio?: number;
}

DELETE /articulos-insumo/:id

DELETE /articulos-insumo/:id/hard
```

## 📋 Categorías

### Endpoints
```typescript
GET /categorias
Query: { nombre?: string }

GET /categorias/:id

POST /categorias
Body: CreateCategoriaDto {
  denominacion: string;
  descripcion?: string;
  urlImagen?: string;
}

PUT /categorias/:id
Body: UpdateCategoriaDto {
  // Mismos campos que CreateCategoriaDto pero opcionales
}

DELETE /categorias/:id

GET /categorias/check-name/:nombre
Query: { excludeId?: string }
```

## 👥 Clientes

### Endpoints
```typescript
GET /clientes

GET /clientes/:id

POST /clientes
Body: CreateClienteDto {
  nombre?: string;
  apellido?: string;
  telefono?: string;
  email?: string;
  fechaNacimiento?: Date;
  domicilio?: string;
  usuarioId?: string;
}

PUT /clientes/:id
Body: UpdateClienteDto {
  // Mismos campos que CreateClienteDto pero opcionales
}

DELETE /clientes/:id

GET /clientes/auth/:authId

GET /clientes/:id/pedidos

PATCH /clientes/:id/favoritos/:productoId
Query: { agregar: boolean }
```

¿Necesitas más detalles sobre algún endpoint o DTO específico?