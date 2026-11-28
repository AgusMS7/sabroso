# API

## Base

- URL local: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/api/docs`
- Autenticación: `Authorization: Bearer <access_token>` de Auth0.
- Sucursal activa: header `X-Sucursal-Id`.
- Salud: `GET /api/public`.

El frontend centraliza las llamadas en `ApiService`, que agrega el token y el header de sucursal cuando corresponde.

## Grupos principales

| Grupo | Prefijo | Ejemplos |
|---|---|---|
| Usuarios | `/usuarios` | listado, alta, búsqueda por Auth0 ID |
| Clientes | `/clientes` | alta, consulta por usuario |
| Artículos | `/articulos` | catálogo base |
| Insumos | `/articulos-insumo` | stock, vendibles, ABM |
| Manufacturados | `/articulos-manufacturados` | catálogo, producción, ABM |
| Categorías | `/categorias` | ABM |
| Rubros | `/rubros-articulos` | ABM |
| Unidades | `/unidades-medida` | ABM |
| Promociones | `/promocion` | vigencia, activación, validaciones |
| Pedidos | `/pedidos` | alta, estados, cocina, caja |
| Facturas | `/factura` | alta, pago, PDF, nota de crédito |
| Delivery | `/delivery` | repartidores, asignación, entregas |
| Sucursales | `/sucursales` | ABM |
| Empresa | `/empresa` | ABM |
| Domicilios | `/domicilios` | clientes y entregas |
| Menús | `/menu` | menús e ítems |
| Producción | `/produccion` | capacidad, ranking, ganancias |
| MercadoPago | `/mercadopago` | preferencias |
| Stock | `/carga-stock-insumo` | cargas de insumos |

## Ejemplos

### Catálogo

```http
GET /api/articulos-manufacturados
Authorization: Bearer <token>
X-Sucursal-Id: <uuid>
```

### Alta de pedido

```http
POST /api/pedidos/alta
Authorization: Bearer <token>
X-Sucursal-Id: <uuid>
Content-Type: application/json

{
  "auth0Id": "auth0|cliente",
  "tipoEnvio": "DELIVERY",
  "idDomicilioEntrega": "<uuid>",
  "productos": [
    { "idArticuloManufacturado": "<uuid>", "cantidad": 2 }
  ],
  "factura": { "formaPago": "EFECTIVO", "total": 15000 }
}
```

### Factura PDF

```http
GET /api/factura/<id>/pdf
Authorization: Bearer <token>
X-Sucursal-Id: <uuid>
```

### Preferencia de MercadoPago

```http
POST /api/mercadopago/create-preference
Authorization: Bearer <token>
Content-Type: application/json

{
  "montoTotal": 15000,
  "tipoEnvio": "DELIVERY",
  "productos": [
    { "idArticuloManufacturado": "<uuid>", "cantidad": 2 }
  ],
  "idDomicilioEntrega": "<uuid>"
}
```

### Asignación de delivery

```http
POST /api/delivery/asignar-pedido
Authorization: Bearer <token>
X-Sucursal-Id: <uuid>
Content-Type: application/json

{
  "pedidoId": "<uuid>",
  "deliveryId": "<uuid>"
}
```

## Códigos

| Código | Significado |
|---|---|
| `200` | Operación exitosa. |
| `201` | Recurso creado. |
| `400` | Datos inválidos o falta el contexto de sucursal. |
| `401` | Token ausente o inválido. |
| `403` | El rol no tiene acceso. |
| `404` | Recurso inexistente. |

## Documentación relacionada

- [Arquitectura](architecture.md)
- [Modelo de datos](data-model.md)
- [Flujos de negocio](domain-flows.md)
- [Configuración](configuration.md)
