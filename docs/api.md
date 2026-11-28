# API

## Base

- URL local: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/api/docs` (configurable con `SWAGGER_PATH`)
- Autenticacion: `Authorization: Bearer <access_token>` de Auth0.
- Sucursal activa: header `X-Sucursal-Id` (lo agrega `ApiService` desde `localStorage`).

## Grupos principales

| Grupo | Prefijo | Ejemplos |
|---|---|---|
| Auth | `/auth` | perfil, validacion de token |
| Usuarios | `/usuarios` | listado, alta, por Auth0 ID |
| Clientes | `/clientes` | alta, por usuario, domicilios |
| Articulos | `/articulos` | catalogo, ABM, stock |
| Insumos | `/articulo-insumo` | ABM, cargas de stock |
| Manufacturados | `/articulo-manufacturado` | ABM, produccion |
| Categorias | `/categoria` | ABM |
| Rubros | `/rubro-articulo` | ABM |
| Unidades | `/unidad-medida` | ABM |
| Promociones | `/promocion` | ABM, validacion |
| Pedidos | `/pedidos` | alta, estados, cocina, caja |
| Facturas | `/factura` | alta, pago, nota de credito, PDF |
| Delivery | `/delivery` | repartidores, asignaciones |
| Sucursales | `/sucursal` | ABM |
| Empresa | `/empresa` | ABM |
| Dashboard | `/dashboard` | metricas |
| Ranking | `/ranking` | productos mas vendidos |
| Produccion | `/production` | calculadora |
| MercadoPago | `/mercadopago` | preferencias, health |
| Testing | `/` | `GET /public`, `POST /seed-data` |

## Ejemplos

```http
GET /api/articulos
Authorization: Bearer <token>
X-Sucursal-Id: <uuid>
```

```http
POST /api/pedidos/alta
Authorization: Bearer <token>
Content-Type: application/json

{
  "auth0Id": "auth0|cliente001",
  "tipoEnvio": "DELIVERY",
  "idDomicilioEntrega": "<uuid>",
  "productos": [
    { "idArticuloManufacturado": "<uuid>", "cantidad": 2 }
  ],
  "factura": { "formaPago": "EFECTIVO", "total": 15000 }
}
```

## Seguridad

- Algunos grupos de ABM/catalogos no tienen guards.
- `POST /seed-data` es publico.
- Swagger es publico.
- No usar credenciales de produccion en desarrollo.
